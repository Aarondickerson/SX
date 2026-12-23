import type { Config } from 'tailwindcss';

/**
 * SX design-system tokens, driven by CSS variables so the whole app can be
 * re-skinned per brand (WFD Connect dark plum ↔ SX Chalk + Carbon light).
 * Variable sets live in src/index.css (.theme-wfd / .theme-sx).
 */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: v('canvas'),
        surface: v('surface'),
        elev: v('elev'),
        line: v('line'),
        soft: v('soft'),
        ink: {
          DEFAULT: v('ink'),
          pri: v('ink'),
          sec: v('ink-sec'),
          ter: v('ink-ter'),
        },
        eyebrow: v('eyebrow'),
        plum: {
          DEFAULT: v('plum'),
          bright: v('plum-bright'),
          dim: v('plum-dim'),
          hover: v('plum-hover'),
        },
        good: v('good'),
        warn: v('warn'),
        bad: v('bad'),
        scrim: v('scrim'),
        /* Sixth (U14) neutral-first AI surface — semantic tokens, never hex. */
        ai: {
          surface: v('ai-surface'),
          border: v('ai-border'),
          accent: v('ai-accent'),
          text: v('ai-text'),
          'text-2': v('ai-text-2'),
          'text-3': v('ai-text-3'),
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"Space Mono"', 'ui-monospace', 'monospace'],
        logo: ['"Bricolage Grotesque"', 'Georgia', 'serif'],
      },
      borderRadius: {
        xl: '14px',
        '2xl': '18px',
      },
      boxShadow: {
        drawer: '-24px 0 60px -20px rgba(6,6,7,0.7)',
        pop: '0 12px 40px -12px rgba(6,6,7,0.8)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-in': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 160ms ease-out',
        'slide-in': 'slide-in 220ms cubic-bezier(0.22,1,0.36,1)',
      },
    },
  },
  plugins: [],
} satisfies Config;
