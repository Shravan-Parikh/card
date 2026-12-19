import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#0b0b0c', 900: '#111113', 800: '#18181b', 700: '#232327', 600: '#2e2e33' },
        gold: { DEFAULT: '#d4af37', 300: '#ead48a', 400: '#e0c25e', 500: '#d4af37', 600: '#b8932a' },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-playfair)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};

export default config;
