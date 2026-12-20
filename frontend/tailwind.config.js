/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#0B1120',
          light: '#111827',
          border: '#1E293B',
        },
        mint: {
          DEFAULT: '#10B981',
          dark: '#059669',
          deep: '#047857',
          soft: '#ECFDF5',
        },
        cyanbrand: {
          DEFAULT: '#06B6D4',
          soft: '#ECFEFF',
        },
        // Keep legacy semantic aliases mapped cleanly so any sub-component stays cohesive
        navy: {
          DEFAULT: '#0B1120',
          light: '#111827',
          deep: '#020617',
        },
        electric: {
          DEFAULT: '#059669',
          dark: '#047857',
          soft: '#ECFDF5',
        },
        amberbrand: {
          DEFAULT: '#10B981',
          dark: '#059669',
          soft: '#ECFDF5',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(11, 17, 32, 0.05), 0 12px 32px -16px rgba(11, 17, 32, 0.14)',
        glow: '0 10px 30px -10px rgba(16, 185, 129, 0.42)',
      },
    },
  },
  plugins: [],
};
