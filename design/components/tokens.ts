/**
 * Locked Obsidian / Orchid / Volt Metal Design Tokens & Mobile IxD Contract
 * Framework-agnostic TypeScript tokens for Expo / React Native & Web.
 * Zero external libraries.dev Pro account required at build time.
 */

export const THERMAL_COLORS = {
  // 60% Obsidian Ground (OLED first)
  obsidian950: '#040101',
  obsidian900: '#0c0405',
  obsidian850: '#14090a',
  obsidian800: '#201014',
  obsidian700: '#381e28',

  // 30% Smoked Orchid Depth
  orchid700: '#6b3b57',
  orchid500: '#9c5c81',
  orchid400: '#e090c0',

  // 10% Acid Volt Signal ONLY
  volt: '#eeff41',
  volt400: '#d2ff00',
  voltDeep: '#c8e000',

  // Ink & Semantics
  ink: '#faf6f6',
  inkMuted: 'rgba(250, 246, 246, 0.64)',
  inkFaint: 'rgba(250, 246, 246, 0.40)',
  error: '#f87171',
} as const;

export const METAL_SURFACES = {
  sheetBg: 'rgba(12, 4, 5, 0.88)',
  cardBg: 'rgba(255, 255, 255, 0.06)',
  cardActiveBg: 'rgba(238, 255, 65, 0.14)',
  inputBg: 'rgba(6, 2, 2, 0.92)',
  composerBg: 'rgba(18, 8, 10, 0.94)',
  rimBorder: 'rgba(255, 255, 255, 0.11)',
  rimHighlight: 'rgba(255, 255, 255, 0.24)',
  rimVolt: 'rgba(238, 255, 65, 0.45)',
  rimOrchid: 'rgba(224, 144, 192, 0.36)',
} as const;

export const SPACING = {
  s1: 4,
  s2: 8,
  s3: 12,
  s4: 16,
  s6: 24,
  s8: 32,
  s12: 48,
} as const;

export const RADII = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const MOBILE_IXD = {
  minTouchTargetPt: 44,
  minInputFontPx: 16, // Prevents iOS Safari auto-zoom on focus
  sheetDetents: { peek: 0.35, half: 0.6, full: 0.92 },
  toastAnchor: 'top-safe-area', // Never occluded by mobile keyboard
  waitThresholdsMs: {
    instantMax: 2000, // < 2s: no orb, no beam
    thinkingOrbMin: 2000, // >= 2s: ThinkingOrb inline beside label
    borderBeamMin: 3000, // > 3s: BorderBeam active on working element
  },
  haptics: {
    send: 'light',
    stop: 'rigid',
    detentTick: 'selection',
    longPressMessage: 'medium',
    copySuccess: 'notificationSuccess',
    serverError: 'notificationError',
  },
} as const;

/**
 * Exact libraries.dev Pro preset parameters used in open-webui-metal-preview.html
 * so native or custom shaders match the locked preview verbatim.
 */
export const LIBRARIES_PRO_PRESETS = {
  metalFx: {
    preset: 'chromatic',
    theme: 'dark',
    strength: 0.88,
    colorTint: '#88ccff2e',
    shiftRed: 0.75,
    shiftBlue: 0.75,
    repetition: 2,
    softness: 0.09,
  },
  borderBeam: {
    streaming: { size: 'line', colorVariant: 'forest', theme: 'dark', borderRadius: 28, duration: 2.3, strength: 0.92 },
    focus: { size: 'pulse-outside', colorVariant: 'sunset', theme: 'dark', borderRadius: 28, duration: 2.8, strength: 0.9 },
  },
  thinkingOrb: {
    inlineSize: 20,
    theme: 'dark',
    color: '#eeff41',
  },
  voiceBeam: {
    overlayType: 'mobile',
    chipType: 'pill',
    theme: 'dark',
  },
  imageGeneration: {
    preset: 'pixels-organic',
    theme: 'dark',
    cardBg: '#080202',
    colors: ['#eeff41', '#e090c0', '#9c5c81', '#6b3b57', '#241317', '#faf6f6'],
  },
} as const;
