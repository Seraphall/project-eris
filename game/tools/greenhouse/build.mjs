// Builds the page for trying the greenhouse design as one file.
//   node tools/greenhouse/build.mjs [out-folder]
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const here = fileURLToPath(new URL('.', import.meta.url)), [out = here + 'dist'] = process.argv.slice(2);
await build({ configFile: false, root: here, base: './', logLevel: 'warn', plugins: [viteSingleFile()], build: { outDir: out, emptyOutDir: true } });
