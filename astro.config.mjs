import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // Astro 7 の既定（jsx）は行をまたぐ要素の間の空白を消すので、以前の挙動に固定する
  compressHTML: true,
  vite: {
    plugins: [tailwindcss()],
  },
});
