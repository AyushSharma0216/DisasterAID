/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Operational surfaces
        base:     '#0D0E10',        // slightly darker than brief for deeper hero
        graphite: '#141619',
        elev:     '#1C1F23',
        raised:   '#242830',

        // Light editorial
        bone:     '#F4F2ED',
        paper:    '#EBE8E1',

        // Ink
        ink:      '#F4F2ED',
        'ink-mut':'#B6B1A8',
        'ink-faint':'#7A7670',

        // Severity (semantic)
        critical: '#D94B45',
        high:     '#E77B45',
        medium:   '#D8A54A',
        low:      '#8A9B8F',
        resolved: '#579875',
        pending:  '#7A7670',

        // Hairlines
        hair:     'rgba(244,242,237,0.08)',
        hairStrong:'rgba(244,242,237,0.14)',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', 'ui-serif', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '11': ['11px', { lineHeight: '14px', letterSpacing: '0.04em' }],
        '12': ['12px', { lineHeight: '16px' }],
      },
      letterSpacing: {
        display: '-0.025em',
      },
      transitionTimingFunction: {
        op: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
      },
      animation: {
        'pulse-dot': 'pulseDot 2.2s cubic-bezier(0.2,0.9,0.3,1) infinite',
        'drift': 'drift 36s linear infinite',
        'reveal': 'reveal 600ms cubic-bezier(0.2,0.9,0.3,1) both',
      },
      keyframes: {
        pulseDot: {
          '0%,100%': { opacity: '0.4', transform: 'scale(1)' },
          '50%':     { opacity: '1',   transform: 'scale(1.3)' },
        },
        drift: {
          '0%':   { backgroundPosition: '0 0' },
          '100%': { backgroundPosition: '-640px 320px' },
        },
        reveal: {
          '0%':   { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
