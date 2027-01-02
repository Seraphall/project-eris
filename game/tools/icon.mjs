// Draws the game's icon from ERIS's own model (see icon.html), so it can be made again if the model changes.
//   node tools/icon.mjs [out-folder] [look]
// Looks: front (the icon), happy and blue. It needs Playwright, which is not one of the game's own dependencies.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = fileURLToPath(new URL('..', import.meta.url)), [out = root + 'icons', look = 'front'] = process.argv.slice(2);
const turned = { yaw: -.3, roll: .07, fill: .88, up: .01 };
const LOOKS = { front: { ground: 'planet', fill: .94, up: .01 }, happy: { ground: 'planet', face: 'happy', ears: .85, ...turned }, blue: { ground: 'blue', ...turned } }, big = LOOKS[look];
const FILES = {
  'icon-1024.png': [1024, big], 'apple-touch-icon.png': [180, big],       // stores and iPhones round these themselves
  'icon-512-round.png': [512, { ...big, round: .2 }], 'icon-192-round.png': [192, { ...big, round: .2 }],       // Windows shows these as they are
  'maskable-512.png': [512, { ...big, fill: .64, up: -.02 }],               // Android cuts this one to any shape, so the head keeps to the middle
  'favicon.png': [64, { ground: 'space', fill: 1.3, up: -.04, eyes: 1.35, round: .2 }],      // only the face, for browser tabs
};
const server = await createServer({ root, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage();
page.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
await page.goto(server.resolvedUrls.local[0] + 'tools/icon.html'); await page.waitForFunction(() => globalThis.icon);
mkdirSync(out, { recursive: true });
for (const [name, [px, o]] of Object.entries(FILES)) writeFileSync(`${out}/${name}`, Buffer.from((await page.evaluate(([px, o]) => icon(px, o), [px, o])).split(',')[1], 'base64'));
await browser.close(); await server.close();
