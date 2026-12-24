import { Save } from '../core/save.js';
import { encodeSave, decodeSave, TAG } from '../core/savecode.js';
import { OUTFITS, QUESTS, ACH } from './data.js';
import { copyBox } from './friends.js';
import { KEEP } from '../world/keepsakes.js';

/** Taking an adventure to another phone or computer as a piece of text. Nothing is sent anywhere: the whole save is inside the code. */
export function buildMove(G) {
  const ui = G.ui, S = (G.move = {}), now = () => (G.started ? { state: G.state, pos: (G.save(), Save.load()?.pos) || { region: 'park' } } : Save.load());
  S.has = () => G.started || !!Object.keys(G.state.quests).length; S.back = () => Save.before();
  /** What is inside, in words. */
  const about = (s) => { const q = Object.values(s.quests || {}).filter((x) => x?.st === 2).length, m = Math.round((s.stats?.time || 0) / 60), n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`; return `${n(q, 'finished quest')}, ${n(Object.keys(s.ach || {}).length, 'award')}, ${n(Math.max(0, Math.round(+s.coins || 0)), 'coin')}, ${m < 60 ? n(m, 'minute') : `${Math.floor(m / 60)} h ${m % 60} min`} played`; };
  /** Anything a code could contain that this game does not know is left out. */
  S.check = (d) => {
    const s = { ...d.state }, only = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([k, v]) => ok(k, v))); if (s.v !== 1) return null;
    s.quests = only(s.quests, (k, v) => QUESTS[k] && v && typeof v === 'object' && (v.st === 1 || v.st === 2)); for (const k in s.quests) if (!s.quests[k].p || typeof s.quests[k].p !== 'object') s.quests[k].p = {}; s.ach = only(s.ach, (k) => ACH[k]); for (const k of ['got', 'flags', 'up', 'photos', 'wins', 'recs', 'best', 'bands']) s[k] = only(s[k], () => true);
    for (const k of ['coins', 'xp', 'seed']) s[k] = Math.max(0, Math.floor(+s[k] || 0)); s.stats = { time: 0, falls: 0, jumps: 0, coins: 0, wrong: 0, ...only(s.stats, (k, v) => typeof v === 'number') }; if (!Array.isArray(s.greeted)) s.greeted = []; s.album = []; s.kept = Array.isArray(s.kept) ? s.kept.filter((k) => KEEP.some((q) => q.id === k)) : []; if (!s.tent || typeof s.tent !== 'object' || !Array.isArray(s.tent.put || [])) delete s.tent; if (s.mirror) s.mirror = 1; else delete s.mirror; if (!Array.isArray(s.friends)) s.friends = []; for (const k of ['hat', 'top', 'pack']) if (!OUTFITS.some((o) => o.slot === k && o.id === s[k] && s.up[o.id])) s[k] = null; if (!QUESTS[s.track]) s.track = null;
    const p = d.pos || {}, there = G.regions[p.region] && ['x', 'y', 'z'].every((k) => typeof p[k] === 'number'); return { state: s, pos: there ? { region: p.region, x: p.x, y: p.y, z: p.z, r: +p.r || 0 } : { region: 'park', ...G.park.spawn } };
  };
  S.code = () => { const d = now(); return d && encodeSave(d); };
  const reload = S.reload = () => { G.noSave = true; location.reload(); };
  /* a code from the backwards festival never lands on top of the first adventure, or the other way round: the one being played goes to sleep, and only one of the same kind is replaced */
  const across = (d) => !!d.state.mirror !== G.mirror, put = async (d, old) => { const cross = old && across(d), slept = cross ? Save.other() : null; G.noSave = true; if (cross) { if (!Save.keepOther({ ...old, state: { ...old.state, album: [] } })) { Save.keepOther(slept); G.noSave = false; await ui.modal('<h2>That did not fit</h2><p>This browser has no room for both adventures. Nothing has changed.</p>', [{ t: 'OK', v: 0, auto: 1 }]); return false; } d.state.album = old.state.album || []; old = slept; } const back = () => { if (cross) Save.keepOther(slept); G.noSave = false; }, kept = cross && !old ? true : Save.keepBefore(old); if (old && !kept && !(await ui.modal('<h2>Very little room</h2><p>This browser has no space to keep the old adventure as well. If you go on, it is gone for good.</p>', [{ t: 'Leave it', v: 0, gold: 1 }, { t: 'Go on', v: 1, auto: 1 }]))) { back(); return false; } if (!Save.store(d)) { back(); await ui.modal('<h2>That did not fit</h2><p>This browser would not keep the save. Nothing has changed.</p>', [{ t: 'OK', v: 0, auto: 1 }]); return false; } S.reload(); return true; };
  S.share = async () => {
    const code = S.code(); if (!code) return; const text = `My Petey: The Festival Between Worlds save. In the game, open Settings, choose "Use a save code" and paste this whole message:\n${code}`, send = !!navigator.share, d = now();
    const done = ui.modal(`<h2>Take Petey with you</h2><p style="margin:4px 0 6px">${about(d.state)}. Your photos stay on this device.${Save.other() ? ' The other festival has a code of its own.' : ''}</p><textarea class="code" readonly aria-label="Your save code"></textarea><p class="msg" aria-live="polite">On the other device: Settings, then “Use a save code”.</p>`, [{ t: 'Copy the code', v: 'copy', gold: 1 }, ...(send ? [{ t: 'Send', v: 'send' }] : []), { t: 'Close', v: 0, auto: 1 }]), m = ui.mod; if (!m) return done;
    const box = m.querySelector('textarea'), msg = m.querySelector('.msg'), b = [...m.querySelectorAll('.btn')]; box.value = text; b[0].onclick = async () => { G.audio.sfx('ui'); const ok = await copyBox(box); if (!m.isConnected) return; if (ok) G.audio.sfx('coin'); msg.classList.toggle('bad', !ok); msg.textContent = ok ? 'Copied! Paste it into a message to yourself.' : 'Press and hold the text above to copy it.'; };
    if (send) b[1].onclick = () => { G.audio.sfx('ui'); navigator.share({ text }).catch(() => { /* changed their mind */ }); }; return done;
  };
  S.use = async () => {
    for (let note = '', typed = ''; ;) {
      const p = ui.modal(`<h2>Use a save code</h2><p style="margin:4px 0 6px">Paste the message or the code from the other device.</p><textarea class="code" placeholder="${TAG}…" aria-label="Paste a save code here" autocomplete="off" spellcheck="false"></textarea><p class="msg bad" aria-live="polite">${note}</p>`, [{ t: 'Continue', v: 1, gold: 1 }, { t: 'Back', v: 0, auto: 1 }]), box = ui.mod?.querySelector('textarea'); if (box) { box.value = typed; setTimeout(() => box.focus({ preventScroll: true }), 60); }
      if (!(await p)) return false; typed = box.value; if (!typed.trim()) { note = 'Paste a code into the box first.'; continue; } const r = decodeSave(typed), d = r && S.check(r); if (!d) { note = typed.includes(TAG) ? 'Part of that code is missing or changed. Copy it again, all of it.' : /PETEY1/.test(typed) ? 'That is a race code. Swift the snail knows what to do with it.' : `There is no save code in there. It starts with ${TAG}.`; typed = ''; continue; }
      if (!Save.lasting()) { await ui.modal('<h2>Not on this page</h2><p>This browser does not let the game keep anything here, so the save would be gone again when you close it.</p>', [{ t: 'OK', v: 0, auto: 1 }]); return false; }
      const old = S.has() ? now() : null, ok = await ui.modal(`<h2>Is this the one?</h2><p>${about(d.state)}.</p>${old ? (across(d) ? `<p>${G.mirror ? 'It is a first adventure. Your backwards festival' : 'It is a backwards festival. Your own adventure'} is kept, and you can change between them from Settings.</p>` : `<p>It takes the place of the adventure on this device: ${about(old.state)}. You can change back from Settings.</p>`) : ''}`, [{ t: 'Yes, use it', v: 1, gold: 1 }, { t: 'No', v: 0, auto: 1 }]); if (!ok) return false; return put(d, old);
    }
  };
  S.undo = async () => { const b = Save.before(); if (!b) return false; const ok = await ui.modal(`<h2>Change back?</h2><p>This brings back the adventure from before the save code: ${about(b.state)}. The one you have now is kept in its place.</p>`, [{ t: 'Change back', v: 1, gold: 1 }, { t: 'Leave it', v: 0, auto: 1 }]); if (!ok) return false; return put(b, now()); };
}
