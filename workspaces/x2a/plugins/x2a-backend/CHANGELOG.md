# @red-hat-developer-hub/backstage-plugin-x2a-backend

## 2.2.1

### Patch Changes

- 6e7679a: Generate AAP Config-as-Code during Publish and add a Scaffolder action for publishing the generated files to an AAP configuration repository.
- 24c4e72: Restore the AAP project sync and link in the publish phase.
- Updated dependencies [6e7679a]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@2.2.1
  - @red-hat-developer-hub/backstage-plugin-x2a-node@1.1.2

## 2.2.0

### Minor Changes

- b84dc8d: Add a backend-powered search box to the project list. It matches, case-insensitively, the project name and the source/target repository URL and branch, and works together with pagination and sorting.

### Patch Changes

- Updated dependencies [b84dc8d]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@2.2.0
  - @red-hat-developer-hub/backstage-plugin-x2a-node@1.1.1

## 2.1.0

### Minor Changes

- 5a6d789: Show migration progress, module errors, and token totals for the projects a user can already see, and sort the Conversion Hub table by modules in error.
- aa44c81: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- c1ea707: Add an Edit in Codespaces action beside GitHub migrated sources, using the target branch and Ansible devcontainer configuration. Copy the generated Ansible devcontainer configuration into the target repository and include it in the migration commit. Also match Ansible role-name sanitization in migration jobs and prefer rebased job output when resolving repository conflicts.
- 7e2889e: Use separate naming rules for converter-generated migration-plan filenames and Ansible role paths based on PR https://github.com/x2ansible/x2a-convertor/pull/311
- 1f60858: Enforce rule content limits: max 50,000 characters per rule description, and max 50,000 total characters across all rules accepted by a project
- a60871e: Fix project creation failing when an LLM credential in `x2a.credentials.llm` is not a string.

  Values under `x2a.credentials` are read from app-config without schema coercion, so an
  unquoted YAML scalar such as `MAX_TOKENS: 32000` reached the Kubernetes API as a number
  and made it reject the entire project Secret with `cannot unmarshal number into Go struct
field Secret.stringData of type string`. The user saw only a generic HTTP 400 during
  project creation. String, boolean, and finite numeric `stringData` values are
  now coerced to strings. Null or undefined values (from an env var that was never
  substituted) are dropped. Nested values and integers too large to represent
  exactly are rejected instead of being written into the Secret.

- 5210da4: Fix migrated source artifact paths to be relative to the target repository and reuse the normalized Ansible role path across migrate and publish phases.
- 4891c02: Add optional SMP-like Kubernetes Job deployment patches for X2A jobs.
- Updated dependencies [c1ea707]
- Updated dependencies [5a6d789]
- Updated dependencies [1f60858]
- Updated dependencies [aa44c81]
- Updated dependencies [4891c02]
- Updated dependencies [a2facc9]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@2.1.0
  - @red-hat-developer-hub/backstage-plugin-x2a-node@1.1.0

## 2.0.1

### Patch Changes

- 769d370: Improve module page UX
- 6db5c1d: implemented adversarial agents
- 3bf5e1b: Downstream phase jobs are automatically marked as stale when an upstream phase completes successfully.
- e9329b1: run adversarial phase from /workspace to avoid permission denied
- Updated dependencies [6db5c1d]
- Updated dependencies [3bf5e1b]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@2.0.1
  - @red-hat-developer-hub/backstage-plugin-x2a-node@1.0.1

## 2.0.0

### Major Changes

- 20421e9: Updating x2a plugins to RHDH 1.10, including NFS for testing.

### Patch Changes

- 9be2af5: change publish phase actions order
- a408de5: Add gitignore detection logging in x2a job script cleanup
- Updated dependencies [20421e9]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@2.0.0
  - @red-hat-developer-hub/backstage-plugin-x2a-node@1.0.0

## 1.6.0

### Minor Changes

- 2a40df0: The user can newly update the project migration plan in an external flow and then let the X2A resync the module list changes.

### Patch Changes

- 9cc09db: Show attempt counter for repeated executions of phases.
- 72b56e4: Migration scripts must be self-contained, refactoring project-naming logic to work in dynamic plugins.
- Updated dependencies [9cc09db]
- Updated dependencies [2a40df0]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@1.4.0
  - @red-hat-developer-hub/backstage-plugin-x2a-node@0.4.0

## 1.5.0

### Minor Changes

- e887fb4: Added "Edit project" action.

### Patch Changes

- 7a130c5: Extract `ArtifactKind` value object to replace raw artifact-type string comparisons, fragile casts, and duplicated Zod enums.
- b32708f: Refactored callback token handling into a self-validating `CallbackToken` class that encapsulates generation, HMAC signing, and signature verification.
- f13f2c5: feat(x2a): Add `Rules` API

  This add a way to create into the init phase the x2a-rules introduced on x2a-convertor, and take advantage of the INPUT-AGENTS.md and EXPORT-AGENTS.md

  Summary of Changes:
  - New /rules/ api endpoints. (only admin can add it)
  - New Configmap on init phase.
  - Small changes on the script template.
  - New MCP tool to list all rules: x2a-list-rules (Also updated the project create)
  - Change on CSV to support rules.

- daaea27: Changed the project to be source-technology agnostic. Rephrasing all texts from being Chef-oriented to more generic variants. There is explicit mapping from free-form agentic findings to the new SourceTechnology enum (normalizeSourceTechnology.ts).
- 2590450: Replace hardcoded file copies with git-based `copy_changed_files` in the job script. This uses git to detect new and modified files instead of per-phase hardcoded `cp` commands, ensuring no output files are missed. The function always excludes `.x2a-telemetry.json` from copied output.
- 8d71b85: Removing Abbreviation from project's details. Replaced by project directory calculated from the project's name.
- Updated dependencies [7a130c5]
- Updated dependencies [e887fb4]
- Updated dependencies [b32708f]
- Updated dependencies [f13f2c5]
- Updated dependencies [daaea27]
- Updated dependencies [8d71b85]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@1.3.0
  - @red-hat-developer-hub/backstage-plugin-x2a-node@0.3.0

## 1.4.2

### Patch Changes

- 321f6dd: Stream logs in real-time as backend jobs produce them. Exclude row numbers from copy selection.
- Updated dependencies [f45644b]
  - @red-hat-developer-hub/backstage-plugin-x2a-node@0.2.2

## 1.4.1

### Patch Changes

- 484583b: Added x2a-list-modules MCP tool listing modules by projectId.
- Updated dependencies [484583b]
  - @red-hat-developer-hub/backstage-plugin-x2a-node@0.2.1

## 1.4.0

### Minor Changes

- ff39f9a: Add x2a-mcp-extras backend plugin exposing MCP tools for AI clients, x2a-dcr frontend plugin for RHDH 1.9 DCR OAuth consent flow, and x2a-node shared node-library. Refactor x2a-backend to use shared service refs from x2a-node via a feature loader.

### Patch Changes

- 1f6770f: Move project directory naming logic from bash to TypeScript Project value object
- 5413f1d: Fix git push for new target branches by tracking branch creation state
- Updated dependencies [ff39f9a]
  - @red-hat-developer-hub/backstage-plugin-x2a-node@0.2.0
  - @red-hat-developer-hub/backstage-plugin-x2a-common@1.2.1

## 1.3.1

### Patch Changes

- cc4e98e: Removed blockOwnerDeletion: true from the ownerReference in KubeService.ts. This field is unnecessary for our use case - it only controls whether the garbage collector should block deletion of the owner (Job) until the dependent (Secret) is removed first.

## 1.3.0

### Minor Changes

- 53a0ccf: Bump all dependencies to match RHDH 1.9.3

### Patch Changes

- 76f016c: Improve error propagation in job script: consolidate error handling into run_x2a function with default message and appended error details, add command logging, and refactor publish-aap to use the shared error handler.
- de2a283: Fix SCM token leak in committed files: improve URL credential sanitization regex to handle user:token@host patterns and extend file type coverage to include markdown files
- Updated dependencies [53a0ccf]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@1.2.0

## 1.2.0

### Minor Changes

- 6f5bfca: Implement sorting by project status.

## 1.1.0

### Minor Changes

- 613b44e: Forced minor version bump.

### Patch Changes

- 50fa945: Adding Project Details Page and fixing issues in the Module Details Page.
- 36a5e1a: Bugfix - failures in git clone and init-phase are propagated to the UI.
- f763734: Split testsuites for better parallelization on local dev machines.
- 7565e2e: Add the Cancel phase migration action.
- e9f35e2: The user can newly bulk-create conversion projects from an uploaded CSV file.
- Updated dependencies [4fb1a6e]
- Updated dependencies [613b44e]
- Updated dependencies [50fa945]
- Updated dependencies [7565e2e]
- Updated dependencies [f3f900e]
- Updated dependencies [5d26b30]
- Updated dependencies [e9f35e2]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@1.1.0

## 1.0.2

### Patch Changes

- 01999f1: Introducing projects by groups. Additional RBAC hardening.
  - require x2a permissions to access the UI
  - enforce better the x2a permissions on the endpoints
  - projects can be optionally owned by a Backstage group, still defaults to the logged-in user

- Updated dependencies [0c598fb]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@1.0.2

## 1.0.1

### Patch Changes

- 4465f5c: Adding ModulePage with details, former phase retrigger and logs.
- 3c49eed: The Create Project action collects source and target repos. Internally, both are persisted on the Project's level, while the /run endpoints receive fresh (non-expired) tokens only.
- 4aae07f: Splitting X2ADatabaseService tests into multiple files. Adding coverige for some of the missing flows.
- b7862f2: Adding collapsible row detail to the Project List.
- bf9212b: Add module and project status.
- e9964fb: The user prompt is removed except for the project init phase.
- a97b036: Add GET /projects/:projectId/modules/:moduleId handler
- 877acc1: added GET '/projects/:projectId/modules' endpoint
- f4f63b9: Refactor router for better maintainability - split to multiple files.
- Updated dependencies [2fc6542]
- Updated dependencies [4465f5c]
- Updated dependencies [3c49eed]
- Updated dependencies [b7862f2]
- Updated dependencies [bf9212b]
- Updated dependencies [e9964fb]
- Updated dependencies [a97b036]
- Updated dependencies [877acc1]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@1.0.1

## 1.0.0

### Major Changes

- 80da471: Initial commit

### Minor Changes

- 1ba6994: Implemented Job Resource with Kubernetes integration, including:
  - Job database table with phase tracking and project/module associations
  - REST API endpoints for running init/analyze/migrate/publish phases
  - Kubernetes Job and Secret resource management via KubeService
  - Two-secret architecture for project and job credentials
  - Configuration support via app-config.yaml with environment variable substitution
  - Default LLM_MODEL fallback constant

### Patch Changes

- 11cc305: Enables tests on both the SQLite and PostgreSQL.
- c0449a6: The UI shows projects list with sorting and pagination.
- 2cfc56c: Add configuration for GitHub auth provider in the DEV env
- b3f7edd: Adding full Bacstage instance for development
- 509b858: Adding pagination and filtering by permissions to the GET|POST /projects and GET /project/[id] endpoints.
- aacc903: Added DB tables for Modules and Jobs.
- Updated dependencies [80da471]
- Updated dependencies [11cc305]
- Updated dependencies [c0449a6]
- Updated dependencies [2cfc56c]
- Updated dependencies [b3f7edd]
- Updated dependencies [509b858]
- Updated dependencies [aacc903]
  - @red-hat-developer-hub/backstage-plugin-x2a-common@1.0.0
