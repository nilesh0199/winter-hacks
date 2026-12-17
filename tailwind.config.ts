import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "Times New Roman", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        surface: {
          DEFAULT: "#F8F6F2",
          card: "#FFFFFF",
          subtle: "#EFECE6",
        },
        ink: {
          DEFAULT: "#161615",
          muted: "#5C5852",
          subtle: "#78736A",
        },
        accent: {
          DEFAULT: "#14532D",
          hover: "#166534",
          soft: "#DCFCE7",
        },
        danger: {
          DEFAULT: "#991B1B",
          soft: "#FEE2E2",
        },
      },
      boxShadow: {
        pill: "0 8px 28px rgba(22, 22, 21, 0.08), 0 1px 2px rgba(22, 22, 21, 0.05)",
        card: "0 1px 2px rgba(22, 22, 21, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
