import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const here = f => new URL(f, import.meta.url), OUT = 'dist-pwa';
const ICONS = ['icon-192-round.png', 'icon-512-round.png', 'maskable-512.png', 'apple-touch-icon.png'].map(f => `icons/${f}`);
// No id: browsers read one from the root of the address, not from this folder, so './' made ERIS and Lanternfall the same app on github.io
// and Chrome would not offer the second. Without it, the app goes by start_url, which is this game's own folder.
export const MANIFEST = {
  name: 'Project ERIS', short_name: 'ERIS', description: 'Explore damaged planets with a small robot, scan what lives there and bring it back to life.', lang: 'en',
  start_url: './', scope: './', display: 'fullscreen', display_override: ['fullscreen', 'standalone'], orientation: 'any', background_color: '#06100f', theme_color: '#0c0e11', categories: ['games'],
  icons: [['icon-192-round.png', 192, 'any'], ['icon-512-round.png', 512, 'any'], ['maskable-512.png', 512, 'maskable']].map(([f, px, purpose]) => ({ src: `./icons/${f}`, sizes: `${px}x${px}`, type: 'image/png', purpose })),
};
const HEAD = `<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="ERIS">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="description" content="${MANIFEST.description}">
</head>`;

// The installable build: the same single page, with an app manifest, icons, and a service worker that keeps it all for offline play
const installable = {
  name: 'installable', enforce: 'post',
  writeBundle() {
    const page = here(`${OUT}/index.html`), html = readFileSync(page, 'utf8').replace('</head>', () => HEAD); writeFileSync(page, html);
    mkdirSync(here(`${OUT}/icons`), { recursive: true }); for (const f of ICONS) copyFileSync(here(f), here(`${OUT}/${f}`)); writeFileSync(here(`${OUT}/manifest.webmanifest`), JSON.stringify(MANIFEST));
    const files = ['index.html', 'manifest.webmanifest', ...ICONS], worker = readFileSync(here('src/pwa/sw.js'), 'utf8'), hash = createHash('sha256').update(worker); for (const f of files) hash.update(readFileSync(here(`${OUT}/${f}`)));
    writeFileSync(here(`${OUT}/sw.js`), worker.replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(files)));
  },
};

// The build is one self-contained index.html, so it runs from a link, from disk, or inside an app shell.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [viteSingleFile(), mode === 'pwa' && installable],
  build: { outDir: mode === 'pwa' ? OUT : 'dist' },
  server: { fs: { allow: ['..'] } },      // ERIS's model lives in ../concepts/eris
}));
