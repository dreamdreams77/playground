import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { lang } from './tools/lang/plugin.mjs';
export default defineConfig({
  base: './',
  plugins: [lang(), viteSingleFile()],
  build: { target: 'es2021', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 5000 },
});
