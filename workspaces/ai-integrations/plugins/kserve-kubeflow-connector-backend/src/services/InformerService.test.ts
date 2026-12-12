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

import { mockServices } from '@backstage/backend-test-utils';
import type { ReconcilerConfig, InferenceService } from './types';

/* eslint-disable no-var */
var mockLoadFromDefault: jest.Mock;
var mockLoadFromOptions: jest.Mock;
var mockGetCurrentUser: jest.Mock;
var mockGetUsers: jest.Mock;
var mockMakeApiClient: jest.Mock;
var mockInformerOn: jest.Mock;
var mockInformerStart: jest.Mock;
var mockInformerList: jest.Mock;
/* eslint-enable no-var */

jest.mock('@kubernetes/client-node', () => {
  const _loadFromDefault = jest.fn();
  const _loadFromOptions = jest.fn();
  const _getCurrentUser = jest.fn().mockReturnValue({ token: 'test-token' });
  const _getUsers = jest.fn().mockReturnValue([]);
  const _makeApiClient = jest.fn().mockReturnValue({
    listNamespacedCustomObject: jest
      .fn()
      .mockResolvedValue({ body: { items: [] } }),
    listClusterCustomObject: jest
      .fn()
      .mockResolvedValue({ body: { items: [] } }),
    listNamespacedServiceAccount: jest
      .fn()
      .mockResolvedValue({ body: { items: [] } }),
    listNamespacedService: jest.fn().mockResolvedValue({ body: { items: [] } }),
  });
  const _informerOn = jest.fn();
  const _informerStart = jest.fn().mockResolvedValue(undefined);
  const _informerList = jest.fn().mockReturnValue([]);

  mockLoadFromDefault = _loadFromDefault;
  mockLoadFromOptions = _loadFromOptions;
  mockGetCurrentUser = _getCurrentUser;
  mockGetUsers = _getUsers;
  mockMakeApiClient = _makeApiClient;
  mockInformerOn = _informerOn;
  mockInformerStart = _informerStart;
  mockInformerList = _informerList;

  return {
    KubeConfig: jest.fn().mockImplementation(() => ({
      loadFromDefault: _loadFromDefault,
      loadFromOptions: _loadFromOptions,
      makeApiClient: _makeApiClient,
      getCurrentUser: _getCurrentUser,
      getUsers: _getUsers,
    })),
    makeInformer: jest.fn().mockReturnValue({
      on: _informerOn,
      start: _informerStart,
      list: _informerList,
    }),
    CustomObjectsApi: jest.fn(),
    CoreV1Api: jest.fn(),
  };
});

jest.mock('./Catalog', () => ({
  setupCatalogRoute: jest.fn().mockResolvedValue(undefined),
  createCatalogClient: jest.fn().mockReturnValue(undefined),
  CATALOG_MODEL_ANNOTATION: 'rhdh.io/catalog-model',
  CATALOG_SOURCE_ANNOTATION: 'rhdh.io/catalog-source',
}));

jest.mock('./KServe', () => ({
  callBackstagePrinters: jest.fn().mockResolvedValue({
    models: [{ name: 'test-model' }],
    modelServer: { name: 'test-server' },
  }),
}));

import * as KServeMock from './KServe';
import * as CatalogMock from './Catalog';

import {
  setupInformer,
  getDiscoveryUris,
  getModelCatalog,
  getModelCard,
  _resetForTesting,
  isInventoryComplete,
} from './InformerService';

describe('InformerService', () => {
  const logger = mockServices.logger.mock();

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    _resetForTesting();
    mockInformerList.mockReturnValue([]);
    mockGetCurrentUser.mockReturnValue({ token: 'test-token' });
    mockGetUsers.mockReturnValue([]);
    mockMakeApiClient.mockReturnValue({
      listNamespacedCustomObject: jest
        .fn()
        .mockResolvedValue({ body: { items: [] } }),
      listClusterCustomObject: jest
        .fn()
        .mockResolvedValue({ body: { items: [] } }),
      listNamespacedServiceAccount: jest
        .fn()
        .mockResolvedValue({ body: { items: [] } }),
      listNamespacedService: jest
        .fn()
        .mockResolvedValue({ body: { items: [] } }),
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('getDiscoveryUris', () => {
    it('should return empty uris when no models are registered', () => {
      const result = getDiscoveryUris();
      expect(result).toEqual({ uris: [] });
    });
  });

  describe('getModelCatalog', () => {
    it('should return undefined for unknown key', () => {
      expect(getModelCatalog('nonexistent/key')).toBeUndefined();
    });
  });

  describe('getModelCard', () => {
    it('should return undefined for unknown key', () => {
      expect(getModelCard('nonexistent/key')).toBeUndefined();
    });
  });

  describe('setupInformer', () => {
    it('uses both populated informer caches during a non-LLM deletion', async () => {
      await setupInformer({}, logger);
      expect(isInventoryComplete()).toBe(true);
      mockInformerList.mockReturnValue([
        { metadata: { name: 'not-ready', namespace: 'models' }, status: {} },
      ]);
      const client = mockMakeApiClient.mock.results[0].value;
      client.listNamespacedCustomObject.mockClear();
      client.listNamespacedCustomObject.mockRejectedValue(
        new Error('unavailable'),
      );
      const deleteHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'delete',
      )?.[1];

      await deleteHandler({
        metadata: { name: 'deleted', namespace: 'models' },
      });

      expect(client.listNamespacedCustomObject).not.toHaveBeenCalled();
      expect(isInventoryComplete()).toBe(true);
    });

    it('should use loadFromOptions when url and serviceAccountToken are provided', async () => {
      const config: ReconcilerConfig = {
        url: 'https://k8s.example.com',
        serviceAccountToken: 'sa-token-123',
        clusterName: 'test-cluster',
      };

      await setupInformer(config, logger);

      expect(mockLoadFromOptions).toHaveBeenCalledWith(
        expect.objectContaining({
          clusters: [
            expect.objectContaining({
              name: 'test-cluster',
              server: 'https://k8s.example.com',
              skipTLSVerify: false,
            }),
          ],
          users: [
            expect.objectContaining({
              name: 'backstage-sa',
              token: 'sa-token-123',
            }),
          ],
          currentContext: 'test-cluster',
        }),
      );
      expect(mockLoadFromDefault).not.toHaveBeenCalled();
    });

    it('should use loadFromDefault when no url or token is provided', async () => {
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      expect(mockLoadFromDefault).toHaveBeenCalled();
      expect(mockLoadFromOptions).not.toHaveBeenCalled();
    });

    it('should warn and fall back to loadFromDefault with partial config', async () => {
      const config: ReconcilerConfig = {
        url: 'https://k8s.example.com',
      };

      await setupInformer(config, logger);

      expect(mockLoadFromDefault).toHaveBeenCalled();
      expect(mockLoadFromOptions).not.toHaveBeenCalled();
    });

    it('should use default cluster name when not specified', async () => {
      const config: ReconcilerConfig = {
        url: 'https://k8s.example.com',
        serviceAccountToken: 'sa-token-123',
      };

      await setupInformer(config, logger);

      expect(mockLoadFromOptions).toHaveBeenCalledWith(
        expect.objectContaining({
          clusters: [
            expect.objectContaining({
              name: 'target-cluster',
            }),
          ],
          currentContext: 'target-cluster',
        }),
      );
    });

    it('should register add, update, delete, and error handlers on both informers', async () => {
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      // Both InferenceService and LLMInferenceService informers register 4 handlers each
      const registeredEvents = mockInformerOn.mock.calls.map(
        (call: any[]) => call[0],
      );
      expect(registeredEvents).toContain('add');
      expect(registeredEvents).toContain('update');
      expect(registeredEvents).toContain('delete');
      expect(registeredEvents).toContain('error');
      // 4 handlers per informer × 2 informers
      expect(mockInformerOn.mock.calls.length).toBe(8);
    });

    it('should start both informers', async () => {
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      // Called once for InferenceService informer and once for LLMInferenceService informer
      expect(mockInformerStart).toHaveBeenCalledTimes(2);
    });

    it('should set config.logger', async () => {
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      expect(config.logger).toBe(logger);
    });

    it('should set default lifecycle and owner from env or defaults', async () => {
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      expect(config.defaultLifecycle).toBe('production');
      expect(config.defaultOwner).toBe('default-owner');
    });

    it('should preserve explicitly set lifecycle and owner', async () => {
      const config: ReconcilerConfig = {
        defaultLifecycle: 'staging',
        defaultOwner: 'team-alpha',
      };

      await setupInformer(config, logger);

      expect(config.defaultLifecycle).toBe('staging');
      expect(config.defaultOwner).toBe('team-alpha');
    });

    it('should pass caData and skipTLSVerify to loadFromOptions', async () => {
      const config: ReconcilerConfig = {
        url: 'https://k8s.example.com',
        serviceAccountToken: 'sa-token',
        skipTLSVerify: true,
        caData: 'base64-ca-data',
      };

      await setupInformer(config, logger);

      expect(mockLoadFromOptions).toHaveBeenCalledWith(
        expect.objectContaining({
          clusters: [
            expect.objectContaining({
              skipTLSVerify: true,
              caData: 'base64-ca-data',
            }),
          ],
        }),
      );
    });

    it('should use K8S_TOKEN env var when available in loadFromDefault path', async () => {
      process.env.K8S_TOKEN = 'env-token-override';
      try {
        const config: ReconcilerConfig = {};

        await setupInformer(config, logger);

        expect(config.serviceAccountToken).toBe('env-token-override');
      } finally {
        delete process.env.K8S_TOKEN;
      }
    });

    it('should use token from getCurrentUser in loadFromDefault path', async () => {
      mockGetCurrentUser.mockReturnValue({ token: 'kubeconfig-token' });
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      expect(config.serviceAccountToken).toBe('kubeconfig-token');
    });

    it('should fall back to first user token when getCurrentUser returns null', async () => {
      mockGetCurrentUser.mockReturnValue(null);
      mockGetUsers.mockReturnValue([
        { token: null },
        { token: 'fallback-user-token' },
      ]);
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      expect(config.serviceAccountToken).toBe('fallback-user-token');
    });

    it('should set routeClient and coreClient on config', async () => {
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      expect(config.routeClient).toBeDefined();
      expect(config.coreClient).toBeDefined();
    });

    it('should return the informer', async () => {
      const config: ReconcilerConfig = {};

      const result = await setupInformer(config, logger);

      expect(result).toBeDefined();
      expect(result.on).toBeDefined();
      expect(result.start).toBeDefined();
    });

    it('should detect annotation-only changes via resourceVersion', async () => {
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      // Get the 'add' and 'update' handlers registered on the informer
      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];
      const updateHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'update',
      )?.[1];
      expect(addHandler).toBeDefined();
      expect(updateHandler).toBeDefined();

      // A ready InferenceService with resourceVersion '1000' and owner annotation
      const baseIS: InferenceService = {
        apiVersion: 'serving.kserve.io/v1beta1',
        kind: 'InferenceService',
        metadata: {
          name: 'rv-test-model',
          namespace: 'rv-test-ns',
          resourceVersion: '1000',
          annotations: {
            'rhdh.io/owner': 'team-alpha',
          },
        },
        spec: {
          predictor: {
            model: {
              modelFormat: { name: 'vllm' },
            },
          },
        },
        status: {
          conditions: [
            {
              type: 'Ready',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
            {
              type: 'IngressReady',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
            {
              type: 'PredictorReady',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
          ],
          modelStatus: { transitionStatus: 'UpToDate' },
          url: 'https://rv-test-model.rv-test-ns.example.com',
        },
      };

      // First reconciliation — creates the catalog entry
      await addHandler(baseIS);

      const importKey = 'rv-test-ns/rv-test-model';
      const catalogV1 = getModelCatalog(importKey);
      expect(catalogV1).toBeDefined();

      // Updated IS: only resourceVersion changed (simulating any Kubernetes update)
      const updatedIS: InferenceService = {
        ...baseIS,
        metadata: {
          ...baseIS.metadata,
          resourceVersion: '1001',
          annotations: {
            'rhdh.io/owner': 'team-beta',
          },
        },
      };

      // Second reconciliation — should detect change via resourceVersion and call printers again
      await updateHandler(updatedIS);

      const catalogV2 = getModelCatalog(importKey);
      expect(catalogV2).toBeDefined();
      // callBackstagePrinters called twice proves the resourceVersion change was detected
      expect(
        (KServeMock.callBackstagePrinters as jest.Mock).mock.calls.length,
      ).toBe(2);
    });

    it('should clean up catalog entries for stopped InferenceServices', async () => {
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];
      const deleteHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'delete',
      )?.[1];
      expect(addHandler).toBeDefined();
      expect(deleteHandler).toBeDefined();

      // A ready InferenceService
      const readyIS: InferenceService = {
        apiVersion: 'serving.kserve.io/v1beta1',
        kind: 'InferenceService',
        metadata: {
          name: 'model-1',
          namespace: 'test-ns',
          resourceVersion: '100',
        },
        spec: {
          predictor: {
            model: {
              modelFormat: { name: 'vllm' },
            },
          },
        },
        status: {
          conditions: [
            {
              type: 'Ready',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
            {
              type: 'IngressReady',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
            {
              type: 'PredictorReady',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
          ],
          modelStatus: { transitionStatus: 'UpToDate' },
          url: 'https://model-1.test-ns.example.com',
        },
      };

      // Add the ready IS to create a catalog entry
      await addHandler(readyIS);
      expect(getModelCatalog('test-ns/model-1')).toBeDefined();

      // Create a stopped version of the same IS (Ready=False, no URL)
      const stoppedIS: InferenceService = {
        ...readyIS,
        metadata: {
          ...readyIS.metadata,
          resourceVersion: '200',
          annotations: {
            'serving.kserve.io/stop': 'true',
          },
        },
        status: {
          conditions: [
            {
              type: 'Ready',
              status: 'False',
              lastTransitionTime: '2024-01-01T01:00:00Z',
              reason: 'Stopped',
            },
            {
              type: 'IngressReady',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
            {
              type: 'PredictorReady',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
          ],
          modelStatus: { transitionStatus: 'UpToDate' },
        },
      };

      // Mock the informer list to return only the stopped IS
      mockInformerList.mockReturnValue([stoppedIS]);

      // Trigger delete handler which calls innerStart for cleanup
      await deleteHandler(stoppedIS);

      // The catalog entry should be deleted since the IS is no longer ready
      expect(getModelCatalog('test-ns/model-1')).toBeUndefined();
    });

    it('should preserve ready IS entries while cleaning up stopped ones', async () => {
      const config: ReconcilerConfig = {};

      await setupInformer(config, logger);

      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];
      const deleteHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'delete',
      )?.[1];
      expect(addHandler).toBeDefined();
      expect(deleteHandler).toBeDefined();

      const makeReadyIS = (name: string, rv: string): InferenceService => ({
        apiVersion: 'serving.kserve.io/v1beta1',
        kind: 'InferenceService',
        metadata: {
          name,
          namespace: 'test-ns',
          resourceVersion: rv,
        },
        spec: {
          predictor: {
            model: {
              modelFormat: { name: 'vllm' },
            },
          },
        },
        status: {
          conditions: [
            {
              type: 'Ready',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
            {
              type: 'IngressReady',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
            {
              type: 'PredictorReady',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
          ],
          modelStatus: { transitionStatus: 'UpToDate' },
          url: `https://${name}.test-ns.example.com`,
        },
      });

      const readyIS1 = makeReadyIS('model-1', '100');
      const readyIS2 = makeReadyIS('model-2', '101');

      // Add both ready ISs to create catalog entries
      await addHandler(readyIS1);
      await addHandler(readyIS2);
      expect(getModelCatalog('test-ns/model-1')).toBeDefined();
      expect(getModelCatalog('test-ns/model-2')).toBeDefined();

      // Create a stopped version of model-2
      const stoppedIS2: InferenceService = {
        ...readyIS2,
        metadata: {
          ...readyIS2.metadata,
          resourceVersion: '200',
        },
        status: {
          conditions: [
            {
              type: 'Ready',
              status: 'False',
              lastTransitionTime: '2024-01-01T01:00:00Z',
            },
            {
              type: 'IngressReady',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
            {
              type: 'PredictorReady',
              status: 'True',
              lastTransitionTime: '2024-01-01T00:00:00Z',
            },
          ],
          modelStatus: { transitionStatus: 'UpToDate' },
        },
      };

      // Mock informer list: model-1 still ready, model-2 stopped
      mockInformerList.mockReturnValue([readyIS1, stoppedIS2]);

      // Trigger delete handler for cleanup
      await deleteHandler(stoppedIS2);

      // model-1 entry should be preserved
      expect(getModelCatalog('test-ns/model-1')).toBeDefined();
      // model-2 entry should be deleted
      expect(getModelCatalog('test-ns/model-2')).toBeUndefined();
    });
  });

  describe('LLMInferenceService informer handlers', () => {
    function makeLLMInferenceService(ready: boolean) {
      return {
        apiVersion: 'serving.kserve.io/v1alpha2',
        kind: 'LLMInferenceService',
        metadata: { name: 'tiny-llama', namespace: 'deploy-models' },
        spec: { model: { name: 'tiny-llama', uri: 's3://bucket/model' } },
        status: ready
          ? {
              conditions: [{ type: 'Ready', status: 'True' }],
              url: 'https://llm.example.com',
            }
          : {
              conditions: [
                { type: 'Ready', status: 'False', reason: 'Pending' },
              ],
            },
      };
    }

    // LLM informer is the second makeInformer call — its handlers occupy calls 4–7
    function getLLMHandler(event: string) {
      const calls = mockInformerOn.mock.calls as any[][];
      return calls.filter(c => c[0] === event)[1]?.[1];
    }

    it('add handler: does not reconcile when LLMInferenceService is not ready', async () => {
      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const handler = getLLMHandler('add');
      expect(handler).toBeDefined();
      await handler(makeLLMInferenceService(false));

      expect(logger.info).not.toHaveBeenCalledWith(
        expect.stringContaining('Successfully reconciled LLMInferenceService'),
      );
    });

    it('add handler: reconciles when LLMInferenceService is ready', async () => {
      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const handler = getLLMHandler('add');
      expect(handler).toBeDefined();
      await handler(makeLLMInferenceService(true));

      expect(logger.info).toHaveBeenCalledWith(
        'Successfully reconciled LLMInferenceService: deploy-models/tiny-llama',
      );
    });

    it('update handler: reconciles when LLMInferenceService is ready', async () => {
      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const handler = getLLMHandler('update');
      expect(handler).toBeDefined();
      await handler(makeLLMInferenceService(true));

      expect(logger.info).toHaveBeenCalledWith(
        'Successfully reconciled LLMInferenceService: deploy-models/tiny-llama',
      );
    });

    it('error handler: logs error and restarts LLM informer', async () => {
      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const handler = getLLMHandler('error');
      expect(handler).toBeDefined();
      handler(new Error('connection refused'));

      expect(logger.error).toHaveBeenCalledWith(
        'LLMInferenceService Informer error',
        expect.any(Error),
      );
      jest.advanceTimersByTime(6000);
      // 2 starts from setup + 1 restart triggered by error handler
      expect(mockInformerStart).toHaveBeenCalledTimes(3);
    });
  });

  describe('isLLMInferenceServiceReady (via LLM add handler)', () => {
    async function getLLMAddHandler() {
      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);
      const calls = mockInformerOn.mock.calls as any[][];
      return calls.filter(c => c[0] === 'add')[1]?.[1];
    }

    it('does not reconcile when status is missing', async () => {
      const handler = await getLLMAddHandler();
      await handler({
        apiVersion: 'serving.kserve.io/v1alpha2',
        kind: 'LLMInferenceService',
        metadata: { name: 'test', namespace: 'ns' },
        spec: {},
      });
      expect(logger.info).not.toHaveBeenCalledWith(
        expect.stringContaining('Successfully reconciled'),
      );
    });

    it('does not reconcile when Ready condition is absent', async () => {
      const handler = await getLLMAddHandler();
      await handler({
        apiVersion: 'serving.kserve.io/v1alpha2',
        kind: 'LLMInferenceService',
        metadata: { name: 'test', namespace: 'ns' },
        spec: {},
        status: { conditions: [{ type: 'SomeOther', status: 'True' }] },
      });
      expect(logger.info).not.toHaveBeenCalledWith(
        expect.stringContaining('Successfully reconciled'),
      );
    });

    it('does not reconcile when Ready=True but no URL', async () => {
      const handler = await getLLMAddHandler();
      await handler({
        apiVersion: 'serving.kserve.io/v1alpha2',
        kind: 'LLMInferenceService',
        metadata: { name: 'test', namespace: 'ns' },
        spec: {},
        status: { conditions: [{ type: 'Ready', status: 'True' }] },
      });
      expect(logger.info).not.toHaveBeenCalledWith(
        expect.stringContaining('Successfully reconciled'),
      );
    });
  });

  describe('listLLMInferenceServices: CRD not installed', () => {
    it('warns (not errors) when the CRD returns 404', async () => {
      mockMakeApiClient.mockReturnValue({
        listNamespacedCustomObject: jest
          .fn()
          .mockImplementation(
            (_group: string, version: string, _namespace: string) => {
              if (version === 'v1alpha2') {
                const err: any = new Error('Not Found');
                err.statusCode = 404;
                return Promise.reject(err);
              }
              return Promise.resolve({ body: { items: [] } });
            },
          ),
        listClusterCustomObject: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedServiceAccount: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedService: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
      });

      // informer cache empty so listLLMInferenceServices falls back to API
      mockInformerList.mockReturnValue([]);

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      // Trigger innerStart via the IS delete handler so listLLMInferenceServices is called
      const deleteHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'delete',
      )?.[1];
      expect(deleteHandler).toBeDefined();
      await deleteHandler({
        metadata: { name: 'dummy', namespace: 'dummy' },
      });

      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('CRD not available (404)'),
      );
      expect(logger.error).not.toHaveBeenCalledWith(
        expect.stringContaining(
          'listLLMInferenceServices: Error listing from API',
        ),
        expect.anything(),
      );
    });
  });

  describe('Service URL fallback', () => {
    // Helper: create an InferenceService that is Ready by condition but has
    // no status URL — the exact scenario where the fallback should fire.
    function makeReadyISWithoutUrl(
      overrides: Partial<{
        name: string;
        namespace: string;
        kind: string;
        apiVersion: string;
        resourceVersion: string;
      }> = {},
    ): InferenceService {
      const kind = overrides.kind ?? 'InferenceService';
      const isLLM = kind === 'LLMInferenceService';
      return {
        apiVersion:
          overrides.apiVersion ??
          (isLLM ? 'serving.kserve.io/v1alpha2' : 'serving.kserve.io/v1beta1'),
        kind,
        metadata: {
          name: overrides.name ?? 'no-url-model',
          namespace: overrides.namespace ?? 'test-ns',
          resourceVersion: overrides.resourceVersion ?? '500',
        },
        spec: isLLM
          ? { model: { name: 'tiny-llama', uri: 's3://bucket/model' } }
          : {
              predictor: { model: { modelFormat: { name: 'vllm' } } },
            },
        status: isLLM
          ? { conditions: [{ type: 'Ready', status: 'True' }] }
          : {
              conditions: [
                { type: 'Ready', status: 'True' },
                { type: 'IngressReady', status: 'True' },
                { type: 'PredictorReady', status: 'True' },
              ],
              modelStatus: { transitionStatus: 'UpToDate' },
            },
      };
    }

    // Helper: a Kubernetes Service owned by the given resource.
    function makeOwnedService(
      ownerName: string,
      ownerKind: string,
      opts: {
        svcName?: string;
        namespace?: string;
        port?: number;
        appProtocol?: string;
        protocol?: string;
      } = {},
    ) {
      return {
        metadata: {
          name: opts.svcName ?? `${ownerName}-predictor`,
          namespace: opts.namespace ?? 'test-ns',
          ownerReferences: [{ kind: ownerKind, name: ownerName }],
        },
        spec: {
          ports: [
            {
              port: opts.port ?? 8080,
              protocol: opts.protocol ?? 'TCP',
              ...(opts.appProtocol
                ? { appProtocol: opts.appProtocol }
                : undefined),
            },
          ],
        },
      };
    }

    function setupMockWithService(
      ownerName: string,
      ownerKind: string,
      svcOpts: Parameters<typeof makeOwnedService>[2] = {},
    ) {
      const svc = makeOwnedService(ownerName, ownerKind, svcOpts);
      mockMakeApiClient.mockReturnValue({
        listNamespacedCustomObject: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listClusterCustomObject: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedServiceAccount: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedService: jest
          .fn()
          .mockResolvedValue({ body: { items: [svc] } }),
      });
    }

    it('derives cluster-internal URL from owned Service for InferenceService', async () => {
      setupMockWithService('no-url-model', 'InferenceService');

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      // Get the first 'add' handler (InferenceService informer)
      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];
      expect(addHandler).toBeDefined();

      const is = makeReadyISWithoutUrl();
      await addHandler(is);

      // Should have reconciled successfully with the derived URL
      expect(logger.info).toHaveBeenCalledWith(
        'Successfully reconciled InferenceService: test-ns/no-url-model',
      );
      // KServe printers should have been called with the enriched clone
      expect(KServeMock.callBackstagePrinters).toHaveBeenCalled();
    });

    it('derives cluster-internal URL from owned Service for LLMInferenceService', async () => {
      setupMockWithService('no-url-llm', 'LLMInferenceService');

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      // LLM add handler is the second 'add' registration
      const calls = mockInformerOn.mock.calls as any[][];
      const llmAddHandler = calls.filter(c => c[0] === 'add')[1]?.[1];
      expect(llmAddHandler).toBeDefined();

      const is = makeReadyISWithoutUrl({
        name: 'no-url-llm',
        kind: 'LLMInferenceService',
      });
      await llmAddHandler(is);

      expect(logger.info).toHaveBeenCalledWith(
        'Successfully reconciled LLMInferenceService: test-ns/no-url-llm',
      );
    });

    it('preserves existing status URL without attempting Service fallback', async () => {
      // Even though there is an owned Service, it should not be consulted
      setupMockWithService('has-url-model', 'InferenceService');

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];

      const is: InferenceService = {
        ...makeReadyISWithoutUrl({ name: 'has-url-model' }),
        status: {
          conditions: [
            { type: 'Ready', status: 'True' },
            { type: 'IngressReady', status: 'True' },
            { type: 'PredictorReady', status: 'True' },
          ],
          modelStatus: { transitionStatus: 'UpToDate' },
          url: 'https://has-url-model.example.com',
        },
      };

      await addHandler(is);

      expect(logger.info).toHaveBeenCalledWith(
        'Successfully reconciled InferenceService: test-ns/has-url-model',
      );
      // listNamespacedService should NOT have been called since URL was already present
      const coreClient = mockMakeApiClient.mock.results[0]?.value;
      expect(coreClient.listNamespacedService).not.toHaveBeenCalled();
    });

    it('preserves existing status.address.url without attempting Service fallback', async () => {
      // Even though there is an owned Service, it should not be consulted
      setupMockWithService('has-addr-model', 'InferenceService');

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];

      const is: InferenceService = {
        ...makeReadyISWithoutUrl({ name: 'has-addr-model' }),
        status: {
          conditions: [
            { type: 'Ready', status: 'True' },
            { type: 'IngressReady', status: 'True' },
            { type: 'PredictorReady', status: 'True' },
          ],
          modelStatus: { transitionStatus: 'UpToDate' },
          address: { url: 'https://has-addr-model.internal.example.com' },
        },
      };

      await addHandler(is);

      expect(logger.info).toHaveBeenCalledWith(
        'Successfully reconciled InferenceService: test-ns/has-addr-model',
      );
      // listNamespacedService should NOT have been called since address.url was already present
      const coreClient = mockMakeApiClient.mock.results[0]?.value;
      expect(coreClient.listNamespacedService).not.toHaveBeenCalled();
    });

    it('does not attempt fallback when resource is not Ready', async () => {
      setupMockWithService('not-ready-model', 'InferenceService');

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];

      const is: InferenceService = {
        apiVersion: 'serving.kserve.io/v1beta1',
        kind: 'InferenceService',
        metadata: {
          name: 'not-ready-model',
          namespace: 'test-ns',
          resourceVersion: '100',
        },
        spec: {
          predictor: { model: { modelFormat: { name: 'vllm' } } },
        },
        status: {
          conditions: [{ type: 'Ready', status: 'False', reason: 'Pending' }],
        },
      };

      await addHandler(is);

      // Should NOT have reconciled
      expect(logger.info).not.toHaveBeenCalledWith(
        expect.stringContaining('Successfully reconciled'),
      );
      // Should NOT have tried to look up Services
      const coreClient = mockMakeApiClient.mock.results[0]?.value;
      expect(coreClient.listNamespacedService).not.toHaveBeenCalled();
    });

    it('does not synthesize URL when no owned Service exists', async () => {
      // No owned services — empty list
      mockMakeApiClient.mockReturnValue({
        listNamespacedCustomObject: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listClusterCustomObject: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedServiceAccount: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedService: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
      });

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];

      await addHandler(makeReadyISWithoutUrl());

      // Should NOT have reconciled — no URL could be derived
      expect(logger.info).not.toHaveBeenCalledWith(
        expect.stringContaining('Successfully reconciled'),
      );
    });

    it('handles Service lookup failure gracefully', async () => {
      mockMakeApiClient.mockReturnValue({
        listNamespacedCustomObject: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listClusterCustomObject: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedServiceAccount: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedService: jest
          .fn()
          .mockRejectedValue(new Error('forbidden')),
      });

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];

      await addHandler(makeReadyISWithoutUrl());

      // Should log the error but not crash
      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('findOwnedServiceUrl: Error listing Services'),
        expect.any(Error),
      );
      // Should NOT have reconciled
      expect(logger.info).not.toHaveBeenCalledWith(
        expect.stringContaining('Successfully reconciled'),
      );
    });

    it('does not mutate the original informer cache object', async () => {
      setupMockWithService('no-url-model', 'InferenceService');

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];

      const original = makeReadyISWithoutUrl();
      // Capture the original status to verify it is unchanged
      const originalStatus = JSON.parse(JSON.stringify(original.status));

      await addHandler(original);

      // The original object's status must remain unchanged
      expect(original.status).toEqual(originalStatus);
      expect(original.status?.url).toBeUndefined();
    });

    it('applies fallback during innerStart background sync', async () => {
      setupMockWithService('bg-model', 'InferenceService', {
        svcName: 'bg-model-predictor',
      });

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const is = makeReadyISWithoutUrl({
        name: 'bg-model',
        resourceVersion: '600',
      });

      // First add the IS via the add handler so it gets a catalog entry
      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];
      await addHandler(is);
      expect(getModelCatalog('test-ns/bg-model')).toBeDefined();

      // Now simulate background sync via delete handler (which calls innerStart)
      // The IS is still in the informer list with no URL, but owned Service exists
      mockInformerList.mockReturnValue([is]);

      const deleteHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'delete',
      )?.[1];
      await deleteHandler({ metadata: { name: 'dummy', namespace: 'dummy' } });

      // The entry should be preserved because the fallback made the IS "ready"
      expect(getModelCatalog('test-ns/bg-model')).toBeDefined();
    });

    it('selects port with HTTP appProtocol over other ports', async () => {
      const svc = {
        metadata: {
          name: 'multi-port-svc',
          namespace: 'test-ns',
          ownerReferences: [{ kind: 'InferenceService', name: 'no-url-model' }],
        },
        spec: {
          ports: [
            { port: 9090, protocol: 'TCP' },
            { port: 8443, protocol: 'TCP', appProtocol: 'https' },
            { port: 3000, protocol: 'TCP' },
          ],
        },
      };

      mockMakeApiClient.mockReturnValue({
        listNamespacedCustomObject: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listClusterCustomObject: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedServiceAccount: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedService: jest
          .fn()
          .mockResolvedValue({ body: { items: [svc] } }),
      });

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];

      await addHandler(makeReadyISWithoutUrl());

      // Should have used the port with appProtocol 'https'
      expect(logger.info).toHaveBeenCalledWith(
        expect.stringContaining(
          'https://multi-port-svc.test-ns.svc.cluster.local:8443',
        ),
        // rest of the log args are not checked
      );
    });

    it('omits port suffix for port 80', async () => {
      setupMockWithService('no-url-model', 'InferenceService', { port: 80 });

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      const addHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'add',
      )?.[1];

      await addHandler(makeReadyISWithoutUrl());

      expect(logger.info).toHaveBeenCalledWith(
        expect.stringContaining(
          'http://no-url-model-predictor.test-ns.svc.cluster.local',
        ),
      );
      // Should NOT include :80
      expect(logger.info).not.toHaveBeenCalledWith(
        expect.stringContaining(':80'),
      );
    });
  });

  describe('Independent informer startup', () => {
    it('starts LLMInferenceService informer even when InferenceService informer fails', async () => {
      // Make the first informer.start() fail, second succeed
      let callCount = 0;
      mockInformerStart.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return Promise.reject(new Error('CRD not found'));
        }
        return Promise.resolve(undefined);
      });

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      // Should have attempted to start both informers
      expect(mockInformerStart).toHaveBeenCalledTimes(2);
      // Should have logged the error for the first informer
      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('Failed to start InferenceService informer'),
        expect.any(Error),
      );
      // The LLM informer should have started successfully
      expect(logger.info).toHaveBeenCalledWith('LLM Informer started.');
    });

    it('starts InferenceService informer even when LLMInferenceService informer fails', async () => {
      let callCount = 0;
      mockInformerStart.mockImplementation(() => {
        callCount++;
        if (callCount === 2) {
          return Promise.reject(new Error('CRD not found'));
        }
        return Promise.resolve(undefined);
      });

      const config: ReconcilerConfig = {};
      await setupInformer(config, logger);

      expect(mockInformerStart).toHaveBeenCalledTimes(2);
      expect(logger.info).toHaveBeenCalledWith('Informer started.');
      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('Failed to start LLMInferenceService informer'),
        expect.any(Error),
      );
    });
  });

  describe('inventory completeness gate', () => {
    const readyIS: InferenceService = {
      apiVersion: 'serving.kserve.io/v1beta1',
      kind: 'InferenceService',
      metadata: { name: 'model-1', namespace: 'test-ns', resourceVersion: '1' },
      spec: { predictor: { model: { modelFormat: { name: 'vllm' } } } },
      status: {
        conditions: [
          { type: 'Ready', status: 'True', lastTransitionTime: 't' },
          { type: 'IngressReady', status: 'True', lastTransitionTime: 't' },
          { type: 'PredictorReady', status: 'True', lastTransitionTime: 't' },
        ],
        modelStatus: { transitionStatus: 'UpToDate' },
        url: 'https://model-1.test-ns.example.com',
      },
    };

    function apiClient(
      listNamespacedCustomObject: jest.Mock,
    ): Record<string, jest.Mock> {
      return {
        listNamespacedCustomObject,
        listClusterCustomObject: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedServiceAccount: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
        listNamespacedService: jest
          .fn()
          .mockResolvedValue({ body: { items: [] } }),
      };
    }

    function failingVersion(version: string, statusCode?: number) {
      return jest
        .fn()
        .mockImplementation((_g: string, v: string) =>
          v === version
            ? Promise.reject(
                Object.assign(new Error('list failed'), { statusCode }),
              )
            : Promise.resolve({ body: { items: [] } }),
        );
    }

    it('is incomplete before the initial enumeration', () => {
      expect(isInventoryComplete()).toBe(false);
    });

    it('is complete after a successful initial enumeration, even when empty', async () => {
      await setupInformer({}, logger);

      expect(isInventoryComplete()).toBe(true);
      expect(getDiscoveryUris()).toEqual({ uris: [] });
    });

    it('does not treat an empty informer cache as proof of a successful initial list', async () => {
      // The Kubernetes client initializes its cache before the first list.
      mockInformerList.mockReturnValue([]);
      mockMakeApiClient.mockReturnValue(
        apiClient(failingVersion('v1beta1', 503)),
      );

      await setupInformer({}, logger);

      expect(isInventoryComplete()).toBe(false);
    });

    it('reconciles ready services before reporting the initial inventory complete', async () => {
      mockInformerList.mockReturnValue([readyIS]);

      await setupInformer({}, logger);

      expect(isInventoryComplete()).toBe(true);
      expect(getDiscoveryUris().uris).toContain('test-ns/model-1');
    });

    it('treats an established absent LLMInferenceService kind (404) as complete', async () => {
      mockMakeApiClient.mockReturnValue(
        apiClient(failingVersion('v1alpha2', 404)),
      );

      await setupInformer({}, logger);

      expect(isInventoryComplete()).toBe(true);
    });

    it('treats a transient LLMInferenceService failure (503) as incomplete', async () => {
      mockMakeApiClient.mockReturnValue(
        apiClient(failingVersion('v1alpha2', 503)),
      );

      await setupInformer({}, logger);

      expect(isInventoryComplete()).toBe(false);
    });

    it.each([
      ['v1beta1', {}],
      ['v1beta1', { items: null }],
      ['v1alpha2', {}],
      ['v1alpha2', { items: null }],
    ])(
      'rejects a malformed %s list %p without pruning inventory',
      async (version, body) => {
        const list = jest.fn().mockResolvedValue({ body: { items: [] } });
        mockMakeApiClient.mockReturnValue(apiClient(list));
        mockInformerList.mockReturnValue([readyIS]);
        await setupInformer({}, logger);
        expect(getModelCatalog('test-ns/model-1')).toBeDefined();

        mockInformerList.mockReturnValue([]);
        list.mockImplementation((_g: string, v: string) =>
          Promise.resolve(v === version ? { body } : { body: { items: [] } }),
        );
        const deleteHandler = mockInformerOn.mock.calls.find(
          (call: any[]) => call[0] === 'delete',
        )?.[1];
        await deleteHandler(readyIS);

        expect(isInventoryComplete()).toBe(false);
        expect(getModelCatalog('test-ns/model-1')).toBeDefined();
      },
    );

    it('coalesces overlapping delete reconciliations until the active inventory pass completes', async () => {
      const list = jest.fn().mockResolvedValue({ body: { items: [] } });
      mockMakeApiClient.mockReturnValue(apiClient(list));
      await setupInformer({}, logger);
      let release!: () => void;
      const pending = new Promise<void>(resolve => {
        release = resolve;
      });
      list.mockClear();
      list.mockImplementation(async (_g: string, version: string) => {
        if (version === 'v1beta1') await pending;
        return { body: { items: [] } };
      });
      const deleteHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'delete',
      )?.[1];
      const first = deleteHandler(readyIS);
      await Promise.resolve();
      await Promise.resolve();
      const second = deleteHandler(readyIS);
      await Promise.resolve();
      await Promise.resolve();
      try {
        expect(list).toHaveBeenCalledTimes(1);
      } finally {
        release();
        await Promise.all([first, second]);
      }
      expect(isInventoryComplete()).toBe(true);
      expect(list).toHaveBeenCalledTimes(2);
    });

    it('invalidates completion when a reconciliation fails before collection reads', async () => {
      await setupInformer({}, logger);
      expect(isInventoryComplete()).toBe(true);
      (CatalogMock.setupCatalogRoute as jest.Mock).mockRejectedValueOnce(
        new Error('catalog source unavailable'),
      );
      const deleteHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'delete',
      )?.[1];

      await deleteHandler(readyIS);

      expect(isInventoryComplete()).toBe(false);
    });

    it('becomes incomplete and keeps entries when a later collection fails', async () => {
      const list = jest.fn().mockResolvedValue({ body: { items: [] } });
      mockMakeApiClient.mockReturnValue(apiClient(list));
      mockInformerList.mockReturnValue([readyIS]);
      await setupInformer({}, logger);
      expect(isInventoryComplete()).toBe(true);
      expect(getModelCatalog('test-ns/model-1')).toBeDefined();

      // Informer cache empties and the API list fails for InferenceServices.
      mockInformerList.mockReturnValue([]);
      list.mockImplementation((_g: string, v: string) =>
        v === 'v1beta1'
          ? Promise.reject(new Error('apiserver unavailable'))
          : Promise.resolve({ body: { items: [] } }),
      );
      const deleteHandler = mockInformerOn.mock.calls.find(
        (call: any[]) => call[0] === 'delete',
      )?.[1];
      await deleteHandler(readyIS);

      expect(isInventoryComplete()).toBe(false);
      expect(getModelCatalog('test-ns/model-1')).toBeDefined();
    });
  });
});
