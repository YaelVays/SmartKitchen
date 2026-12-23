/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          light: '#36D1F0', // הטורקיז שלך
          success: '#52D487', // הירוק שלך
          dark: '#1e293b',    // גוון כהה תואם (Slate-800)
          header: '#0f172a',  // כחול-כהה עמוק מאוד
        }
      }
    },
  },
  plugins: [],
}