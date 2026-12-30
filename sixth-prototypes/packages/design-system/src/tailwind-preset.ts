import type { Config } from 'tailwindcss';

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

/** Shared Tailwind preset. Apps add their own `content` globs. */
const preset: Partial<Config> = {
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        elevated: v('elevated'),
        line: { DEFAULT: v('line'), strong: v('line-strong') },
        ink: { DEFAULT: v('ink'), strong: v('ink-strong') },
        muted: v('muted'),
        eyebrow: v('eyebrow'),
        accent: {
          DEFAULT: v('accent'),
          solid: v('accent-solid'),
          hover: v('accent-hover'),
          on: v('accent-on-solid'),
          subtle: v('accent-subtle'),
        },
        good: { DEFAULT: v('good'), text: v('good-text') },
        warn: { DEFAULT: v('warn'), text: v('warn-text') },
        bad: { DEFAULT: v('bad'), text: v('bad-text') },
        scrim: v('scrim'),
        ai: { surface: v('ai-surface'), border: v('ai-border') },
      },
      fontFamily: {
        sans: ['Geist', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        display: ['Geist', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', '"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        control: 'var(--radius-control)',
        input: 'var(--radius-input)',
        card: 'var(--radius-card)',
        glass: 'var(--radius-glass)',
      },
      boxShadow: {
        pop: 'var(--shadow-pop)',
        drawer: 'var(--shadow-drawer)',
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
        'slide-in-right': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        'slide-in-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
      },
      animation: {
        'fade-in': 'fade-in 160ms ease-out',
        'slide-in-right': 'slide-in-right 240ms cubic-bezier(0.2,0,0,1)',
        'slide-in-up': 'slide-in-up 240ms cubic-bezier(0.2,0,0,1)',
      },
    },
  },
};

export default preset;
