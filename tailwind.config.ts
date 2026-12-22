import type { Config } from 'tailwindcss'

const ARCHIVO = ['var(--font-archivo)', '"Archivo on Arial"', '"Archivo on Roboto"', 'Arial', 'sans-serif'];
const AZERET = ['var(--font-azeret)', '"Azeret on Courier"', 'ui-monospace', 'monospace'];

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Primary - Professional Blue
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
        // Copper - For wire elements
        copper: {
          50: '#fdf4e7',
          100: '#fae6c8',
          200: '#f5cc8e',
          300: '#eda952',
          400: '#e68a2c',
          500: '#d97706',
          600: '#b45309',
          700: '#92400e',
          800: '#78350f',
          900: '#451a03',
        },
        // The picked look (D-33): ink text and rules, cut-copper accent (links 5.4:1 on white), warm hairlines
        ink: '#111111',
        cut: {
          light: '#f3c193',
          mid: '#d6904f',
          dark: '#a95a26',
          line: '#b0571f',
          deep: '#8a3d10',
          rule: '#ebe7e2',
          'rule-dark': '#8f877f',
          muted: '#555555',
          graphite: '#2b2b2b',
          caption: '#3d3d3d',
        },
        // Aluminum - For aluminum wire elements
        aluminum: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        },
      },
      // The look the owner picked on 2026-11-13 (DEVLOG D-33): white ground, ink, cut copper; Archivo for text and
      // headings, Azeret Mono for table numbers. Pages move to it in three steps (page-looks skill).
      // The variables come from src/app/fonts.ts, the "on Arial" faces from globals.css (WSZ-049, D-51).
      fontFamily: {
        sans: ARCHIVO,
        display: ARCHIVO,
        mono: AZERET,
        figures: AZERET,
      },
      fontSize: {
        'display': ['3rem', { lineHeight: '1.1', fontWeight: '700' }],
      },
      boxShadow: {
        'result': '0 0 0 3px rgb(219 234 254), 0 4px 6px -1px rgb(0 0 0 / 0.1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}

export default config