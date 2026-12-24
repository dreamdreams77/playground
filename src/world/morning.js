import * as THREE from 'three';
import { Region } from './region.js';
import { Builder } from '../art/builder.js';
import { PAL } from './props.js';
import { part } from './haunt.js';
import { U } from '../art/materials.js';
import { glowSprite } from '../art/fx.js';
import { Actor } from '../art/characters.js';
import { TAU, lerp, rng } from '../core/util.js';

/** Before the sun is up, and after. Everything in between is mixed from these two. */
const NIGHT = { fog: 0x8c86c4, fogD: 0.0066, sky: 0xc4c4ff, ground: 0x7a6088, hemi: 1.05, sun: 0xffa890, sunI: 0.75, rim: 0xffb0c0, top: 0x24327e, mid: 0x9478c8, low: 0xffa890, stars: 0.4, lm: 0.75, cloud: 1 };
const DAY = { fog: 0xd6e4f4, fogD: 0.0036, sky: 0xfff2e2, ground: 0xb09a80, hemi: 1.35, sun: 0xffe9bc, sunI: 2.15, rim: 0xfff0d0, top: 0x3f86e0, mid: 0x9accff, low: 0xffe6bc, stars: 0, lm: 0, cloud: 1 };
const A = new THREE.Color(), B = new THREE.Color(), mix = (a, b, k) => A.set(a).lerp(B.set(b), k).getHex();
/** The bench by the gate, the breakfast table in the food village, and where the sun comes up: straight out of the gate. */
export const BENCH = { x: 5.8, z: 68 }, TABLE = { x: 53, z: -5.8 }, DAWN = [0.16, 0.99];
export const LITTER = [[-3, 66], [2, 62], [-4, 58], [3, 73], [-1, 77], [-6, 49], [5, 51], [9, 45], [-10, 44], [0, 22], [-7, 21], [10, 24], [-22, 41], [-30, 41], [-37, 40], [-44, 41], [22, 40], [30, 40], [38, 41], [46, 41], [1, 12], [-2, 3], [2, -6], [-1, -15], [3, -23], [-6, -38], [5, -42], [18, 1], [28, 0], [36, 1], [-14, 3], [-22, -4]];
/** What was left behind, whose it is, where it is lying and where its owner is waiting. */
export const LOST = [
  { id: 'bop', at: [-40, 37.4], who: [5.2, 24.6, 0.3] }, { id: 'wick', at: [1.6, 40.9], y: 0.55, who: [4.4, 6.2, -0.9] }, { id: 'mumble', at: [-9, -44], who: [-27.6, -5.6, 0.25] }, { id: 'riot', at: [32.6, 4], who: [1.6, -57.6, 0.2] }, { id: 'gus', at: [47.4, 38], who: [46.6, -8.6, 0.6] },
];
const JUNK = [
  (b) => { b.cyl(0, 0.1, 0, 0.15, 0.42, 0xe0405a, { rz: 1.45, mid: true, r2: 0.11, seg: 16 }); b.cyl(-0.2, 0.12, 0, 0.16, 0.03, 0xfff4e4, { rz: 1.45, mid: true, seg: 16 }); b.rod([-0.2, 0.13, 0.02], [-0.46, 0.2, 0.08], 0.018, 0x5ad8ff); },
  (b) => { b.box(0, 0.02, 0, 0.34, 0.36, 0.26, 0xfff4e4, { yaw: 0.5, bevel: 0.03 }); for (const k of [-0.09, 0.09]) b.box(k, 0.03, 0, 0.06, 0.352, 0.268, 0xe0405a, { yaw: 0.5 }); for (let i = 0; i < 9; i++) b.sph(0.26 + Math.sin(i * 2.4) * 0.17, 0.05, Math.cos(i * 1.7) * 0.24, 0.05, 0xffe9a8, { seg: 7 }); },
  (b) => { for (let i = 0; i < 4; i++) b.box(Math.sin(i * 2.2) * 0.18, 0.015 + i * 0.012, Math.cos(i * 2.9) * 0.16, 0.34, 0.012, 0.2, [0xffd24a, 0xff8ac0, 0x8ad8ff, 0xffd24a][i], { yaw: i * 1.3 }); },
  (b) => { b.sph(0, 0.06, 0, 0.17, 0xff5fa8, { mat: 'gloss', s: [1.2, 0.35, 0.9], seg: 14 }); b.cone(0.22, 0.05, 0, 0.05, 0.1, 0xd8408a, { rz: 1.5, seg: 8 }); b.rod([0.24, 0.04, 0], [0.42, 0.02, 0.14], 0.012, 0xfff4e4); b.rod([0.42, 0.02, 0.14], [0.36, 0.02, 0.34], 0.012, 0xfff4e4); },
  (b) => { b.sph(0, 0.12, 0, 0.17, 0xffc83d, { s: [1.1, 0.8, 1], seg: 7 }); b.sph(0.03, 0.15, 0.03, 0.14, 0xfff0c8, { s: [1.1, 0.8, 1], seg: 6 }); b.box(0.26, 0.015, 0.1, 0.2, 0.012, 0.2, 0xfff4e4, { yaw: 0.6 }); },
  (b) => { b.rod([-0.2, 0.05, 0], [0.2, 0.05, 0.06], 0.035, 0x7affc0, { mat: 'gloss' }); b.rod([-0.05, 0.05, 0.22], [0.26, 0.05, -0.16], 0.035, 0xff8ae0, { mat: 'gloss' }); },
];
export const THING = {
  bop: (b) => { for (let i = 0; i < 12; i++) b.sph(Math.sin(i / 12 * TAU) * 0.2, 0.1 + Math.cos(i / 12 * TAU) * 0.2, 0, 0.075, i % 2 ? 0xff5fa8 : 0xff8ac8, { mat: 'gloss', seg: 10 }); b.cyl(0, 0.1, 0.05, 0.16, 0.05, PAL.gold, { mat: 'metal', rx: Math.PI / 2, mid: true, seg: 22 }); for (const k of [-1, 1]) b.box(k * 0.09, -0.36, 0, 0.11, 0.3, 0.02, 0xff5fa8, { rz: k * 0.25 }); },
  wick: (b) => { b.box(0, -0.14, 0, 0.44, 0.3, 0.2, 0xd8344a, { bevel: 0.02 }); b.box(0, -0.1, 0.101, 0.34, 0.2, 0.01, 0xffe08a); for (let i = 0; i < 4; i++) { b.rod([-0.12 + i * 0.08, 0.1, 0], [-0.15 + i * 0.1, 0.3, 0], 0.014, 0xf0d8a0); b.sph(-0.15 + i * 0.1, 0.32, 0, 0.032, 0x8a1a3a, { seg: 8 }); } },
  mumble: (b) => { for (const k of [-1, 1]) b.sph(k * 0.19, 0, 0, 0.19, 0xff5fc0, { mat: 'gloss', s: [1, 0.8, 0.45], rz: k * 0.3, seg: 16 }); b.sph(0, 0, 0.03, 0.09, 0xe03a9a, { mat: 'gloss', seg: 12 }); for (const k of [-1, 1]) b.rod([k * 0.04, -0.05, 0], [k * 0.14, -0.3, 0.02], 0.035, 0xff5fc0); },
  riot: (b) => { b.sph(0, 0.06, 0, 0.24, 0x7a3ae0, { mat: 'gloss', s: [1, 0.85, 0.2], seg: 20 }); b.cone(0, 0.0, 0, 0.21, -0.32, 0x7a3ae0, { mat: 'gloss', seg: 20 }); b.box(0.02, 0.03, 0.05, 0.05, 0.16, 0.02, 0xffe04a, { rz: -0.4 }); b.box(-0.03, -0.08, 0.05, 0.05, 0.16, 0.02, 0xffe04a, { rz: -0.4 }); },
  gus: (b) => { b.cyl(0, 0, 0, 0.3, 0.09, 0x3a3448, { mat: 'metal', r2: 0.34, seg: 28 }); b.cyl(0, 0.06, 0, 0.29, 0.02, 0x5a5468, { seg: 28 }); b.rod([0.3, 0.06, 0], [0.78, 0.12, 0], 0.045, 0xb8562a); b.sph(0, 0.1, 0.02, 0.17, 0xfffaf0, { s: [1, 0.16, 0.9], seg: 16 }); b.sph(0.02, 0.12, 0.02, 0.07, 0xffc02a, { mat: 'gloss', s: [1, 0.6, 1], seg: 12 }); },
};

/**
 * The park again, at sunrise. It is the same scenery as the park region, borrowed: while this region is the active one,
 * nothing that belongs to the park runs, so the rides have stopped and the crowd has gone home.
 */
export function buildMorning(G) {
  const park = G.park, R = new Region('dawn', G, { bounds: park.bounds, mood: { ...NIGHT, sunDir: [DAWN[0], 0.2, DAWN[1]] }, atlas: 64 }), E = (R.refs = {}), P = G.phys, cols = []; let away = [];
  Object.assign(R, { killY: park.killY, soft: true, song: null, spawn: { x: 3.9, y: 0, z: 68, r: -Math.PI / 2 }, back: { x: 4.2, y: 0, z: 68, r: -Math.PI / 2 } });
  const put = (g, x, y, z, yaw = 0) => { g.position.set(x, y, z); g.rotation.y = yaw; return R.add(g); }, own = (c) => { c.enabled = false; cols.push(c); return c; };

  /* litter: six shapes, shared by all the pieces */
  const kinds = JUNK.map((f) => part(f)); E.litter = LITTER.map(([x, z], i) => ({ i, x, z, y: 0, g: put(kinds[i % kinds.length].clone(), x, 0.01, z, i * 1.9) })); for (const e of E.litter) e.g.scale.setScalar(1.25);
  /* lost property, standing on end and turning slowly, so it is clearly not litter */
  E.lost = LOST.map((o) => { const g = part(THING[o.id]), s = glowSprite(0xffe0a0, 1.7, 0.5); g.add(s); return { id: o.id, x: o.at[0], z: o.at[1], y: (o.y || 0) + 0.75, g: put(g, o.at[0], (o.y || 0) + 0.75, o.at[1]) }; });

  /* small birds, who had been waiting for everybody to leave */
  E.birds = []; { const r = rng(9), bird = [0x6a8ae0, 0xe8a05a, 0x8a7a9a].map((c) => part((b) => { b.sph(0, 0.13, 0, 0.12, c, { s: [0.85, 0.9, 1.25], seg: 12 }); b.sph(0, 0.13, 0.05, 0.1, 0xfff0dc, { s: [0.75, 0.8, 1.05], seg: 10 }); b.sph(0, 0.26, 0.09, 0.085, c, { seg: 12 }); b.cone(0, 0.25, 0.16, 0.025, 0.07, 0xffa02a, { rx: Math.PI / 2, seg: 6 }); for (const k of [-1, 1]) { b.sph(k * 0.05, 0.28, 0.15, 0.016, 0x1a1020, { mat: 'gloss', seg: 6 }); b.rod([k * 0.04, 0.05, 0], [k * 0.04, 0, 0.02], 0.01, 0xffa02a); } b.box(0, 0.12, -0.2, 0.09, 0.02, 0.14, c); })), wing = part((b) => b.sph(0.1, 0, 0, 0.11, 0x5a4a70, { s: [1.2, 0.2, 0.8], seg: 8 }));
    for (const [x, z] of [[-1, 70], [3, 54], [-9, 47], [5, 21], [-33, 39], [34, 41], [0, 6], [1, -19], [-3, -41], [24, 0.6], [49, -2.4], [-18, 0]]) for (let i = 0; i < 3; i++) { const g = bird[(r() * 3) | 0].clone(), w = [-1, 1].map((k) => { const q = new THREE.Group(), m = wing.clone(); if (k < 0) m.scale.x = -1; q.add(m); q.position.set(k * 0.07, 0.17, 0); g.add(q); return q; }); const e = { g, w, x: x + r.range(-1.3, 1.3), z: z + r.range(-1.1, 1.1), a: r() * TAU, t: r() * 3, fly: 0 }; put(g, e.x, 0, e.z, e.a); g.scale.setScalar(1.15); E.birds.push(e); } }

  /* the longest table Gus could find */
  { const { x, z } = TABLE, b = new Builder({ phys: null, group: R.group, lights: [], atlas: null }, 'table'), g = new THREE.Group(); b.noCol = 1; b.box(0, 0.78, 0, 8.2, 0.08, 1.5, 0xfff4e4, { bevel: 0.03 }); for (let i = 0; i < 10; i++) b.box(-3.7 + i * 0.82, 0.785, 0, 0.4, 0.083, 1.52, 0xe85a6a); for (const k of [-3.5, 0, 3.5]) for (const s of [-0.5, 0.5]) b.rod([k + s * 0.5, 0, s], [k, 0.8, s], 0.05, 0x9a6a40);
    const plate = (px, pz, f) => { b.cyl(px, 0.86, pz, 0.27, 0.03, 0xffffff, { mat: 'gloss', seg: 22 }); f(px, pz); }, cakes = (px, pz) => { for (let i = 0; i < 5; i++) b.cyl(px + Math.sin(i * 2) * 0.015, 0.89 + i * 0.05, pz, 0.2, 0.05, i % 2 ? 0xe8a850 : 0xf4c880, { seg: 20 }); b.box(px, 1.14, pz, 0.09, 0.035, 0.09, 0xfff0a0, { yaw: 0.4 }); }, eggs = (px, pz) => { for (const k of [-0.09, 0.1]) { b.sph(px + k, 0.89, pz + k * 0.5, 0.11, 0xfffaf0, { s: [1, 0.2, 1], seg: 12 }); b.sph(px + k, 0.91, pz + k * 0.5, 0.045, 0xffb81e, { mat: 'gloss', s: [1, 0.7, 1], seg: 10 }); } };
    [-3.4, -2.05, -0.7, 0.65, 2.0, 3.35].forEach((px, i) => { plate(px, -0.42, i % 2 ? eggs : cakes); plate(px + 0.55, 0.42, i % 2 ? cakes : eggs); b.cyl(px + 0.42, 0.86, -0.35, 0.07, 0.17, [0xff8a3a, 0xffd24a, 0xff6a8a][i % 3], { mat: 'gloss', seg: 14 }); }); b.cyl(0, 0.86, 0, 0.13, 0.26, 0x7ac8e8, { mat: 'gloss', seg: 18 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, q = [Math.sin(a) * 0.17, 1.34 + (i % 3) * 0.05, Math.cos(a) * 0.17]; b.rod([0, 1.05, 0], q, 0.012, 0x4a9a4a); b.sph(...q, 0.075, [0xff7ab0, 0xffd84a, 0xffffff][i % 3], { seg: 10 }); }
    b.finish(g); put(g, x, 0, z); own(P.box(x, 0, z, 8.2, 0.86, 1.5, 0, { cam: false })); }

  /* the sun itself, and its light on everything */
  const sun = (E.sun = new THREE.Group()), disc = new THREE.Mesh(new THREE.CircleGeometry(17, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.35, 0.95), fog: false, depthWrite: false })), halo = glowSprite(0xffc890, 170, 0.55); halo.material.fog = false; disc.renderOrder = -9; halo.renderOrder = -8; sun.add(disc, halo); R.add(sun);
  R.k = 0; R.paint = (k) => { R.k = k; const m = R.mood; for (const n of ['fog', 'sky', 'ground', 'sun', 'rim', 'top', 'mid', 'low']) m[n] = mix(NIGHT[n], DAY[n], k); for (const n of ['fogD', 'hemi', 'sunI', 'stars', 'lm', 'cloud']) m[n] = lerp(NIGHT[n], DAY[n], k); m.sunDir = [DAWN[0], 0.2 + k * 0.3, DAWN[1]]; U.uGlow.value = lerp(0.75, 0.05, k); if (G.region === R) Region.prototype.enter.call(R); };
  R.place = () => { const c = G.engine.cam.position, y = -0.05 + R.k * 0.3, n = Math.hypot(DAWN[0], y, DAWN[1]); sun.position.set(c.x + DAWN[0] / n * 330, c.y + y / n * 330, c.z + DAWN[1] / n * 330); sun.lookAt(c); };

  /* borrowing the scenery, minus everything that lives in it */
  const hide = (o) => { if (o.visible) { o.visible = false; away.push(o); } }, inside = (o) => { for (let p = o; p; p = p.parent) if (p === park.group) return true; return false; };
  R.enter = () => {
    park.group.visible = true; R.lm = park.lm; away = []; park.group.traverse((o) => { if (o.isSprite || o.isPoints || o.userData.actor || o.userData.beam) hide(o); }); for (const e of G.enemies.list) if (e.R === park) hide(e.g); hide(park.refs.crowd.group); hide(park.refs.stage.crowd.group); const s = G.items.region('park'); if (s.mesh) hide(s.mesh); for (const p of s.props) hide(p.g); for (const id in G.festival.sets) hide(G.festival.sets[id].g);
    R.off = []; const drop = (c) => { if (c.enabled) { c.enabled = false; R.off.push(c); } }; for (const id in G.festival.sets) G.festival.sets[id].cols.forEach(drop); for (const a of Actor.all) if (inside(a.group)) { const p = a.group.position; for (const c of P.near(p.x, p.z, 0.3, [])) if (c.r && c.r < 0.7) drop(c); } /* nobody there to bump into */
    for (const c of cols) c.enabled = true; R.paint(R.k); R.place();
  };
  R.exit = () => { R.group.visible = false; park.group.visible = false; for (const o of away) o.visible = true; away = []; for (const c of R.off || []) c.enabled = true; R.off = []; for (const c of cols) c.enabled = false; U.uGlow.value = 1; };
  return R;
}
