---
'@red-hat-developer-hub/backstage-plugin-agentic-chat-backend': minor
'@red-hat-developer-hub/backstage-plugin-agentic-chat-common': minor
---

Enable streaming for `POST /v1/agent/run`. The backend now sets `streaming: true` on every request to LCORE and returns `200 OK` with a `text/event-stream` body instead of `202 Accepted` with JSON. `AgentExecutionInput` gains a required `streaming: true` field.
