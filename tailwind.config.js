/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Paleta principal del estudio
        primary: {
          DEFAULT: '#102C54',  // Azul marino principal
          light: '#1a3f7a',
          dark: '#0a1e3a',
        },
        cream: {
          DEFAULT: '#EDEDE9',  // Fondo crema
          dark: '#ddddd8',
        },
        // Blanco para texto y fondos
        white: '#FFFFFF',
      },
      fontFamily: {
        // Tipografías elegantes para un estudio jurídico
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-up': 'fadeUp 0.6s ease-out forwards',
        'fade-in': 'fadeIn 0.5s ease-out forwards',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
