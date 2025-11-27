/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#d9e9ff',
          200: '#b0d0ff',
          300: '#80b0ff',
          400: '#4f8eff',
          500: '#2e70f6',
          600: '#1f58d2',
          700: '#1946aa',
          800: '#163b88',
          900: '#132f6b'
        }
      }
    }
  },
  plugins: []
};
