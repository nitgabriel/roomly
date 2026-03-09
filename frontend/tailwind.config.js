/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          base: '#0D0D12',
          surface: '#16161F',
          elevated: '#1E1E2A',
          border: '#2A2A38',
        },
        gold: {
          DEFAULT: '#E4B84A',
          dim: '#C49A38',
          glow: '#F0CC6E',
        },
        ink: {
          DEFAULT: '#EDE8E3',
          muted: '#7A7A92',
          faint: '#3E3E52',
        },
        jade: '#3DD68C',
        rose: '#E84B6A',
        azure: '#4B9CE8',
      },
      fontFamily: {
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
      },
      boxShadow: {
        'gold': '0 0 20px rgba(228, 184, 74, 0.15)',
        'gold-sm': '0 0 8px rgba(228, 184, 74, 0.2)',
        'surface': '0 4px 24px rgba(0, 0, 0, 0.4)',
      },
    },
  },
  plugins: [],
}
