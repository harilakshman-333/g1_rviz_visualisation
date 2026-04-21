/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0a0a0c',
        card: '#16161a',
        accent: '#3b82f6',
        'accent-bright': '#60a5fa',
        joint: '#10b981',
      },
    },
  },
  plugins: [],
}
