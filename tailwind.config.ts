import type { Config } from 'tailwindcss';

/**
 * IronLog design system — dark mode only.
 * Near-black surfaces, electric blue (volt) + orange (ember) used sparingly
 * for active states, progress and highlights.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#0B0B10', raise: '#12121A' },
        surface: { DEFAULT: '#15151D', raise: '#1C1C26', overlay: '#252531' },
        line: '#272734',
        content: { DEFAULT: '#F4F4F7', dim: '#9A9AA8', faint: '#63636F' },
        volt: { DEFAULT: '#3E8BFF', deep: '#1E5FD9' },
        ember: { DEFAULT: '#FF7A29', deep: '#D6580F' },
      },
      fontFamily: {
        // SF Pro on iOS — native feel without shipping a webfont.
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Text',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        glow: '0 0 24px rgba(62, 139, 255, 0.28)',
        card: '0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 24px rgba(0,0,0,0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
