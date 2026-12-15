# AI Catalog source navigation

## ADDED Requirements

### Requirement: Navigable source relations card

The AI Catalog frontend SHALL contribute
`entity-card:ai-catalog/source-relations`. Assets with `sourcedFrom` relations
SHALL show a Source card linking to their source Locations; Locations with
`sourceOf` relations SHALL show Assets from this source links. The card SHALL
use catalog entity routes, omit duplicate targets and unrelated relations, and
omit itself when no applicable relations exist. It SHALL NOT classify Locations
as AI assets or require a discovery target.

#### Scenario: Asset source link

- **WHEN** an asset has a `sourcedFrom` relation
- **THEN** the card links to the referenced source Location's catalog page

#### Scenario: Source asset links

- **WHEN** a Location has `sourceOf` relations to imported assets
- **THEN** the card links to each distinct asset's catalog page

#### Scenario: Unrelated entity

- **WHEN** the entity has no applicable source relations
- **THEN** the source-relations card is not rendered
