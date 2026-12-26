import { clamp } from '../core/util.js';

/* What can be heard from a way off, and how often. */
const PLACES = [
  { at: [76, 2, 40], far: 34, gap: [2.2, 5], s: [['bleep', 0], ['bleep', 0.5], ['coin', 3]] }, { at: [-40, 2, 40], far: 38, gap: [2.5, 6], s: [['pop', 0], ['bell', 0], ['clang', 0.4], ['cheer', 0]] }, { at: [-58, 9, 0], far: 40, gap: [4, 8], s: [['creak', 0], ['creak', -0.2]] },
  { at: [48, 1, 0], far: 30, gap: [2, 5], s: [['sizzle', 0], ['sizzle', 0], ['bell', 0.6]] }, { at: [57, 6, -40], far: 46, gap: [6, 13], s: [['cheer', 0], ['rail', 0.4]] }, { at: [0, 3, -70], far: 70, gap: [7, 14], s: [['cheer', 0]] },
], MURMUR = 17, rnd = (a, b) => a + Math.random() * (b - a);

/** The festival from where Petey stands: every corner of it has a direction, and glooms can be heard before they are seen. */
export function buildAround(G) {
  const A = G.audio, S = (G.around = {}), stage = { x: 0, y: 4, z: -72 }; const P = PLACES.map((q) => ({ ...q, at: { x: q.at[0], y: q.at[1], z: q.at[2] }, t: rnd(1, 5) })); let t0 = 0;
  /** How the ears move with the camera, and everything that goes on without Petey. Called after the camera has moved. */
  S.update = (dt) => {
    A.ear(G.engine.cam, G.mirror ? -1 : 1); if (!A.ready || (t0 += dt) < 0.05) return; dt = t0; t0 = 0; const park = G.region?.id === 'park', live = G.mode === 'play' && !G.race?.on;
    { const h = park && !G.musicOverride ? A.hear(stage) : null; A.lean('stage', h ? h.pan * 0.75 * clamp(h.d / 30) : 0); }
    { const f = G.park.refs.fountain, h = park && G.mode !== 'minigame' ? A.hear({ x: f.x, y: 2, z: f.z }, 7, 30) : null; A.stream('fall', h, { v: 0.11 }); }
    if (!live) return; if (park) for (const q of P) if ((q.t -= dt) < 0) { q.t = rnd(...q.gap); const [n, p] = q.s[Math.floor(Math.random() * q.s.length)], at = { x: q.at.x + rnd(-6, 6), y: q.at.y, z: q.at.z + rnd(-6, 6) }; if (Math.hypot(at.x - G.player.pos.x, at.z - G.player.pos.z) > 9) A.sfx(n, p, at, q.far); }
    for (const e of G.enemies.list) { if (e.R !== G.region || e.dead > 0 || e.idle || e.free || !e.g.visible || (e.hum = (e.hum ?? rnd(0.5, 3)) - dt) > 0) continue; e.hum = e.st === 'chase' ? rnd(0.9, 1.5) : rnd(2.4, 4.6); if (e.g.position.distanceTo(G.player.pos) < MURMUR) A.sfx('grum', { hopper: 0.5, spiky: -0.25, gold: 0.9, guard: -0.35, thrower: 0.15, splitter: 0.3, mini: 1.1, thief: 0.7 }[e.kind] || 0, e.g.position, 24); }
  };
}
