import * as THREE from 'three';
import { Builder } from '../art/builder.js';
import { C, CUP } from '../core/putt.js';
import { ARROW, DRUM, GHOST, Green, H as ROWS, HEDGE, MILL, PLOT9, SAND, TUNNEL, W, blank } from '../core/green.js';
import { PAL } from './props.js';

const PI = Math.PI, H = PI / 2, SPARE = { phys: null, noCol: 1, lights: [], atlas: null };
const part = (fn) => { const g = new THREE.Group(), b = new Builder(SPARE, 'green'); b.noCol = 1; fn(b); b.finish(g); return g; };
/* Meadow, clouds, midnight, sweets, sunset. */
export const DRESS = [
  { a: 0x3fb86a, b: 0x36a85e, rim: 0xffe08a, soil: 0x8a4a3a, tray: 0x9a5a3a, lip: 0xffe08a, water: 0x2a66d8, hedge: 0x2a8a4e, dot: 0xff8ac0, sand: 0xf0d8a0, tree: [0x4aa86a, 0x3a9060] }, { a: 0xf4f8ff, b: 0xdfeaff, rim: 0xffffff, soil: 0xc8d8ff, tray: 0xa8bcf0, lip: 0xffffff, water: 0x7ab8f0, hedge: 0xb8d0ff, dot: 0xffffff, sand: 0xffe8c0, tree: [0xffffff, 0xe0ecff] },
  { a: 0x7a5ad0, b: 0x6a4ac0, rim: 0x3a2a6a, soil: 0x2a1c4a, tray: 0x3a2868, lip: 0x8affc0, water: 0x1a2a78, hedge: 0x4a3488, dot: 0xff9a3a, sand: 0xa89ae0, tree: [0x4a3488, 0x5a44a0] }, { a: 0xffa8d0, b: 0xff98c4, rim: 0xffffff, soil: 0xa8603a, tray: 0xff6fa0, lip: 0xffffff, water: 0x7ae0e8, hedge: 0xff5f8a, dot: 0xfff0a0, sand: 0xfff0c8, tree: [0x8ae8c8, 0xc89aff] },
  { a: 0xd89a4a, b: 0xc88a3e, rim: 0xffd860, soil: 0x7a4a2a, tray: 0x7a3a5a, lip: 0xffb04a, water: 0x3a5ab8, hedge: 0xa85a2a, dot: 0xffe08a, sand: 0xffe8b0, tree: [0xe0703a, 0xf0a04a] },
];
const PAIR = [0xff5f7a, 0x5fb8ff, 0xffc83d];

/** One thing on one square, looking away from the tee. */
const THING = {
  [HEDGE](b, q, S) { b.box(0, -0.02, 0, C - 0.06, 0.56, C - 0.06, S.hedge, { bevel: 0.16 }); for (const [x, z] of [[-0.35, -0.3], [0.32, 0.1], [-0.1, 0.4]]) b.sph(x, 0.55, z, 0.055, S.dot, { seg: 8 }); },
  [MILL](b, q, S) { for (const s of [-1, 1]) b.box(s * 0.53, 0, 0, 0.34, 0.86, 0.92, 0xfff0d8, { bevel: 0.05 }); b.box(0, 0.8, 0, 1.4, 0.2, 0.96, 0xe0456a, { bevel: 0.05 }); b.cyl(0, 0.96, 0, 0.6, 1.0, 0xfff0d8, { r2: 0.42, seg: 18 }); b.cone(0, 1.94, 0, 0.6, 0.62, 0xe0456a, { seg: 18 }); b.sph(0, 2.6, 0, 0.07, PAL.gold, { mat: 'metal', seg: 10 }); for (const f of [-1, 1]) b.cyl(0, 1.6, f * 0.5, 0.05, 0.24, 0x8a5a3a, { rx: H, mid: true, seg: 8 }); },
  [TUNNEL](b, q) { const c = PAIR[q.p]; b.dome(0, -0.02, 0.1, 0.72, 0x6a4a8a, { h: 0.92, seg: 24 }); b.cyl(0, 0.4, -0.38, 0.5, 0.36, c, { rx: H, mid: true, seg: 26 }); b.cyl(0, 0.38, -0.5, 0.4, 0.16, 0x120a24, { rx: H, mid: true, seg: 24 }); b.torus(0, 0.4, -0.56, 0.45, 0.075, 0xffffff, { mat: 'gloss', seg: 26 }); b.box(0, -0.2, -0.45, 1.1, 0.21, 0.3, 0x6a4a8a); b.sph(0, 0.97, 0.06, 0.11, c, { mat: 'glow', i: 0.8, seg: 12 }); },
  [DRUM](b) { b.cyl(0, 0, 0, 0.27, 0.34, 0xffffff, { seg: 20 }); b.torus(0, 0.14, 0, 0.29, 0.05, 0xff5f7a, { rx: H, seg: 22 }); b.dome(0, 0.3, 0, 0.42, 0xff5f7a, { h: 0.3, seg: 22 }); for (let i = 0; i < 5; i++) { const a = i * 1.256; b.sph(Math.cos(a) * 0.27, 0.47, Math.sin(a) * 0.27, 0.06, 0xffffff, { seg: 8 }); } b.sph(0, 0.6, 0, 0.075, 0xffffff, { seg: 8 }); },
  [ARROW](b) { for (const z of [0.4, 0, -0.4]) for (const s of [-1, 1]) b.box(s * 0.19, 0.012, z, 0.13, 0.022, 0.5, 0xffe04a, { yaw: s * 0.85, mat: 'glow', i: 0.7 }); },
  [SAND](b, q, S) { b.box(0, 0.004, 0, C - 0.02, 0.016, C - 0.02, S.sand); for (let i = 0; i < 4; i++) b.box(0, 0.02, -0.48 + i * 0.32, 1.05, 0.012, 0.05, 0xffffff, { yaw: 0.12 }); },
  [GHOST](b, q) { void q; b.torus(0, 0.014, 0, 0.3, 0.03, 0xcfc0ff, { rx: H, seg: 22 }); },
};
export const sail = () => part((b) => { for (let k = 0; k < 3; k++) { const a = (k * PI * 2) / 3; b.push(0, 0, 0); b.m.multiply(new THREE.Matrix4().makeRotationZ(a)); b.box(0, 0.12, 0, 0.07, 1.4, 0.04, 0x8a5a3a); b.box(0.13, 0.5, 0, 0.26, 0.98, 0.025, k ? 0xffffff : 0xffe08a, { bevel: 0.01 }); b.pop(); } b.sph(0, 0, 0.03, 0.12, PAL.gold, { mat: 'metal', seg: 12 }); });
const spook = () => part((b) => { b.sph(0, 0.52, 0, 0.32, 0xe8e0ff, { s: [1, 1.1, 1], seg: 18 }); b.cyl(0, 0.12, 0, 0.36, 0.42, 0xe8e0ff, { r2: 0.31, seg: 18 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.sph(Math.cos(a) * 0.28, 0.13, Math.sin(a) * 0.28, 0.11, 0xe8e0ff, { seg: 8 }); } for (const s of [-1, 1]) { b.sph(s * 0.12, 0.6, 0.28, 0.055, 0x2a1c4a, { s: [1, 1.5, 0.6], seg: 10 }); b.sph(s * 0.22, 0.48, 0.24, 0.05, 0xffb0d0, { s: [1, 0.6, 0.6], seg: 8 }); } b.sph(0, 0.47, 0.31, 0.045, 0x2a1c4a, { seg: 8 }); });

/** The tenth garden: a pond in a tray, and whatever has been put in it. */
export function ownGarden(R, ground, PLOT, tree) {
  const g = new THREE.Group(), base = { ...PLOT[PLOT9] }, o = { c: null, X: base.x, Z: base.z, occ: [], base, g }; R.add(g); let tray, turf, bits, look = -1, sails = [], ghosts = [], drums = []; const S = () => DRESS[look] || DRESS[0], drop = (p) => { if (!p) return; g.remove(p); p.traverse((q) => q.geometry?.dispose()); };
  const w = (W * C) / 2, d = (ROWS * C) / 2;
  const dress = () => { const D = S(); drop(tray); tray = part((b) => { b.box(0, -1.1, 0, w * 2 + 0.9, 0.62, d * 2 + 0.9, D.tray, { bevel: 0.12 }); b.box(0, -0.5, 0, w * 2 + 0.3, 0.06, d * 2 + 0.3, D.water, { mat: 'gloss' }); for (const s of [-1, 1]) { b.box(s * (w + 0.3), -0.6, 0, 0.3, 0.5, d * 2 + 0.9, D.lip, { mat: 'gloss', bevel: 0.07 }); b.box(0, -0.6, s * (d + 0.3), w * 2 + 0.9, 0.5, 0.3, D.lip, { mat: 'gloss', bevel: 0.07 }); } b.cone(0, -8.2, 0, 7.4, 7.2, D.soil, { seg: 11, rx: PI, s: 1 }); for (const [x, z, q] of [[-w - 1.4, -d + 1, 1.3], [w + 1.5, -d + 2.2, 1.1], [-w - 1.3, 2, 0.9], [w + 1.3, 4.4, 1.2]]) { b.cyl(x, -1.2, z, 1.15, 0.7, D.tray, { seg: 14 }); b.cone(x, -3, z, 1.1, 1.8, D.soil, { seg: 9, rx: PI }); tree(b, x, z, q, ...D.tree); } }); tray.traverse((q) => { q.castShadow = false; }); g.add(tray); };
  o.set = (lay) => {
    const c = (o.c = new Green(lay)), fresh = look !== lay.p; look = lay.p; if (fresh) dress(); g.position.set(base.x, 0, base.z); o.X = base.x + (c.ti - (W - 1) / 2) * C; o.Z = base.z + (c.tj - (ROWS - 1) / 2) * C; PLOT[PLOT9].x = o.X; PLOT[PLOT9].z = o.Z; const D = S(), ox = o.X - base.x, oz = o.Z - base.z; drop(turf); drop(bits); sails = []; ghosts = []; drums = []; o.occ = [];
    turf = part((b) => { b.push(0, 0, 0); ground(b, c, D); const [cx, cz] = c.cup, y = 0; b.box(0, 0.004, 0.36, 0.7, 0.012, 0.05, 0xffffff); b.torus(cx, y + 0.012, cz, CUP * 0.95, 0.035, 0xe88a5a, { rx: H, seg: 28, rs: 6 }); b.cyl(cx, y - 0.02, cz, CUP * 0.92, 0.035, 0x140a20, { seg: 28 }); b.pop(); }); turf.position.set(ox, 0, oz); g.add(turf);
    bits = new THREE.Group(); bits.position.set(ox, 0, oz); g.add(bits); const still = part((b) => { for (const q of c.bits) if (THING[q.t] && q.t !== MILL) b.at(q.x, 0, q.z, -q.r * H, () => THING[q.t](b, q, D)); }); bits.add(still);
    for (const q of c.bits) { if (q.t === MILL) { const m = part((b) => THING[MILL](b, q, D)), fs = [-1, 1].map((f) => { const s = sail(); s.position.set(0, 1.6, f * 0.6); if (f < 0) s.rotation.y = PI; m.add(s); return s; }); m.position.set(q.x, 0, q.z); m.rotation.y = -q.r * H; bits.add(m); sails.push([fs, q]); o.occ.push({ gs: [m], x: q.x, z: q.z, hx: 0.75, hz: 0.75, h: 2.7, lo: 0.9 }); } if (q.t === GHOST) { const m = spook(); bits.add(m); ghosts.push([m, c.moving.find((k) => k.b === c.bits.indexOf(q))]); } if (q.t === DRUM) drums.push(q); }
    o.move(o.now || 0); return c;
  };
  o.move = (t) => { o.now = t; if (!o.c) return; for (const [fs, q] of sails) { const a = o.c.spin(t, q.x, q.z); /* blade 0 hangs where the physics has it: sin(a) to the side, straight down at a = pi */ fs.forEach((s, i) => { const f = q.r ? -1 : 1; s.rotation.z = (i ? -1 : 1) * -a * f; }); } for (const [m, k] of ghosts) { const p = k.pose(t); m.position.set(p[0], Math.sin(t * 3) * 0.06, p[1]); m.rotation.y = p[2]; } };
  o.thump = () => {}; o.set(blank()); return o;
}
