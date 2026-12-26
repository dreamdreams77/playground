import { decode } from './racecode.js';
import { decodeHole, encodeHole } from './holecode.js';
import { decodeRide, encodeRide } from './ridecode.js';
import { decodeTune, encodeTune } from './tunecode.js';
import { plan } from '../core/track.js';
import { YARD } from '../world/yard.js';
import { Save } from '../core/save.js';

/** Where the game lives. Everything after the # stays in the browser: no server ever gets to see what is being sent. */
export const HOME = 'https://dreamdreams77.github.io/playground/', linkTo = (code) => `${HOME}#${code}`;
const KINDS = [[/PETEYGOLF1/, 'golf', decodeHole], [/PETEYRIDE1/, 'ride', decodeRide], [/PETEYTUNE1/, 'tune', decodeTune], [/PETEY1/, 'race', decode]], KEEP = 12;
/** What is in a link: null when there is nothing of ours in it, { bad } when it did not arrive in one piece. */
export function unlink(hash) { let s = String(hash || ''); try { s = decodeURIComponent(s); } catch { /* a stray % */ } const k = KINDS.find((q) => q[0].test(s)); if (!k) return null; let t = null; try { t = k[2](s); } catch { /* damaged */ } return t ? { kind: k[1], t } : { kind: k[1], bad: 1 }; }

/** Somebody tapped a link: a golf hole, a roller coaster, a tune or a race, played at once and without touching anybody's adventure. */
export function buildLinks(G) {
  const ui = G.ui, A = G.audio, P = G.player, st = () => G.state, S = (G.links = { wait: null, on: false, get gifts() { return Save.gifts(); } }), secs = (t) => `${G.race.fmt(t / 100)}${t < 6000 ? ' s' : ''}`;
  const look = () => { let q = null; try { q = unlink(location.hash); } catch { /* no address to read */ } if (q) S.wait = q; }, wipe = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch { /* not allowed in this frame */ } };
  addEventListener('hashchange', look); look();

  /* ---- what each kind says and does ---- */
  const DO = {
    golf: { what: 'A golf hole', by: (n) => `A golf hole from ${n}`, dare: (q) => (q.by && q.s ? (q.s === 1 ? `${q.by} did it in one. Can you?` : `${q.by} did it in ${q.s} strokes. Can you beat that?`) : 'As few strokes as you can.'), go: 'Play it', name: (q) => q.n, by1: (q) => q.by, at: 'Divot has it at the tenth chimney.', list: 'holes', code: encodeHole,
      play: async (q) => { st().hole = { ...q, g: [...q.g] }; G.enter('golf'); G.musicOverride = 'golf'; G.music(); P.hidden = true; const r = G.golf.green.run(); await G.fade(0, 0.3); await r; } },
    ride: { what: 'A roller coaster', by: (n) => `A roller coaster from ${n}`, dare: (q) => (q.by && q.s ? `${q.by} caught ${q.s}% of the stars. Hold on to your hat.` : 'Hold on to your hat.'), go: 'Ride it', name: (q) => q.n, by1: (q) => q.by, at: 'Winnie has the drawing at the Comet Coaster.', list: 'rides', code: encodeRide,
      play: async (q) => { const Y = G.regions.yard.refs, home = [Y.win.pos.clone(), Y.win.g.quaternion.clone()]; st().ride = { ...q, l: [...q.l] }; G.enter('yard', { x: YARD, y: 0, z: 14, r: Math.PI }); G.musicOverride = 'yard'; G.music(); Y.rails.set(plan(q.l), q.p); try { const r = G.yard.run(null); await G.fade(0, 0.3); await r; } finally { G.setMode('cutscene'); await G.fade(1, 0.25); Y.win.pos.copy(home[0]); Y.win.g.quaternion.copy(home[1]); Y.cart.visible = Y.cart2.visible = false; G.yard.ride.quat = G.yard.board.quat = null; G.engine.cam.up.set(0, 1, 0); P.lockEmote = false; P.setEmote(null); } } },
    tune: { what: 'A tune for the band', by: (n) => `A tune from ${n}`, dare: () => 'Four musicians, one very big stage, and you on guitar.', go: 'Play it', name: (q) => q.n, by1: (q) => q.by, at: 'It is in the songbook on the main stage.', list: 'tunes', code: encodeTune,
      play: async (q) => { st().tune = { ...q, l: [...q.l] }; st().flags.band = 1; G.enter('park', { x: 0, y: 2.07, z: -66, r: 0 }); G.camera.to([1.4, 3.6, -62], [0, 3.2, -73], 0); await G.fade(0, 0.3); await G.band.show(); } },
    race: { what: 'A race', by: (n) => `A race against ${n}`, dare: (q) => `${q.name || 'A friend'} took ${secs(q.t)}. Follow the hoops and get there first.`, go: 'Race', name: (q) => q.course?.name || G.race.COURSES[q.id].name, by1: (q) => q.name, at: 'Swift the snail is looking after the ghost.',
      play: async (q) => { st().flags.balloon = 1; P.hidden = false; ui.show(true); G.enter(G.race.COURSES[q.id]?.region || 'park'); /* a home-made course is only laid out when the race starts */ try { await G.race.start(q.id, G.race.pals.ready(q)); } finally { ui.show(false); } } },
  };
  const card = (d, q, body, btns) => { const p = ui.modal('<div class="sec from" data-b></div><h2 data-n></h2>' + body, btns), m = ui.mod; if (m) { m.querySelector('[data-b]').textContent = d.by1(q) ? d.by(d.by1(q)) : d.what; m.querySelector('[data-n]').textContent = `“${d.name(q) || 'Untitled'}”`; } return p; };
  /** Onto the shelf with the others. */
  const shelve = (g) => { const d = DO[g.kind]; if (g.kind === 'race') { G.race.pals.add(g.code); return; } const L = (st()[d.list] = (Array.isArray(st()[d.list]) ? st()[d.list] : []).filter((q) => typeof q === 'string' && q !== g.code)); L.unshift(g.code); L.length = Math.min(L.length, KEEP); };
  S.unwrap = () => { const L = S.gifts; if (!L.length) return; Save.keepGifts(null); for (const g of L) if (g && (g.kind === 'race' || DO[g.kind]) && typeof g.code === 'string') shelve(g); };
  const busy = () => S.on || G.together.on || ui.mod || G.traveling || G.mini || G.race.on || G.race.building || G.marathon?.on || G.region?.fight?.on;
  S.open = async (w) => {
    const title = G.mode === 'title', d = DO[w.kind]; S.on = true; wipe();
    try {
      if (!w.bad && w.kind === 'race' && !w.t.course && !G.race.COURSES[w.t.id]) w.bad = 1;
      if (w.bad) { await ui.modal('<h2>That link didn’t work</h2><p>Part of it is missing or changed. Ask for it to be sent again.</p>', [{ t: 'OK', v: 0, gold: 1, auto: 1 }]); return; }
      const q = w.t, code = w.kind === 'race' ? G.race.pals.encode(q) : d.code(q), keys = w.kind !== 'race' ? '' : G.input.touch ? '<p class="why">Slide your left thumb to run, and tap JUMP to jump.</p>' : '<p class="why">Run with WASD or the arrow keys, and jump with Space.</p>', body = ui.node('<p></p>'); body.textContent = d.dare(q);
      if (!(await card(d, q, body.outerHTML + keys, [{ t: d.go, v: 1, gold: 1, auto: 1 }, { t: 'Not now', v: 0 }]))) return; A.init(); const nick = st().nick; let mine = nick; if (!title && G.mode !== 'play') G.setMode('play');
      const el = document.getElementById('title'); await G.together.apart(title, async () => { el?.remove(); S.visit = true; try { await d.play(q); } finally { S.visit = false; mine = st().nick; } }); if (mine && mine !== nick) st().nick = mine;
      if (await card(d, q, `<p>Keep it? ${d.at}</p>`, [{ t: 'Keep it', v: 1, gold: 1, auto: 1 }, { t: 'No, thanks', v: 0 }])) { const g = { kind: w.kind, code }; if (title) Save.keepGifts([...S.gifts, g].slice(-KEEP)); else { shelve(g); G.save(); } A.sfx('coin'); }
    } finally { S.on = false; }
  };
  let told = null, late = 0;
  G.tickers.push((dt) => { if (S.wait && told !== S.wait && G.mode === 'play' && !S.on && (G.together.busy() || busy()) && (late += dt) > 1.5) { told = S.wait; ui.toast('Your link is waiting', 'It opens as soon as you have finished here.', 'star', 6000); } if (!S.wait) late = 0; if (!S.wait || document.getElementById('load') || (G.mode !== 'title' && G.mode !== 'play') || busy() || (G.mode === 'play' && G.together.busy())) return; if (G.mode === 'title' && document.getElementById('title')?.style.display === 'none') return; const w = S.wait; S.wait = null; S.open(w).catch((e) => { console.error(e); S.on = false; }); });
}
