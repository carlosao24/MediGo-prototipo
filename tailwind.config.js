/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: '#F8FAFC',
        primary: { DEFAULT: '#0F4C81', light: '#E8F0F8', dark: '#0B3A64' },
        emerald2: '#10B981',
        amber2: '#F59E0B',
      },
    },
  },
  plugins: [],
}
