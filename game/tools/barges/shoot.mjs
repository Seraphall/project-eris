// node tools/barges/shoot.mjs out-folder shots.json
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), root = fileURLToPath(new URL('../..', import.meta.url)), [out, list] = process.argv.slice(2);
const server = await createServer({ root, logLevel: 'error' }); await server.listen(); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 300)));
await p.goto(server.resolvedUrls.local[0] + 'tools/barges/index.html'); await p.waitForFunction(() => globalThis.ready); mkdirSync(out, { recursive: true });
for (const [name, which, id, o] of JSON.parse(readFileSync(list))) { const [d, tris] = await p.evaluate(a => shot(...a), [which, id, o]); writeFileSync(`${out}/${name}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(name, tris); }
await b.close(); await server.close();
