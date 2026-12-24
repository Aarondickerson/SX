import type { Config } from 'tailwindcss';

/**
 * SX design-system tokens, driven by CSS variables so the whole app can be
 * re-skinned per brand (WFD Connect dark ↔ SX Chalk + Carbon light).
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
          ter: v('muted'),
        },
        muted: v('muted'),
        eyebrow: v('eyebrow'),
        accent: {
          DEFAULT: v('accent'),
          solid: v('accent-solid'),
          subtle: v('accent-subtle'),
          hover: v('accent-hover'),
        },
        /* Compatibility alias for the accent scale until the plum class sweep. */
        plum: {
          DEFAULT: v('accent-solid'),
          bright: v('accent'),
          dim: v('accent-subtle'),
          hover: v('accent-hover'),
        },
        /* Fills stay on DEFAULT; severity text on a surface uses `text-*-text`. */
        good: { DEFAULT: v('good'), text: v('good-text') },
        warn: { DEFAULT: v('warn'), text: v('warn-text') },
        bad: { DEFAULT: v('bad'), text: v('bad-text') },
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
        /* Self-hosted in src/fonts.css: Geist (OFL), IBM Plex fallback, then system. */
        display: ['Geist', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        sans: ['Geist', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', '"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        logo: ['"Bricolage Grotesque"', 'Georgia', 'serif'],
      },
      borderRadius: {
        xl: '14px',
        '2xl': '18px',
      },
      boxShadow: {
        drawer: 'var(--shadow-drawer)',
        pop: 'var(--shadow-pop)',
      },
      transitionDuration: {
        instant: 'var(--motion-instant)',
        quick: 'var(--motion-quick)',
        standard: 'var(--motion-standard)',
        calm: 'var(--motion-calm)',
      },
      transitionTimingFunction: {
        standard: 'var(--ease-standard)',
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
