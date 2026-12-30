# Open WebUI Mobile Client — Locked Design & IxD Reference

This directory contains the final locked visual design, interaction architecture, and standalone metal styling assets for the custom Open WebUI mobile client (`mobile/`).

## Files

- [`open-webui-metal-preview.html`](./open-webui-metal-preview.html) — Self-contained interactive HTML preview showing all 9 Open WebUI surfaces with bundled `libraries.dev` Pro components (`MetalFx`, `BorderBeam`, `ThinkingOrb`, `VoiceBeam`, `BotAvatar`, `Liquid`, `ImageGeneration`). Open directly in any browser; works completely offline.
- [`metal.css`](./metal.css) — Standalone CSS implementing the Obsidian / Orchid / Volt thermal atmosphere, machined liquid-metal cards/sheets/inputs/buttons/glyphs, explicit spacing scale, component states (`default`, `hover`, `active`, `disabled`, `streaming`), swipe affordances, 3D spatial deck, and `prefers-reduced-motion` fallbacks. No external Pro registry required.
- [`components/tokens.ts`](./components/tokens.ts) — Typed TypeScript design tokens, mobile IxD thresholds, haptic mappings, and exact `libraries.dev` Pro preset parameters for Expo / React Native (`mobile/`).
- [`components/MetalPrimitives.tsx`](./components/MetalPrimitives.tsx) — Reference React metal surface/button/glyph primitives paired with `metal.css`.

## Locked Design & IxD Contract

1. **60 / 30 / 10 Thermal Budget**: 60% Obsidian ground (`#040101` / `#0c0405`), 30% Smoked Orchid haze & depth (`#9c5c81` / `#e090c0`), 10% Acid Volt (`#eeff41`) strictly for primary signals, active states, focus rings, and live streaming.
2. **Machined Metal, Not Flat Fills**: Cards, sheets, inputs, buttons, and glyphs carry top-edge specular catch-lights, inner bevel highlights, and depth shadows.
3. **Explicit Spacing Scale**: `4 / 8 / 12 / 16 / 24 / 32 / 48px` with consistent outer gutters and card padding; never collapse controls to viewport edges.
4. **Mobile Ergonomics**: `>= 44x44pt` touch targets, `>= 16px` input font size, thumb-zone floating composer & bottom sheets (`35% / 60% / 92%` detents), and top-safe-area toasts (never occluded by mobile IME).
5. **Wait-Time Governance**: `< 2s` no orb/beam; `>= 2s` `ThinkingOrb` inline beside status text; `> 3s` `BorderBeam` active on the working composer/card.
6. **9 Covered Surfaces**: Chat list (folders, pinned, recent, swipe affordances), Active conversation (streaming, actions, `@/#//` composer autofill), Model selector & parameters, System presets (3D spatial deck), Knowledge collections & create flow, Tools & functions, Notes, Settings & personal preferences, and Permission-gated Admin surfaces.
