# REFRESH.md — IxD & Design Refresh Brief (owner-confirmed 2027-01-01)

This file is the complete brief for the agent executing the refresh. Read it
whole before touching anything. The owner (Asher) confirmed this scope
word-for-word on 2027-01-01.

## The use case

The owner runs his own Open WebUI — his data, self-hosted, backend unchanged.
What he does not accept is the stock mobile web/PWA experience. He tried a
native client (see `mobile/`) and concluded: **reskinning the CSS and
optimizing the PWA is the optimal choice.** This refresh is that conclusion,
executed against the real web app.

Delivery loop (already live and proven): this fork's GitHub Docker workflow
builds `ghcr.io/asherlewis-uk/open-webui`, which is swapped onto the owner's
live instance. Your output is commits on `main`. Nothing else ships it.

## What "refresh" means here

The entire IxD and design refresh of the web app in `src/` — not a rebrand,
not a logo swap, not new features, not a slice. First open of the result is
the finished thing across **all 9 surfaces**:

1. Chat list (folders, pinned, recent, swipe affordances)
2. Active conversation (streaming, actions, `@/#//` composer autofill)
3. Model selector & parameters
4. System presets
5. Knowledge collections & create flow
6. Tools & functions
7. Notes
8. Settings & personal preferences
9. Permission-gated Admin surfaces

## The spec (already in this repo)

`design/` is the locked design & IxD reference — read all of it first:

- `design/README.md` — the locked contract (thermal budget, spacing,
  ergonomics, wait-time governance, surface list)
- `design/metal.css` — Obsidian / Orchid / Volt tokens and component states
- `design/open-webui-metal-preview.html` — the visual target, 9 surfaces
- `design/components/tokens.ts` — typed tokens

**Critical:** `metal.css` classes (`.metal-card`, `.ow-bubble-ai`, …) do not
exist in the app's DOM. It is a spec to translate onto the app's real
elements, Tailwind theme, and CSS variables — never copy-paste it in and
call it done. The app's global stylesheet is `src/app.css` (Tailwind v4).
`backend/open_webui/static/custom.css` is upstream's sanctioned custom-CSS
hook (currently empty, already referenced by the built `index.html`); it may
carry part of the theme layer, but component behavior lives in `src/`.

Non-negotiable contract points:

- 60/30/10 thermal budget: 60% Obsidian ground, 30% Smoked Orchid depth,
  10% Acid Volt for primary signals / active / focus / streaming only
- Machined metal, not flat fills: specular catch-lights, inner bevels, depth
- Spacing scale 4/8/12/16/24/32/48px; controls never collapse to viewport edges
- ≥44×44pt touch targets; ≥16px input font (iOS zoom); thumb-zone floating
  composer; bottom sheets at 35%/60%/92% detents; toasts clear of the
  safe area and the IME
- Wait-time governance: <2s nothing; ≥2s ThinkingOrb inline beside status;
  >3s BorderBeam on the working composer/card
- `prefers-reduced-motion` fallbacks for every animation you add

## PWA layer (part of the refresh, not an extra)

- Proper icon set: real 192/512 (and maskable) icons in the metal treatment —
  the current manifest reuses one 500×500 logo for every purpose
- Splash / apple-touch assets consistent with the theme
- A working service worker: app-shell caching for the installed-PWA feel.
  Investigate what this codebase already has before adding anything.
  **Never cache `/api/` or any authenticated response.**
- App name in the manifest is the owner's call. Do not invent one; if he has
  not given one by the time you reach it, leave the name fields as they are
  and flag it as an open item in your report.

## Hard boundaries

- `backend/` behavior, API contracts, DB schema, auth flows: **untouched**
  (the one exception is `backend/open_webui/static/custom.css` if you use
  that hook, and static branding assets for icons/splash)
- `mobile/`, `design/`, `.github/`: untouched
- No new features, no removed features, no changed information architecture —
  same app, refreshed interaction and design
- Note `backend/open_webui/static/BRANDING.md`: upstream's license restricts
  altering Open WebUI branding. Style and interaction are the job; do not
  strip or replace upstream attribution/branding beyond the PWA icon/name
  layer described above

## Gates (report raw output for each)

- `npm run check` — svelte-check: no new errors over baseline (report the
  baseline count first if it is not zero)
- `npm run build` — succeeds
- `npm run test:frontend` — passes

## Commits

- Work on `main` only. No branches, no PRs.
- One commit = one concern, honestly labelled
  (`style(theme): …`, `feat(ixd): …`, `feat(pwa): …`). Never bundle the
  theme layer, a component IxD change, and PWA work into one commit.
- Push `main` as part of closeout. The Docker workflow does the rest.

## Your report back (the only thing the owner carries back)

- Per surface: what changed, in product language, one line each
- Gate outputs (the actual tail of each command)
- The commit list with SHAs
- Open items, if any (e.g. the PWA name), named plainly — never silently
  decided for the owner
