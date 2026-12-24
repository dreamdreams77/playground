import { Digger } from '../games/green.js';
import { call } from '../games/golf.js';
import { runMini } from '../games/shell.js';
import { LOOKS, NAME, PLOT9, STARTS, blank } from '../core/green.js';
import { TAG, decodeHole, encodeHole, mendHole } from './holecode.js';
import { clean } from './racecode.js';
import { copyBox } from './friends.js';
import { I } from '../ui/icons.js';

const KEEP = 12, h = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstChild; };

/** Petey's own golf hole: a tray, a shelf of windmills, and a gopher who will catch whatever comes down it. */
export function buildGreenLife(G, golf) {
  const P = G.player, Q = G.quests, ui = G.ui, A = G.audio, F = () => G.state.flags, st = () => G.state, S = (golf.green = {}), R = G.regions.golf, E = R.refs, mini = golf.mini, dig = (S.dig = new Digger(G));
  let of, cur; const now = () => { if (!cur || of !== st().hole) { cur = mendHole(st().hole); of = st().hole; } return cur; }, save = () => { st().hole = of = { ...cur, g: [...cur.g] }; }, title = (t = now()) => t.n || 'Untitled'; S.now = now;
  const same = (a, b) => a.t === b.t && a.o === b.o && a.by === b.by && a.g.join() === b.g.join(), first = blank(), plain = (t) => t.g.join() === first.g.join(), list = () => (st().holes = (Array.isArray(st().holes) ? st().holes : []).filter((q) => typeof q === 'string').slice(0, KEEP)); S.list = list;
  /* what was kept remembers whose it is, and the best of whoever made it */ const code = (t) => encodeHole({ ...t, s: t.by ? t.s : t.b || 0 }), hold = () => { const t = now(); if (plain(t)) return false; const L = list(), i = L.findIndex((q) => { const w = decodeHole(q); return !w || same(w, t); }), k = code(t); if (i >= 0) L.splice(i, 1); L.unshift(k); L.length = Math.min(L.length, KEEP); return i < 0; };
  const take = (t) => { cur = mendHole(t); if (!cur.by && cur.s) { cur.b = cur.s; cur.s = 0; } save(); }; S.take = (t) => { take(t); E.own.set(now()); };
  const again = () => { dig.q = now(); dig.past = []; dig.fresh(); }, swap = (t) => { hold(); take(t); again(); };
  const on = { change: () => { const t = now(); t.by = ''; t.s = 0; delete t.b; save(); }, keep: () => save(), more: () => S.more() };
  const div = (t) => ui.say('divot', t, { name: 'Divot' });

  /** Dig, putt, dig some more. */
  S.open = async (go) => {
    if (G.mode !== 'play') return; await G.fade(1, 0.25); const was = G.musicOverride; G.enter('golf'); G.musicOverride = 'golf'; G.music(); E.own.set(now()); dig.past = [];
    if (!F().dug) { F().dug = 1; G.setMode('cutscene'); const b = E.own.base; E.host.g.visible = false; S.held = [b.x, 0, b.z + 14]; P.hidden = true; G.camera.to([b.x + 8, 13, b.z + 17], [b.x, 0, b.z], 0); await G.fade(0, 0.3); await div('This is the tenth chimney. I never decided what to put round it.'); await div('You do it! Anything you leave empty fills up with water. I don’t know why. It’s always been like that.'); await G.fade(1, 0.2); }
    let first1 = 1; for (;;) { const s = go ? null : dig.session(now(), on); S.held = null; if (first1) { first1 = 0; await G.fade(0, 0.25); } const act = go || (await s); go = 0; if (act !== 'play') break; await S.run(); }
    G.setMode('cutscene'); await G.fade(1, 0.25); if (dig.el && dig.live) { dig.live = false; dig.close(); } G.setMode('cutscene'); G.musicOverride = was; G.camera.shot = null; hold(); G.enter('park', { ...R.back }); G.camera.release(0); P.setEmote(null); golf.refresh(); G.save(); await G.fade(0, 0.25); G.setMode('play'); Q.checkAll();
  };
  /** One go at whatever is in the tray. */
  S.run = async () => {
    const t = now(); E.own.set(t); mini.deal([PLOT9], [], { ...golf.on, card: null, sunk: null }); const r = await runMini(G, mini, { win: (q) => !q.gave, score: (q) => -q.total, title: (q) => (q.gave ? 'Not this time' : call(q.total, E.own.c.par)), lines: (q) => {
      const p = document.createElement('p'); p.textContent = `${title(t)}. Par ${E.own.c.par}.`; let x = ''; if (!q.gave) { const one = !t.b; if (one || q.total < t.b) { t.b = q.total; save(); } if (t.by && t.s) x = q.total < t.s ? `You beat ${t.by}!` : q.total === t.s ? `Exactly as many as ${t.by}.` : `${t.by} did it in ${t.s}.`; else if (one && !t.by) x = 'It works! Now you can send it to a friend.'; } else x = 'Eight is plenty. You can always move the furniture.'; const e = document.createElement('p'); e.textContent = x; return `<div class="big">${q.total}</div>${p.outerHTML}${x ? e.outerHTML : ''}`;
    } }); ui.caption(''); if (r.won) { G.ach(t.by ? 'away' : 'digger'); hold(); G.save(); } return r;
  };

  /* ---- everything else that can be done with a hole ---- */
  const seg = (name, L, v, fn) => { const r = h(`<div class="row"><span>${name}</span><span class="seg">${L.map((n, i) => `<button data-v="${i}" class="${v === i ? 'on' : ''}">${n}</button>`).join('')}</span></div>`); r.querySelectorAll('button').forEach((b) => (b.onclick = () => { A.sfx('ui'); r.querySelectorAll('button').forEach((q) => q.classList.toggle('on', q === b)); fn(+b.dataset.v); })); return r; };
  S.more = async () => {
    if (ui.mod) return; const t = now(), ask = ui.modal('<h2>Your hole</h2><div class="rideform"></div>', [{ t: 'Back to the tray', v: 0, gold: 1, auto: 1 }]), m = ui.mod; if (!m) return; const s = m.querySelector('.rideform'), shut = (fn) => () => { A.sfx('ui'); m.remove(); ui.mod = null; fn(); };
    const nm = h('<label class="lab"><span>Its name</span><input type="text" autocomplete="off" spellcheck="false"></label>'), box = nm.querySelector('input'); box.maxLength = NAME; box.placeholder = 'Untitled'; box.value = t.n; box.onkeydown = (e) => e.stopPropagation(); box.oninput = () => { t.n = clean(box.value, NAME); save(); }; s.append(nm); if (t.by) { const e = h('<div class="sec"></div>'); e.textContent = `By ${t.by}`; s.append(e); }
    s.append(seg('Looks like', LOOKS, t.p, (v) => { t.p = v; save(); dig.fresh(); }));
    const bar = h('<div class="tunebar"></div>'), btn = (name, fn) => { const b = h(`<button class="btn small">${name}</button>`); b.onclick = shut(fn); bar.append(b); }; btn('Send it', async () => { if (!t.b && !t.by) { A.sfx('no'); dig.say('Sink it once yourself, and then you can send it.', 1); return; } hold(); await S.share(); }); btn('Use a code', () => S.fetch()); btn('Surprise me', () => { const o = STARTS.filter((q) => q.n !== t.n); swap({ ...o[Math.floor(Math.random() * o.length)] }); A.sfx('magic'); }); btn('Start again', () => swap({ ...blank(), p: t.p })); s.append(bar);
    const L = list(), k = h('<div class="rcs"></div>'); L.forEach((q) => { const w = decodeHole(q); if (!w || same(w, t)) return; const r = h(`<div class="rcrow"><button class="rc">${I.star}<span><b></b><small></small></span></button><button class="rx" aria-label="Remove">✕</button></div>`); r.querySelector('b').textContent = title(w); r.querySelector('small').textContent = w.by ? `By ${w.by}` : w.s ? `Best: ${w.s}` : 'Not finished yet'; r.firstChild.onclick = shut(() => swap(w)); r.lastChild.onclick = () => { A.sfx('back'); const at = L.indexOf(q); if (at >= 0) L.splice(at, 1); G.save(); r.remove(); }; k.append(r); }); if (k.children.length) s.append(h('<div class="sec">Holes you have kept</div>'), k);
    await ask; G.save();
  };
  S.message = (t, name) => `I built “${title(t)}” in Petey: The Festival Between Worlds. Go to Divot’s hill, choose “Build a hole”, press “More”, then “Use a code”, and paste this:\n${encodeHole({ ...t, n: title(t), by: t.by || name || 'Petey', s: t.by ? t.s : t.b || 0 })}`;
  S.share = () => new Promise((done) => {
    const t = now(); ui.modal('<h2>Send your hole</h2><p style="margin:4px 0 6px" data-n></p><label class="lab"><span>Your name</span><input type="text" maxlength="12" autocomplete="off" spellcheck="false" placeholder="Petey"></label><textarea class="code" readonly aria-label="The message to send"></textarea><p class="msg" aria-live="polite"></p>', [{ t: 'Copy message', v: 'copy', gold: 1 }, { t: 'Back', v: 0, auto: 1 }]).then(done); const m = ui.mod; if (!m) return; m.querySelector('[data-n]').textContent = `“${title(t)}”`;
    const [name, box, msg] = ['input', 'textarea', '.msg'].map((q) => m.querySelector(q)), fill = () => { box.value = S.message(t, clean(st().nick || '')); }; name.value = st().nick || ''; name.onkeydown = (e) => e.stopPropagation(); name.oninput = () => { st().nick = clean(name.value); fill(); msg.textContent = ''; }; fill(); m.querySelector('.btn').onclick = async () => { A.sfx('ui'); const ok = await copyBox(box); if (!m.isConnected) return; if (ok) A.sfx('coin'); msg.classList.toggle('bad', !ok); msg.textContent = ok ? 'Copied! Paste it into a message to a friend.' : 'Press and hold the text above to copy it.'; G.save(); };
  });
  /** Take in whatever was pasted. Returns [message, is it bad]. */
  S.add = (text) => { if (!text.trim()) return ['Paste a code into the box first.', true]; const t = decodeHole(text); if (!t) return [/PETEYGOLF1/.test(text) ? 'Part of that code is missing or changed. Ask for it to be sent again.' : /PETEYRIDE1/.test(text) ? 'That is a roller coaster. Take it to the drawing board by the Comet Coaster.' : /PETEYTUNE1/.test(text) ? 'That is a tune. Take it to the board on the main stage.' : /PETEY1/.test(text) ? 'That is a race. Swift the snail would love it.' : `There is no golf hole in there. It starts with ${TAG}.`, true]; hold(); take(t); hold(); A.sfx('quest'); G.save(); return ['', false]; };
  S.fetch = () => new Promise((done) => { ui.modal('<h2>Use a code</h2><p>Somebody has sent you a golf hole? Paste the whole message here.</p><textarea placeholder="Paste a code here" aria-label="A friend’s golf hole code" autocomplete="off" spellcheck="false"></textarea><p class="msg bad" aria-live="polite"></p>', [{ t: 'Dig it', v: 1, gold: 1 }, { t: 'Back', v: 0, auto: 1 }]).then(done); const m = ui.mod; if (!m) return; m.querySelector('.btn').onclick = () => { const [t, bad] = S.add(m.querySelector('textarea').value); if (bad) { A.sfx('no'); m.querySelector('.msg').textContent = t; return; } m.remove(); ui.mod = null; if (dig.state === 'play') again(); done(1); }; });
  return S;
}
