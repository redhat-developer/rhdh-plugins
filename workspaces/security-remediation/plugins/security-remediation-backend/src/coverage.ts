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

import type { Entity } from '@backstage/catalog-model';
import { stringifyEntityRef } from '@backstage/catalog-model';
import {
  SECURITY_REMEDIATION_COMPONENT_PURL_ANNOTATION,
  SECURITY_REMEDIATION_ECOSYSTEM_ANNOTATION,
  SECURITY_REMEDIATION_SBOM_DOCUMENT_ID_ANNOTATION,
  type SecurityRemediationBindingConfidence,
  type SecurityRemediationBindingSource,
  type SecurityRemediationCoverage,
  type SecurityRemediationCoverageRow,
  type SecurityRemediationCoverageState,
  type SecurityRemediationRisk,
  type SecurityRemediationSourceStatus,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import type { SbomRecord } from './providers/types';

/**
 * Ecosystem aliases normalized to their purl type.
 *
 * The ecosystem itself stays an open string: an SBOM can describe `npm`, `go`
 * or anything else. The map only removes noise from tags such as `java`.
 */
const ECOSYSTEM_ALIASES: Record<string, string> = {
  java: 'maven',
  maven: 'maven',
  gradle: 'maven',
  jvm: 'maven',
  kotlin: 'maven',
  python: 'pypi',
  python3: 'pypi',
  pypi: 'pypi',
  pip: 'pypi',
  poetry: 'pypi',
  uv: 'pypi',
  nodejs: 'npm',
  javascript: 'npm',
};

/** Purl types recognized on catalog tags, where free text is unreliable. */
const KNOWN_ECOSYSTEMS = new Set([
  'maven',
  'pypi',
  'npm',
  'go',
  'golang',
  'gem',
  'nuget',
  'composer',
  'cargo',
  'swift',
  'docker',
  'conan',
  'hex',
  'pub',
]);

const COMPONENT_LABEL_KEYS = new Set([
  'component',
  'backstage.io/component',
  'backstage-component',
  'security-remediation.io/component',
]);

const EMPTY_RISK: SecurityRemediationRisk = {
  critical: 0,
  high: 0,
  medium: 0,
  low: 0,
  none: 0,
  unknown: 0,
};

/** Normalizes the source's sparse severity map into a full risk summary. */
export function toRisk(
  counts?: Record<string, number>,
): SecurityRemediationRisk {
  const risk = { ...EMPTY_RISK };
  for (const [key, value] of Object.entries(counts ?? {})) {
    const severity = key.toLowerCase() as keyof SecurityRemediationRisk;
    if (severity in risk) {
      risk[severity] = Number(value) || 0;
    }
  }
  return risk;
}

function addRisk(
  left: SecurityRemediationRisk,
  right: SecurityRemediationRisk,
): SecurityRemediationRisk {
  return {
    critical: left.critical + right.critical,
    high: left.high + right.high,
    medium: left.medium + right.medium,
    low: left.low + right.low,
    none: left.none + right.none,
    unknown: left.unknown + right.unknown,
  };
}

/** Ranks risk for sorting: critical and high dominate. */
export function riskScore(risk?: SecurityRemediationRisk): number {
  if (!risk) {
    return 0;
  }
  return risk.critical * 4 + risk.high * 2 + risk.medium;
}

const STATE_ORDER: SecurityRemediationCoverageState[] = [
  'broken-binding',
  'ambiguous',
  'not-connected',
  'unbound',
  'unknown-ecosystem',
  'connected',
];

/** Inputs for the coverage report. */
export interface BuildCoverageOptions {
  components: Entity[];
  sboms: SbomRecord[];
  /** Integration id that supplied these SBOMs. */
  provider?: string;
  /** Statuses to embed in the report; the router supplies one per source. */
  sources?: SecurityRemediationSourceStatus[];
  /** Replaces the "no SBOM matches" reason when no source could be queried. */
  unavailableReason?: string;
  inventoryTruncated?: boolean;
  now?: Date;
}

interface SbomLookup {
  sboms: SbomRecord[];
  byDocumentId: Map<string, SbomRecord>;
}

/** One binding tier: the source, its confidence and every SBOM that matched. */
interface Tier {
  binding: SecurityRemediationBindingSource;
  confidence: SecurityRemediationBindingConfidence;
  items: SbomRecord[];
}

/** The SBOM chosen for a component, plus everything that competed with it. */
interface Resolution {
  sbom: SbomRecord;
  binding: SecurityRemediationBindingSource;
  confidence: SecurityRemediationBindingConfidence;
  /** Every ingest that matched the winning tier, including older builds. */
  matched: SbomRecord[];
  ambiguous: boolean;
  reason?: string;
}

function annotations(entity: Entity): Record<string, string> {
  return entity.metadata.annotations ?? {};
}

function normalizeEcosystem(value?: string): string | undefined {
  const normalized = (value ?? '').trim().toLowerCase();
  if (!normalized) {
    return undefined;
  }
  return ECOSYSTEM_ALIASES[normalized] ?? normalized;
}

/** Extracts the purl type, e.g. `npm` for `pkg:npm/%40scope/name@1.0.0`. */
export function ecosystemFromPurl(purl?: string): string | undefined {
  const match = /^pkg:([^/]+)\//.exec(purl ?? '');
  return match ? normalizeEcosystem(match[1]) : undefined;
}

/**
 * Resolves the package ecosystem from annotations, purl or tags.
 *
 * An explicit `security-remediation.io/ecosystem` annotation is trusted as-is,
 * a purl type is used directly, and tags are only accepted when they name a
 * known ecosystem. `unknown` means the catalog entry carries no signal.
 */
export function detectEcosystem(entity: Entity): string {
  const entityAnnotations = annotations(entity);
  const declared = normalizeEcosystem(
    entityAnnotations[SECURITY_REMEDIATION_ECOSYSTEM_ANNOTATION],
  );
  if (declared) {
    return declared;
  }

  const fromPurl = ecosystemFromPurl(
    entityAnnotations[SECURITY_REMEDIATION_COMPONENT_PURL_ANNOTATION],
  );
  if (fromPurl) {
    return fromPurl;
  }

  for (const tag of entity.metadata.tags ?? []) {
    const normalized = (tag ?? '').trim().toLowerCase();
    const alias = ECOSYSTEM_ALIASES[normalized];
    if (alias) {
      return alias;
    }
    if (KNOWN_ECOSYSTEMS.has(normalized)) {
      return normalized;
    }
  }
  return 'unknown';
}

/** Splits a purl into its Maven group (if any) and package name. */
export function purlParts(
  purl?: string,
): { group?: string; name: string } | undefined {
  const match = /^pkg:[^/]+\/(?:([^/@]+)\/)?([^@?#]+)/.exec(purl ?? '');
  if (!match) {
    return undefined;
  }
  return {
    group: match[1] ? decodeURIComponent(match[1]) : undefined,
    name: decodeURIComponent(match[2]),
  };
}

function labelsMatch(
  sbom: SbomRecord,
  entityRef: string,
  name: string,
): boolean {
  return Object.entries(sbom.labels ?? {}).some(([key, value]) => {
    const normalized = key.replace(/^labels\./, '');
    return (
      COMPONENT_LABEL_KEYS.has(normalized) &&
      (value === entityRef || value === name)
    );
  });
}

interface PurlIdentity {
  /** purl type, e.g. `pypi` or `npm`. */
  type: string;
  /** Decoded namespace segments joined by `/`, when present. */
  namespace?: string;
  name: string;
}

/**
 * Identity of a purl without its version, qualifiers or subpath.
 *
 * The type and the full namespace are part of the identity: a PyPI `requests`
 * and an npm `requests` are different components that happen to share a name.
 */
export function purlIdentity(purl?: string): PurlIdentity | undefined {
  if (!purl || !purl.startsWith('pkg:')) {
    return undefined;
  }

  let body = purl.slice(4);
  for (const separator of ['#', '?']) {
    const index = body.indexOf(separator);
    if (index >= 0) body = body.slice(0, index);
  }

  const segments = body.split('/');
  const type = segments.shift()?.toLowerCase();
  if (!type || segments.length === 0) {
    return undefined;
  }

  const versionStart = segments[segments.length - 1].lastIndexOf('@');
  if (versionStart >= 0) {
    segments[segments.length - 1] = segments[segments.length - 1].slice(
      0,
      versionStart,
    );
  }

  const name = segments.pop();
  if (!name) {
    return undefined;
  }

  const namespace = segments
    .map(segment => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    })
    .join('/');

  return { type, namespace: namespace || undefined, name };
}

function rootsMatch(sbom: SbomRecord, name: string, purl?: string): boolean {
  const identity = purlIdentity(purl);
  return (sbom.describedBy ?? []).some(root => {
    if (!identity) {
      return root.name === name;
    }

    const rootIdentity = purlIdentity(root.purl);
    if (rootIdentity) {
      return (
        rootIdentity.type === identity.type &&
        rootIdentity.name === identity.name &&
        (rootIdentity.namespace ?? '') === (identity.namespace ?? '')
      );
    }

    // Older sources only expose group and name. A group is a namespace, so a
    // matching group plus name is still a strong signal. Without either, the
    // ecosystem is unknown and a matching name is only a guess: leave that to
    // the low-confidence tier instead of claiming a high-confidence binding.
    return (
      root.name === identity.name &&
      Boolean(root.group) &&
      root.group === identity.namespace
    );
  });
}

function ingestedAt(sbom: SbomRecord): number {
  if (!sbom.ingestedAt) {
    return 0;
  }
  const parsed = Date.parse(sbom.ingestedAt);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Newest build first, with a stable tiebreak so reports are deterministic. */
function newestFirst(a: SbomRecord, b: SbomRecord): number {
  return ingestedAt(b) - ingestedAt(a) || a.id.localeCompare(b.id);
}

/** Distinct root packages among the candidates. */
function rootIdentities(sboms: SbomRecord[]): string[] {
  const identities = new Set<string>();
  for (const sbom of sboms) {
    for (const root of sbom.describedBy ?? []) {
      const identity = purlIdentity(root.purl);
      identities.add(
        identity
          ? `${identity.type}/${identity.namespace ?? ''}/${identity.name}`
          : `${root.group ?? ''}/${root.name}`,
      );
    }
  }
  return [...identities];
}

/**
 * Automatic high-confidence bindings. They identify the component itself and
 * always win over a manual pin, so an ingest-time label or purl keeps following
 * new builds.
 */
function highTiers(
  lookup: SbomLookup,
  entityRef: string,
  name: string,
  purl?: string,
): Tier[] {
  return [
    {
      binding: 'label',
      confidence: 'high',
      items: lookup.sboms.filter(sbom => labelsMatch(sbom, entityRef, name)),
    },
    {
      binding: 'purl',
      confidence: 'high',
      items: purl
        ? lookup.sboms.filter(sbom => rootsMatch(sbom, name, purl))
        : [],
    },
  ];
}

/** Name-only guesses, used only when nothing stronger or pinned matched. */
function rootNameOnlyMatches(sbom: SbomRecord, name: string): boolean {
  return (sbom.describedBy ?? []).some(
    root => !purlIdentity(root.purl) && root.name === name,
  );
}

function lowTiers(lookup: SbomLookup, name: string): Tier[] {
  return [
    {
      binding: 'root-name',
      confidence: 'low',
      // Only roots without a purl are guessed by name. A root purl that does
      // not match the component is a different package, not a candidate.
      items: lookup.sboms.filter(sbom => rootNameOnlyMatches(sbom, name)),
    },
    {
      binding: 'sbom-name',
      confidence: 'low',
      items: lookup.sboms.filter(sbom => sbom.name === name),
    },
  ];
}

/**
 * Resolves the newest SBOM in the first tier that has candidates. A binding is
 * only ambiguous when the winning tier contains several different root
 * packages and none of them is the component itself.
 */
function resolveTiers(
  tiers: Tier[],
  name: string,
  purl?: string,
): Resolution | undefined {
  const tier = tiers.find(candidate => candidate.items.length > 0);
  if (!tier) {
    return undefined;
  }

  const sorted = [...tier.items].sort(newestFirst);
  const exact = sorted.filter(sbom => rootsMatch(sbom, name, purl));
  const candidates = exact.length > 0 ? exact : sorted;
  const identities = rootIdentities(candidates);
  const ambiguous = identities.length > 1;
  const sbom = candidates[0];

  let reason: string | undefined;
  if (ambiguous) {
    reason = `${identities.length} different root components match; pin the intended SBOM`;
  } else if (tier.confidence === 'low') {
    reason = `Matched by name only; add a matching ${SECURITY_REMEDIATION_COMPONENT_PURL_ANNOTATION} or pin this SBOM in the catalog to confirm`;
  }

  return {
    sbom,
    binding: tier.binding,
    confidence: tier.confidence,
    matched: tier.items,
    ambiguous,
    reason,
  };
}

function toRow(
  entity: Entity,
  ecosystem: string,
  state: SecurityRemediationCoverageState,
  provider?: string,
  resolution?: Resolution,
): SecurityRemediationCoverageRow {
  const specType = entity.spec?.type;
  return {
    entityRef: stringifyEntityRef(entity),
    name: entity.metadata.name,
    title: entity.metadata.title,
    type: typeof specType === 'string' ? specType : undefined,
    ecosystem,
    state,
    provider,
    binding: resolution?.binding,
    confidence: resolution?.confidence,
    sbomId: resolution?.sbom.id,
    sbomName: resolution?.sbom.name,
    sbomDocumentId: resolution?.sbom.documentId,
    sbomIngestedAt: resolution?.sbom.ingestedAt,
    sbomCount: resolution?.matched.length,
    sbomPackageCount: resolution?.sbom.packageCount,
    risk: resolution ? toRisk(resolution.sbom.advisories) : undefined,
    reason: resolution?.reason,
  };
}

/**
 * Marks every ingest of one SBOM document as claimed, so re-uploading a
 * document does not leave its older ingests in the orphan list.
 */
function claimDocument(
  sboms: SbomRecord[],
  sbom: SbomRecord,
  used: Set<string>,
): void {
  for (const candidate of sboms) {
    if (candidate.id === sbom.id) {
      used.add(candidate.id);
      continue;
    }
    if (
      sbom.documentId &&
      candidate.documentId === sbom.documentId &&
      candidate.name === sbom.name
    ) {
      used.add(candidate.id);
    }
  }
}

/**
 * Joins catalog components to the SBOMs supplied by one provider.
 *
 * Annotations pin an SBOM and always win. Otherwise the strongest durable key
 * decides (provider label, then component purl, then root name, then SBOM
 * name) and the newest ingest of that key is selected. Name-only matches stay
 * unconfirmed, and competing root packages are reported as ambiguous.
 */
export function buildCoverage({
  components,
  sboms,
  provider,
  sources = [],
  unavailableReason,
  inventoryTruncated = false,
  now = new Date(),
}: BuildCoverageOptions): SecurityRemediationCoverage {
  const byDocumentId = new Map<string, SbomRecord>();
  for (const sbom of sboms) {
    if (sbom.documentId) {
      const existing = byDocumentId.get(sbom.documentId);
      if (!existing || ingestedAt(sbom) >= ingestedAt(existing)) {
        byDocumentId.set(sbom.documentId, sbom);
      }
    }
  }
  const lookup: SbomLookup = { sboms, byDocumentId };
  const used = new Set<string>();

  const rows = components.map(entity => {
    const ecosystem = detectEcosystem(entity);
    const entityRef = stringifyEntityRef(entity);
    const name = entity.metadata.name;
    const entityAnnotations = annotations(entity);
    const purl =
      entityAnnotations[SECURITY_REMEDIATION_COMPONENT_PURL_ANNOTATION];
    const annotated =
      entityAnnotations[SECURITY_REMEDIATION_SBOM_DOCUMENT_ID_ANNOTATION];

    const high = resolveTiers(
      highTiers(lookup, entityRef, name, purl),
      name,
      purl,
    );
    if (high && !high.ambiguous) {
      high.matched.forEach(sbom => used.add(sbom.id));
      return toRow(entity, ecosystem, 'connected', provider, high);
    }

    if (annotated) {
      const sbom = byDocumentId.get(annotated);
      if (sbom) {
        claimDocument(sboms, sbom, used);
        return toRow(entity, ecosystem, 'connected', provider, {
          sbom,
          binding: 'annotation',
          confidence: 'high',
          matched: [sbom],
          ambiguous: false,
        });
      }
      return {
        ...toRow(entity, ecosystem, 'broken-binding', provider),
        binding: 'annotation' as const,
        reason: `No SBOM matches ${annotated}`,
      };
    }

    if (high) {
      high.matched.forEach(sbom => used.add(sbom.id));
      return toRow(entity, ecosystem, 'ambiguous', provider, high);
    }

    const low = resolveTiers(lowTiers(lookup, name), name, purl);
    if (low) {
      low.matched.forEach(sbom => used.add(sbom.id));
      return toRow(
        entity,
        ecosystem,
        low.ambiguous ? 'ambiguous' : 'unbound',
        provider,
        low,
      );
    }

    return {
      ...toRow(
        entity,
        ecosystem,
        ecosystem === 'unknown' ? 'unknown-ecosystem' : 'not-connected',
        provider,
      ),
      reason:
        ecosystem === 'unknown'
          ? 'No ecosystem signal on the component; add an ecosystem or component-purl annotation'
          : unavailableReason ?? 'No SBOM matches this component',
    };
  });

  rows.sort(
    (a, b) =>
      STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state) ||
      a.name.localeCompare(b.name),
  );

  const count = (predicate: (row: SecurityRemediationCoverageRow) => boolean) =>
    rows.filter(predicate).length;

  const byEcosystem: Record<string, number> = {};
  for (const row of rows) {
    if (row.ecosystem !== 'unknown') {
      byEcosystem[row.ecosystem] = (byEcosystem[row.ecosystem] ?? 0) + 1;
    }
  }

  // Collapse re-ingests of the same document into one orphan row.
  const orphanGroups = new Map<string, { sbom: SbomRecord; builds: number }>();
  for (const sbom of sboms) {
    if (used.has(sbom.id)) {
      continue;
    }
    const key = sbom.documentId ?? sbom.id;
    const existing = orphanGroups.get(key);
    if (!existing) {
      orphanGroups.set(key, { sbom, builds: 1 });
      continue;
    }
    existing.builds += 1;
    if (ingestedAt(sbom) > ingestedAt(existing.sbom)) {
      existing.sbom = sbom;
    }
  }
  const orphans = [...orphanGroups.values()]
    .map(({ sbom, builds }) => ({
      id: sbom.id,
      name: sbom.name,
      documentId: sbom.documentId,
      ingestedAt: sbom.ingestedAt,
      packageCount: sbom.packageCount,
      builds,
      risk: toRisk(sbom.advisories),
      provider,
    }))
    .sort(
      (a, b) =>
        riskScore(b.risk) - riskScore(a.risk) ||
        (a.name ?? '').localeCompare(b.name ?? ''),
    );

  const matchedRows = rows.filter(
    row =>
      row.state === 'connected' ||
      row.state === 'unbound' ||
      row.state === 'ambiguous',
  );
  const risk = matchedRows.reduce(
    (acc, row) => addRisk(acc, row.risk ?? EMPTY_RISK),
    { ...EMPTY_RISK },
  );
  const orphanRisk = orphans.reduce(
    (acc, orphan) => addRisk(acc, orphan.risk ?? EMPTY_RISK),
    { ...EMPTY_RISK },
  );
  const labelKeys = [
    ...new Set(
      sboms.flatMap(sbom =>
        Object.keys(sbom.labels ?? {}).map(key => key.replace(/^labels\./, '')),
      ),
    ),
  ].sort((a, b) => a.localeCompare(b));
  const labeledSboms = sboms.filter(sbom =>
    Object.keys(sbom.labels ?? {}).some(key =>
      COMPONENT_LABEL_KEYS.has(key.replace(/^labels\./, '')),
    ),
  ).length;
  const documents = new Set(sboms.map(sbom => sbom.documentId ?? sbom.id)).size;

  return {
    generatedAt: now.toISOString(),
    inventory: { sbomEntries: sboms.length, truncated: inventoryTruncated },
    sources,
    labelKeys,
    totals: {
      components: rows.length,
      byEcosystem,
      matched: matchedRows.length,
      connected: count(row => row.state === 'connected'),
      ambiguous: count(row => row.state === 'ambiguous'),
      unbound: count(row => row.state === 'unbound'),
      notConnected: count(row => row.state === 'not-connected'),
      brokenBinding: count(row => row.state === 'broken-binding'),
      unknownEcosystem: count(row => row.state === 'unknown-ecosystem'),
      orphanSboms: orphans.length,
      sboms: sboms.length,
      documents,
      labeledSboms,
      risk,
      orphanRisk,
    },
    rows,
    orphans,
  };
}
