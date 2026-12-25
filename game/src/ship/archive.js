// The archive's screen: the records so far, and the collection log of every planet.
import { PLANETS } from '../entries.js';
import { landed } from '../save.js';
import { sound } from '../sound.js';
import { RECORDS, found } from './records.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const tag = () => el('span', { className: 'tag', textContent: 'New' });
// portrait(planet, id, known) returns a picture of one entry
export function makeArchive(box, portrait) {
  const body = box.querySelector('.body'), title = box.querySelector('h1');
  let watch = null;
  return {
    // news is what has not been read yet, and keep() saves it. A record is read once its last line has been on screen, an entry once it is opened.
    show(save, news, keep) {
      title.textContent = 'Archive'; box.setAttribute('aria-label', 'Archive'); const have = found(save), worlds = PLANETS.filter(p => p.open && landed(save, p.id));
      const about = el('article', { className: 'about', hidden: true });
      const fresh = new Set(news.records(save)), look = (p, e, b) => { b.querySelector('.tag')?.remove(); wipe.hidden = !body.querySelector('.tag'); if (news.open(p.id, e.id)) keep(); about.hidden = false; about.replaceChildren(portrait(p.id, e.id, true), el('h3', { textContent: e.name }), el('p', { className: 'kind', textContent: `${e.kind}, ${p.name}` }), el('p', { textContent: e.text })); box.scrollTo({ top: 0, behavior: 'smooth' }); };
      const rows = have.map(r => el('li', {}, el('b', { textContent: r.title }), ...(fresh.has(r) ? [tag()] : []), el('p', { textContent: r.text })));
      const wipe = el('button', { className: 'wipe', textContent: 'Clear all "New" tags' }); wipe.onclick = () => { news.clear(save); keep(); sound.play('tap'); watch.disconnect(); wipe.hidden = true; body.querySelectorAll('.tag').forEach(t => t.remove()); box.querySelector('.done').focus({ preventScroll: true }); };
      body.replaceChildren(about, wipe,
        el('h2', {}, 'Records', el('span', { textContent: `${have.length} of ${RECORDS.length}` })), el('ol', { className: 'records' }, ...rows),
        ...worlds.flatMap(p => { const log = save[p.id].log || [], known = p.entries.filter(e => log.includes(e.id)); return [el('h2', {}, p.name, el('span', { textContent: `${known.length} of ${p.entries.length}` })), known.length ? el('div', { className: 'grid shots' }, ...known.map(e => { const b = el('button', {}, portrait(p.id, e.id, true), e.name); if (news.has(p.id, e.id)) b.append(tag()); b.onclick = () => look(p, e, b); return b; })) : el('p', { className: 'note', textContent: 'Nothing scanned here yet.' })]; }),
        ...(worlds.length ? [] : [el('p', { className: 'note', textContent: 'What ERIS scans on each planet is kept here too.' })]));
      wipe.hidden = !body.querySelector('.tag'); box.scrollTop = 0; watch?.disconnect();
      const ends = new Map(have.flatMap((r, i) => fresh.has(r) ? [[rows[i].lastElementChild, r.id]] : []));
      watch = new IntersectionObserver(seen => { let any = false; for (const s of seen) if (s.isIntersecting) { watch.unobserve(s.target); any = news.read(ends.get(s.target)) || any; } if (any) keep(); }, { root: box, threshold: 1 }); for (const p of ends.keys()) watch.observe(p);
    },
  };
}
