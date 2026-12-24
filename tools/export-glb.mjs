// Exports ERIS (idle and scanning) and the earlier concepts (idle) to concepts/eris/models/*.glb.
// Usage: npm install && CHROME=/path/to/chrome npm run export
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, '../concepts/eris'), three = path.join(here, 'node_modules/three');
const page = `<!DOCTYPE html><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script>
<script src="/three/build/three.min.js"></script>${['kit', 'skins', 'faces', 'eris', 'trundle', 'halo', 'stilt'].map(f => `<script src="/src/${f}.js"></script>`).join('')}
<script type="module">import { GLTFExporter } from '/three/examples/jsm/exporters/GLTFExporter.js'; window.GLTFExporter = GLTFExporter;</script>`;
const server = http.createServer((q, r) => {
  if (q.url === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end(page);
  const file = q.url.startsWith('/three/') ? path.join(three, q.url.slice(7)) : path.join(src, q.url.slice(5));
  if (!fs.existsSync(file)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': 'text/javascript' }).end(fs.readFileSync(file));
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));

const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const tab = await browser.newPage();
  tab.on('pageerror', e => { throw e; });
  await tab.goto(`http://127.0.0.1:${server.address().port}/`);
  await tab.waitForFunction(() => window.GLTFExporter);
  fs.mkdirSync(path.join(src, 'models'), { recursive: true });
  fs.writeFileSync(path.join(src, 'models/eris-skins.json'), JSON.stringify(await tab.evaluate(() => ERIS.skins), null, 2) + '\n');
  for (const [name, file, act] of [['eris', 'eris', 'rest'], ['eris', 'eris-scanning', 'scan'], ['trundle', 'eris-trundle'], ['halo', 'eris-halo'], ['stilt', 'eris-stilt']]) {
    const b64 = await tab.evaluate(async ([name, act]) => {
      const bot = ERIS.designs[name]();
      bot.update(1, { go: 0, scan: 0, base: 0, dist: 0, act });
      const swap = new Map(), drop = [];
      bot.root.traverse(o => {
        if (!o.isMesh) return;
        if (o.material.isShaderMaterial) {
          if (o.material.blending === THREE.AdditiveBlending) return drop.push(o);   // beams and shields are effects, not model parts
          if (!swap.has(o.material)) swap.set(o.material, new THREE.MeshStandardMaterial({ color: '#bff3ee', transparent: true, opacity: .3, roughness: .1, side: THREE.DoubleSide }));
          o.material = swap.get(o.material);
        }
        if (o.geometry.index) o.geometry = o.geometry.toNonIndexed();
        o.geometry.computeVertexNormals();       // keep the faceted look in every engine
        if (!o.material.emissiveMap) o.geometry.deleteAttribute('uv');       // only the visor is textured
      });
      drop.forEach(o => o.removeFromParent());
      const buf = new Uint8Array(await new GLTFExporter().parseAsync(bot.root, { binary: true }));
      let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192));
      return btoa(s);
    }, [name, act]);
    const out = path.join(src, 'models', `${file}.glb`);
    fs.writeFileSync(out, Buffer.from(b64, 'base64'));
    console.log(path.relative(process.cwd(), out), fs.statSync(out).size);
  }
} finally { await browser.close(); server.close(); }
