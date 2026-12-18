import type { Config } from "tailwindcss";
import { tokens } from "./styles/tokens";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./data/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "fog-dark": tokens.colors.fogDark,
        "fog-deep": tokens.colors.fogDeep,
        "fog-mid": tokens.colors.fogMid,
        "fog-light": tokens.colors.fogLight,
        snow: tokens.colors.snowHighlight,
        "ice-glow": tokens.colors.iceGlow,
        "text-white": tokens.colors.textWhite,
        lemon: tokens.colors.lemon,
        burgundy: tokens.colors.burgundy,
      },
      fontFamily: {
        display: [...tokens.fonts.display],
        mono: [...tokens.fonts.mono],
        sans: [...tokens.fonts.mono],
      },
      spacing: {
        "page-x": tokens.spacing["page-x"],
        "section-y": tokens.spacing["section-y"],
        "card-pad": tokens.spacing["card-pad"],
      },
      borderRadius: {
        hud: tokens.radii.hud,
        panel: tokens.radii.panel,
        pill: tokens.radii.pill,
      },
      maxWidth: {
        site: tokens.layout.maxWidth,
      },
    },
  },
  plugins: [],
};

export default config;
