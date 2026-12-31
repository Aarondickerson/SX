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
        'control-border': v('control-border'),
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
      spacing: {
        page: 'var(--page-margin)',
        section: 'var(--gap-section)',
        component: 'var(--gap-component)',
        card: 'var(--card-pad)',
        'icon-label': 'var(--icon-label)',
        micro: 'var(--gap-micro)',
        structural: 'var(--gap-structural)',
        gutter: 'var(--grid-gutter)',
        control: 'var(--control-h)',
        'control-sm': 'var(--control-h-sm)',
        row: 'var(--row-h)',
        nav: 'var(--nav-w)',
        'nav-collapsed': 'var(--nav-w-collapsed)',
        panel: 'var(--panel-w)',
        topbar: 'var(--topbar-h)',
        bottombar: 'var(--bottombar-h)',
      },
      maxWidth: {
        content: 'var(--content-max)',
        reading: 'var(--reading-max)',
      },
      fontSize: {
        display: ['var(--type-display)', { lineHeight: 'var(--type-display-line)', letterSpacing: '-0.03em', fontWeight: '700' }],
        h1: ['var(--type-h1)', { lineHeight: 'var(--type-h1-line)', letterSpacing: '-0.025em', fontWeight: '700' }],
        h2: ['var(--type-h2)', { lineHeight: 'var(--type-h2-line)', letterSpacing: '-0.02em', fontWeight: '600' }],
        h3: ['var(--type-h3)', { lineHeight: 'var(--type-h3-line)', letterSpacing: '-0.01em', fontWeight: '600' }],
        body: ['var(--type-body)', { lineHeight: 'var(--type-body-line)' }],
        caption: ['var(--type-caption)', { lineHeight: 'var(--type-caption-line)' }],
        micro: ['var(--type-micro)', { lineHeight: 'var(--type-micro-line)', letterSpacing: '0.01em' }],
        'card-title': ['var(--type-card-title)', { lineHeight: 'var(--type-card-title-line)', fontWeight: '600' }],
        title: ['var(--title-size)', { lineHeight: 'var(--title-line)', letterSpacing: '-0.02em', fontWeight: '600' }],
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
