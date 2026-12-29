# Open WebUI API compatibility

## Verification performed

The target `https://open-webui.mcplinux.dev` responded to `GET /api/config` with `Open WebUI` version `0.10.2` and `features.auth: true`. `GET /api/v1/auths/` and `/api/v1/models/list?page=1` returned HTTP 401 without credentials, as expected. The authenticated user interface and chat flow could not be exercised because no test account or API key was supplied.

The Expo SDK 58 project passes TypeScript, Expo dependency/configuration checks, and JavaScript bundle export for web, iOS, and Android. The browser preview was visually checked at a phone-sized viewport. This does not replace testing on physical devices. This fork mounts the listed router families in `backend/open_webui/main.py`. The server remains authoritative for role permissions, access grants, feature flags, and API-key endpoint restrictions. The client does not call administrator endpoints to infer or override permissions.

## Coverage matrix

| Web area | API family in this fork | Native status |
| --- | --- | --- |
| Authentication and account | `/api/v1/auths`, `/api/v1/users` | Password sign-in, session-token/API-key validation, secure local credential storage, and sign-out are implemented. Profile edits, password changes, time zone, OAuth, and LDAP flows are not implemented. |
| Home, chat, and shared chat | `/api/v1/chats`, `/api/v1/folders`, `/api/v1/models`, `/api/v1/tasks`, `/api/chat/completions` | Model selection, list/search/history, pinned/archived/shared filters, new chat, streamed send, stop, regenerate, upload, pin/archive/clone/share/delete are implemented. Folder management, rename, edit/branch, message feedback/tags, chat controls, server-side task-stop, and citation controls are not implemented. |
| Model selector and workspace | `/api/v1/models`, `/api/v1/configs`, `/api/v1/functions` | User-visible model listing and selection are implemented. Model/assistant CRUD, parameters, access grants, and valves are not implemented. |
| Prompts and presets | `/api/v1/prompts`, `/api/v1/configs`, `/api/v1/tasks` | API family mapped; no native prompt editor or preset screen yet. |
| Knowledge and retrieval | `/api/v1/knowledge`, `/api/v1/files`, `/api/v1/retrieval` | Uploading a chat attachment is implemented. Collections, directories, retrieval controls, sync, and reindex are not implemented. |
| Tools, functions, and skills | `/api/v1/tools`, `/api/v1/functions`, `/api/v1/skills`, `/api/v1/configs`, `/api/v1/terminals` | API families mapped; no native management or execution screens yet. |
| Files and data controls | `/api/v1/files`, `/api/v1/chats`, `/api/v1/knowledge`, `/api/v1/configs`, `/api/v1/utils` | Native document selection and file upload are implemented. File browsing, processing state, downloads, export/import, and deletion controls are not implemented. |
| Personal settings and memory | `/api/v1/users`, `/api/v1/auths`, `/api/v1/configs`, `/api/v1/memories`, `/api/v1/audio` | Account, server version, role, returned permission keys, connection check, and sign-out are shown. Preference, memory, audio, and data-control editors are not implemented. |
| Channels | `/api/v1/channels`, `/api/v1/users` | API family mapped; channel views, messages, threads, reactions, members, and webhooks are not implemented. |
| Notes | `/api/v1/notes`, `/api/v1/users` | Native list/search/create/edit/pin are implemented. Sharing/access grants and collaborative editing are not implemented. |
| Calendar and automations | `/api/v1/calendars`, `/api/v1/automations`, `/api/v1/models` | API families mapped; calendar/events/RSVP and schedule controls are not implemented. |
| Playground and media | `/openai`, `/ollama`, `/api/v1/images`, `/api/v1/audio`, `/api/v1/models` | API families mapped; completion playground, image generation/editing, recording, transcription, and speech playback are not implemented. |
| Administrator users and groups | `/api/v1/users`, `/api/v1/groups`, `/api/v1/auths` | API families mapped; no native user/group administration, role changes, or user preview yet. |
| Administrator configuration | `/api/v1/configs`, `/api/v1/auths`, `/api/v1/knowledge`, `/api/v1/audio`, `/api/v1/images`, `/api/v1/retrieval`, `/api/v1/pipelines`, `/api/v1/terminals`, `/api/v1/utils`, `/ollama`, `/openai` | API families mapped; native configuration editors are not implemented. No configuration export is displayed because it can contain sensitive values. |
| Analytics and evaluations | `/api/v1/analytics`, `/api/v1/evaluations`, `/api/v1/models` | API families mapped; dashboards, feedback management, leaderboard, and evaluation settings are not implemented. |

## Contract notes

- Password login uses `POST /api/v1/auths/signin` with `{ email, password }`; session recovery validates the bearer token with `GET /api/v1/auths/`. Trusted-header/proxy identity, OAuth, and LDAP sign-in are not implemented.
- The server's `/api/config` response is public and provides the Open WebUI name/version and basic auth feature flags. Feature-specific availability is still decided by the protected endpoint.
- Chat streaming uses the Open WebUI-compatible `POST /api/chat/completions` route with its `chat_id`, message IDs, `parent_id`, and `user_message` metadata. The mobile client reads server-sent events via Expo's streaming fetch API.
- The native Stop control aborts the active network stream. A separate server task-stop request is not currently wired because the task identifier/event lifecycle is not implemented in the client.
- The API-key entry path sends that key as a bearer credential to the same endpoints. If the server restricts an endpoint, the resulting 403 is surfaced; no workaround is attempted.
- The current fork exposes no dedicated chat-title rename route in `backend/open_webui/routers/chats.py`; rename is therefore left unavailable instead of being simulated as a local-only change.
- Full authenticated compatibility, streaming behavior on physical iOS/Android devices, actual file processing, and session-expiry behavior during a long stream still require testing with an authorized test account and a device build.
