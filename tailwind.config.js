/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        fredoka: ['"Fredoka"', 'sans-serif'],
      },
      colors: {
        gameBg: '#0f172a',
        containerBorder: '#334155',
      }
    },
  },
  plugins: [],
}
