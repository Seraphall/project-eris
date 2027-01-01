// The archive's screen: one tab for the records so far, and one for the collection log of each planet ERIS has been to.
import { PLANETS } from '../entries.js';
import { landed } from '../save.js';
import { popOut } from '../popout.js';
import { sound } from '../sound.js';
import { RECORDS, found } from './records.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const tag = () => el('span', { className: 'tag', textContent: 'New' });
const RECORD = 'records';       // the first tab
// portrait(planet, id, known) returns a picture of one entry
export function makeArchive(box, portrait) {
  const body = box.querySelector('.body'), title = box.querySelector('h1'), strip = box.querySelector('#worlds');
  let watch = null, open = RECORD;       // open: the tab used last
  return {
    // news is what has not been read yet, and keep() saves it. A record is read once its last line has been on screen, an entry once it is opened.
    show(save, news, keep) {
      title.textContent = 'Archive'; box.setAttribute('aria-label', 'Archive');
      const have = found(save), worlds = PLANETS.filter(p => p.open && landed(save, p.id)), ids = [RECORD, ...worlds.map(p => p.id)], known = Object.fromEntries(worlds.map(p => [p.id, p.entries.filter(e => save[p.id].log?.includes(e.id))]));
      const fresh = id => id === RECORD ? news.records(save).length > 0 : known[id].some(e => news.has(id, e.id));
      const tabs = ids.map(id => { const b = el('button', { id: `tab-of-${id}`, textContent: id === RECORD ? 'Records' : worlds.find(p => p.id === id).name }); b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', body.id); b.onclick = () => turnTo(id); return b; });
      const wipe = el('button', { className: 'wipe', textContent: 'Clear all "New" tags' });
      wipe.onclick = () => { news.clear(save); keep(); sound.play('tap'); watch?.disconnect(); body.querySelectorAll('.tag').forEach(t => t.remove()); dots(); offer(); box.querySelector('.done').focus({ preventScroll: true }); };
      // A dot marks a tab with something new in it
      function dots() { ids.forEach((id, i) => { const on = fresh(id), b = tabs[i]; b.classList.toggle('new', on); if (on) b.setAttribute('aria-label', `${b.textContent}, something new`); else b.removeAttribute('aria-label'); }); }
      // The button clears every tab. It is not taken away while a record is being read, which would move the text.
      function offer() { wipe.hidden = !body.querySelector('.tag') && !ids.some(fresh); }
      function look(p, e, b) { b.querySelector('.tag')?.remove(); if (news.open(p.id, e.id)) keep(); dots(); offer(); popOut(e.name, portrait(p.id, e.id, true), el('p', { className: 'kind', textContent: `${e.kind}, ${p.name}` }), el('p', { textContent: e.text })); }

      function records() {
        const unread = new Set(news.records(save)), rows = have.map(r => el('li', {}, el('b', { textContent: r.title }), ...(unread.has(r) ? [tag()] : []), el('p', { textContent: r.text })));
        body.replaceChildren(wipe, el('h2', {}, 'Records', el('span', { textContent: `${have.length} of ${RECORDS.length}` })), el('ol', { className: 'records' }, ...rows), ...(worlds.length ? [] : [el('p', { className: 'note', textContent: 'What ERIS scans on each planet is kept here too.' })]));
        const ends = new Map(have.flatMap((r, i) => unread.has(r) ? [[rows[i].lastElementChild, r.id]] : []));
        watch = new IntersectionObserver(seen => { let any = false; for (const s of seen) if (s.isIntersecting) { watch.unobserve(s.target); any = news.read(ends.get(s.target)) || any; } if (any) { keep(); dots(); } }, { root: box, threshold: 1 }); for (const p of ends.keys()) watch.observe(p);
      }
      function planet(p) {
        const shots = known[p.id].map(e => { const b = el('button', {}, portrait(p.id, e.id, true), e.name); if (news.has(p.id, e.id)) b.append(tag()); b.onclick = () => look(p, e, b); return b; });
        body.replaceChildren(wipe, el('h2', {}, p.name, el('span', { textContent: `${shots.length} of ${p.entries.length}` })), shots.length ? el('div', { className: 'grid shots' }, ...shots) : el('p', { className: 'note', textContent: 'Nothing scanned here yet.' }));
      }
      function turnTo(id) {
        open = id; watch?.disconnect(); ids.forEach((t, i) => { tabs[i].setAttribute('aria-selected', t === id); tabs[i].tabIndex = t === id ? 0 : -1; });
        if (id === RECORD) records(); else planet(worlds.find(p => p.id === id));
        dots(); offer(); body.scrollTop = box.scrollTop = 0; if (strip.hidden) return;
        const b = tabs[ids.indexOf(id)]; body.setAttribute('aria-labelledby', b.id); strip.scrollLeft = b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2;       // a narrow screen shows a few tabs at a time
      }
      // Before the first landing there are only records, and nothing to turn to. The panel takes the tabs away again, see bench() in ../station/panel.js.
      strip.replaceChildren(...tabs); strip.hidden = !worlds.length; if (worlds.length) { box.classList.add('tabbed'); body.classList.add('page'); body.setAttribute('role', 'tabpanel'); }
      turnTo(fresh(RECORD) || !ids.includes(open) ? RECORD : open);
    },
  };
}
