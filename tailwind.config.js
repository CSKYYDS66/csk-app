/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        // 用户端 - 深空科技风
        space: {
          950: "#050810",
          900: "#0A0E1A",
          800: "#111726",
          700: "#1A2138",
          600: "#252D48",
        },
        neon: {
          cyan: "#00E5FF",
          blue: "#00B8D9",
          purple: "#B14EFF",
          pink: "#FF3D9A",
          red: "#FF3D5A",
          green: "#00FF94",
          yellow: "#FFD600",
        },
        // 后台端 - 空白极简风
        canvas: {
          50: "#FFFFFF",
          100: "#FAFAFA",
          200: "#F4F4F5",
          300: "#E4E4E7",
          400: "#A1A1AA",
          500: "#71717A",
          600: "#52525B",
          700: "#3F3F46",
          800: "#27272A",
          900: "#18181B",
        },
      },
      fontFamily: {
        display: ['"Orbitron"', '"Noto Sans SC"', "sans-serif"],
        sans: ['"Inter"', '"Noto Sans SC"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      boxShadow: {
        'neon-cyan': '0 0 20px rgba(0, 229, 255, 0.5), 0 0 40px rgba(0, 229, 255, 0.2)',
        'neon-purple': '0 0 20px rgba(177, 78, 255, 0.5), 0 0 40px rgba(177, 78, 255, 0.2)',
        'neon-red': '0 0 20px rgba(255, 61, 90, 0.5)',
        'glass': '0 8px 32px rgba(0, 0, 0, 0.37)',
      },
      backgroundImage: {
        'grid-pattern': "linear-gradient(rgba(0,229,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.05) 1px, transparent 1px)",
        'radial-glow': "radial-gradient(circle at 50% 0%, rgba(0,229,255,0.15), transparent 60%)",
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'float': 'float 3s ease-in-out infinite',
        'scan': 'scan 3s linear infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { opacity: '1', filter: 'brightness(1)' },
          '50%': { opacity: '0.8', filter: 'brightness(1.3)' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        'scan': {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
      },
    },
  },
  plugins: [],
};
