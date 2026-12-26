import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        bn: ['"Hind Siliguri"', 'sans-serif'],
        en: ['Inter', 'sans-serif']
      }
    }
  },
  plugins: []
};
export default config;
