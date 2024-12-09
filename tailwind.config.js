/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'], // Definindo o Inter como a fonte padrão
      },
      fontSize: {
        base: '1rem', // Tamanho base de fonte como 16px
        lg: '1.125rem', // Tamanho maior
        xl: '1.25rem', // Tamanho para títulos
      },
    },
  },
  plugins: [],
}
