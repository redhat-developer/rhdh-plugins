---
'@red-hat-developer-hub/backstage-plugin-scorecard-backend-module-github': minor
'@red-hat-developer-hub/backstage-plugin-scorecard': minor
---

Add 15 new GitHub scorecard metrics (16 total including existing `github.openPRs`) with rolling 7d/24h windows and omitted empty ratios.

**Backend** (`scorecard-backend-module-github`):

**Issue counts** (`github.issues`; shipped `github.openPRs` unchanged):

- Currently open issues (not PRs)
- Issues opened in the last 7 days
- Issues closed in the last 7 days

**PR counts** (`github.pullRequests`):

- PRs opened in the last 7 days
- PRs closed in the last 7 days

**PR lifecycle** (`github.prLifecycle`): average days from PR creation to first review, first approval, and merge, for PRs whose corresponding event occurred in the last 7 days.

- Average time to first review (days)
- Average time to first approval (days)
- Average time to merge (days)

**GitHub Actions** (`github.actions`): started (`run_started_at`), successful/failed completions (`updated_at`), and success ratios (7d / 24h). Cancelled and skipped runs are excluded from ratios; empty ratios are omitted.

- Workflow runs started in the last 7 days
- Successfully completed runs in the last 7 days
- Failed runs in the last 7 days
- Success ratio for 7 days (percentage)
- Success ratio for 24 hours (percentage)

**CI pass rate** (`github.prPassRate`): first-push CI pass rate for PRs opened in 7d / 24h (all statuses passed on the first push). PRs without CI are excluded; omitted when no PRs with CI exist in the window.

- First-time CI pass rate for 7 days (percentage)
- First-time CI pass rate for 24 hours (percentage)

**Frontend** (`scorecard`): add English translation keys and de/es/fr/it/ja locale strings for the new GitHub metric titles and descriptions so the UI can display them.
