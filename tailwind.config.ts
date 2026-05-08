import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Dark fintech palette — deep navy matching Aurex AI brand
        background: '#070c1a',
        card: '#0c1428',
        sidebar: '#080d1b',
        border: '#1a2840',
        'border-subtle': '#243555',
        // Accent colours
        accent: {
          blue: '#4488ff',
          'blue-dark': '#2266dd',
          'blue-light': '#66aaff',
          green: '#00d97e',
          'green-dark': '#00b368',
          'green-light': '#33e899',
          orange: '#ff8c00',
          'orange-dark': '#dd7000',
          'orange-light': '#ffaa33',
          red: '#ff3d3d',
          'red-dark': '#cc2020',
          'red-light': '#ff6666',
          purple: '#a855f7',
          yellow: '#f59e0b',
        },
        // Text hierarchy
        text: {
          primary: '#eef2ff',
          secondary: '#7a8db0',
          muted: '#4a5880',
          accent: '#4488ff',
        },
        // Chart colours
        chart: {
          green: '#10b981',
          'green-muted': 'rgba(16,185,129,0.15)',
          blue: '#3b82f6',
          'blue-muted': 'rgba(59,130,246,0.15)',
          orange: '#f97316',
          red: '#ef4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      backgroundImage: {
        'gradient-card': 'linear-gradient(135deg, #0c1428 0%, #0f1835 100%)',
        'gradient-sidebar': 'linear-gradient(180deg, #080d1b 0%, #070c1a 100%)',
        'gradient-hero': 'linear-gradient(135deg, #070c1a 0%, #080d1b 50%, #070c1a 100%)',
        'gradient-green': 'linear-gradient(180deg, rgba(16,185,129,0.2) 0%, transparent 100%)',
        'gradient-blue': 'linear-gradient(180deg, rgba(59,130,246,0.2) 0%, transparent 100%)',
        'glow-green': 'radial-gradient(ellipse at center, rgba(16,185,129,0.15) 0%, transparent 70%)',
        'glow-blue': 'radial-gradient(ellipse at center, rgba(59,130,246,0.15) 0%, transparent 70%)',
      },
      boxShadow: {
        card: '0 4px 24px rgba(0,0,0,0.4)',
        'card-hover': '0 8px 32px rgba(0,0,0,0.5)',
        'glow-green': '0 0 20px rgba(16,185,129,0.2)',
        'glow-blue': '0 0 20px rgba(59,130,246,0.2)',
        'glow-red': '0 0 20px rgba(239,68,68,0.2)',
        'inner-card': 'inset 0 1px 0 rgba(255,255,255,0.05)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-in-left': 'slideInLeft 0.3s ease-out',
        'spin-slow': 'spin 3s linear infinite',
        blink: 'blink 1.2s step-end infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInLeft: {
          '0%': { opacity: '0', transform: 'translateX(-8px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      spacing: {
        sidebar: '256px',
        header: '64px',
      },
    },
  },
  plugins: [],
}

export default config
