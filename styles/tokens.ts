/**
 * Centralized design tokens calibrated against ./reference/*.png arctic palette.
 * Sampled reference ranges:
 *   Shadows / Dark Fog: #3F4553 - #585E6C -> fogDark #4E5466
 *   Mid Fog:            #818692 - #9CA0AC -> fogMid  #8D93A5
 *   Light Fog / Sky:    #A3A8B3 - #BAC0CB -> fogLight #B9BDCA
 *   Snow / Frost:       #CED4DE - #E4E8F1 -> snowHighlight #E4E8F1
 */
export const tokens = {
  colors: {
    fogDark: "#4E5466",
    fogDeep: "#222734",
    fogMid: "#8D93A5",
    fogLight: "#B9BDCA",
    snowHighlight: "#E4E8F1",
    iceGlow: "#CFE4FF",
    textWhite: "#FFFFFF",
    lemon: "#FFF21A",
    burgundy: "#A31C1B",
    scrimSurface: "rgba(24, 29, 40, 0.72)",
    scrimBorder: "rgba(228, 232, 241, 0.24)",
  },
  fonts: {
    display: ["var(--font-unbounded)", "ui-sans-serif", "system-ui", "sans-serif"],
    mono: ["var(--font-jetbrains-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
  },
  spacing: {
    "page-x": "clamp(1.125rem, 3.6vw, 3.5rem)",
    "section-y": "clamp(4.5rem, 8vw, 7.5rem)",
    "card-pad": "clamp(1.25rem, 3vw, 2.25rem)",
  },
  radii: {
    hud: "0.375rem",
    panel: "0.75rem",
    pill: "9999px",
  },
  layout: {
    maxWidth: "86rem",
  },
} as const;

export type DesignTokens = typeof tokens;
