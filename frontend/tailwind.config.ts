import type { Config } from 'tailwindcss';

/** Colours are channels set by [data-tone] in globals.css: silver (light) or black (dark). */
const c = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ground: c('ground'), panel: c('panel'), fg: c('fg'), dim: c('dim'), bad: c('bad'), good: c('good') },
      fontFamily: {
        sans: ['Geist Variable', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        dot: ['Doto Variable', 'Geist Variable', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
