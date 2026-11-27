import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './content/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0B0F0D',
          50: '#F4F6F4',
          100: '#E4E8E4',
          300: '#9BA79F',
          500: '#4A5750',
          700: '#22302A',
          900: '#0B0F0D',
        },
        primary: {
          DEFAULT: '#0F5132',
          50: '#EAF3EE',
          100: '#CFE5D8',
          200: '#9FCBB4',
          300: '#6BAF8B',
          400: '#3D8F68',
          500: '#0F5132',
          600: '#0C4329',
          700: '#093520',
          800: '#062718',
          900: '#041A10',
        },
        accent: {
          DEFAULT: '#C8A24A',
          50: '#FBF6E9',
          100: '#F4E9CB',
          200: '#E7D29B',
          300: '#D9BB6B',
          400: '#C8A24A',
          500: '#B08A36',
          600: '#8E6C28',
        },
        surface: {
          DEFAULT: '#F8F6F0',
          muted: '#EFEBE1',
          card: '#FFFFFF',
        },
      },
      fontFamily: {
        heading: ['var(--font-kufi)', 'var(--font-cairo)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-plex-arabic)', 'var(--font-cairo)', 'system-ui', 'sans-serif'],
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.25rem' },
      boxShadow: {
        soft: '0 1px 2px rgba(11,15,13,0.04), 0 8px 24px -12px rgba(11,15,13,0.18)',
        lift: '0 2px 4px rgba(11,15,13,0.06), 0 18px 40px -18px rgba(11,15,13,0.28)',
      },
      backgroundImage: {
        'hero-grid':
          'radial-gradient(circle at 15% 20%, rgba(200,162,74,0.18), transparent 45%), radial-gradient(circle at 85% 10%, rgba(15,81,50,0.35), transparent 50%)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: { 'fade-up': 'fade-up 0.6s ease-out both' },
    },
  },
  plugins: [],
};

export default config;
