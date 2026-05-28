/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#0f1117',
          panel: '#161b22',
          card: '#1e2430',
          'card-hover': '#252d3a',
          border: 'rgba(255,255,255,0.08)',
          'border-strong': 'rgba(255,255,255,0.14)',
        },
        txt: {
          primary: '#e8eaed',
          secondary: '#8b949e',
          tertiary: '#484f58',
        },
        up: {
          DEFAULT: '#22c55e',
          bg: 'rgba(34,197,94,0.15)',
          'bg-strong': 'rgba(34,197,94,0.25)',
        },
        down: {
          DEFAULT: '#ef4444',
          bg: 'rgba(239,68,68,0.15)',
          'bg-strong': 'rgba(239,68,68,0.25)',
        },
        accent: {
          blue: '#3b82f6',
          'blue-bg': 'rgba(59,130,246,0.15)',
          purple: '#a855f7',
          orange: '#f59e0b',
        },
        // Light theme overrides
        light: {
          bg: '#f8fafc',
          panel: '#ffffff',
          card: '#f1f5f9',
          'card-hover': '#e2e8f0',
          border: 'rgba(0,0,0,0.08)',
          'border-strong': 'rgba(0,0,0,0.14)',
          'txt-primary': '#1e293b',
          'txt-secondary': '#64748b',
          'txt-tertiary': '#94a3b8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
      },
      animation: {
        'flash-green': 'flashGreen 300ms ease-out',
        'flash-red': 'flashRed 300ms ease-out',
        'pulse-live': 'pulseLive 2s ease-in-out infinite',
        'slide-in-right': 'slideInRight 300ms ease-out',
        'fade-in': 'fadeIn 200ms ease-out',
        'ticker-scroll': 'tickerScroll 30s linear infinite',
      },
      keyframes: {
        flashGreen: {
          '0%': { backgroundColor: 'rgba(34,197,94,0.3)' },
          '100%': { backgroundColor: 'transparent' },
        },
        flashRed: {
          '0%': { backgroundColor: 'rgba(239,68,68,0.3)' },
          '100%': { backgroundColor: 'transparent' },
        },
        pulseLive: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.5', transform: 'scale(1.2)' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        tickerScroll: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
};
