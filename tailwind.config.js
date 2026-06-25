/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Cascadia Code', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        vault: {
          bg:      '#0a0a0f',
          surface: '#12121a',
          border:  '#1e1e2e',
          muted:   '#2a2a3e',
          text:    '#e2e2f0',
          dim:     '#6b6b8a',
          accent:  '#7c6af7',
          glow:    '#9d8fff',
          danger:  '#f75a5a',
          ok:      '#5af7a0',
        },
      },
    },
  },
  plugins: [],
}
