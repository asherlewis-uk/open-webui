# Open WebUI Native

An Expo / React Native client for an existing Open WebUI server. It uses the existing HTTP API directly; it does not embed the web interface or add a backend.

## Run

```sh
cd mobile
npm install
npm run start
```

Use the Expo development client or Expo Go on a device. The web renderer is only a development preview; it uses React Native Web screens and controls. Browser preview keeps credentials in memory for that tab only; native builds store them in the device secure store.

## Connect

The connection screen starts with `https://open-webui.mcplinux.dev`. Users can change the server address and authenticate with password sign-in, a session token, or an API key. The app stores the resulting credential and server address in Expo SecureStore. Passwords are sent only to the server's sign-in endpoint and are not persisted.

API-key endpoint restrictions and user permissions are enforced by Open WebUI. A rejected request is shown as a permission or endpoint-access error; the app does not retry with another credential or route.

## Implemented in this release

- HTTPS and Open WebUI version discovery.
- Secure credential restore, validation, sign-out, and session-expiry handling.
- Model discovery and selection.
- Conversation list, search, pinned/archived/shared filters, and open history.
- New chats, streaming responses, stop, regenerate, native file picker and uploads.
- Conversation pin, archive, clone, share, and delete actions.
- Markdown message rendering.
- Notes list, search, create, edit, and pin.
- Native navigation, keyboard avoidance, safe-area layout, haptics, accessibility labels, and confirmation for deletion/sign-out.

See `COMPATIBILITY.md` for API route mapping and explicit coverage gaps.
