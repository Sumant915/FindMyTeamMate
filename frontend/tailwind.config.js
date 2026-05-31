/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        main: '#F8FAFC',
        card: '#FFFFFF',
        input: '#FFFFFF',
        primary: '#4F46E5',
        accent: '#4F46E5',
        success: '#16A34A',
        warning: '#F59E0B',
        danger: '#DC2626',
        'text-primary': '#0F172A',
        'text-muted': '#64748B',
        border: '#E2E8F0',
      }
    },
  },
  plugins: [],
}
