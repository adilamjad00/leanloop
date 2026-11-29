import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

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
        display: ["Scheherazade New", "Iowan Old Style", "Georgia", "serif"],
        mono: ["JetBrains Mono", ...defaultTheme.fontFamily.mono],
      },
      colors: {
        background: "#0A0A0B",
        surface: "#0F0F11",
        panel: "#131315",
        card: "#161618",
        elevated: "#1C1C1F",
        line: "#26262B",
        foreground: "#F2F2F4",
        muted: {
          DEFAULT: "#1B1B1E",
          foreground: "#8B8B93",
        },
        subtle: "#6B6B73",
        brand: {
          DEFAULT: "#584CB4",
          50: "#EEECFA",
          100: "#DCD8F4",
          200: "#B9B1E9",
          300: "#9489DD",
          400: "#7668CC",
          500: "#584CB4",
          600: "#473D93",
          700: "#352D6E",
          800: "#241F4A",
          900: "#151129",
          foreground: "#FFFFFF",
        },
        cyan: {
          DEFAULT: "#33CFFF",
          soft: "rgba(51, 207, 255, 0.12)",
        },
        amber: {
          DEFAULT: "#FB9937",
          soft: "rgba(251, 153, 55, 0.12)",
        },
        emerald: {
          DEFAULT: "#1FC16B",
          soft: "rgba(31, 193, 107, 0.12)",
        },
        danger: {
          DEFAULT: "#EF5A5A",
          soft: "rgba(239, 90, 90, 0.12)",
        },
        border: "#26262B",
        input: "#2E2E34",
        ring: "#584CB4",
        primary: {
          DEFAULT: "#F2F2F4",
          foreground: "#0A0A0B",
        },
        secondary: {
          DEFAULT: "#1C1C1F",
          foreground: "#F2F2F4",
        },
        accent: {
          DEFAULT: "#1C1C1F",
          foreground: "#F2F2F4",
        },
        destructive: {
          DEFAULT: "#EF5A5A",
          foreground: "#FFFFFF",
        },
        popover: {
          DEFAULT: "#161618",
          foreground: "#F2F2F4",
        },
      },
      borderRadius: {
        lg: "14px",
        md: "10px",
        sm: "8px",
        xl: "18px",
      },
      boxShadow: {
        panel: "0 1px 0 0 rgba(255,255,255,0.03) inset, 0 24px 48px -32px rgba(0,0,0,0.9)",
        glow: "0 0 0 1px rgba(88,76,180,0.35), 0 24px 70px -30px rgba(88,76,180,0.55)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
        "hero-glow":
          "radial-gradient(60% 60% at 50% 0%, rgba(88,76,180,0.22) 0%, rgba(88,76,180,0) 70%)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        pulsebar: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both",
        pulsebar: "pulsebar 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
