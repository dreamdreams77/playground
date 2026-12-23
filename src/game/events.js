import * as THREE from 'three';
import { Builder } from '../art/builder.js';
import { glowSprite } from '../art/fx.js';
import { markMesh } from '../world/quiet.js';
import { TAU } from '../core/util.js';

/** Things that simply happen at the festival: a golden gloom on the run, a shower of stars, somebody losing all their balloons. */
export function buildEvents(G) {
  const park = G.regions.park, P = G.player, ui = G.ui, S = (G.events = { on: null, wait: 95, t: 0, last: '' });
  const flat = (x, z) => { const y = G.phys.heightBelow(x, z, 1.2), l = G.phys.near(x, z, 0.8, []), o = {}; if (Math.abs(y) > 0.3) return false; for (const c of l) { c.near(x, z, o); if (o.d < 0.7 && o.top > 0.5 && c.y0 < 1.4) return false; } return true; };
  const spot = (a, b, from = P.pos) => { for (let i = 0; i < 40; i++) { const t = Math.random() * TAU, d = a + Math.random() * (b - a), x = from.x + Math.cos(t) * d, z = from.z + Math.sin(t) * d; if (x > -100 && x < 100 && z > -160 && z < 100 && flat(x, z)) return { x, z }; } return null; };
  const say = (title, text) => { G.audio.sfx('newq'); ui.toast(title, text, 'star', 6500); }, done = (title, text) => { ui.toast(title, text, 'coin', 5000); G.save(); };

  /* ---- the golden gloom ---- */
  let left = 0; const gold = G.enemies.add(park, 0, 0, 0, { kind: 'gold', back: 1, when: () => S.on === 'gold', onKill: () => { G.addCoins(20); G.audio.sfx('ticket'); G.fx.burst({ x: gold.g.position.x, y: 1, z: gold.g.position.z }, { n: 60, color: [0xffd860, 0xfff4c0], kind: 1, size: 0.36, speed: 6, life: 1.2 }); G.ach('chase'); S.end(); done('Caught it!', 'Twenty coins, and it looked almost proud of you.'); } }); { gold.g.add((() => { const s = glowSprite(0xffd060, 3.2, 0.8); s.position.y = 0.6; return s; })()); }
  const flee = (dt) => {
    const p = gold.g.position, d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z); gold.st = d < 11 ? 'flee' : 'walk'; if ((gold.think = (gold.think || 0) - dt) > 0) return; gold.think = 0.32; let best = null, bv = -1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = p.x + Math.sin(a) * 3, z = p.z + Math.cos(a) * 3; if (!flat(x, z) || !flat(p.x + Math.sin(a) * 1.4, p.z + Math.cos(a) * 1.4)) continue; const v = Math.hypot(x - P.pos.x, z - P.pos.z) + (Math.sin(a) * (gold.hx || 0) + Math.cos(a) * (gold.hz || 0)) * 0.8 + Math.random() * 0.7 - Math.max(0, Math.hypot(x - gold.home.x, z - gold.home.z) - 22) * 0.6; if (v > bv) { bv = v; best = [x, z, Math.sin(a), Math.cos(a)]; } } if (best) { gold.tx = best[0]; gold.tz = best[1]; gold.hx = best[2]; gold.hz = best[3]; }
  };

  /* ---- shooting stars ---- */
  const starM = (() => { const b = new Builder(park, 'fstar'); b.star(0, 0, 0, 0.42, 0xffe89a, { mat: 'glow', i: 1.5, t: 0.3 }); const g = new THREE.Group(); b.finish(g); return g; })(), stars = Array.from({ length: 14 }, () => { const g = starM.clone(), m = markMesh(); m.scale.setScalar(0.6); g.add(glowSprite(0xffd060, 2.2, 0.8)); g.visible = false; park.add(g); park.add(m); return { g, m, t: -1, x: 0, z: 0, down: false }; }), FALL = 1.5;

  /* ---- lost balloons ---- */
  const HUE = [0xff5fa8, 0xffd34d, 0x7ad8ff, 0x9aff8a, 0xc08aff], bal = Array.from({ length: 10 }, (_, i) => { const b = new Builder(park, 'lball'), c = HUE[i % 5]; b.sph(0, 0.25, 0, 0.4, c, { mat: 'gloss', s: [1, 1.16, 1], seg: 14 }); b.cone(0, -0.28, 0, 0.09, 0.1, c); b.rod([0, -0.25, 0], [0.05, -1.0, 0], 0.012, 0xffffff, { seg: 4 }); const g = new THREE.Group(); b.finish(g); g.visible = false; park.add(g); return { g, c, on: false, v: new THREE.Vector3(), p: i * 1.7 }; });

  S.end = () => { S.on = null; S.t = 0; S.wait = 130 + Math.random() * 70; for (const s of stars) { s.t = -1; s.g.visible = s.m.visible = false; } for (const b of bal) { b.on = false; b.g.visible = false; } };
  S.start = (k) => {
    if (S.on) return false; const at = spot(k === 'gold' ? 9 : 5, k === 'gold' ? 15 : 8); if (!at) return false; S.on = S.last = k; S.t = 0; S.n = 0;
    if (k === 'gold') { left = 38; gold.home.set(at.x, 0.1, at.z); gold.idle = 1; say('A golden gloom!', 'It is made of money and it knows it. Catch it before it gets away!'); }
    if (k === 'stars') { left = 20; S.next = 0.4; say('Shooting stars!', 'They land where the circles are. Two coins each.'); }
    if (k === 'balloons') { left = 24; bal.forEach((b, i) => { b.on = true; b.g.visible = true; b.g.position.set(at.x + (Math.random() - 0.5) * 5, 0.8 + Math.random() * 0.8, at.z + (Math.random() - 0.5) * 5); const a = Math.random() * TAU; b.v.set(Math.cos(a) * 0.7, 0.05 + i * 0.012, Math.sin(a) * 0.7); b.g.scale.setScalar(1); }); G.fx.burst({ x: at.x, y: 1.4, z: at.z }, { n: 30, color: HUE, kind: 1, speed: 4, size: 0.3 }); say('Somebody let go!', 'Ten balloons, drifting off. Jump up and pop them.'); }
    return true;
  };
  park.tick((dt, t) => {
    const live = G.mode === 'play'; if (!S.on) { if (live && G.quests.st('invisible') === 2 && P.body.grounded && P.pos.y < 1 && !G.traveling && !G.race?.on && (S.wait -= dt) < 0) { const L = ['gold', 'stars', 'balloons'].filter((k) => k !== S.last && !(k === 'gold' && G.realNow)); if (!S.start(L[(Math.random() * L.length) | 0])) S.wait = 6; } return; }
    if (!live) return; S.t += dt; left -= dt;
    if (S.on === 'gold') { if (left <= 0) { G.fx.burst({ x: gold.g.position.x, y: 0.6, z: gold.g.position.z }, { n: 20, color: 0xffd860, speed: 3 }); S.end(); G.audio.sfx('laugh'); ui.toast('It got away', 'It will be back. Greed always is.', 'star'); return; } flee(dt); if (Math.random() < 0.5) G.fx.one(gold.g.position.x, 0.5, gold.g.position.z, 0, 1, 0, 0xffd860, 0.22, 0.6, 1, 0, 1, 2); }
    if (S.on === 'stars') {
      if (left > 3.5 && (S.next -= dt) < 0) { S.next = 0.62; const s = stars.find((q) => q.t < 0), a = s && spot(1.5, 9); if (a) { s.t = 0; s.x = a.x; s.z = a.z; s.down = false; s.sx = Math.random() * 10 - 5; } }
      for (const s of stars) { if (s.t < 0) continue; s.t += dt; const k = Math.min(1, s.t / FALL); s.g.visible = true; s.m.visible = k < 1; s.m.position.set(s.x, 0.06, s.z); s.m.material.uniforms.k.value = k; s.g.position.set(s.x + s.sx * (1 - k), 0.7 + 22 * (1 - k), s.z - 6 * (1 - k)); s.g.rotation.y = t * 3; if (k < 1) G.fx.one(s.g.position.x, s.g.position.y, s.g.position.z, 0, 1, 0, 0xffe08a, 0.3, 0.5, 0, 0, 1, 2); if (k >= 1 && !s.down) { s.down = true; G.audio.sfx('blip', 9); G.fx.ring({ x: s.x, y: 0.1, z: s.z }, { n: 12, color: 0xffd860, speed: 3 }); } if (k >= 1 && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < 1.2 && P.pos.y < 1.6) { G.addCoins(2); S.n++; G.audio.sfx('coin', Math.min(12, S.n)); G.fx.burst({ x: s.x, y: 0.9, z: s.z }, { n: 16, color: [0xffd860, 0xffffff], kind: 1, speed: 3, size: 0.26 }); s.t = -1; s.g.visible = false; continue; } if (s.t > FALL + 5) { s.t = -1; s.g.visible = false; } }
      if (left <= 0) { const n = S.n; S.end(); done('The sky is out of stars', n ? `You caught ${n}.` : 'There will be more.'); }
    }
    if (S.on === 'balloons') {
      for (const b of bal) { if (!b.on) continue; const p = b.g.position; p.x += b.v.x * dt; p.z += b.v.z * dt; p.y = Math.min(3.0, p.y + b.v.y * dt); b.g.rotation.z = Math.sin(t * 1.6 + b.p) * 0.12; if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 0.85 && Math.abs(P.pos.y + 0.8 - p.y) < 1.1) { b.on = false; b.g.visible = false; S.n++; G.addCoins(1); G.audio.sfx('pop'); G.audio.sfx('blip', S.n); G.fx.burst(p, { n: 18, color: [b.c, 0xffffff], kind: 1, speed: 4, size: 0.26 }); } }
      if (S.n === 10) { S.end(); G.addCoins(10); G.audio.sfx('star'); done('Every single one!', 'Ten coins extra for a clean sweep.'); } else if (left <= 0) { const n = S.n; for (const b of bal) if (b.on) G.fx.burst(b.g.position, { n: 6, color: b.c, speed: 1.5, size: 0.2 }); S.end(); done('Up, up and away', n ? `You popped ${n} of ten.` : 'They look happy up there.'); }
    }
  });
  const ex = park.exit; park.exit = () => { ex.call(park); if (S.on) S.end(); };
  return S;
}
