# Skills Catalog Provider

This catalog backend module consumes authenticated NPX and OCI connector
snapshots and emits `AiResource` entities with `spec.type: skill`, plus one passive
source `Location` per configured source. NPX skills are the RHDH 2.2 shipping
qualification path. OCI skills remain a nonshipping demo with working imports.
The connectors remain source services.

## Installation and host prerequisites

Install this package and
`@backstage/plugin-catalog-backend-module-incremental-ingestion` in the backend.
Register the upstream incremental-ingestion module **once**, then this module:

```ts
backend.add(
  import('@backstage/plugin-catalog-backend-module-incremental-ingestion'),
);
backend.add(
  import(
    '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-skills-catalog-provider'
  ),
);
```

The host also registers the shared SDK `AIAssetSourceRelationsProcessor` once
across its AI providers. OGX already supplies that registration in hosts that
load it; an ai-integrations-only host registers it separately. Reuse the AI
Catalog source-relations card, or enable `sourcedFrom` / `sourceOf` and their pair
in the host's existing catalog graph. Matching annotations alone do not create
stored relations or visible navigation. The development host provides this
shared wiring; providers do not each add their own processor.

## Configuration

```yaml
catalog:
  providers:
    skillsCatalogProvider:
      production:
        # Provider/source settings; these do not control Backstage burst pacing.
        sources:
          - connectorPluginId: npx-skill-connector
            sourceId: rhess-public
            sourceType: npx
          # Optional OCI demo source; the same provider lifecycle consumes it.
          # - connectorPluginId: skill-image-connector
          #   sourceId: quay-public
          #   sourceType: oci
        # Provider setting: catalog namespace, default 'default'.
        namespace: default
        # Provider defaults for records without valid owner/lifecycle hints.
        defaultOwner: team-skills
        defaultLifecycle: production
        ingestion:
          # Backstage ingestion: adapter default 5s; upstream minimum is 5s.
          burstInterval: { seconds: 5 }
          # Backstage ingestion: positive burst budget; adapter default 9m.
          burstLength: { minutes: 9 }
          # Backstage ingestion: rest after completion; adapter default 10m.
          restLength: { minutes: 10 }
          # Backstage ingestion: upstream default error backoff sequence.
          backoff:
            [{ minutes: 1 }, { minutes: 5 }, { minutes: 30 }, { hours: 3 }]
          # Backstage ingestion: upstream default false.
          rejectEmptySourceCollections: false
          # Backstage ingestion: omitted or 0 disables the removal guard.
          rejectRemovalsAbovePercentage: 0
```

All settings are backend-only and read at startup. Native options apply to the
whole provider instance shared by NPX and OCI, with independent overrides between
instances. Sources, `defaultOwner` and `defaultLifecycle` are required; namespace
defaults to `default` and must be catalog-valid. A `(sourceType, sourceId)` tuple
may have only one provider owner across all configs. Duplicate owners fail
startup before any provider registration.

Explicit `ingestion.restLength` wins over a deprecated duration-based
`schedule.frequency`; otherwise that frequency maps to native rest length, or
the 10-minute default applies. Legacy `timeout`, `initialDelay` and `scope` are
superseded. Cron/manual frequencies require explicit native rest length.
Frequency is not an exact old cadence: rest begins after completion, while burst
and backoff time also contribute. Invalid durations, empty backoff, nonboolean
flags and negative/nonfinite removal thresholds reject startup. Removal
thresholds above 100 are valid because upstream divides removals by the current
enumerated count.

Omitted optional native fields preserve upstream defaults. Guards count the
provider-wide entity set, including passive Locations: a Location-only ready
page is nonempty. They do not establish source completeness or create per-source
sweep partitions. There is no SDK timing block or provider retry scheduler.

## Native snapshots, pages and failure safety

Backstage owns scheduling/backoff, cursors, marks, page mutations and
mark-and-sweep. This provider implements `around(burst)` / `next(context, cursor)`
and makes no direct catalog mutation. A configured source is read through
Backstage discovery and a token targeted to its receiving connector plugin ID.
Authenticated requests reject redirects. Each external operation has a
30-second deadline, including body consumption.

Connectors expose bounded complete snapshots (1,000 records / 5 MiB). The
provider persists source views and enumerates them in native pages of up to 100
entities. This native pagination is separate from NPX index or Quay discovery
pagination; the connector snapshot API is unchanged. A persisted cursor refers
to an immutable view and offset, so a new burst/process resumes that view rather
than replacing its contents at the old offset. Missing or incompatible durable
state fails incomplete.

Ready observations contribute their full accepted set, including unchanged
entities for marking. Partial observations contribute successful updates and
retain prior absences. Failed, loading, invalid and stale observations retain
committed ownership. All OCI URI/digest and NPX `sourceUri#digest` integrity
checks remain; a bad source reference rejects the complete observation. Mapping
and cross-source identity collision checks retain their existing behavior.

Healthy NPX updates continue when a peer is unavailable, including after a
cursor reaches that peer: a later Backstage invocation refreshes source views at
a page boundary. No whole-provider completion or absence sweep occurs while any
registered source is incomplete. A source location key remains a conflict key,
not an independent sweep partition. The normal retry is the next Backstage
invocation; no provider retry loop is added. Earlier healthy pages may already
be applied when a later read fails.

A trusted complete empty observation removes prior assets through native sweep
while keeping configured Locations, provided the entire instance is complete
and native removal guards permit it. Marks accumulated before source updates
can conservatively retain an old entity until a subsequent complete native
scan; they never grant a source its own removal partition.

## Metadata, identity and source navigation

The SDK builds version annotations from the actual `record.version` or
`undefined`, then validates the complete metadata. No date format is guessed.
Missing versions become `0.0.0-unknown` with scheme `unknown` and no original;
there is no digest-as-declared-version fallback. Meaningful decorated or opaque
versions retain a conditional `rhdh.io/ai-asset-version-original` under the SDK
rules. The full verified artifact digest remains in its OCI/NPX reference.

Each asset receives category `skill` and canonical `rhdh.io/ai-asset-source`
equal to its source Location's full entity ref. The Location has
`rhdh.io/ai-source-ref` equal to that same ref, `spec: {}`, no targets and no AI
asset category/version trio. It is validated separately. Its name is
`ai-source-` plus the first 40 SHA-256 hex characters of UTF-8 JSON
`["skills", configId, sourceType, sourceId]`, in the configured namespace.
Names contain no endpoint credentials and distinguish complete source tuples.

Skill identity is unchanged: `AiResource` / configured namespace / the existing
`skill-` tuple hash. Source URI provenance, `rhdh.io/oci-skill-ref`, NPX
`sourceUri#digest`, NPX registry/key annotations and digest-based TechDocs URLs
are preserved. Valid owner/lifecycle hints override configured defaults.
Configuration-derived changes are applied even when content and observation
repeat. A complete ready scan removes prior namespace identities; a partial
migration retains them until complete qualification.

## Durable recovery and OCI demo compatibility

Backstage's native marks precede mutation delivery and do not prove that a page
was applied. The existing provider-scoped reconciliation database retains
committed ownership and legacy pending work, and adds durable source views and
an exact pending delivery range. A subsequent `next` in the same burst, or a
successful return from the burst callback, confirms the preceding delivery.
Interrupted ranges replay idempotently through native pages before newer source
observations. Source state commits only after the corresponding complete view
has been applied; incomplete instance commits retain absent ownership. No
private upstream tables, exactly-once claim, or second native cursor store is
used.

Compatible legacy pending additions recover through a source view before newer
polling. Legacy removals retain old ownership until a qualified native complete
scan. Pre-adoption state did not retain the original version token, so replay
uses unknown version metadata rather than inventing a declared version from an
old digest display fallback; a trusted fresh snapshot supplies the raw version.
Legacy revision-only pending work never invents an OCI release authorization. A pending
removal must be matched unambiguously to its originally committed full entity;
its intended state must not contradict that removal, and pending upserts must
appear in the intended state. Incompatible legacy work remains persisted and
blocks polling/clearing only for that source. Healthy peers continue to advance;
the adapter never guesses a namespace or discards the only legacy-root record.

Existing OCI processed-visibility checks and per-revision reconcile ACKs remain
where compatible. They run outside page enumeration and never block `burst`,
NPX updates or OCI imports when deferred, failed or superseded (409). An ACK is
created only after a complete ready view is delivered, and release still waits
for expected processed TechDocs URLs/removals. Failed ACKs retain pending
context; 409 discards the superseded context. Deferred ACKs do not delete
connector content, and connector storage pressure remains a source failure.

OCI cross-view retained-digest accumulation, preserving superseded 409
obligations, and the extensive OCI content-release/restart qualification matrix
remain deferred until an OCI follow-up. A later per-revision ACK is not claimed
to cover all earlier views. NPX shipping qualification includes durable native
continuation/recovery; OCI qualification here is basic functioning imports.

## Migration and verification

Establish a successful final old-release baseline, stop all old replicas and
in-flight writes, then start the native-only module with stable provider names,
source conflict keys and compatible upstream services. There is no classic
fallback, mode toggle or qualified downgrade to pre-adoption binaries. Do not
assume the first native scan can discover unmarked legacy roots. For an
interrupted native scan that requires a new full traversal, use the upstream
catalog API `POST /api/catalog/incremental/providers/<providerName>/start`
with proper host authentication; never edit private native tables.

The module initializes packaged migrations using
`skills_catalog_provider_migrations`, separate from Catalog migration history,
before registration. Existing compatible committed/pending rows are retained.
Externally managed migrations must be applied first when database migrations
are skipped. Callers supplying a `ReconciliationStore` initialize it before
constructing/registering the provider; the constructor no longer accepts a
scheduler runner and there is no `connect()` method.

Run this package's suites from the workspace with an explicit package filter:

```sh
yarn test --watchAll=false --runInBand plugins/catalog-backend-module-skills-catalog-provider
```

Tests exercise real source mapping, planner decisions and file-backed SQLite
reopen/replay, native pages, peer failure/partial/empty behavior, metadata and
Locations, and basic OCI imports. The authenticated OCI extraction/TechDocs
fixture remains. Development-host fixtures qualify the native engine and stored
source relations. The established dynamic-plugin export/publication pipeline is
reused; published-plugin installation/dev-cluster rollout checks are operational
maintenance outside RHIDP-19958, with defects tracked as bugs or new Jiras.
