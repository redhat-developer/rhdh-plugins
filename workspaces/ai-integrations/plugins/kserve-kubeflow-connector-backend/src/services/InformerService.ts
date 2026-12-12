/*
 * Copyright Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import * as k8s from '@kubernetes/client-node';
import type { LoggerService } from '@backstage/backend-plugin-api';
import {
  type ReconcilerConfig,
  type InferenceService,
  type DiscoveryResponse,
  type ModelCatalog,
  sanitizeName,
} from './types';
import { callBackstagePrinters as callKServeBackstagePrinters } from './KServe';
import {
  setupCatalogRoute,
  createCatalogClient,
  CATALOG_MODEL_ANNOTATION,
  CATALOG_SOURCE_ANNOTATION,
} from './Catalog';

const INFERENCE_SERVICE_GROUP = 'serving.kserve.io';
const INFERENCE_SERVICE_VERSION = 'v1beta1';
const INFERENCE_SERVICE_PLURAL = 'inferenceservices';

const LLM_INFERENCE_SERVICE_GROUP = 'serving.kserve.io';
const LLM_INFERENCE_SERVICE_VERSION = 'v1alpha2';
const LLM_INFERENCE_SERVICE_PLURAL = 'llminferenceservices';

interface ModelCardMetadata {
  content: string;
  resourceVersion: string;
  updateCount: number;
  needToUpdate: boolean;
}

// Stores model card content indexed by modelCardKey
const modelCards = new Map<string, ModelCardMetadata>();

interface ModelCatalogMetadata {
  catalogData: ModelCatalog;
  resourceVersion: string;
  updateCount: number;
  needToUpdate: boolean;
}

// Stores model catalog data indexed by importKey
const modelCatalog = new Map<string, ModelCatalogMetadata>();

const INF_SVC_IngressReady_CONDITION = 'IngressReady';
const INF_SVC_PredictorReady_CONDITION = 'PredictorReady';
const INF_SVC_Ready_CONDITION = 'Ready';

// LLMInferenceService (v1alpha2) has a different condition set from InferenceService.
// Only the 'Ready' condition is shared; there is no modelStatus.transitionStatus.
const LLM_INF_SVC_Ready_CONDITION = 'Ready';

// Common HTTP-related appProtocol values recognized for Service port selection
const HTTP_APP_PROTOCOLS = new Set(['http', 'https', 'h2c']);
// Standard HTTP ports preferred when no appProtocol hint is available
const PREFERRED_HTTP_PORTS = new Set([80, 443, 8080, 8443]);

function buildImportKeyAndURI(
  namespace: string,
  name: string,
): [string, string] {
  const sanitizedNs = sanitizeName(namespace);
  const sanitizedName = sanitizeName(name);
  const importKey = `${sanitizedNs}/${sanitizedName}`;
  const uri = `/models/${importKey}`;
  return [importKey, uri];
}

// Deep-clone an InferenceService so the informer cache object is never mutated.
function cloneInferenceService(is: InferenceService): InferenceService {
  const clone = structuredClone(is);
  return clone;
}

// Check whether the Ready condition is present and True, independent of
// other conditions (IngressReady, PredictorReady) or transitionStatus.
function hasReadyConditionTrue(is: InferenceService): boolean {
  return (
    is.status?.conditions?.some(
      c => c.type === 'Ready' && c.status === 'True',
    ) ?? false
  );
}

// Select the best usable port from a Kubernetes Service.  Prefers ports
// with an HTTP-related appProtocol, then common HTTP port numbers, then
// falls back to the first TCP port.
function selectServicePort(
  ports: Array<{
    port: number;
    protocol?: string;
    appProtocol?: string;
    name?: string;
  }>,
): { port: number; https: boolean } | undefined {
  const tcpPorts = ports.filter(p => !p.protocol || p.protocol === 'TCP');
  if (tcpPorts.length === 0) return undefined;

  // Prefer ports with an HTTP-related appProtocol
  for (const p of tcpPorts) {
    if (p.appProtocol && HTTP_APP_PROTOCOLS.has(p.appProtocol.toLowerCase())) {
      return { port: p.port, https: p.appProtocol.toLowerCase() === 'https' };
    }
  }

  // Prefer well-known HTTP ports
  for (const p of tcpPorts) {
    if (PREFERRED_HTTP_PORTS.has(p.port)) {
      return { port: p.port, https: p.port === 443 || p.port === 8443 };
    }
  }

  // Fall back to the first TCP port
  return { port: tcpPorts[0].port, https: false };
}

// Find a Kubernetes Service in the same namespace owned by the given
// resource and derive a cluster-internal URL from it.
async function findOwnedServiceUrl(
  coreClient: k8s.CoreV1Api,
  namespace: string,
  name: string,
  kind: string,
  logger: LoggerService,
): Promise<string | undefined> {
  try {
    const response = await coreClient.listNamespacedService(namespace);
    const services = response.body.items;

    for (const svc of services) {
      const ownerMatch = svc.metadata?.ownerReferences?.some(
        ref => ref.kind === kind && ref.name === name,
      );
      if (!ownerMatch) continue;

      const ports = svc.spec?.ports;
      if (!ports || ports.length === 0) continue;

      const selected = selectServicePort(ports);
      if (!selected) continue;

      const svcName = svc.metadata?.name;
      if (!svcName) continue;

      const scheme = selected.https ? 'https' : 'http';
      const portSuffix =
        (selected.port === 80 && !selected.https) ||
        (selected.port === 443 && selected.https)
          ? ''
          : `:${selected.port}`;
      const url = `${scheme}://${svcName}.${namespace}.svc.cluster.local${portSuffix}`;

      logger.info(
        `findOwnedServiceUrl: Derived cluster-internal URL ${url} from Service ${namespace}/${svcName} for ${kind} ${namespace}/${name}`,
      );
      return url;
    }

    logger.debug(
      `findOwnedServiceUrl: No owned Service found for ${kind} ${namespace}/${name}`,
    );
  } catch (error) {
    logger.error(
      `findOwnedServiceUrl: Error listing Services for ${kind} ${namespace}/${name}`,
      error as Error,
    );
  }
  return undefined;
}

// Enrich an InferenceService with a cluster-internal URL derived from an
// owned Kubernetes Service when the resource is Ready but has no status URL.
// Returns a clone with the derived URL set, or the original object unchanged.
async function enrichWithServiceUrl(
  is: InferenceService,
  coreClient: k8s.CoreV1Api | undefined,
  logger: LoggerService,
  kind: string,
): Promise<InferenceService> {
  // Preserve existing status URL — no fallback needed
  if (is.status?.url || is.status?.address?.url) {
    return is;
  }

  if (!coreClient) {
    return is;
  }

  // Only attempt fallback when the Ready condition is True
  if (!hasReadyConditionTrue(is)) {
    return is;
  }

  const url = await findOwnedServiceUrl(
    coreClient,
    is.metadata.namespace,
    is.metadata.name,
    kind,
    logger,
  );
  if (!url) {
    return is;
  }

  // Clone to avoid mutating the informer cache object
  const enriched = cloneInferenceService(is);
  if (!enriched.status) {
    enriched.status = {};
  }
  enriched.status.url = url;
  return enriched;
}

// When auth is configured, a service account is created whose name is prefixed with
// the inference service's name, and with the inference service set as an owner reference
async function getAuthentication(
  coreClient: k8s.CoreV1Api | undefined,
  namespace: string,
  inferenceServiceName: string,
  logger: LoggerService,
  kind: string = 'InferenceService',
): Promise<boolean> {
  if (!coreClient) {
    logger.debug(
      `getAuthentication: No coreClient available for ${namespace}/${inferenceServiceName}`,
    );
    return false;
  }

  try {
    const response = await coreClient.listNamespacedServiceAccount(namespace);
    const found = response.body.items.some(sa =>
      sa.metadata?.ownerReferences?.some(
        ref => ref.kind === kind && ref.name === inferenceServiceName,
      ),
    );

    if (found) {
      logger.debug(
        `getAuthentication: Found ServiceAccount with ${kind} owner reference for ${namespace}/${inferenceServiceName}`,
      );
    }

    return found;
  } catch (error) {
    logger.error(
      `getAuthentication: Error listing ServiceAccounts for ${namespace}/${inferenceServiceName}`,
      error as Error,
    );
  }

  return false;
}

/**
 * Result of listing one InferenceService kind. `complete` is false when the
 * list could not be read, so the observation must not be treated as an
 * authoritative (possibly empty) inventory.
 */
interface ListResult {
  items: InferenceService[];
  complete: boolean;
}

// True only after a reconciliation pass observed every supported kind
// successfully; reset by any failed pass.
let inventoryComplete = false;
// Coalesce overlapping event/poll requests for the same source. This only
// protects the in-flight observation; normal polling owns subsequent attempts.
const activeReconciliations = new WeakMap<ReconcilerConfig, Promise<void>>();

/**
 * Whether `/list` currently reflects a trustworthy complete inventory: an
 * initial enumeration finished and the most recent pass had no collection
 * failure. Workload readiness is evaluated separately per service.
 */
export function isInventoryComplete(): boolean {
  return inventoryComplete;
}

// First tries the informer cache, then falls back to API if cache is empty
async function listInferenceServices(
  client: k8s.CustomObjectsApi,
  logger: LoggerService,
  informer?: k8s.Informer<InferenceService> & k8s.ObjectCache<InferenceService>,
): Promise<ListResult> {
  if (informer) {
    const cachedList = informer.list() as InferenceService[];
    if (cachedList?.length > 0) {
      logger.debug(
        `listInferenceServices: Got ${cachedList.length} InferenceServices from informer cache`,
      );
      return { items: cachedList, complete: true };
    }
  }

  logger.debug(
    'listInferenceServices: Informer cache empty, falling back to API',
  );
  try {
    const response = await client.listNamespacedCustomObject(
      INFERENCE_SERVICE_GROUP,
      INFERENCE_SERVICE_VERSION,
      '',
      INFERENCE_SERVICE_PLURAL,
    );

    const items = (response.body as any).items as InferenceService[];
    if (!Array.isArray(items)) {
      throw new Error('InferenceService list must contain an items array');
    }
    logger.debug(
      `listInferenceServices: Got ${
        items?.length || 0
      } InferenceServices from API`,
    );
    return { items, complete: true };
  } catch (error) {
    logger.error(
      'listInferenceServices: Error listing from API',
      error as Error,
    );
    return { items: [], complete: false };
  }
}

// Falls back to direct API — LLMInferenceService informer cache is not stored on config
async function listLLMInferenceServices(
  client: k8s.CustomObjectsApi,
  logger: LoggerService,
  informer?: k8s.Informer<InferenceService> & k8s.ObjectCache<InferenceService>,
): Promise<ListResult> {
  if (informer) {
    const cachedList = informer.list() as InferenceService[];
    if (cachedList?.length > 0) {
      logger.debug(
        `listLLMInferenceServices: Got ${cachedList.length} LLMInferenceServices from informer cache`,
      );
      return { items: cachedList, complete: true };
    }
  }

  logger.debug(
    'listLLMInferenceServices: Informer cache empty, falling back to API',
  );
  try {
    const response = await client.listNamespacedCustomObject(
      LLM_INFERENCE_SERVICE_GROUP,
      LLM_INFERENCE_SERVICE_VERSION,
      '',
      LLM_INFERENCE_SERVICE_PLURAL,
    );

    const items = (response.body as any).items as InferenceService[];
    if (!Array.isArray(items)) {
      throw new Error('LLMInferenceService list must contain an items array');
    }
    logger.debug(
      `listLLMInferenceServices: Got ${
        items?.length || 0
      } LLMInferenceServices from API`,
    );
    return { items, complete: true };
  } catch (error: any) {
    const statusCode = error?.statusCode ?? error?.response?.statusCode;
    if (statusCode === 404) {
      // CRD not installed on this cluster — not an error condition
      logger.warn(
        `listLLMInferenceServices: LLMInferenceService CRD not available (${statusCode}), skipping`,
      );
    } else if (statusCode === 503) {
      logger.warn(
        `listLLMInferenceServices: LLMInferenceService API temporarily unavailable (${statusCode}); inventory is incomplete`,
      );
    } else {
      logger.error(
        'listLLMInferenceServices: Error listing from API',
        error as Error,
      );
    }
    // 404 establishes that the optional kind is absent; 503 or any other
    // failure is transient and leaves the inventory incomplete.
    return { items: [], complete: statusCode === 404 };
  }
}

function isInferenceServiceReady(
  is: InferenceService,
  logger: LoggerService,
): boolean {
  const id = `${is.metadata.namespace}/${is.metadata.name}`;

  if (!is.status) {
    logger.debug(`InferenceService ${id} has no status`);
    return false;
  }

  if (!is.status.conditions?.length) {
    logger.debug(`InferenceService ${id} has no conditions`);
    return false;
  }

  if (is.status.modelStatus?.transitionStatus !== 'UpToDate') {
    logger.debug(
      `InferenceService ${id} transitionStatus is not UpToDate: ${is.status.modelStatus?.transitionStatus}`,
    );
    return false;
  }

  for (const condition of is.status.conditions) {
    if (
      condition.type === INF_SVC_IngressReady_CONDITION ||
      condition.type === INF_SVC_PredictorReady_CONDITION ||
      condition.type === INF_SVC_Ready_CONDITION
    ) {
      if (condition.status !== 'True') {
        logger.debug(
          `InferenceService ${id} condition ${condition.type} is not True: ${condition.status}`,
        );
        return false;
      }
    }
  }

  if (!is.status.url && !is.status.address?.url) {
    logger.debug(`InferenceService ${id} has no URL`);
    return false;
  }

  return true;
}

// LLMInferenceService (v1alpha2) has no modelStatus.transitionStatus and uses a
// different condition set. Only the 'Ready' condition and a status URL are checked.
function isLLMInferenceServiceReady(
  is: InferenceService,
  logger: LoggerService,
): boolean {
  const id = `${is.metadata.namespace}/${is.metadata.name}`;

  if (!is.status) {
    logger.debug(`LLMInferenceService ${id} has no status`);
    return false;
  }

  if (!is.status.conditions?.length) {
    logger.debug(`LLMInferenceService ${id} has no conditions`);
    return false;
  }

  const readyCondition = is.status.conditions.find(
    c => c.type === LLM_INF_SVC_Ready_CONDITION,
  );
  if (!readyCondition) {
    logger.debug(`LLMInferenceService ${id} has no Ready condition`);
    return false;
  }
  if (readyCondition.status !== 'True') {
    logger.debug(
      `LLMInferenceService ${id} Ready condition is not True: ${readyCondition.status} (${readyCondition.reason})`,
    );
    return false;
  }

  if (!is.status.url && !is.status.address?.url) {
    logger.debug(`LLMInferenceService ${id} has no URL`);
    return false;
  }

  return true;
}

async function reconcileInferenceService(
  is: InferenceService,
  config: ReconcilerConfig,
  isLLM: boolean = false,
): Promise<void> {
  const namespace = is.metadata.namespace;
  const name = is.metadata.name;
  const logger = config.logger!;
  const kind = isLLM ? 'LLMInferenceService' : 'InferenceService';

  logger.debug(`Reconciling ${kind}: ${namespace}/${name}`);

  // Attempt Service URL fallback before readiness check — may return a
  // clone with a derived cluster-internal URL when the original has none.
  const enriched = await enrichWithServiceUrl(
    is,
    config.coreClient,
    logger,
    kind,
  );

  const ready = isLLM
    ? isLLMInferenceServiceReady(enriched, logger)
    : isInferenceServiceReady(enriched, logger);
  if (!ready) {
    logger.debug(
      `${kind} ${namespace}/${name} is not ready yet, will retry later`,
    );
    return;
  }

  logger.info(`Reconciling ${kind}: ${namespace}/${name}`);

  const authentication = await getAuthentication(
    config.coreClient,
    namespace,
    name,
    logger,
    kind,
  );

  logger.debug(`Calling backstage printers for ${namespace}/${name}`);
  const catalogData = await callKServeBackstagePrinters(
    config.defaultOwner || 'default-owner',
    config.defaultLifecycle || 'production',
    enriched,
    authentication,
    logger,
  );
  logger.debug(
    `Generated ${kind} catalog data with ${
      catalogData.models.length
    } models and ${catalogData.modelServer ? 1 : 0} model servers`,
  );

  const [importKey] = buildImportKeyAndURI(namespace, name);
  logger.debug(`Built importKey: ${importKey}`);

  logger.debug(
    `Processing buffer for ${namespace}/${name} with importKey: ${importKey}`,
  );

  const [modelCardKey, modelCard] = await fetchModelCardViaAnnotations(
    is,
    config,
  );

  const resourceVersion = getResourceVersion(is);

  await processModelCatalog(
    importKey,
    resourceVersion,
    modelCardKey,
    modelCard,
    catalogData,
    logger,
  );

  logger.info(`Successfully reconciled ${kind}: ${namespace}/${name}`);
}

// Use metadata.resourceVersion instead of status condition timestamps
// to detect changes. Kubernetes increments resourceVersion on ANY change
// to a resource, including metadata-only updates (e.g. annotation changes),
// whereas status condition lastTransitionTime only changes when status
// conditions transition.
function getResourceVersion(is: InferenceService): string {
  return is.metadata.resourceVersion ?? '';
}

async function fetchModelCardViaAnnotations(
  is: InferenceService,
  config: ReconcilerConfig,
): Promise<[string, string | undefined]> {
  let modelCardKey = '';
  let modelCard: string | undefined;
  if (is.metadata.annotations && (config.catalogRoute || config.catalogUrl)) {
    const catalogSource = is.metadata.annotations[CATALOG_SOURCE_ANNOTATION];
    const catalogModel = is.metadata.annotations[CATALOG_MODEL_ANNOTATION];
    if (!catalogSource || !catalogModel) {
      return [modelCardKey, modelCard];
    }
    modelCardKey = `${catalogSource}/${catalogModel}`;
    const token = config.serviceAccountToken || '';
    const catalogClient = createCatalogClient(
      config.catalogRoute,
      token,
      config.catalogUrl,
      config.logger,
    );
    try {
      modelCard = await catalogClient?.getModelCard(
        catalogSource,
        catalogModel,
      );
    } catch (error) {
      config.logger?.error(
        'fetchModelCardViaAnnotation: getModelCard error',
        error as Error,
      );
    }
  }
  return [modelCardKey, modelCard];
}

async function processModelCatalog(
  importKey: string,
  resourceVersion: string,
  modelCardKey: string,
  modelCard: string | undefined,
  catalogData: ModelCatalog,
  logger: LoggerService,
): Promise<void> {
  logger.debug(
    `processModelCatalog - key: ${importKey}, resourceVersion: ${resourceVersion}, modelCardKey: ${modelCardKey}`,
  );
  logger.debug(
    `processModelCatalog - catalogData has ${
      catalogData.models.length
    } models and ${catalogData.modelServer ? 1 : 0} model servers`,
  );

  if (importKey) {
    const existingCatalog = modelCatalog.get(importKey);

    if (!existingCatalog) {
      const mcm: ModelCatalogMetadata = {
        catalogData: catalogData,
        resourceVersion: resourceVersion,
        needToUpdate: true,
        updateCount: 0,
      };
      modelCatalog.set(importKey, mcm);
      logger.debug(
        `processModelCatalog: Created new model catalog entry for key ${importKey}`,
      );
    } else if (existingCatalog.resourceVersion !== resourceVersion) {
      existingCatalog.resourceVersion = resourceVersion;
      existingCatalog.catalogData = catalogData;
      existingCatalog.needToUpdate = true;
      existingCatalog.updateCount = 0;
      modelCatalog.set(importKey, existingCatalog);
      logger.debug(
        `processModelCatalog: Updated model catalog entry for key ${importKey} (resourceVersion changed)`,
      );
    } else {
      logger.debug(
        `processModelCatalog: Model catalog for key ${importKey} already up to date`,
      );
    }
  }

  if (modelCardKey && modelCard !== undefined) {
    const existingMcm = modelCards.get(modelCardKey);

    if (!existingMcm) {
      const mcm: ModelCardMetadata = {
        content: modelCard || '',
        resourceVersion: resourceVersion,
        needToUpdate: true,
        updateCount: 0,
      };
      modelCards.set(modelCardKey, mcm);
      logger.debug(
        `processModelCatalog: Created new model card entry for key ${modelCardKey}`,
      );
    } else if (existingMcm.resourceVersion !== resourceVersion) {
      existingMcm.resourceVersion = resourceVersion;
      existingMcm.content = modelCard || existingMcm.content;
      existingMcm.needToUpdate = true;
      existingMcm.updateCount = 0;
      modelCards.set(modelCardKey, existingMcm);
      logger.debug(
        `processModelCatalog: Updated model card entry for key ${modelCardKey} (resourceVersion changed)`,
      );
    } else {
      logger.debug(
        `processModelCatalog: Model card for key ${modelCardKey} already up to date`,
      );
    }
  }
}

// Called on delete events and during background polling to sync the current state.
// Unlike the client-go informer, there is no re-list / re-sync with
// the JavaScript/TypeScript informer.
function innerStart(
  client: k8s.CustomObjectsApi,
  config: ReconcilerConfig,
  llmInformer?: k8s.Informer<InferenceService> &
    k8s.ObjectCache<InferenceService>,
): Promise<void> {
  const active = activeReconciliations.get(config);
  if (active) return active;
  const reconciliation = reconcileInventory(client, config, llmInformer)
    .catch(error => {
      inventoryComplete = false;
      throw error;
    })
    .finally(() => activeReconciliations.delete(config));
  activeReconciliations.set(config, reconciliation);
  return reconciliation;
}

async function reconcileInventory(
  client: k8s.CustomObjectsApi,
  config: ReconcilerConfig,
  llmInformer?: k8s.Informer<InferenceService> &
    k8s.ObjectCache<InferenceService>,
): Promise<void> {
  const logger = config.logger!;
  logger.debug('innerStart: Beginning reconciliation sync');

  await setupCatalogRoute(config);

  const keys = new Set<string>();
  const activeModelCardKeys = new Set<string>();
  // Ready services with no catalog entry yet (for example, while initial
  // informer add events are still being reconciled).
  const missing: Array<{ is: InferenceService; isLLM: boolean }> = [];
  let complete = true;

  logger.debug('innerStart: Listing all KServe InferenceServices');

  try {
    const { items: inferenceServices, complete: isListComplete } =
      await listInferenceServices(client, logger, config.informer);
    complete = complete && isListComplete;
    logger.debug(
      `innerStart: Found ${inferenceServices.length} KServe InferenceServices`,
    );

    for (const is of inferenceServices) {
      const [importKey] = buildImportKeyAndURI(
        is.metadata.namespace,
        is.metadata.name,
      );
      // Apply Service URL fallback before readiness check
      const enriched = await enrichWithServiceUrl(
        is,
        config.coreClient,
        logger,
        'InferenceService',
      );
      if (isInferenceServiceReady(enriched, logger)) {
        logger.debug(
          `innerStart: Adding importKey ${importKey} for ready KServe InferenceService ${is.metadata.namespace}/${is.metadata.name}`,
        );
        keys.add(importKey);
        if (!modelCatalog.has(importKey)) {
          missing.push({ is, isLLM: false });
        }
        // Track model card keys for ready ISes with catalog annotations
        if (is.metadata.annotations) {
          const catalogSource =
            is.metadata.annotations[CATALOG_SOURCE_ANNOTATION];
          const catalogModel =
            is.metadata.annotations[CATALOG_MODEL_ANNOTATION];
          if (catalogSource && catalogModel) {
            activeModelCardKeys.add(`${catalogSource}/${catalogModel}`);
          }
        }
      } else {
        logger.debug(
          `innerStart: Skipping importKey ${importKey} for non-ready KServe InferenceService ${is.metadata.namespace}/${is.metadata.name}`,
        );
      }
    }
  } catch (error) {
    complete = false;
    logger.error(
      'innerStart: Error listing KServe InferenceServices',
      error as Error,
    );
  }

  logger.debug('innerStart: Listing all KServe LLMInferenceServices');

  try {
    const { items: llmInferenceServices, complete: llmListComplete } =
      await listLLMInferenceServices(client, logger, llmInformer);
    complete = complete && llmListComplete;
    logger.debug(
      `innerStart: Found ${llmInferenceServices.length} KServe LLMInferenceServices`,
    );

    for (const is of llmInferenceServices) {
      const [importKey] = buildImportKeyAndURI(
        is.metadata.namespace,
        is.metadata.name,
      );
      // Apply Service URL fallback before readiness check
      const enriched = await enrichWithServiceUrl(
        is,
        config.coreClient,
        logger,
        'LLMInferenceService',
      );
      if (isLLMInferenceServiceReady(enriched, logger)) {
        logger.debug(
          `innerStart: Adding importKey ${importKey} for ready KServe LLMInferenceService ${is.metadata.namespace}/${is.metadata.name}`,
        );
        keys.add(importKey);
        if (!modelCatalog.has(importKey)) {
          missing.push({ is, isLLM: true });
        }
      } else {
        logger.debug(
          `innerStart: Skipping importKey ${importKey} for non-ready KServe LLMInferenceService ${is.metadata.namespace}/${is.metadata.name}`,
        );
      }
    }
  } catch (error) {
    complete = false;
    logger.error(
      'innerStart: Error listing KServe LLMInferenceServices',
      error as Error,
    );
  }

  if (complete) {
    for (const { is, isLLM } of missing) {
      try {
        await reconcileInferenceService(is, config, isLLM);
      } catch (error) {
        complete = false;
        logger.error(
          `innerStart: Error reconciling ${is.metadata.namespace}/${is.metadata.name}`,
          error as Error,
        );
      }
    }
  }

  if (!complete) {
    // A failed or partial collection is not an authoritative inventory:
    // keep existing entries and report /list as unavailable (503).
    inventoryComplete = false;
    logger.warn(
      'innerStart: KServe inventory is incomplete; keeping existing entries and reporting /list as unavailable until a complete pass succeeds',
    );
    return;
  }

  // Clean up stale entries from modelCatalog
  const keysToDelete: string[] = [];
  for (const catalogKey of modelCatalog.keys()) {
    if (!keys.has(catalogKey)) {
      logger.debug(
        `innerStart: Model catalog key ${catalogKey} no longer exists in current keys, marking for deletion`,
      );
      keysToDelete.push(catalogKey);
    }
  }

  for (const keyToDelete of keysToDelete) {
    modelCatalog.delete(keyToDelete);
    logger.debug(
      `innerStart: Deleted stale model catalog entry: ${keyToDelete}`,
    );
  }

  if (keysToDelete.length > 0) {
    logger.info(
      `innerStart: Cleaned up ${keysToDelete.length} stale model catalog entries`,
    );
  }

  // Clean up stale entries from modelCards
  const modelCardKeysToDelete: string[] = [];
  for (const mcKey of modelCards.keys()) {
    if (!activeModelCardKeys.has(mcKey)) {
      logger.debug(
        `innerStart: Model card key ${mcKey} no longer exists in current keys, marking for deletion`,
      );
      modelCardKeysToDelete.push(mcKey);
    }
  }

  for (const keyToDelete of modelCardKeysToDelete) {
    modelCards.delete(keyToDelete);
    logger.debug(`innerStart: Deleted stale model card entry: ${keyToDelete}`);
  }

  if (modelCardKeysToDelete.length > 0) {
    logger.info(
      `innerStart: Cleaned up ${modelCardKeysToDelete.length} stale model card entries`,
    );
  }

  inventoryComplete = true;
  logger.debug('innerStart: Reconciliation sync complete');
}

export function getDiscoveryUris(): DiscoveryResponse {
  const uris: string[] = [];

  for (const [uri, metadata] of modelCatalog.entries()) {
    if (metadata.catalogData) {
      uris.push(uri);
    }
  }

  return { uris };
}

export function getModelCatalog(id: string): ModelCatalog | undefined {
  return modelCatalog.get(id)?.catalogData;
}

export function getModelCard(id: string): string | undefined {
  return modelCards.get(id)?.content;
}

/** @internal Clears module-level maps so tests run in isolation. */
export function _resetForTesting(): void {
  modelCatalog.clear();
  modelCards.clear();
  inventoryComplete = false;
}

function buildKubeConfig(
  config: ReconcilerConfig,
  logger: LoggerService,
): k8s.KubeConfig {
  const kc = new k8s.KubeConfig();
  const clusterName = config.clusterName || 'target-cluster';

  if (config.url && config.serviceAccountToken) {
    if (config.skipTLSVerify) {
      logger.warn(
        `skipTLSVerify is enabled for cluster '${clusterName}' — TLS certificate validation is disabled, exposing the service account token to MITM interception`,
      );
    }
    logger.info(
      `Building KubeConfig from app-config fields for cluster '${clusterName}' at ${config.url}`,
    );
    kc.loadFromOptions({
      clusters: [
        {
          name: clusterName,
          server: config.url,
          skipTLSVerify: config.skipTLSVerify ?? false,
          caData: config.caData,
        },
      ],
      users: [
        {
          name: 'backstage-sa',
          token: config.serviceAccountToken,
        },
      ],
      contexts: [
        {
          name: clusterName,
          cluster: clusterName,
          user: 'backstage-sa',
        },
      ],
      currentContext: clusterName,
    });
  } else {
    if (config.url || config.serviceAccountToken) {
      logger.warn(
        'Partial K8s config: both url and serviceAccountToken are required for config-based auth; falling back to loadFromDefault()',
      );
    }
    logger.info(
      'No config-based K8s credentials; using loadFromDefault() (KUBECONFIG env, ~/.kube/config, or oc login)',
    );
    kc.loadFromDefault();

    let k8sToken: string | undefined = '';
    const currentUser = kc.getCurrentUser();
    if (currentUser !== null) {
      k8sToken = currentUser.token;
    } else {
      const users = kc.getUsers();
      for (const user of users) {
        if (user.token !== null) {
          k8sToken = user.token;
          break;
        }
      }
    }
    if (process.env.K8S_TOKEN) {
      k8sToken = process.env.K8S_TOKEN;
    }
    config.serviceAccountToken = k8sToken;
  }

  return kc;
}

function registerInformerHandlers(
  informer: k8s.Informer<InferenceService> & k8s.ObjectCache<InferenceService>,
  client: k8s.CustomObjectsApi,
  config: ReconcilerConfig,
  isLLM: boolean = false,
  llmInformer?: k8s.Informer<InferenceService> &
    k8s.ObjectCache<InferenceService>,
): void {
  const logger = config.logger!;
  const kind = isLLM ? 'LLMInferenceService' : 'InferenceService';

  informer.on('add', async (obj: InferenceService) => {
    logger.debug(
      `${kind} Added: ${obj.metadata.name} in namespace ${obj.metadata.namespace}`,
    );
    try {
      await reconcileInferenceService(obj, config, isLLM);
    } catch (error) {
      logger.error(
        `Error reconciling ${kind} ${obj.metadata.namespace}/${obj.metadata.name}`,
        error as Error,
      );
    }
  });

  informer.on('update', async (obj: InferenceService) => {
    logger.debug(
      `${kind} Updated: ${obj.metadata.name} in namespace ${obj.metadata.namespace}`,
    );
    try {
      await reconcileInferenceService(obj, config, isLLM);
    } catch (error) {
      logger.error(
        `Error reconciling ${kind} ${obj.metadata.namespace}/${obj.metadata.name}`,
        error as Error,
      );
    }
  });

  informer.on('delete', async (obj: InferenceService) => {
    logger.debug(
      `${kind} Deleted: ${obj.metadata.name} in namespace ${obj.metadata.namespace}`,
    );
    try {
      logger.debug(
        `Initiating delete processing for ${kind} ${obj.metadata.namespace}/${obj.metadata.name}`,
      );
      await innerStart(client, config, llmInformer);
      logger.debug(
        `Delete processing completed for ${kind} ${obj.metadata.namespace}/${obj.metadata.name}`,
      );
    } catch (error) {
      logger.error(
        `Error during delete processing for ${kind} ${obj.metadata.namespace}/${obj.metadata.name}`,
        error as Error,
      );
    }
  });

  informer.on('error', (err: any) => {
    logger.error(`${kind} Informer error`, err as Error);
    setTimeout(() => {
      informer.start();
    }, 5000);
  });
}

function startBackgroundPolling(
  client: k8s.CustomObjectsApi,
  config: ReconcilerConfig,
  logger: LoggerService,
  llmInformer?: k8s.Informer<InferenceService> &
    k8s.ObjectCache<InferenceService>,
): void {
  const pollingInterval = parseInt(
    process.env.POLLING_INTERVAL || '600000',
    10,
  );

  if (pollingInterval > 0) {
    logger.info(
      `Starting background polling every ${pollingInterval / 1000} seconds`,
    );
    (config.informer as any).__pollingTimer = setInterval(async () => {
      try {
        logger.debug('Background polling: Calling innerStart');
        await innerStart(client, config, llmInformer);
      } catch (error) {
        logger.error(
          'Background polling: Error during innerStart',
          error as Error,
        );
      }
    }, pollingInterval);
  }
}

export const setupInformer = async (
  config: ReconcilerConfig,
  logger: LoggerService,
) => {
  config.logger = logger;

  config.defaultLifecycle =
    config.defaultLifecycle || process.env.LIFECYCLE || 'production';
  config.defaultOwner =
    config.defaultOwner || process.env.OWNER || 'default-owner';

  const kc = buildKubeConfig(config, logger);

  const client = kc.makeApiClient(k8s.CustomObjectsApi);
  const coreClient = kc.makeApiClient(k8s.CoreV1Api);

  config.routeClient = client;
  config.coreClient = coreClient;

  logger.info('Reconciler configuration:', {
    defaultLifecycle: config.defaultLifecycle,
    defaultOwner: config.defaultOwner,
  });

  try {
    await setupCatalogRoute(config);
    logger.info(
      `Catalog route discovered: ${config.catalogRoute ? 'yes' : 'no'}`,
    );
  } catch (error) {
    logger.error('Error setting up catalog route', error as Error);
  }

  // Informer for InferenceService (serving.kserve.io/v1beta1)
  const listFn: k8s.ListPromise<InferenceService> = () =>
    client.listClusterCustomObject(
      INFERENCE_SERVICE_GROUP,
      INFERENCE_SERVICE_VERSION,
      INFERENCE_SERVICE_PLURAL,
    ) as any;

  config.informer = k8s.makeInformer(
    kc,
    `/apis/${INFERENCE_SERVICE_GROUP}/${INFERENCE_SERVICE_VERSION}/${INFERENCE_SERVICE_PLURAL}`,
    listFn,
  );

  // Informer for LLMInferenceService (serving.kserve.io/v1alpha2)
  const llmListFn: k8s.ListPromise<InferenceService> = () =>
    client.listClusterCustomObject(
      LLM_INFERENCE_SERVICE_GROUP,
      LLM_INFERENCE_SERVICE_VERSION,
      LLM_INFERENCE_SERVICE_PLURAL,
    ) as any;

  const llmInformer = k8s.makeInformer(
    kc,
    `/apis/${LLM_INFERENCE_SERVICE_GROUP}/${LLM_INFERENCE_SERVICE_VERSION}/${LLM_INFERENCE_SERVICE_PLURAL}`,
    llmListFn,
  );

  registerInformerHandlers(config.informer, client, config, false, llmInformer);
  registerInformerHandlers(llmInformer, client, config, true, llmInformer);

  // Construct both informers before either starts, so delete callbacks can
  // reconcile against both caches. Start independently for optional CRDs.
  logger.info('Starting informer for InferenceServices...');
  try {
    await config.informer.start();
    logger.info('Informer started.');
  } catch (error) {
    logger.error(
      'Failed to start InferenceService informer — v1beta1 resources will not be discovered',
      error as Error,
    );
  }

  logger.info('Starting informer for LLMInferenceServices...');
  try {
    await llmInformer.start();
    logger.info('LLM Informer started.');
  } catch (error) {
    logger.error(
      'Failed to start LLMInferenceService informer — v1alpha2 resources will not be discovered',
      error as Error,
    );
  }

  // Initial complete enumeration: /list answers 503 until this (or a later
  // background pass) observes every supported kind successfully.
  try {
    await innerStart(client, config, llmInformer);
  } catch (error) {
    inventoryComplete = false;
    logger.error('Initial KServe enumeration failed', error as Error);
  }

  // Background polling supplements both informers since there is no
  // re-list / re-sync in the TypeScript informer.
  startBackgroundPolling(client, config, logger, llmInformer);

  return config.informer;
};
