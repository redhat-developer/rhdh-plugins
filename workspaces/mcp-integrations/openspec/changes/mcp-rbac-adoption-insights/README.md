# RHDHPLAN-1979 — RBAC and Adoption Insights MCP actions

This complete OpenSpec change was ported from
[agentic-feature-refinement PR #67](https://github.com/redhat-developer/agentic-feature-refinement/pull/67)
(source commit `0348c3b2fbad637f43a02b22ddc0c5b2603a2344`). It includes the proposal,
feature-description draft, design, both capability specs, all 46 implementation
tasks, and the refinement journal.

The change uses `openspec/changes/<change-name>/` and the standard `spec-driven`
schema, matching the `ai-integrations` and `boost` workspaces. Only the schema
name was adapted; the planning artifacts retain their source content. Paths
such as `openspec/specs/` in those artifacts are relative to this workspace.

This is planning material for 13 RBAC actions and two Adoption Insights actions,
packaged as independent plugins using the existing Backstage MCP framework.
Implementation remains outstanding. The feature-description file is a proposed
Jira update, not a claim about the issue's current contents.

Run from `workspaces/mcp-integrations`:

```sh
openspec validate mcp-rbac-adoption-insights --strict
openspec status --change mcp-rbac-adoption-insights
```
