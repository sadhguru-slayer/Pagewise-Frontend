/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
        display: ['var(--font-newsreader)', 'Georgia', 'serif'],
      },
      colors: {
        canvas: '#090A0F',
        surface: '#0C0E14',
        surfaceElevated: '#11131A',
        hairline: 'rgba(255, 255, 255, 0.07)',
        accent: '#C88A58',
        accentDark: '#B87A47',
        accentSoft: '#D49A6A',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
};
