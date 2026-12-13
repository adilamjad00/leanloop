import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

/**
 * LeanLoop design tokens.
 * Near-black chrome, one quiet sans, colour only in the data.
 */
const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", ...defaultTheme.fontFamily.sans],
        display: ["Inter", ...defaultTheme.fontFamily.sans],
        mono: ["JetBrains Mono", ...defaultTheme.fontFamily.mono],
      },
      colors: {
        background: "#0A0A0A",
        surface: "#0D0D0D",
        panel: "#101010",
        card: "#111111",
        elevated: "#181818",
        line: "#232323",
        foreground: "#F5F5F5",
        muted: {
          DEFAULT: "#171717",
          foreground: "#A1A1A1",
        },
        subtle: "#6E6E6E",
        brand: {
          DEFAULT: "#7C5CFC",
          50: "#F1EEFF",
          100: "#E4DEFF",
          200: "#C3B4FF",
          300: "#A78BFA",
          400: "#9070FD",
          500: "#7C5CFC",
          600: "#6544DC",
          700: "#4F33AC",
          800: "#36236F",
          900: "#1C1338",
          foreground: "#FFFFFF",
        },
        cyan: {
          DEFAULT: "#3B82F6",
          soft: "rgba(59, 130, 246, 0.12)",
        },
        amber: {
          DEFAULT: "#F59E0B",
          soft: "rgba(245, 158, 11, 0.12)",
        },
        emerald: {
          DEFAULT: "#7CD44D",
          soft: "rgba(124, 212, 77, 0.12)",
        },
        danger: {
          DEFAULT: "#EF5350",
          soft: "rgba(239, 83, 80, 0.12)",
        },
        border: "#232323",
        input: "#2A2A2A",
        ring: "#525252",
        primary: {
          DEFAULT: "#F5F5F5",
          foreground: "#0A0A0A",
        },
        secondary: {
          DEFAULT: "#181818",
          foreground: "#F5F5F5",
        },
        accent: {
          DEFAULT: "#181818",
          foreground: "#F5F5F5",
        },
        destructive: {
          DEFAULT: "#EF5350",
          foreground: "#FFFFFF",
        },
        popover: {
          DEFAULT: "#141414",
          foreground: "#F5F5F5",
        },
      },
      borderRadius: {
        sm: "6px",
        md: "8px",
        lg: "10px",
        xl: "12px",
        "2xl": "14px",
      },
      boxShadow: {
        panel: "0 1px 0 0 rgba(255,255,255,0.02) inset",
        pop: "0 18px 40px -18px rgba(0,0,0,0.85)",
        glow: "0 0 0 1px rgba(124,92,252,0.25), 0 24px 70px -34px rgba(124,92,252,0.35)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
        "dot-grid":
          "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)",
        "hero-glow":
          "radial-gradient(55% 55% at 50% 0%, rgba(124,92,252,0.14) 0%, rgba(124,92,252,0) 72%)",
        "page-glow":
          "radial-gradient(70% 50% at 50% -10%, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0) 70%)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        pulsebar: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both",
        pulsebar: "pulsebar 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
