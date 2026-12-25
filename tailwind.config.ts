import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        imperial: {
          bg: "#09090b",
          surface: "#111114",
          card: "#16161a",
          border: "#27272a",
          red: "#dc2626",
          crimson: "#b91c1c",
          darkred: "#7f1d1d",
          glow: "#ef4444",
        },
      },
      fontFamily: {
        pixel: ["var(--font-silkscreen)", "monospace"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        pixel: "4px 4px 0px 0px rgba(0, 0, 0, 0.85)",
        "pixel-red": "4px 4px 0px 0px rgba(185, 28, 28, 0.7)",
        "pixel-sm": "2px 2px 0px 0px rgba(0, 0, 0, 0.85)",
      },
    },
  },
  plugins: [],
};

export default config;
