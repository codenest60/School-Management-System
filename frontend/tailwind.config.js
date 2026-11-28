/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#16365f',
          hover: '#0d213f',
          light: '#e0e7ff',
          accent: '#2563eb'
        },
        secondary: {
          DEFAULT: '#f97316',
          hover: '#ea580c'
        }
      }
    },
  },
  plugins: [],
}
