# Recovered audit snapshot — fresh audit pending

Fullsend discarded this completed report because the PR head moved from its
recorded snapshot during the necessary CI import-regression fix. It is recovered
verbatim from run 48845475648's saved agent-result.json; it is not a current-head
audit outcome. The fix restores the unchanged SDK inert-import contract.

## Disposition before retry

- A suggestion: checklist 3.2 now carries the same dated OCI→NPX supersession
  note as 3.1, pointing to section 7.
- D suggestion: preserve existing runtime semantics. A present OGX block
  requires baseUrl in the schema and reader; only an absent block gets the
  localhost default. README, canonical/delta prose and the existing targeted tests
  make this boundary explicit.

No new provider scheduler, fallback, UI behavior or ai-integrations code is
introduced. The next audit will assess the stable head after these corrections.
Previous independent audit snapshots remain in git history.

---

## Audit Report: ai-catalog-provider-adoption

**Last audited:** 2026-12-11T18:33:26Z
**Audited revision:** `cc09ce097b468fde78014b8fec62863115b41905`
**Change directory:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/`
**Capabilities:** `ai-catalog-provider-adoption` (planning), `ogx-entity-provider` (MODIFIED), `ai-catalog-entity-extensions` (ADDED source-relations)

### Summary

| Category                             | CRITICAL | WARNING | SUGGESTION |
| ------------------------------------ | -------- | ------- | ---------- |
| A Entity propagation                 | 0        | 0       | 1          |
| B Enum / vocabulary                  | 0        | 0       | 0          |
| C Semantic contradiction             | 0        | 0       | 0          |
| D Codebase & convention grounding    | 0        | 0       | 1          |
| E Namespace & cross-change ownership | 0        | 0       | 0          |
| F Template/copy-paste residue        | 0        | 0       | 0          |
| G Extended coherence                 | 0        | 0       | 0          |
| H Security lint                      | 0        | 0       | 0          |

All eight audit categories were evaluated against the complete artifact set and 8 sibling ownership claims across 3 workspaces. No category ran degraded.

### CRITICAL

- None

### WARNING

- None

### SUGGESTION

- **[A] Acceptance checklist item 3.2 missing supersession annotation** (`workspaces/boost/openspec/changes/ai-catalog-provider-adoption/acceptance-checklist.md`, line 109)
  Quote: `OGX model smoke → OCI skills pilot → MCP-registry validation later → every remaining provider`
  Item 3.1 (line 106) carries an inline `**Superseded 2026-12-08:**` annotation pointing to section 7's corrected NPX skills order, but item 3.2 retains the outdated OCI pilot order without the same inline supersession note. Section 7's blanket statement covers both, but the asymmetry may confuse a reader encountering 3.2 in isolation.
  **Recommendation:** Add a dated supersession annotation to item 3.2 (matching item 3.1's pattern) pointing to section 7's corrected order. Autofixable: yes.

- **[D] Config schema vs reader vs spec tension on optional `baseUrl`** (`workspaces/boost/plugins/ogx-entity-provider/config.d.ts`, line 34)
  Quote: `baseUrl?: string;`
  `config.d.ts` declares `baseUrl` as optional (`baseUrl?: string`), but `readOgxEntityProviderConfig` in `config.ts` uses `epConfig.getString('baseUrl')` which throws when the `ogx` block is present without `baseUrl`. The spec scenario "Use the local default endpoint" says the system uses `http://localhost:8321` when the config does not provide a base URL. The localhost default only activates when the entire `ogx` block is absent; a present block missing `baseUrl` throws instead.
  **Recommendation:** This is a code-level observation, not an artifact consistency issue. If the design intent is that `baseUrl` can be omitted within a present `ogx` block (consistent with the schema's `?` and the spec), update `config.ts` to use `getOptionalString` with the localhost fallback. If `baseUrl` is mandatory when the block is present, remove the `?` from the schema. The spec scenario wording is ambiguous — clarify which case it describes. Autofixable: no.

---

**Audit clean (no CRITICAL)** — 0 CRITICAL, 0 WARNING, 2 SUGGESTION.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.
