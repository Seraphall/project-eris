// The archive's screen: the records so far, and the collection log of every planet.
import { PLANETS } from '../entries.js';
import { landed } from '../save.js';
import { RECORDS, found } from './records.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
// portrait(planet, id, known) returns a picture of one entry
export function makeArchive(box, portrait) {
  const body = box.querySelector('.body'), title = box.querySelector('h1');
  return {
    show(save) {
      title.textContent = 'Archive'; box.setAttribute('aria-label', 'Archive'); const have = found(save), worlds = PLANETS.filter(p => p.open && landed(save, p.id));
      const about = el('article', { className: 'about', hidden: true });
      const look = (p, e) => { about.hidden = false; about.replaceChildren(portrait(p.id, e.id, true), el('h3', { textContent: e.name }), el('p', { className: 'kind', textContent: `${e.kind}, ${p.name}` }), el('p', { textContent: e.text })); box.scrollTo({ top: 0, behavior: 'smooth' }); };
      body.replaceChildren(about,
        el('h2', {}, 'Records', el('span', { textContent: `${have.length} of ${RECORDS.length}` })), el('ol', { className: 'records' }, ...have.map(r => el('li', {}, el('b', { textContent: r.title }), el('p', { textContent: r.text })))),
        ...worlds.flatMap(p => { const log = save[p.id].log || [], known = p.entries.filter(e => log.includes(e.id)); return [el('h2', {}, p.name, el('span', { textContent: `${known.length} of ${p.entries.length}` })), known.length ? el('div', { className: 'grid shots' }, ...known.map(e => { const b = el('button', {}, portrait(p.id, e.id, true), e.name); b.onclick = () => look(p, e); return b; })) : el('p', { className: 'note', textContent: 'Nothing scanned here yet.' })]; }),
        ...(worlds.length ? [] : [el('p', { className: 'note', textContent: 'What ERIS scans on each planet is kept here too.' })]));
      box.scrollTop = 0;
    },
  };
}
