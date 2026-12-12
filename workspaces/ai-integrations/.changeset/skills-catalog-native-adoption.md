---
'@red-hat-developer-hub/backstage-plugin-catalog-backend-module-skills-catalog-provider': major
---

Adopt Backstage native incremental ingestion for the shared NPX/OCI skills
provider. Durable bounded source views and pending native pages support restart
and idempotent delivery recovery. Healthy source updates progress while failed
peers defer provider-wide sweep. NPX is the shipping qualification path; OCI
remains a working nonshipping demo with its documented QoS deferrals.

BREAKING: the host must load the upstream incremental-ingestion module once and
register the shared SDK source-relations processor once. The exported provider
uses `around`/`next` with no scheduler constructor parameter or classic mutation
path. Per-instance `ingestion` replaces the legacy schedule (duration frequency
can map to rest; cron/manual needs an explicit override). AI source annotations
now reference passive Locations. SDK version/scheme/conditional-original metadata
replaces the display digest fallback: missing declared versions become unknown,
while verified artifact digests, URI/TechDocs references and entity identities
remain unchanged. Read the package migration and durable-recovery guidance before
cutover; this release adds no classic fallback or deployment pipeline.
