import { swapSides } from './backwards.js';
import { glowSprite } from '../art/fx.js';

/**
 * The first ten minutes. Nothing here stops the game: Vesper talks while you walk, a trail of sparks shows the way,
 * and the first game Petey wins is noticed by somebody.
 */
export function buildOpening(G) {
  const ui = G.ui, P = G.player, Q = G.quests, park = G.park, F = () => G.state.flags, S = (G.opening = {});

  /* ---------------- voices that do not need you to stand still ---------------- */
  const cap = ui.$('#cap'), queue = []; let cur = null, left = 0, shown = false;
  /** A line over the picture while the game goes on. Waits politely during conversations, menus and games. */
  S.voice = (who, lines) => { for (const t of [].concat(lines)) queue.push([who, t]); }; S.talking = () => !!cur || queue.length > 0;
  const quiet = () => { if (shown) { shown = false; cap.classList.remove('on', 'say'); } };
  const speak = (dt) => {
    if (!cur) { if (!queue.length || G.mode !== 'play' || G.race?.on) return; cur = queue.shift(); left = 1.5 + cur[1].length * 0.055; G.log?.push(`${cur[0]}: ${cur[1]}`); G.audio.sfx('talk', -0.35); }
    if (G.mode !== 'play') { quiet(); return; } if (!shown) { shown = true; cap.textContent = ''; const b = document.createElement('b'); b.textContent = cur[0]; cap.append(b, G.mirror ? swapSides(cur[1]) : cur[1]); cap.classList.add('on', 'say'); }
    if ((left -= dt) <= 0) { cur = null; quiet(); }
  };

  /* ---------------- a trail of sparks: catch them in one go and Petey gets faster ---------------- */
  const N = 18, pool = Array.from({ length: N }, () => { const a = glowSprite(0xffe08a, 0.95, 1.5); a.visible = false; park.add(a); return { a, on: false, x: 0, y: 0, z: 0 }; }); let run = 0, chain = 0; S.sparks = pool;
  S.trail = (pts) => { let k = 0; const step = 2.7; let carry = 1.5; for (let i = 1; i < pts.length && k < N; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], l = Math.hypot(x1 - x0, z1 - z0); let d = carry; for (; d <= l && k < N; d += step) { const s = pool[k], q = d / l; s.x = x0 + (x1 - x0) * q + Math.sin(k * 0.9) * 0.5; s.z = z0 + (z1 - z0) * q; s.y = 0.85; s.on = true; s.d = k * 0.07; s.a.scale.setScalar(0.01); k++; } carry = d - l; } for (; k < N; k++) pool[k].on = pool[k].a.visible = false; chain = 0; G.audio.sfx('magic'); };
  S.toVesper = () => { const { x, z } = P.pos; if (z < 47) return; const q = Math.max(-3.4, Math.min(3.4, x)); S.trail([[x, z], ...(z > 66 ? [[q, z - 5], [-1.5, 62]] : [[q, Math.max(56, z - 4)]]), [-3.5, 56], [-10.2, 48.6]]); };

  /* ---------------- somebody notices ---------------- */
  const cheer = (x, z) => { const near = park.refs.crowd.list.filter((p) => Math.hypot(p.x - x, p.z - z) < 14).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, 2); near.forEach((p, i) => { p.eye = 5; G.crowdReact?.(p, 2, 3); ui.bark({ x: p.x, y: 0, z: p.z, h: 2.2 }, ['Did that booth just play ITSELF?', 'And it WON?!'][i], 3.4 + i); }); };
  G.bus.on('boothwin', () => {
    if (F().first || Object.keys(G.state.wins).length !== 1) return; F().first = 1; const { x, z } = P.pos; cheer(x, z); G.audio.sfx('cheer'); P.setEmote('cheer', 'happy');
    for (let i = 0; i < 4; i++) G.clock.wait(0.25 + i * 0.35).then(() => { G.audio.sfx('boom', 3); G.fx.burst({ x: x + (i - 1.5) * 4, y: 9 + (i % 2) * 2.5, z: z - 5 }, { n: 60, color: [[0xffd860, 0xffffff], [0xff5fae, 0xffb0e0], [0x5ad8ff, 0xffffff], [0x9aff8a, 0xffe08a]][i], kind: 1, speed: 9, size: 0.42, life: 1.3 }); });
    G.addXp(5); if (Q.st('invisible') === 2) S.voice('Vesper', ['Nicely won, little shadow. They felt that. The true mirror only opens for somebody this world has noticed.', 'There is a lost mascot to find, and a very loud song to play. No hurry. Well. Some hurry.']);
  });
  const ticket = () => { if (F().heard || Q.st('invisible') !== 2 || !(F().t1 || F().t2 || F().t5 || G.state.got.t3 || G.state.got.t4)) return; F().heard = 1; S.voice('Vesper', ['One golden ticket. Four to go. And listen for three whispers: they describe the one honest mirror.', 'Your journal will remember what I said. You will not.']); };

  let t = 0; G.tickers.push((dt) => {
    speak(dt); run = Math.max(0, run - dt); G.boosts.rush = 1 + Math.min(0.45, run * 0.4); if ((t += dt) > 0.6) { t = 0; if (G.mode === 'play' && G.started) ticket(); }
    if (G.region !== park) return; for (const s of pool) { if (!s.on) continue; s.d -= dt; if (s.d > 0) continue; s.a.visible = true; const k = Math.min(1, -s.d * 4), w = 0.95 + Math.sin(G.t * 6 + s.x * 3) * 0.16; s.a.scale.setScalar(w * k); s.a.position.set(s.x, s.y + Math.sin(G.t * 2.4 + s.z) * 0.12, s.z); if (Math.random() < dt * 3) G.fx.one(s.x, s.y, s.z, 0, 0.5, 0, 0xffe08a, 0.16, 0.7, 0, 0, 1, 2);
      if (G.mode === 'play' && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 1.25 && P.pos.y < 2.2) { s.on = s.a.visible = false; chain = run > 0 ? chain + 1 : 0; run = 1.25; G.audio.sfx('coin', chain); G.fx.burst(s, { n: 9, color: [0xffe08a, 0xffffff], kind: 1, speed: 2.6, size: 0.22, life: 0.5, grav: 2 }); if (chain === 11) { G.addCoins(5); G.audio.sfx('star'); ui.toast('Twelve in a row', 'Quick feet. Five coins for that.', 'star'); } } }
  });
  S.clear = () => { queue.length = 0; cur = null; quiet(); for (const s of pool) s.on = s.a.visible = false; };
}
