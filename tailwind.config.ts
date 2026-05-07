import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#036DB7',
          hover: '#02549D',
          light: '#ECFCFF',
          300: '#5FC0E9',
        },
        navy: '#070A38',
        text: {
          main: '#242E40',
          sub: '#667085',
          light: '#475467',
        },
        border: {
          DEFAULT: '#D0D5DD',
          light: '#D9E1E5',
          lighter: '#DFE7EB',
        },
        bg: {
          page: '#F9FAFB',
          card: '#FFFFFF',
          subtle: '#F7F9FC',
        },
        danger: '#D61D21',
        success: '#40B22C',
        warning: {
          DEFAULT: '#F98E02',
          bg: '#FFF1CC',
        },
        cancel: {
          bg: '#FCDFD1',
          text: '#9A0E2A',
        },
      },
      borderRadius: {
        btn: '6px',
        input: '4px',
        card: '8px',
        pill: '9999px',
      },
      fontSize: {
        'h1': ['32px', { lineHeight: '1.25', fontWeight: '700' }],
        'h2': ['24px', { lineHeight: '1.33', fontWeight: '700' }],
        'h3': ['20px', { lineHeight: '1.4', fontWeight: '600' }],
        'h4': ['18px', { lineHeight: '1.44', fontWeight: '600' }],
        'h5': ['16px', { lineHeight: '1.5', fontWeight: '600' }],
        'h6': ['14px', { lineHeight: '1.57', fontWeight: '600' }],
        'b2': ['14px', { lineHeight: '1.57', fontWeight: '400' }],
        'b3': ['13px', { lineHeight: '1.54', fontWeight: '400' }],
        'b4': ['12px', { lineHeight: '1.5', fontWeight: '400' }],
        'c1': ['11px', { lineHeight: '1.45', fontWeight: '400' }],
        'c2': ['10px', { lineHeight: '1.4', fontWeight: '400' }],
      },
    },
  },
  plugins: [],
};
export default config;
