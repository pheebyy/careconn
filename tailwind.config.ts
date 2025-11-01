
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gray: {
          750: '#374151',
          850: '#1f2937',
          950: '#111827'
        }
      },
      fontFamily: {
        'pacifico': ['"Pacifico"', 'serif']
      }
    },
  },
  plugins: [],
}

export default config
