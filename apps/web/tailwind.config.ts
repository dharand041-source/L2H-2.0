import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    '../../packages/design-system/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // UI & Card Tokens
        border: 'hsl(var(--border, 220 13% 91%))',
        background: 'hsl(var(--background, 0 0% 100%))',
        card: {
          DEFAULT: 'hsl(var(--card, 0 0% 100%))',
          foreground: 'hsl(var(--card-foreground, 240 10% 3.9%))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted, 240 4.8% 95.9%))',
          foreground: 'hsl(var(--muted-foreground, 240 3.8% 46.1%))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent, 240 4.8% 95.9%))',
          foreground: 'hsl(var(--accent-foreground, 240 5.9% 10%))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive, 0 84.2% 60.2%))',
          foreground: 'hsl(var(--destructive-foreground, 0 0% 98%))',
        },
        // Modern Pastel Lavender Bento SaaS Palette (keeping existing token keys for full app compatibility)
        brand: {
          orange: '#4F46E5',
          rose: '#EC4899',
          pink: '#F9A8D4',
          yellow: '#FDE68A',
          mint: '#A7F3D0',
          blush: '#FBCFE8',
          lavender: '#EAEAFB',
          cream: '#EAEAFB',
          ink: '#1E293B',
          paper: '#FFFFFF',
        },
        l2h: {
          orange: '#4F46E5',
          rose: '#EC4899',
          pink: '#F9A8D4',
          yellow: '#FDE68A',
          mint: '#A7F3D0',
          blush: '#FBCFE8',
          lavender: '#EAEAFB',
          cream: '#EAEAFB',
          ink: '#1E293B',
          paper: '#FFFFFF',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Plus Jakarta Sans', 'Inter', 'sans-serif'],
        body: ['var(--font-body)', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        'editorial-sm': '0 4px 14px -2px rgba(30, 41, 59, 0.06), 0 2px 6px -1px rgba(30, 41, 59, 0.04)',
        'editorial': '0 12px 32px -8px rgba(30, 41, 59, 0.08), 0 4px 12px -2px rgba(30, 41, 59, 0.04)',
        'editorial-hover': '0 20px 40px -10px rgba(30, 41, 59, 0.12), 0 8px 16px -4px rgba(30, 41, 59, 0.06)',
        'editorial-lg': '0 24px 56px -12px rgba(30, 41, 59, 0.12)',
      },
      borderWidth: {
        'editorial': '1px',
      },
      letterSpacing: {
        tighter: '-0.03em',
        tight: '-0.02em',
        normal: '0em',
        wide: '0.02em',
        wider: '0.045em',
        widest: '0.08em',
      },
      lineHeight: {
        none: '1.15',
        tight: '1.25',
        snug: '1.4',
        normal: '1.6',
        relaxed: '1.7',
        loose: '1.9',
      },
    },
  },
  plugins: [],
};

export default config;
