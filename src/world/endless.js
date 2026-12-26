import * as THREE from 'three';
import { Region, MOODS } from './region.js';
import { Builder } from '../art/builder.js';
import { Collider } from '../core/physics.js';
import { Folk } from './rail.js';
import { PAL } from './props.js';
import { glowSprite, portalMat, fireflies } from '../art/fx.js';
import { TAU, rng, damp } from '../core/util.js';

const PI = Math.PI, H = PI / 2, SPARE = { phys: null, noCol: 1, lights: [], atlas: null };
const part = (fn) => { const g = new THREE.Group(), b = new Builder(SPARE, 'night'); fn(b); b.finish(g); return g; };
export const NIGHT = 12000, BED = { x: 31, z: 25 };
/** The bed is in the park; he sits on the end of it. */
const YAW = -H;
/** Five skies, and the patchwork that goes with each. */
export const SKIES = [
  { top: 0x0a0c40, mid: 0x3a2a98, low: 0x7a3a98, fog: 0x3a2a88, sky: 0xc0b8ff, ground: 0x6a4a90, sun: 0xffd8c0, rim: 0x9a8aff, tint: 0xffffff },
  { top: 0x06203a, mid: 0x143a6c, low: 0x2a7090, fog: 0x1a4a78, sky: 0xb8f0ff, ground: 0x3a6a80, sun: 0xe0fff0, rim: 0x7ae8ff, tint: 0xa8f0e8 },
  { top: 0x2a0828, mid: 0x4a1448, low: 0x8c3a62, fog: 0x5a1c48, sky: 0xffc0c8, ground: 0x8a3a50, sun: 0xffd090, rim: 0xffa070, tint: 0xffb8a0 },
  { top: 0x0c1c10, mid: 0x1a4040, low: 0x4a7a58, fog: 0x24503c, sky: 0xe0ffc0, ground: 0x4a7a50, sun: 0xfff8b0, rim: 0xc0ff9a, tint: 0xd0f0a0 },
  { top: 0x05050f, mid: 0x14143a, low: 0x3a3a88, fog: 0x14143a, sky: 0xb0b8ff, ground: 0x3a3a70, sun: 0xd8e0ff, rim: 0x8a9aff, tint: 0xa8b0f0 },
];
const PATCH = [0x8a6ae0, 0xf08ac0, 0x5a9af0, 0xffc870, 0x6ad0b8, 0xc070d8];

/** Lull: a small moon in a nightcap, who has not slept for a very long time. */
export function lull(R) {
  const F = 0xfff0c0, o = new Folk(R, (b) => {
    b.sph(0, 0.78, 0, 0.56, F, { s: [1, 1, 0.92], seg: 28, c2: 0xe8b878 }); for (const [x, y, r] of [[-0.34, 1.05, 0.09], [0.36, 0.98, 0.06], [-0.4, 0.6, 0.06], [0.33, 0.5, 0.1]]) b.sph(x, y, 0.33 - Math.abs(x) * 0.12, r, 0xe8c890, { s: [1, 1, 0.45], seg: 12 });
    for (const s of [-1, 1]) { b.sph(s * 0.19, 0.735, 0.47, 0.115, 0xd8a8c0, { s: [1.1, 0.6, 0.35], seg: 12 }); b.sph(s * 0.36, 0.66, 0.36, 0.09, 0xffa8a0, { s: [1.1, 0.7, 0.4], seg: 10 }); b.sph(s * 0.2, 0.1, 0.14, 0.17, 0x6a8af0, { s: [0.9, 0.62, 1.4], seg: 14 }); b.sph(s * 0.2, 0.2, 0.3, 0.075, 0xffffff, { seg: 8 }); }
    b.sph(0, 1.2, -0.03, 0.42, 0x4a5ad8, { s: [1.05, 0.62, 1.05], seg: 24 }); b.torus(0, 1.12, -0.02, 0.41, 0.085, 0xffffff, { rx: H - 0.08, seg: 26 }); b.tube([[0, 1.4, -0.04], [0.16, 1.58, -0.1], [0.42, 1.5, -0.14], [0.58, 1.18, -0.08]], 0.12, 0x4a5ad8, { seg: 18 }); b.sph(0.6, 1.08, -0.06, 0.13, 0xffe08a, { mat: 'glow', i: 0.9, seg: 12 }); for (const [x, y, z] of [[-0.2, 1.36, 0.27], [0.14, 1.42, 0.24], [-0.02, 1.27, 0.42]]) b.star(x, y, z, 0.06, 0xffe08a, { mat: 'glow', i: 1, rx: -0.6 });
  }, { eyes: [0.19, 0.84, 0.475, 0.075], mouth: [0.6, 0.485, 0.055], lid: 0xf0d8a0, bob: 0.025 });
  o.name = 'Lull'; o.id = 'lull'; o.h = 1.7; return o;
}
/** A brass bed, stood on its end, with a night inside where the mattress was. */
export function bed(R) {
  const b = new Builder(R, 'nightbed'), { x, z } = BED; b.push(x, 0, z, YAW); b.cyl(0, 0, 0, 2.5, 0.16, 0x6a4ac0, { seg: 34, c2: 0x3a2a80 }); b.torus(0, 0.12, 0, 2.45, 0.07, PAL.gold, { rx: H, seg: 40 });
  for (const s of [-1, 1]) { b.cyl(s * 1.45, 0.1, -0.5, 0.11, 3.7, PAL.gold, { mat: 'metal', seg: 14 }); b.sph(s * 1.45, 3.95, -0.5, 0.21, PAL.gold, { mat: 'metal', seg: 16 }); b.box(s * 1.24, 0.16, -0.5, 0.42, 3.3, 0.34, 0xf4ecff, { bevel: 0.15 }); for (let i = 0; i < 5; i++) b.box(s * 1.47, 0.3 + i * 0.62, -0.32, 0.34, 0.6, 0.2, PATCH[(i + (s > 0 ? 2 : 0)) % 6], { bevel: 0.08 }); b.cyl(s * 1.9, 0.16, 0.7, 0.05, 1.5, PAL.gold, { mat: 'metal', seg: 10 }); b.bulb(s * 1.9, 1.78, 0.7, 0.16, 0xffe8a0, -1, 2.4); b.solidCyl(s * 1.4, 0, -0.5, 0.42, 3.9); }
  b.torus(0, 3.45, -0.5, 1.45, 0.1, PAL.gold, { mat: 'metal', arc: PI, seg: 30 }); for (let i = 1; i < 6; i++) { const a = i / 6 * PI; b.rod([Math.cos(a) * 0.4, 3.5, -0.5], [Math.cos(a) * 1.4, 3.45 + Math.sin(a) * 1.4, -0.5], 0.035, PAL.gold, { mat: 'metal' }); } b.box(0, 3.2, -0.44, 2.6, 0.6, 0.55, 0xffffff, { bevel: 0.26, c2: 0xc8b8f0 }); b.star(0, 3.5, -0.12, 0.26, 0xffe08a, { mat: 'glow', i: 1.2 });
  b.sign('THE ENDLESS NIGHT', 0, 5.35, -0.5, 0.62, { px: 90, bg: '#2a1c7a', ring: true }); b.box(0, 0.16, -0.72, 2.9, 3.4, 0.1, 0x2a1c5a); b.solid(0, 0, -0.62, 2.9, 3.9, 0.3); b.light(0, 1.2, 9, 0x9a8aff, 1.1); b.pop(); b.finish(R.group);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.1), portalMat(0x1a1060, 0x7a9aff, 0xffe8b0)); m.material.uniforms.I.value = 0.7; m.position.set(x - Math.cos(0) * 0, 1.72, z); m.rotation.y = YAW; m.translateZ(-0.5); R.add(m); const s = glowSprite(0x8a9aff, 6, 0.35); s.position.set(x - 0.4, 1.8, z); R.add(s);
  const o = lull(R); o.pos.set(x - 1.5, 0.16, z + 1.75); o.g.rotation.y = YAW - 0.15; R.add(o.g); return o;
}

/** One slice of a ring, as a solid. */
function slice(r0, r1, a0, a1, h) {
  const P = [], N = [], I = [], n = 5, quad = (p, m) => { const k = P.length / 3; for (const q of p) { P.push(...q); N.push(...m); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, at = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, c = a0 + (a1 - a0) * (i + 1) / n, m = (a + c) / 2; quad([at(r0, a, 0), at(r1, a, 0), at(r1, c, 0), at(r0, c, 0)], [0, 1, 0]); quad([at(r1, a, 0), at(r1, a, -h), at(r1, c, -h), at(r1, c, 0)], [Math.sin(m), 0, Math.cos(m)]); if (r0 > 0) quad([at(r0, c, 0), at(r0, c, -h), at(r0, a, -h), at(r0, a, 0)], [-Math.sin(m), 0, -Math.cos(m)]); quad([at(r0, c, -h), at(r1, c, -h), at(r1, a, -h), at(r0, a, -h)], [0, -1, 0]); }
  quad([at(r0, a0, 0), at(r0, a0, -h), at(r1, a0, -h), at(r1, a0, 0)], [-Math.cos(a0), 0, Math.sin(a0)]); quad([at(r1, a1, 0), at(r1, a1, -h), at(r0, a1, -h), at(r0, a1, 0)], [Math.cos(a1), 0, -Math.sin(a1)]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export const CORE = 7, RIM = 13, SLICES = 12;

/** The dream itself. Everything in it can be put somewhere else: see `lay` and `strike`. */
export function buildNight(G) {
  const ox = NIGHT, R = new Region('endless', G, { ox, bounds: [ox - 60, -80, ox + 60, 60], mood: { ...MOODS.dusk, ...SKIES[0], fogD: 0.006, hemi: 1.15, sunI: 1.5, sunDir: [-0.45, 0.8, 0.4], lm: 1.3, cloud: 0.7 }, atlas: 512 }); Object.assign(R, { song: 'endless', killY: -9, autoSafe: false, camDist: 1.12, spawn: { x: ox, y: 0.03, z: 5, r: PI }, back: { x: BED.x - 3.4, y: 0, z: BED.z, r: -H } }); const r = rng(808), E = (R.refs = { pads: [], bigs: [], planks: [], wedges: [] }), P = G.phys;
  /* somewhere under all of it, a very long way down */ { const b = new Builder(R, 'nightsky'); b.noCol = 1; for (let i = 0; i < 70; i++) { const a = r.range(0, TAU), q = 16 + r.range(0, 1) ** 0.6 * 90, s = r.range(5, 11); b.sph(ox + Math.cos(a) * q, -22 - s * 0.3 + r.range(-3, 1), -8 + Math.sin(a) * q, s, i % 3 ? 0xa898f0 : 0xd0c0ff, { s: [1.5, 0.5, 1.2], seg: 12, c2: 0x4a3aa8 }); } b.sph(ox - 40, 44, -140, 15, 0xfff2d0, { mat: 'glow', i: 0.95, seg: 30 }); b.sph(ox - 34, 48, -134, 14.2, 0x2a2468, { seg: 26 }); b.light(ox, 0, 22, 0xb8a0ff, 0.9); b.light(ox, -20, 20, 0xffb0d8, 0.6); b.light(ox, 24, 20, 0x9ad0ff, 0.6); b.finish(R.group); const s = glowSprite(0xffe8c0, 90, 0.35); s.position.set(ox - 42, 43, -139); R.add(s); }
  R.add(fireflies(220, [ox - 40, -2, -60, ox + 40, 14, 40], [0xfff0a0, 0xc0b0ff, 0xffb0e0], 0.12));
  /** A thing with a top to stand on, that goes where f(t) says. shape: collider. */
  const thing = (L, g, shapes, h) => { R.add(g); const o = { g, h, on: false, t: 0, cols: shapes.map(([s, off]) => { const c = P.add(new Collider({ ...s, y0: -h, y1: 0, moving: true, cam: false, enabled: false })); c.off = off; return c; }) }; o.cols.forEach((c) => (c.thing = o)); g.visible = false; L.push(o); o.x = o.y = o.z = o.yaw = 0; return o; };
  const patch = (b, r0, r1, a0, a1, h, c, y = 0) => b.geo(slice(r0, r1, a0, a1, h), 0, y, 0, c, { c2: undefined });
  /* the middle: a round quilt with a star on it */ { const g = part((b) => { for (let k = 0; k < 3; k++) { const n = [6, 10, 14][k], r0 = [0, 2.5, 4.9][k], r1 = [2.5, 4.9, CORE][k]; for (let i = 0; i < n; i++) patch(b, r0, r1, i / n * TAU, (i + 1) / n * TAU, 0.7, PATCH[(i * (k + 1) + k * 2) % 6]); } for (const q of [2.5, 4.9]) b.torus(0, 0.005, 0, q, 0.045, 0xffffff, { rx: H, seg: 44, rs: 5 }); b.torus(0, -0.03, 0, CORE - 0.02, 0.07, 0xffffff, { rx: H, seg: 60, rs: 6 }); b.star(0, 0.03, 0, 1.3, 0xfff4d0, { rx: -H, t: 0.06 }); b.sph(0, -3.1, 0, 6.2, 0x6a58b8, { s: [1, 0.42, 1], seg: 26, c2: 0x3a2a78 }); }); thing((E.core = []), g, [[{ t: 'c', r: CORE }, null]], 0.7); }
  /* the outside: twelve slices that can fall off */ for (let i = 0; i < SLICES; i++) { const a = i / SLICES * TAU, w = PI / SLICES, g = part((b) => { for (let k = 0; k < 2; k++) { const q = k ? 10 : CORE + 0.04, q1 = k ? RIM : 10, n = 1 + k; for (let j = 0; j < n; j++) patch(b, q, q1, -w + 0.004 + j * 2 * w / n, -w - 0.004 + (j + 1) * 2 * w / n, 0.7, PATCH[(i * (k + 2) + j * 3 + k) % 6]); } b.sph(0, 0.0, RIM - 0.2, 0.22, 0xffe08a, { mat: 'gloss', seg: 10 }); b.cone(0, -1.5, RIM - 0.1, 0.16, 0.9, 0xffe8b0, { rx: PI, seg: 8 }); }); thing(E.wedges, g, [[{ hx: 2.62, hz: 1.52 }, 8.5], [{ hx: 3.38, hz: 1.5 }, 11.5]], 0.7).a = a; }
  /* round pillows, big and small */ const pillow = (q, c, c2, star) => part((b) => { b.lathe([[0, 0], [q * 0.8, 0], [q * 0.97, -0.09], [q, -0.24], [q * 0.94, -0.42], [q * 0.7, -0.6], [0, -0.7]].reverse(), 0, 0, 0, c, { seg: 34, c2 }); b.torus(0, -0.25, 0, q, 0.05, 0xfff0c0, { rx: H, seg: 34, rs: 6 }); b.star(0, 0.012, 0, q * 0.42, star, { rx: -H, t: 0.05 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; b.cone(Math.sin(a) * q, -0.62, Math.cos(a) * q, 0.08, 0.4, 0xffe08a, { rx: PI, seg: 7 }); } });
  for (let i = 0; i < 17; i++) thing(E.pads, pillow(1.5, PATCH[i % 6], [0x4a2a98, 0xa03a80, 0x2a4ab0, 0xc07a2a, 0x2a8a78, 0x7a3098][i % 6], 0xffffff), [[{ t: 'c', r: 1.5 }, null]], 0.6); for (let i = 0; i < 6; i++) thing(E.bigs, pillow(2.9, [0xf4ecff, 0xffe8b0, 0xc8e8ff][i % 3], 0x8a70d0, PATCH[i]), [[{ t: 'c', r: 2.85 }, null]], 0.65);
  for (let i = 0; i < 5; i++) thing(E.planks, part((b) => { b.box(0, -0.4, 0, 1.5, 0.4, 5.6, PATCH[(i + 1) % 6], { bevel: 0.15, mat: 'gloss', c2: 0x3a2a78 }); for (const s of [-1, 0, 1]) b.star(0, 0.005, s * 1.8, 0.3, 0xffffff, { rx: -H, t: 0.05 }); }), [[{ hx: 0.74, hz: 2.8 }, 0]], 0.4);
  E.all = [...E.core, ...E.wedges, ...E.pads, ...E.bigs, ...E.planks];
  /** Put a thing somewhere. f(t) may return [x, y, z, yaw]; without it, it stays put. */
  R.lay = (o, x, y, z, { yaw = 0, f = null, kind = '' } = {}) => { Object.assign(o, { on: true, x, y, z, yaw, f, kind, t: 0, sink: 0, stood: 0, shake: 0, home: [x, y, z, yaw] }); o.cols.forEach((c) => { c.onStand = () => { o.stood = 1; }; }); set(o); set(o); return o; };
  const set = (o) => { const y = o.y - (o.sink || 0), sh = o.shake ? Math.sin(o.t * 60) * 0.04 * o.shake : 0; o.g.visible = o.on && y > -40; o.g.position.set(ox + o.x + sh, y, o.z); o.g.rotation.set(0, o.yaw, 0); for (const c of o.cols) { c.enabled = o.on && !o.off; if (c.off === null || c.off === 0) c.pose(ox + o.x, y, o.z, o.yaw); else c.pose(ox + o.x + Math.sin(o.yaw) * c.off, y, o.z + Math.cos(o.yaw) * c.off, o.yaw); } }; R.set = set;
  R.strike = () => { for (const o of E.all) { o.on = o.off = false; o.g.visible = false; for (const c of o.cols) c.enabled = false; } };
  R.disc = (rim = true) => { R.lay(E.core[0], 0, 0, 0); if (rim) for (const w of E.wedges) R.lay(w, 0, 0, 0, { yaw: w.a }); };
  R.tick((dt) => { for (const o of E.all) { if (!o.on) continue; o.t += dt; if (o.f) { const [x, y, z, a] = o.f(o.t, dt, o); o.x = x; o.y = y; o.z = z; if (a !== undefined) o.yaw = a; } o.step?.(dt); set(o); } });
  /* what is worth reaching: a star to touch, and small ones to collect */
  E.goal = part((b) => { b.star(0, 0, 0, 0.62, 0xffe08a, { mat: 'glow', i: 1.5, t: 0.34 }); b.torus(0, 0, 0, 0.95, 0.06, PAL.gold, { mat: 'metal', seg: 34 }); }); E.halo = glowSprite(0xffe08a, 6, 0.7); E.goal.visible = E.halo.visible = false; R.add(E.goal); R.add(E.halo);
  E.stars = Array.from({ length: 14 }, () => { const g = part((b) => b.star(0, 0, 0, 0.36, 0xffd860, { mat: 'glow', i: 1.35, t: 0.36 })); g.visible = false; R.add(g); return g; });
  /* the night coming up from below */ E.tide = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshBasicMaterial({ color: 0x1a1048, transparent: true, opacity: 0.9, depthWrite: false })); E.tide.rotation.x = -H; E.tide.position.set(ox, -30, 0); E.tide.visible = false; R.add(E.tide); E.tideRing = Array.from({ length: 3 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(9 + i * 8, 0.12, 6, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.8, 2.4), transparent: true, opacity: 0.55 })); m.rotation.x = H; m.visible = false; R.add(m); return m; });
  /* a star that goes round and round whoever it likes */ E.orbit = Array.from({ length: 3 }, () => { const g = part((b) => b.star(0, 0, 0, 0.3, 0x9ae8ff, { mat: 'glow', i: 1.6, t: 0.4 })); g.visible = false; R.add(g); return g; });
  R.bake(); void damp; return R;
}
