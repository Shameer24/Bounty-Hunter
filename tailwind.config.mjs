/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        grade: {
          good: '#10B981',
          mid: '#F59E0B',
          bad: '#EF4444',
        },
      },
    },
  },
  plugins: [],
};
