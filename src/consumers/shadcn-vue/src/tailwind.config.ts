import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ["class"],
  content: [
     './app/**/*.{js,jsx,vue}',
    './app/pages/**/*.{js,jsx,vue}',
    './app/components/**/*.{js,jsx,vue}',
    './app/**/*.{js,jsx,vue}',
    './src/**/*.{js,jsx,vue}',
  ],
  prefix: ""
};

export default config;