/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: '#202020',
          purpleDark: '#111827',
          purpleDeep: '#111827',
          purpleMid: '#B9A34A',
          purpleSoft: '#FFF4C2',
          purpleBorder: '#E6DFAF',
          red: '#DC2626',
          redDark: '#B91C1C',
          redSoft: '#FEE2E2',
          cream: '#FFFDF4',
          creamDark: '#F8F1CF',
          ink: '#1F1F1F',
          muted: '#69675F',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
      },
      gridTemplateColumns: {
        24: 'repeat(24, minmax(0, 1fr))',
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(32, 32, 32, 0.08), 0 1px 3px rgba(31, 31, 31, 0.05)',
        elevated: '0 12px 32px -8px rgba(32, 32, 32, 0.16), 0 4px 12px -2px rgba(31, 31, 31, 0.07)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.28s ease-out both',
      },
    },
  },
  plugins: [],
};
