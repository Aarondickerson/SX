import type { Config } from 'tailwindcss';

/**
 * SX design-system tokens (dark-first plum language).
 * Mirrors the Figma file "The Ward SX" (RyIQVOVZeIV6G7twVr1fR8).
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: '#0F0F10',
        surface: '#171719',
        elev: '#202024',
        line: '#2B2B30',
        soft: '#232327',
        ink: {
          DEFAULT: '#F5F5F2',
          pri: '#F5F5F2',
          sec: '#9E9EA6',
          ter: '#68686F',
        },
        plum: {
          DEFAULT: '#734959',
          bright: '#CB93A6',
          dim: '#2A1D23',
        },
        good: '#4FB783',
        warn: '#E7A944',
        bad: '#E56A52',
        scrim: '#060607',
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
