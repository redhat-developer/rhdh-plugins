# ai-resource-entity-page Specification

## Purpose

Defines the `AiResource` entity page, including its TechDocs tab. Synced from the archived change `ai-resource-catalog-entity-kind` (delivered in RHDH 2.1). The conditional Docs-tab behavior was not implemented; that limitation is recorded in the non-normative [Known limitations](#known-limitations-non-normative) section.

## Requirements

### Requirement: AiResource entity detail page rendered via standard catalog layout

The system SHALL render a detail page for AiResource entities using the existing Backstage catalog `EntityPage` layout.

#### Scenario: Entity detail page loads for AiResource kind

- **WHEN** a user navigates to the catalog URL of an AiResource entity
- **THEN** the standard entity detail page renders with the entity metadata visible

#### Scenario: Entity page displays for both git/HTTPS and OCI sourced entities

- **WHEN** an AiResource entity has a git/HTTPS or OCI `backstage.io/source-location`
- **THEN** the same entity page layout renders for both and the location display adapts to the source type

---

### Requirement: Asset location rendered from `backstage.io/source-location`

The entity detail page SHALL display the asset location from `backstage.io/source-location` as either a clickable link for git/HTTPS sources or copyable text for OCI sources.

#### Scenario: Git/HTTPS location displayed as clickable link

- **WHEN** an AiResource entity has `backstage.io/source-location: url:https://…`
- **THEN** the entity page shows the URL as a clickable link

#### Scenario: OCI location displayed as copyable text

- **WHEN** an AiResource entity has `backstage.io/source-location: url:oci://…`
- **THEN** the entity page displays the OCI URI as copyable text with a copy-to-clipboard affordance (not as a normal browser navigation link)

#### Scenario: Location label indicates source type

- **WHEN** the entity page renders the asset location
- **THEN** the display indicates whether the source is a git/HTTPS URL or an OCI image reference

---

### Requirement: Relationships graph displayed via standard catalog graph viewer

The entity detail page SHALL include the standard catalog relationships graph showing any declared relations between the AiResource entity and other catalog entities.

#### Scenario: Graph card rendered on entity page

- **WHEN** a user views an AiResource entity detail page
- **THEN** the relationships graph card is present

#### Scenario: Graph empty when no relations declared

- **WHEN** an AiResource entity declares no relations
- **THEN** the graph card renders an empty graph rather than disappearing from the page

---

### Requirement: TechDocs displayed when `techdocs-ref` annotation is present

If an AiResource entity declares `metadata.annotations["backstage.io/techdocs-ref"]`, the entity detail page SHALL include a TechDocs tab that renders the referenced documentation. This requirement does not cover hiding the tab when the annotation is absent; see [Known limitations](#known-limitations-non-normative).

#### Scenario: TechDocs tab present when annotation is set

- **WHEN** an AiResource entity declares `backstage.io/techdocs-ref`
- **THEN** the entity page includes a Docs tab and renders the TechDocs content

## Known limitations (non-normative)

This section is informational. It records behavior that was planned but not delivered. It does not add requirements.

### Docs tab is not hidden when `techdocs-ref` is absent

The archived change planned to hide the Docs tab when an AiResource entity does not declare `backstage.io/techdocs-ref`. Conditional entity-page routing was not implemented, so the tab is still shown when the annotation is absent. Tasks 4.4 and 4.4b in the archived [`ai-resource-catalog-entity-kind` tasks](../../changes/archive/2026-12-07-ai-resource-catalog-entity-kind/tasks.md) stay unchecked.

Disposition: maintainer @gabemontero accepted this as a closeout limitation on 2026-12-07 ([#5845](https://github.com/redhat-developer/rhdh-plugins/issues/5845)). The acceptance means the gap does not block archival; it does not mean the behavior was implemented.

Historical scenario (from the archived change; not delivered):

> **Scenario: TechDocs tab absent when annotation is not set**
>
> - **WHEN** an AiResource entity does not declare `backstage.io/techdocs-ref`
> - **THEN** no Docs tab is shown
