// Takes pictures of every world, hurt and healed, and measures what they cost to draw. For comparing before and after a change to the looks.
//   npm run build && node tools/look.mjs out-folder [world ...] [--cost] [--wide] [--only=name]
// It needs Playwright, which is not one of the game's own dependencies. The times come from whatever draws WebGL on this machine, so only compare them with each other.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const flags = process.argv.slice(2).filter(a => a.startsWith('--')), [out = 'looks', ...ids] = process.argv.slice(2).filter(a => !a.startsWith('--')), cost = flags.includes('--cost'), wide = flags.includes('--wide'), only = flags.find(f => f.startsWith('--only='))?.slice(7), page_ = flags.find(f => f.startsWith('--page='))?.slice(7);
const HEAL = {
  meadow: { water: { gates: { a: 1, b: 1, c: 1 }, ponds: { east: 1, west: 1, south: 1 }, cleared: 1, healed: true } },
  forest: { light: { open: true, turn: { m1: 1, m2: 0, m3: 0, m4: 0 }, raised: true, prism: true, healed: true, lit: { near: 0, west: 0, east: 0 } } },
  coast: { calls: { healed: true, quiet: { dunes: true, flats: true, cliffs: true } } }, ice: { heat: { sun: 'set', lit: { west: true, east: true, north: true } } }, sky: { ballast: { healed: true } }, city: { tide: { healed: true, open: { market: true, foundry: true, belfry: true } } },
};
// name, x, z, which way the camera looks (0 is toward -z), pitch, time of day
const VIEWS = {
  meadow: [['base', 11, 17, .5, .16, .2], ['pond', -9, 9, .9, .2, .2], ['low', 4, 4, 1.2, .1, .6], ['night', -9, 9, .9, .14, .82], ['bank', -19, 1, 1.5, .24, .24], ['ruins', 20, 9.5, -2.4, .16, .2], ['stairs', 24.5, 11, -2.75, .2, .2], ['pillar', 20, 17.5, -1.9, .12, .2], ['ring', -21, -18, .6, .12, .2]],
  forest: [['base', 1, 26, 0, .12], ['grove', -24, 2, .8, .14], ['court', 16, 9, -1.4, .12], ['steps', 17, 21, -.95, .14], ['ring', -29, 24, .6, .1], ['tower', -10, 28, 1.55, .02], ['folly', -1, 1, .2, .12]],
  coast: [['base', 1, 22, .1, .16, .2], ['shore', -8, -9, .5, .15, .24], ['spit', 3, -12, -.6, .16, .58], ['night', 24, -15, -.5, .16, .82], ['ruins', -11, 9, .9, .14, .24], ['stack', 33, -1, -.8, .1, .24]],
  ice: [['base', 2, 27, .1, .14, .2], ['lake', 18, 8, -1.2, .16, .22], ['north', -4, -20, .2, .1, .58], ['night', 2, 12, .1, .06, .82], ['ruins', 4, -4.5, .75, .14, .22], ['tower', -4, -33.5, -.75, .1, .22]],
  sky: [['base', 1, 23, .1, .16, .2], ['edge', 7, 9, -.6, .1, .24], ['pond', 28, 3, -.7, .2, .58], ['night', 1, 23, .1, .1, .82], ['crane', 3, -34, -.62, .08, .24]],
  city: [['base', 1, 44, .1, .16, .24], ['street', 4, 30, .4, .16, .24], ['square', 6, 17, .5, .2, .58], ['night', 3, 36, .1, .14, .82], ['tower', -7, 2, .85, .1, .24], ['stair', 1, -8, 0, .2, .24]],
};
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), rows = [];
mkdirSync(out, { recursive: true }); const url = page_ || pathToFileURL(new URL('../dist/index.html', import.meta.url).pathname).href;
for (const id of ids.length ? ids : Object.keys(VIEWS)) for (const well of [false, true]) {
  const page = await browser.newPage({ viewport: wide ? { width: 1280, height: 720 } : { width: 412, height: 915 }, deviceScaleFactor: cost ? 1 : 1.5, hasTouch: !wide, isMobile: !wide }); page.on('pageerror', e => console.log('ERROR', e.message)); const told = new Set(); page.on('console', m => { const t = m.text().match(/ERROR: .*/)?.[0] || m.text().slice(0, 300); if (m.type() === 'error' && !told.has(t) && told.size < 4) { told.add(t); console.log(t); } });
  const [, x, z] = VIEWS[id][0], part = { x, z, deployed: true, log: [], ...(well ? HEAL[id] : {}) };
  await page.addInitScript(([id, part]) => { localStorage.setItem('eris.slot.auto', JSON.stringify({ made: 1, last: 2, played: 900, skin: 'silver', at: id, aboard: false, ship: {}, kit: {}, news: {}, meadow: {}, [id]: part })); Math.random = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42); }, [id, part]);
  await page.goto(url); await page.waitForFunction(() => globalThis.ERIS?.app); await page.evaluate(() => ERIS.app.front.open());
  for (let i = ['meadow', 'forest', 'coast', 'ice', 'sky', 'city'].length; i--;) if (await page.evaluate(id => !document.querySelector(`.dots button:nth-child(${1 + ['meadow', 'forest', 'coast', 'ice', 'sky', 'city'].indexOf(id)})`).click(), id)) break;
  await page.evaluate(() => { document.querySelector('#launch').click(); document.querySelector('#skip').click(); }); await page.waitForFunction(() => ERIS.app.playing(), null, { timeout: 40000 }); await page.waitForTimeout(400);
  await page.evaluate(() => { ERIS.app.hold(); document.querySelectorAll('body > *:not(#view)').forEach(e => { e.style.display = 'none'; }); });
  for (const [name, x, z, yaw, pitch, time] of VIEWS[id]) {
    if (only && only !== name) continue;
    const r = await page.evaluate(async ([x, z, yaw, pitch, time, cost]) => {
      const g = ERIS.game, n = g.nature; Object.assign(g.body, { x, z, vx: 0, vz: 0 }); g.body.y = 99; const fit = () => { if (time !== undefined && g.planet.sky) g.planet.sky.time = time; g.view.yaw = yaw; g.view.pitch = pitch; g.view.idle = 0; g.me.yaw = yaw + 2.6; };
      const { floorAt } = g; g.body.y = ERIS.ground ? ERIS.ground(x, z) : 6; for (let i = 0; i < 90; i++) { fit(); ERIS.app.step(1 / 30, 1 / 30); } fit(); ERIS.app.draw();
      const i = g.gl.info; i.autoReset = false; i.reset(); ERIS.app.draw(true); ERIS.app.draw(false); const res = { calls: i.render.calls / 2, tris: i.render.triangles / 2 };       // shadows are drawn every second frame
      if (cost) { const c = g.gl.getContext(), px = new Uint8Array(4), t = []; for (let k = 0; k < 9; k++) { const a = performance.now(); ERIS.app.draw(true); ERIS.app.draw(false); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px); t.push(performance.now() - a); } res.ms = Math.round(t.sort((a, b) => a - b)[3] / 2); } else { ERIS.app.draw(); res.img = g.gl.domElement.toDataURL('image/jpeg', .9); }
      return res;
    }, [x, z, yaw, pitch, time, cost]);
    if (r.img) writeFileSync(`${out}/${id}-${name}-${well ? 'healed' : 'hurt'}.jpg`, Buffer.from(r.img.split(',')[1], 'base64')); delete r.img; rows.push({ world: id, state: well ? 'healed' : 'hurt', view: name, ...r }); console.log(Object.values(rows.at(-1)).join('\t'));
  }
  await page.close();
}
writeFileSync(`${out}/${cost ? 'cost' : 'counts'}.json`, JSON.stringify(rows)); await browser.close();
