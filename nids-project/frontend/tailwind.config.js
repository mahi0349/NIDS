/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#0a0d14',
        card: '#111726',
        cardHover: '#182032',
        border: '#1e293b',
        primary: {
          DEFAULT: '#3b82f6',
          hover: '#2563eb',
          glow: '#60a5fa',
        },
        cyber: {
          navy: '#0b1120',
          dark: '#0f172a',
          slate: '#1e293b',
          blue: '#38bdf8',
          cyan: '#06b6d4',
          violet: '#8b5cf6',
          emerald: '#10b981',
          amber: '#f59e0b',
          rose: '#f43f5e',
        }
      },
    },
  },
  plugins: [],
}
