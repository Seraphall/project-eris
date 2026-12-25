// The backup screen: every save as a file or as text, and back again. Inside another app a file or the clipboard can be refused,
// so there are two ways out, and the text is shown to copy by hand when both are.
import { readCopy } from './save.js';
const $ = s => document.querySelector(s);
const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

export function makeBackup({ saves, twice, onDone }) {
  const box = $('#in-text'), go = $('#in-go'), pick = $('#in-pick'), say = t => { $('#backup .say').textContent = t; }, any = () => saves.all().some(o => o.save);

  function check() { const ok = !!readCopy(box.value); go.disabled = !ok; return ok; }
  function open() {
    const some = any(); box.value = ''; box.readOnly = false; check(); say(''); for (const b of [$('#out-file'), $('#out-text')]) b.disabled = !some;
    $('#backup .what').textContent = some ? 'Keep a copy of the autosave and your manual saves somewhere safe, or take them to another device.' : 'There are no games here to back up yet.';
  }

  $('#out-file').onclick = async () => {
    const d = new Date(), two = n => String(n).padStart(2, '0'), name = `eris-backup-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.txt`, file = new File([saves.pack()], name, { type: 'text/plain' });
    // An installed iPhone app has no downloads. Its share sheet has "Save to Files".
    if (apple && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return say('Backup shared.'); } catch (e) { if (e.name === 'AbortError') return; }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    say(`Look for ${name} in your downloads. If it is not there, use Copy as text.`);
  };
  $('#out-text').onclick = async () => {
    const text = saves.pack(); try { await navigator.clipboard.writeText(text); return say('Copied. Paste it somewhere safe, such as a note to yourself.'); } catch { /* try the old way */ }
    box.value = text; box.focus(); box.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* by hand, then */ }
    if (ok) { box.value = ''; check(); say('Copied. Paste it somewhere safe, such as a note to yourself.'); } else { check(); say('Copying is blocked here. Hold or right-click the text above to copy it yourself.'); }
  };

  $('#in-file').onclick = () => pick.click();
  pick.onchange = async () => { const f = pick.files[0]; pick.value = ''; if (!f) return; let t = ''; try { t = f.size < 5e6 ? await f.text() : ''; } catch { /* says so below */ } box.value = t.slice(0, 4e5); say(check() ? `${f.name} is ready. Press Restore.` : 'That file is not an ERIS backup.'); };
  box.oninput = () => say(check() || !box.value.trim() ? '' : 'That is not a whole ERIS backup. Copy all of the text and try again.');
  // Typing here must not steer the menu or switch the sound off
  for (const n of ['keydown', 'keyup']) box.addEventListener(n, e => { if (e.code !== 'Escape') e.stopPropagation(); });

  const restore = () => { if (!check()) return; if (saves.unpack(box.value)) onDone(); else say('This browser is not letting the game store anything. Nothing was changed.'); };
  twice(go, () => { if (any()) say('This replaces every game on this device.'); go.textContent = 'Press again'; go.classList.add('sure'); return () => { go.textContent = 'Restore'; go.classList.remove('sure'); }; }, () => { go.textContent = 'Restore'; go.classList.remove('sure'); restore(); });
  return { open };
}
