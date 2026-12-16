/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        charcoal: {
          950: '#0A0A0D',
          900: '#111115',
          850: '#16161C',
          800: '#1D1D24',
          700: '#2A2A35',
        },
        cream: {
          50: '#FCF9F2',
          100: '#F7F1E5',
          200: '#EADEC8',
          300: '#D4C2A3',
        },
        gold: {
          300: '#F5D67B',
          400: '#E5B94C',
          500: '#D4AF37',
          600: '#B08D24',
        },
        ember: {
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        glass: '0 20px 50px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
        glow: '0 0 35px rgba(249, 115, 22, 0.22)',
        gold: '0 0 30px rgba(212, 175, 55, 0.2)',
      },
    },
  },
  plugins: [],
};
