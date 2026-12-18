# Security remediation frontend plugin

Adds a **Security remediation** tab to catalog `Component` entities in the New Frontend
System. The tab shows SBOM-backed remediation signals, vulnerabilities, package
verdicts and the remediated build to move to.

It is built with `@backstage/ui` components (`Card`, `Grid`, `Table`, `Alert`,
`Dialog`) and does not use Material UI.

## What the tab shows

- Signal cards: package count, vulnerabilities by severity (TPA palette),
  remediation coverage, SBOM age, and runtime state.
- Vulnerabilities table: CVE, severity, advisory, status, and the affected
  packages with their fixed versions.
- Packages table: per-package verdict, every remediated build Lightwell
  publishes (expand "N more"), a copyable Maven snippet and license.
- **Fix in Dev Spaces** opens the component repository in a preconfigured
  workspace when a source location is available.
- SBOM picker and upload, plus an optional generated Renovate rule.
- An inline warning when the optional Lightwell token expired.

The tab, the coverage page and the home widgets are only registered for users
allowed `security-remediation.sbom.read`, and **Upload SBOM** additionally
requires `security-remediation.sbom.upload`. When the page or tab component is
mounted directly without those permissions it renders a "No access to SBOM data"
card. Both permissions come from
`@red-hat-developer-hub/backstage-plugin-security-remediation-common`.

## Coverage page

**Security remediation coverage** (`/security-remediation/coverage`) joins every catalog component to
the SBOMs known to TPA and reports:

- An **N of M components have an SBOM** headline and bar, split into confirmed,
  needs confirmation, and not covered. The percentage is unavailable when the
  catalog is empty or when the TPA SBOM inventory is incomplete.
- A clickable legend under the bar that filters the table to confirmed,
  needs-confirmation or not-covered components. Not covered is missing plus
  broken binding plus components with no ecosystem, so every count agrees.
- A confirmed count per ecosystem. Ecosystem is an open string, so Maven, PyPI,
  npm or any other purl type is reported the same way.
- Coverage breakdown with the state splits (name-only versus ambiguous, missing
  versus broken) and the unclassified metadata count.
- A coverage-by-ecosystem table, sorted by component count and paginated, with
  the covered count, coverage bar and the risk of each component's newest
  resolved SBOM.
- Risk for matched and unclaimed SBOMs: a severity breakdown and the highest
  severity, used to rank the riskiest rows first.
- Components resolved by name only (unconfirmed), with competing SBOMs
  (ambiguous), with no SBOM, or with a pin that no longer resolves.
- Orphan SBOMs in TPA that no catalog component claims, deduplicated by
  document and risk-ranked.
- An evidence card with the SBOM inventory size, labeled and unclaimed SBOMs,
  and source freshness: last SBOM ingest, last advisory ingest and advisory
  total, with deep links into TPA.
- Explicit states instead of 0% when coverage is unknown: backend or
  configuration failure, an unreachable source with a copyable
  `security-remediation.tpa` snippet and configuration-guide link, and an empty
  reachable inventory with ingestion guidance.

Ecosystem detection uses `security-remediation.io/ecosystem`, then
`security-remediation.io/component-purl`, then well-known tags such as
`java`/`maven`, `python`/`pypi` and `nodejs`/`npm`. The report is cached for
five minutes.

A component with no ecosystem signal is listed as **Unclassified**, whether or
not it has an SBOM, and counts as having no SBOM in the headline. **Add
metadata** opens a guide that copies either an ecosystem annotation or a
package URL annotation for the catalog source. An ecosystem annotation makes a
component eligible for coverage; a matching package URL can also confirm its
SBOM. The guide links to the catalog source when Backstage supplies an edit
URL. It does not write catalog metadata.

## Linking an SBOM

Resolution order:

1. The SBOM selected for this session, as a manual override. **Use latest
   SBOM** clears it; it is never persisted, so a reload always returns to the
   newest SBOM.
2. The newest SBOM resolved by the backend (`GET /api/security-remediation/binding`):
   TPA label, then component purl, then the `sbom-document-id` annotation pin
   (newest ingest of that document), then root name, then SBOM name.
3. The SBOM picker dialog.

Because SBOMs are a time series, a new build is picked up automatically on page
load, on window focus and on **Refresh**. The annotation is only needed to pin
one specific document.

## Install

Register the plugin in the app's feature list:

```tsx
import securityRemediationPlugin from '@red-hat-developer-hub/backstage-plugin-security-remediation';

const app = createApp({
  features: [catalogPlugin, securityRemediationPlugin],
});
```

The backend plugin `@red-hat-developer-hub/backstage-plugin-security-remediation-backend`
must be installed and configured; see the workspace README.
