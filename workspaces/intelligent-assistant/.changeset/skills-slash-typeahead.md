---
'@red-hat-developer-hub/backstage-plugin-intelligent-assistant': minor
---

Add a Skills typeahead to the chat input using the PatternFly slash-command pattern. Typing `/` lists available skills from `GET /v1/skills`, filters by name or description, and supports keyboard and pointer selection while preserving message context. Show loading, empty, no-match, request-error, and permission-denied states without blocking chat, using the existing `intelligent-assistant.skills` permission. Localize the menu and status messages in German, Spanish, French, Italian, and Japanese, and document how to use the suggestions and configure access. Skill command names and descriptions remain as supplied by the server.

The shared Lightspeed GET helper now preserves HTTP status in an internal `HttpError` for all endpoints that use it, allowing Skills requests returning HTTP 403 to show the permission-denied message.

Keep long skill lists scrollable and limit descriptions to two lines, with the full description available in a tooltip. Keep the group title reachable when scrolling or navigating back to the first skill.

Preserve the native multiline textbox semantics of the chat input and expose the highlighted skill as the selected suggestion to assistive technology.
