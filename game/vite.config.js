import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build is one self-contained index.html, so it runs from a link, from disk, or inside an app shell.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  server: { fs: { allow: ['..'] } },      // ERIS's model lives in ../concepts/eris
});
