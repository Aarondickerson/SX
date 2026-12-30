import type { Config } from 'tailwindcss';
import preset from '../../packages/design-system/src/tailwind-preset';

export default {
  presets: [preset as Config],
  content: ['./index.html', './src/**/*.{ts,tsx}', '../../packages/*/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { highlight: 'rgb(var(--px-highlight) / <alpha-value>)' },
      fontFamily: { heading: 'var(--px-font-heading)' },
    },
  },
} satisfies Config;
