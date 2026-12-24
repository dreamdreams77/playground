import * as THREE from 'three';
import { S, sculpting, field } from './sdf.js';
import { M } from './materials.js';
import { Later } from './later.js';
import { clamp, damp, lerp, rng, TAU, detail } from '../core/util.js';

const { ell, cap, box, tor } = S;
const BONES = ['hips', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR', 'extraL', 'extraR'];
const PARENT = { hips: null, chest: 'hips', head: 'chest', armL: 'chest', foreL: 'armL', armR: 'chest', foreR: 'armR', legL: 'hips', shinL: 'legL', footL: 'shinL', legR: 'hips', shinR: 'legR', footR: 'shinR', extraL: 'head', extraR: 'head' };
/** Rest pose joints (metres, facing +z). */
const joints = (k = {}) => {
  const L = k.leg ?? 1, T = k.torso ?? 1, W = k.wide ?? 1, hy = 0.5 * L, sy = hy + 0.32 * T, head = sy + 0.09;
  return { hips: [0, hy, 0], chest: [0, hy + 0.13 * T, 0], head: [0, head, 0], armL: [0.175 * W, sy, 0], foreL: [0.29 * W, sy - 0.165, 0.005], handL: [0.375 * W, sy - 0.325, 0.03], legL: [0.095 * W, hy - 0.02, 0], shinL: [0.105 * W, hy * 0.54, 0.01], footL: [0.11 * W, 0.085, -0.01], toeL: [0.12 * W, 0.05, 0.13],
    armR: [-0.175 * W, sy, 0], foreR: [-0.29 * W, sy - 0.165, 0.005], handR: [-0.375 * W, sy - 0.325, 0.03], legR: [-0.095 * W, hy - 0.02, 0], shinR: [-0.105 * W, hy * 0.54, 0.01], footR: [-0.11 * W, 0.085, -0.01], toeR: [-0.12 * W, 0.05, 0.13], extraL: [0.12, head + 0.42, -0.02], extraR: [-0.12, head + 0.42, -0.02], hy, sy, W, T, L, hd: head };
};
const END = { hips: 'chest', chest: 'head', armL: 'foreL', foreL: 'handL', armR: 'foreR', foreR: 'handR', legL: 'shinL', shinL: 'footL', footL: 'toeL', legR: 'shinR', shinR: 'footR', footR: 'toeR' };

export class Sculptor {
  constructor(J, cell) { this.J = J; this.cell = cell; this.jobs = []; this.p = []; this.n = []; this.c = []; this.i = []; this.sw = []; this.si = []; this.tint = []; }
  put(P, N, I, color, bones, tint = 0) {
    const base = this.p.length / 3, c = new THREE.Color(), J = this.J;
    for (let v = 0; v < P.length; v += 3) {
      const x = P[v], y = P[v + 1], z = P[v + 2]; this.p.push(x, y, z); this.n.push(N[v], N[v + 1], N[v + 2]);
      if (typeof color === 'function') color(c, x, y, z); else c.set(color); this.c.push(c.r, c.g, c.b); this.tint.push(tint);
      const ws = bones.map((b) => { if (bones.length === 1) return [BONES.indexOf(b), 1]; const a = J[b], e = J[END[b]] || [a[0], a[1] + 0.25, a[2]]; const bx = e[0] - a[0], by = e[1] - a[1], bz = e[2] - a[2], t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz)); const d = Math.hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t); return [BONES.indexOf(b), 1 / (d * d + 0.0006) ** 2.2]; });
      ws.sort((a, b) => b[1] - a[1]); let s = 0; for (let q = 0; q < 4; q++) s += ws[q]?.[1] || 0; for (let q = 0; q < 4; q++) { this.si.push(ws[q]?.[0] || 0); this.sw.push((ws[q]?.[1] || 0) / s); }
    }
    for (const k of I) this.i.push(base + k); return this;
  }
  /** Sculpting is only written down here, and done when the figure is first seen. */
  sdf(prims, color, bones, o = {}) { const cell = o.cell || this.cell; this.jobs.push(function* () { const g = yield* sculpting(prims, cell); yield; this.put(g.P, g.N, g.I, color, bones, o.tint); }); return this; }
  bit() { if (!this.job && this.jobs.length) { const r = this.jobs.shift().call(this); if (r?.next) this.job = r; } if (this.job?.next().done) this.job = null; return !!this.job || this.jobs.length > 0; }
  work() { while (this.bit()); return this; }
  geo(g, color, bone, mat, tint) { this.jobs.push(() => { g = g.clone(); if (mat) g.applyMatrix4(mat); const idx = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()]; this.put(g.attributes.position.array, g.attributes.normal.array, idx, color, [bone], tint); }); return this; }
  /** Remember which corners and faces belong to a piece of clothing, so it can be recoloured or left out later. */
  part(name, end) { this.jobs.push(() => { const v = this.p.length / 3, i = this.i.length, q = ((this.parts ||= {})[name] ||= [v, v, i, i]); if (end) { q[1] = v; q[3] = i; } }); return this; }
  build() { return new Later((g) => {
    this.work(); g.userData.parts = this.parts || {}; g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.i); if (!this.keep) this.p = this.n = this.c = this.i = this.sw = this.si = this.tint = null;
  }, () => this.bit()); }
}
export const starGeo = (() => { let g; return () => { if (g) return g; const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? 0.48 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 }); return g; }; })();
export const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));

/* ---------- faces ---------- */
let mouthTex; const MOUTHS = ['smile', 'grin', 'o', 'flat', 'sad', 'talk', 'smirk', 'gasp'];
function mouths() {
  if (mouthTex) return mouthTex; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  const D = '#4a1420', T = '#e8566b'; const cell = (i, fn) => { g.save(); g.translate((i % 4) * 256 + 128, Math.floor(i / 4) * 256 + 128); g.strokeStyle = D; g.fillStyle = D; g.lineWidth = 15; fn(); g.restore(); };
  const open = (w, h, teeth) => { g.beginPath(); g.moveTo(-w, -h * 0.35); g.quadraticCurveTo(0, -h * 0.05, w, -h * 0.35); g.quadraticCurveTo(w * 0.8, h, 0, h); g.quadraticCurveTo(-w * 0.8, h, -w, -h * 0.35); g.closePath(); g.save(); g.fill(); g.clip(); g.fillStyle = T; g.beginPath(); g.ellipse(0, h * 0.95, w * 0.6, h * 0.55, 0, 0, TAU); g.fill(); if (teeth) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-w, -h * 0.4); g.quadraticCurveTo(0, -h * 0.1, w, -h * 0.4); g.lineTo(w, -h * 0.12); g.quadraticCurveTo(0, h * 0.25, -w, -h * 0.12); g.fill(); } g.restore(); g.stroke(); };
  cell(0, () => { g.beginPath(); g.moveTo(-62, -14); g.quadraticCurveTo(0, 48, 62, -14); g.stroke(); });
  cell(1, () => open(78, 66, true)); cell(2, () => { g.beginPath(); g.ellipse(0, 8, 28, 34, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = T; g.beginPath(); g.ellipse(0, 26, 18, 13, 0, 0, TAU); g.fill(); });
  cell(3, () => { g.beginPath(); g.moveTo(-46, 6); g.lineTo(46, 2); g.stroke(); }); cell(4, () => { g.beginPath(); g.moveTo(-54, 26); g.quadraticCurveTo(0, -30, 54, 26); g.stroke(); });
  cell(5, () => open(50, 42, true)); cell(6, () => { g.beginPath(); g.moveTo(-46, 12); g.quadraticCurveTo(20, 30, 58, -20); g.stroke(); }); cell(7, () => { g.beginPath(); g.ellipse(0, 14, 46, 62, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = T; g.beginPath(); g.ellipse(0, 52, 30, 20, 0, 0, TAU); g.fill(); });
  mouthTex = new THREE.CanvasTexture(c); mouthTex.colorSpace = THREE.SRGBColorSpace; mouthTex.anisotropy = 4; return mouthTex;
}
const smat = (color, rough = 0.35, extra) => { const k = `${color}|${rough}`; return (smat.c ||= {})[k] ||= new THREE.MeshStandardMaterial({ color, roughness: rough, emissive: color, emissiveIntensity: 0.28, ...extra }); };
const loSph = new THREE.SphereGeometry(1, 7, 5), sph = new THREE.SphereGeometry(1, 18, 14), lid = new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2);

/** Animated eyes, lids, brows and mouth attached to a head bone. */
class Face {
  constructor(headF, o) {
    this.g = new THREE.Group(); const { y, ex, er, skin, iris = '#5a3218', brow = '#2a1710', mouthY, mw = 0.17 } = o; this.o = o; this.eyes = []; this.lids = []; this.brows = []; this.t = Math.random() * 3; this.blink = 0; this.look = { x: 0, y: 0 };
    const surf = (x, yy) => { let z = 0.5; for (let i = 0; i < 40; i++) { const d = headF(x, yy, z); if (d < 0.0015) break; z -= Math.max(d * 0.8, 0.0015); } return z; };
    for (const s of [1, -1]) {
      const e = new THREE.Group(), z = surf(s * ex, y); e.position.set(s * ex, y, z - er * 0.3); e.scale.set(er * 0.86, er * 1.08, er * 0.62); e.rotation.y = s * 0.24;
      e.add(new THREE.Mesh(sph, smat('#ffffff', 0.25))); const piv = new THREE.Group();
      const ir = new THREE.Mesh(sph, smat(iris, 0.2)); ir.scale.set(0.62, 0.56, 0.28); ir.position.z = 0.82; const pu = new THREE.Mesh(sph, smat('#0c0508', 0.15)); pu.scale.set(0.38, 0.36, 0.22); pu.position.z = 0.94;
      const hi = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 2, 2) })); hi.scale.set(0.15, 0.13, 0.08); hi.position.set(0.2, 0.22, 1.08); piv.add(ir, pu, hi); e.add(piv);
      const l = new THREE.Mesh(lid, smat(skin, 0.6)); l.scale.setScalar(1.12); l.rotation.x = -0.5; e.add(l); this.lids.push(l); this.eyes.push(piv); this.g.add(e);
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(er * 0.17, er * 1.15, 3, 8), smat(brow, 0.8)); const by = y + er * 1.5; b.position.set(s * ex, by, surf(s * ex, by) + 0.004); b.rotation.z = Math.PI / 2 - s * 0.12; b.userData = { y: by, s }; this.brows.push(b); this.g.add(b);
    }
    const n = 8, P = [], UV = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * mw, yy = mouthY + (j / n - 0.5) * mw; P.push(x, yy, surf(x, yy) + 0.006); UV.push(i / n, j / n); if (i < n && j < n) { const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); mg.setIndex(I); mg.computeVertexNormals();
    const tx = mouths().clone(); tx.repeat.set(0.25, 0.5); tx.needsUpdate = true; this.tex = tx; this.mouth = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.g.add(this.mouth); this.set('smile');
    this.browT = 0; this.browA = 0; this.lidT = 0;
  }
  set(mood) {
    const T = { smile: ['smile', 0, 0, 0], happy: ['grin', 0.35, 0.1, 0.1], shock: ['gasp', 0.8, 0.1, -0.35], surprise: ['o', 0.7, 0.1, -0.3], sad: ['sad', 0.2, -0.45, 0.3], flat: ['flat', -0.15, 0, 0.35], angry: ['flat', -0.4, 0.5, 0.3], smirk: ['smirk', 0.2, 0.15, 0.2], talk: ['talk', 0.1, 0, 0], thirsty: ['sad', 0, -0.35, 0.5], sing: ['gasp', 0.5, -0.2, 0.6], sleepy: ['flat', 0, -0.1, 0.8] }[mood] || ['smile', 0, 0, 0];
    this.mood = mood; this.base = T[0]; this.browT = T[1]; this.browA = T[2]; this.lidT = T[3]; this.m(T[0]);
  }
  m(n) { if (this.cur === n) return; this.cur = n; const i = MOUTHS.indexOf(n); this.tex.offset.set((i % 4) * 0.25, 0.5 - Math.floor(i / 4) * 0.5); }
  update(dt, talking) {
    this.t -= dt; if (this.t < 0) { this.t = 1.6 + Math.random() * 3.5; this.blink = 1; } this.blink = Math.max(0, this.blink - dt * 7);
    const b = Math.sin(clamp(this.blink) * Math.PI); for (const l of this.lids) l.rotation.x = lerp(-0.62 + this.lidT * 0.9, 1.25, b);
    for (const b2 of this.brows) { const u = b2.userData; b2.position.y = damp(b2.position.y, u.y + this.browT * this.o.er * 0.5, 14, dt); b2.rotation.z = damp(b2.rotation.z, Math.PI / 2 - u.s * (0.12 - this.browA * 0.7), 14, dt); }
    for (const e of this.eyes) { e.rotation.y = damp(e.rotation.y, this.look.x * 0.35, 12, dt); e.rotation.x = damp(e.rotation.x, -this.look.y * 0.3, 12, dt); }
    if (talking) { this.tt = (this.tt || 0) + dt * 11; this.m(['talk', 'o', 'smile', 'talk', 'grin'][Math.floor(this.tt) % 5]); } else this.m(this.base);
  }
}

/* ---------- human generator ---------- */
function hair(sc, o, hc, hr) {
  const h = o.hair, col = o.hairCol, k = h === 'petey' ? 0.012 : 0.025, [cx, cy, cz] = hc, P = []; if (!h || h === 'bald') return;
  const cl = (a, b, ra, rb = 0.012) => P.push(cap([cx + a[0], cy + a[1], cz + a[2]], [cx + b[0], cy + b[1], cz + b[2]], ra, rb, { k }));
  const shell = (y = 0.03, s = 1.07) => { P.push(ell([cx, cy + 0.02, cz - 0.02], [hr[0] * s, hr[1] * s, hr[2] * s])); P.push(box([cx, cy - 0.3 + y, cz + 0.32], [0.4, 0.4, 0.3], 0.02, { sub: 1, k: 0.03 })); P.push(box([cx, cy - 0.42 + y, cz], [0.5, 0.25, 0.5], 0.02, { sub: 1, k: 0.03 })); };
  if (h === 'petey') { // messy curls escaping from under the cap
    const r = rng(4); P.push(ell([cx, cy + 0.0, cz - 0.035], [hr[0] * 1.03, hr[1] * 0.62, hr[2] * 1.0]), box([cx, cy, cz + 0.33], [0.4, 0.5, 0.32], 0.02, { sub: 1, k: 0.03 }), box([cx, cy + 0.34, cz], [0.5, 0.25, 0.5], 0.02, { sub: 1 }));
    for (let i = 0; i < 13; i++) { const a = lerp(0.78, TAU - 0.78, i / 12), s = Math.sin(a), c = Math.cos(a), d = r.range(-0.03, 0.06), w = r.range(-0.12, 0.12), s2 = Math.sin(a + w), c2 = Math.cos(a + w), low = c < 0.1 ? 1 : 0.45; cl([s * hr[0] * 0.95, 0.05, c * hr[2] * 0.95], [s2 * (hr[0] + 0.02), -0.05 * low - d, c2 * (hr[2] + 0.02)], 0.056, 0.05); cl([s2 * (hr[0] + 0.02), -0.05 * low - d, c2 * (hr[2] + 0.02)], [s2 * (hr[0] + 0.085) + w * 0.25 * c, -0.1 * low - d * 1.3, c2 * (hr[2] + 0.085) - w * 0.25 * s], 0.047, 0.008); }
    for (const [x, y] of [[0.15, 0.03], [0.075, 0.045], [-0.02, 0.04], [-0.11, 0.045], [-0.17, 0.02]]) cl([x, 0.1, hr[2] * 0.86], [x + 0.035, y + 0.075, hr[2] * 1.02], 0.036, 0.012);
  } else if (h === 'short') { shell(); for (let i = 0; i < 6; i++) cl([-0.15 + i * 0.06, 0.17, 0.14], [-0.17 + i * 0.075, 0.1, hr[2] + 0.02], 0.05); }
  else if (h === 'spiky') { shell(); const r = rng(9); for (let i = 0; i < 16; i++) { const a = r() * TAU, e = r.range(0.4, 1.5), x = Math.cos(a) * Math.cos(e), z = Math.sin(a) * Math.cos(e), y = Math.sin(e); cl([x * 0.18, y * 0.18, z * 0.18], [x * 0.36, y * 0.38 + 0.03, z * 0.36], 0.07, 0.008); } }
  else if (h === 'mohawk') { for (let i = 0; i < 8; i++) { const a = lerp(-0.5, 2.5, i / 7), z = Math.cos(a), y = Math.sin(a); cl([0, y * 0.2, z * 0.2], [0, y * 0.45 + 0.04, z * 0.4], 0.055, 0.02); } }
  else if (h === 'long') { shell(); for (let i = 0; i < 11; i++) { const a = lerp(1.0, TAU - 1.0, i / 10), s = Math.sin(a), c = Math.cos(a); cl([s * hr[0] * 0.95, 0.08, c * hr[2] * 0.95], [s * (hr[0] + 0.02), -0.4 + 0.05 * Math.sin(i * 3), c * (hr[2] + 0.03) - 0.03], 0.075, 0.035); } for (const s of [1, -1]) cl([s * 0.04, 0.2, 0.17], [s * 0.2, 0.06, 0.2], 0.05); }
  else if (h === 'bun') { shell(); P.push(ell([cx, cy + hr[1] + 0.08, cz - 0.06], 0.11)); for (const s of [1, -1]) cl([s * 0.04, 0.2, 0.17], [s * 0.2, 0.05, 0.19], 0.05); }
  else if (h === 'pony') { shell(); cl([0, 0.12, -0.2], [0, 0.08, -0.36], 0.07, 0.08); cl([0, 0.08, -0.36], [0.03, -0.25, -0.4], 0.085, 0.02); for (const s of [1, -1]) cl([s * 0.02, 0.21, 0.17], [s * 0.19, 0.06, 0.2], 0.05); }
  else if (h === 'afro') { P.push(ell([cx, cy + 0.12, cz - 0.05], [0.36, 0.31, 0.32])); const r = rng(5); for (let i = 0; i < 22; i++) { const a = r() * TAU, e = r.range(-0.1, 1.4); P.push(ell([cx + Math.cos(a) * Math.cos(e) * 0.3, cy + 0.12 + Math.sin(e) * 0.27, cz - 0.05 + Math.sin(a) * Math.cos(e) * 0.27], 0.085)); } P.push(ell([cx, cy - 0.06, cz + 0.27], [0.235, 0.24, 0.24], { sub: 1, k: 0.03 })); }
  else if (h === 'bob') { shell(0.0, 1.1); for (let i = 0; i < 9; i++) { const a = lerp(0.85, TAU - 0.85, i / 8), s = Math.sin(a), c = Math.cos(a); cl([s * hr[0], 0.08, c * hr[2]], [s * (hr[0] + 0.03), -0.17, c * (hr[2] + 0.03)], 0.075, 0.055); } for (let i = 0; i < 5; i++) cl([-0.13 + i * 0.065, 0.18, 0.15], [-0.14 + i * 0.07, 0.085, hr[2] + 0.02], 0.045, 0.03); }
  sc.sdf(P, (c, x, y, z) => c.set(col).multiplyScalar(0.78 + 0.5 * clamp((y - cy + 0.15) * 1.6)), ['head'], { tint: 3, cell: sc.cell > 0.045 ? sc.cell * 0.85 : Math.min(sc.cell, 0.03) });
}

export function humanGeometry(o = {}) {
  const J = joints(o), cell = o.cell || 0.03, sc = new Sculptor(J, cell), W = J.W, skin = o.skin || '#f2b98f', y0 = J.hd;
  const hr = [0.255, 0.245, 0.238], hc = [0, y0 + 0.225, 0.005], blush = new THREE.Color(o.blush || '#ff6f6f'), sk = new THREE.Color(skin);
  const headP = [ell(hc, hr), ell([0.1, y0 + 0.15, 0.1], [0.12, 0.1, 0.12], { k: 0.08 }), ell([-0.1, y0 + 0.15, 0.1], [0.12, 0.1, 0.12], { k: 0.08 }), ell([0, y0 + 0.07, 0.11], [0.08, 0.06, 0.08], { k: 0.08 }), ell([0, y0 + 0.185, 0.25], [0.036 * (o.nose || 1), 0.032 * (o.nose || 1), 0.036 * (o.nose || 1)], { k: 0.025 }), ell([0.252, y0 + 0.2, -0.01], [0.034, 0.06, 0.045], { k: 0.02 }), ell([-0.252, y0 + 0.2, -0.01], [0.034, 0.06, 0.045], { k: 0.02 }), cap([0, y0 - 0.05, -0.01], [0, y0 + 0.08, 0], 0.075, 0.08, { k: 0.05 })];
  sc.sdf(headP, (c, x, y, z) => { const b = clamp(1 - Math.hypot(Math.abs(x) - 0.15, (y - y0 - 0.13) * 1.1, z - 0.19) / 0.1), n = clamp(1 - Math.hypot(x, y - y0 - 0.185, z - 0.27) / 0.06); c.copy(sk).lerp(blush, b * 0.38 + n * 0.25); }, ['head'], { tint: 4 });
  hair(sc, o, hc, hr);
  // torso + sleeves
  const top = o.top || '#d8232f', belly = o.belly || 0, sl = o.sleeve ?? 1, TP = [ell([0, J.hy + 0.21 * J.T, 0], [0.172 * W, 0.2 * J.T, 0.135 + belly]), ell([0, J.hy + 0.08, 0.005], [0.178 * W, 0.12, 0.142 + belly], { k: 0.06 }), box([0, J.hy - 0.16, 0], [0.4, 0.12, 0.4], 0.01, { sub: 1, k: 0.02 })], bn = ['hips', 'chest', 'armL', 'armR', 'foreL', 'foreR'];
  const f = 0.074 * (o.bulk || 1);
  for (const s of ['L', 'R']) { const a = J['arm' + s], e = J['fore' + s], h = J['hand' + s]; TP.push(cap(a, sl > 0.4 ? e : [lerp(a[0], e[0], 0.75), lerp(a[1], e[1], 0.75), 0], f * 1.05, f, { k: 0.05 })); if (sl > 0.4) TP.push(cap(e, [lerp(e[0], h[0], 0.86 * sl), lerp(e[1], h[1], 0.86 * sl), lerp(e[2], h[2], 0.86 * sl)], f, f * 0.92, { k: 0.03 })); }
  if (o.hood) TP.push(tor([0, J.sy + 0.055, -0.03], 0.115, 0.05, { rx: -0.35, k: 0.03 }), ell([0, J.sy + 0.02, -0.12], [0.13, 0.085, 0.07], { k: 0.04 }));
  if (o.hood) TP.push(box([0, J.hy + 0.1, 0.135], [0.1, 0.05, 0.03], 0.02, { k: 0.015 }));
  if (o.skirt) sc.sdf([cap([0, J.hy + 0.04, 0], [0, J.hy - 0.13, 0], 0.16 * W, 0.225 * W)], new THREE.Color(o.skirt === 1 ? top : o.skirt), ['hips'], { tint: 2 });
  sc.part('top'); sc.sdf(TP, o.stripe ? (c, x, y) => c.set(Math.sin(y * 62) > 0 && Math.abs(x) < 0.2 ? o.stripe : top) : top, bn, { tint: 1 });
  if (o.hood && cell < 0.045) sc.sdf([tor([0, J.hy + 0.005, 0.003], 0.142, 0.026)], new THREE.Color(top).multiplyScalar(0.72), ['hips'], { cell: 0.022 }); sc.part('top', 1);
  if (o.vest) sc.sdf([ell([0, J.hy + 0.2 * J.T, -0.004], [0.19 * W, 0.215 * J.T, 0.153 + belly]), box([0, J.hy + 0.2, 0.2], [0.05, 0.4, 0.2], 0.02, { sub: 1, k: 0.02 }), box([0, J.hy - 0.13, 0], [0.4, 0.12, 0.4], 0.01, { sub: 1 }), box([0.3 * W, J.hy + 0.3, 0], [0.12, 0.09, 0.2], 0.03, { sub: 1 }), box([-0.3 * W, J.hy + 0.3, 0], [0.12, 0.09, 0.2], 0.03, { sub: 1 })], o.vest, ['hips', 'chest']);
  if (o.apron) sc.sdf([ell([0, J.hy + 0.1, 0.006], [0.186 * W, 0.24, 0.155 + belly]), box([0, J.hy + 0.1, -0.2], [0.4, 0.5, 0.2], 0.01, { sub: 1 }), box([0, J.hy + 0.45, 0], [0.4, 0.17, 0.4], 0.01, { sub: 1 })], o.apron, ['hips', 'chest']);
  // hands
  for (const s of ['L', 'R']) { const e = J['fore' + s], h = J['hand' + s], q = s === 'L' ? 1 : -1; const H = [ell([h[0] + q * 0.012, h[1] - 0.02, h[2] + 0.005], [0.048, 0.055, 0.045]), cap([h[0], h[1], h[2] + 0.03], [h[0] - q * 0.025, h[1] - 0.045, h[2] + 0.065], 0.019, 0.017, { k: 0.02 })]; for (let i = 0; i < 3; i++) H.push(cap([h[0] + q * 0.018, h[1] - 0.045, h[2] - 0.022 + i * 0.026], [h[0] + q * 0.012, h[1] - 0.095, h[2] - 0.018 + i * 0.026], 0.02, 0.017, { k: 0.012 })); if (sl < 1) H.push(cap(sl > 0.4 ? [lerp(e[0], h[0], 0.3), lerp(e[1], h[1], 0.3), 0.01] : [lerp(J['arm' + s][0], e[0], 0.6), lerp(J['arm' + s][1], e[1], 0.6), 0], h, 0.05, 0.043, { k: 0.02 })); sc.sdf(H, o.glove || skin, sl < 1 ? ['arm' + s, 'fore' + s] : ['fore' + s], { tint: 4, cell: cell > 0.045 ? cell * 0.62 : Math.min(cell, 0.02) }); }
  // legs
  const pant = o.pants || '#2b4fa8', lg = 0.088 * (o.bulk || 1); if (!o.skirt) sc.sdf([ell([0, J.hy - 0.01, 0], [0.165 * W, 0.095, 0.128]), ...['L', 'R'].flatMap((s) => [cap(J['leg' + s], J['shin' + s], lg * 1.04, lg * 0.92, { k: 0.04 }), cap(J['shin' + s], [J['foot' + s][0], J['foot' + s][1] + 0.045, J['foot' + s][2]], lg * 0.9, lg * 0.86, { k: 0.02 })])], (c, x, y) => c.set(pant).multiplyScalar(0.86 + 0.3 * clamp(1 - Math.abs(y - J.hy * 0.54) * 5)), ['hips', 'legL', 'shinL', 'legR', 'shinR'], { tint: 2 });
  else sc.sdf(['L', 'R'].flatMap((s) => [cap([J['leg' + s][0], J.hy - 0.1, 0], J['shin' + s], 0.055, 0.05), cap(J['shin' + s], J['foot' + s], 0.05, 0.045)]), o.legs || skin, ['legL', 'shinL', 'legR', 'shinR'], { tint: 4 });
  for (const s of ['L', 'R']) { const a = J['foot' + s], fb = ['foot' + s]; if (o.cuff) sc.sdf([tor([a[0], a[1] + 0.055, a[2]], 0.068, 0.026)], o.cuff, ['shin' + s], { cell: 0.02 });
    sc.sdf([ell([a[0], 0.075, 0.015], [0.073, 0.062, 0.1]), ell([a[0] * 1.04, 0.06, 0.09], [0.072, 0.05, 0.085], { k: 0.05 }), box([a[0], -0.07, 0.03], [0.3, 0.1, 0.4], 0.005, { sub: 1 })], o.shoes || '#c8202c', fb, { cell: cell > 0.045 ? cell * 0.7 : Math.min(cell, 0.024) });
    if (cell < 0.045) { sc.sdf([ell([a[0] * 1.02, 0.028, 0.045], [0.088, 0.03, 0.14]), box([a[0], -0.095, 0.03], [0.3, 0.1, 0.4], 0.004, { sub: 1 })], o.sole || '#f4f1ea', fb, { cell: 0.022 }); if (o.toecap) sc.sdf([ell([a[0] * 1.05, 0.055, 0.135], [0.058, 0.036, 0.045])], '#f4f1ea', fb, { cell: 0.018 }); for (let i = 0; i < 3 && o.toecap; i++) sc.sdf([cap([a[0] - 0.03, 0.128 - i * 0.012, 0.03 + i * 0.03], [a[0] + 0.03, 0.128 - i * 0.012, 0.03 + i * 0.03], 0.009)], '#f4f1ea', fb, { cell: 0.012 }); } }
  // accessories
  if (o.cap) {
    sc.part('cap');
    const cy = hc[1] + 0.095; sc.sdf([ell([0, cy, -0.012], [0.3, 0.235, 0.298]), ell([0, cy + 0.24, -0.012], 0.024, { k: 0.01 }), box([0, cy - 0.23, 0], [0.5, 0.22, 0.5], 0.01, { sub: 1, k: 0.02, rx: -0.06 })], (c, x, y, z) => { const a = Math.atan2(x, z + 0.012), seam = Math.abs(((a / (TAU / 6)) % 1 + 1) % 1 - 0.5); c.set(o.cap).multiplyScalar(seam < 0.03 ? 0.72 : 1); }, ['head'], { cell: Math.max(0.022, cell * 0.7), tint: o.capTint || 0 });
    sc.sdf([ell([0, cy + 0.045, 0.27], [0.2, 0.024, 0.19], { rx: -0.16 }), ell([0, cy, 0], [0.272, 0.2, 0.272], { sub: 1 })], new THREE.Color(o.cap).multiplyScalar(0.88), ['head'], { cell: Math.max(0.018, cell * 0.45), tint: o.capTint || 0 });
    if (o.capStar) { sc.geo(starGeo(), o.capStar, 'head', mtx(0, cy + 0.135, 0.236, -0.55, 0, 0, 0.074)); sc.geo(starGeo(), o.capStar, 'head', mtx(0, cy + 0.1, -0.283, 0.4, Math.PI, 0, 0.072)); }
    sc.part('cap', 1);
  }
  if (o.pack) {
    sc.part('pack');
    const py = J.hy + 0.2, B = ['chest']; sc.sdf([box([0, py, -0.225], [0.15, 0.18, 0.085], 0.06), box([0, py - 0.07, -0.3], [0.115, 0.085, 0.04], 0.035, { k: 0.015 })], o.pack, B, { cell: 0.022 }); sc.sdf([tor([0, py + 0.185, -0.2], 0.04, 0.012, { rx: Math.PI / 2 })], '#3a3348', B, { cell: 0.012 });
    for (const q of [1, -1]) sc.sdf([cap([q * 0.1, J.sy + 0.03, -0.13], [q * 0.115, J.sy + 0.07, 0.0], 0.027), cap([q * 0.115, J.sy + 0.07, 0.0], [q * 0.11, J.sy - 0.03, 0.112], 0.027), cap([q * 0.11, J.sy - 0.03, 0.112], [q * 0.115, J.hy + 0.16, 0.136], 0.027, 0.025), cap([q * 0.115, J.hy + 0.16, 0.136], [q * 0.165, J.hy + 0.1, 0.06], 0.025, 0.022), cap([q * 0.165, J.hy + 0.1, 0.06], [q * 0.15, J.hy + 0.08, -0.16], 0.022)], '#241d33', B, { cell: 0.02 });
    sc.geo(starGeo(), o.packStar || '#ff9d2e', 'chest', mtx(0, py - 0.065, -0.345, 0, Math.PI, 0, 0.066)); sc.geo(new THREE.BoxGeometry(0.2, 0.012, 0.012), '#8d86a5', 'chest', mtx(0, py + 0.055, -0.308)); sc.part('pack', 1);
  }
  if (o.glasses) { for (const q of [1, -1]) sc.geo(new THREE.TorusGeometry(0.075, 0.012, 6, 20), o.glasses, 'head', mtx(q * 0.095, y0 + 0.235, 0.262, 0, q * 0.2)); sc.geo(new THREE.BoxGeometry(0.05, 0.012, 0.012), o.glasses, 'head', mtx(0, y0 + 0.24, 0.275)); }
  if (o.beard) sc.sdf([ell([0, y0 + 0.07, 0.1], [0.17, 0.12, 0.15]), ell([0, y0 - 0.01, 0.13], [0.1, 0.12, 0.09], { k: 0.06 }), ell([0, y0 + 0.12, 0.245], [0.1, 0.035, 0.05], { k: 0.02 }), ell([0, y0 + 0.105, 0.29], [0.055, 0.022, 0.05], { sub: 1 }), box([0, y0 + 0.3, 0.1], [0.4, 0.14, 0.4], 0.02, { sub: 1, k: 0.02 })], o.beard, ['head'], { cell: 0.022 });
  if (o.hat === 'beanie') sc.sdf([ell([0, hc[1] + 0.06, -0.01], [0.285, 0.27, 0.275]), box([0, hc[1] - 0.18, 0], [0.5, 0.25, 0.5], 0.01, { sub: 1, k: 0.02 }), tor([0, hc[1] + 0.085, -0.01], 0.262, 0.036, { k: 0.02 }), ell([0, hc[1] + 0.35, -0.01], 0.06, { k: 0.02 })], o.hatCol, ['head']);
  if (o.hat === 'visor') sc.sdf([tor([0, hc[1] + 0.1, 0], 0.25, 0.034), ell([0, hc[1] + 0.1, 0.25], [0.2, 0.02, 0.16], { k: 0.02 }), ell([0, hc[1], 0], [0.24, 0.24, 0.23], { sub: 1 })], o.hatCol, ['head']);
  if (o.hat === 'phones') { sc.sdf([tor([0, hc[1] + 0.02, 0], 0.285, 0.022, { rx: Math.PI / 2 }), box([0, hc[1] - 0.28, 0], [0.4, 0.28, 0.2], 0.01, { sub: 1 })], o.hatCol, ['head'], { cell: 0.02 }); for (const q of [1, -1]) sc.sdf([ell([q * 0.27, hc[1], 0], [0.05, 0.09, 0.09])], o.hatCol, ['head']); }
  if (o.extra) o.extra(sc, J, hc, { ell, cap, box, tor, mtx, starGeo });
  if (o.crowdEyes) { for (const q of [1, -1]) { sc.geo(loSph, '#fff', 'head', mtx(q * 0.092, y0 + 0.235, 0.225, 0, q * 0.3, 0, [0.05, 0.062, 0.02])); sc.geo(loSph, '#1a0d14', 'head', mtx(q * 0.092, y0 + 0.232, 0.24, 0, q * 0.3, 0, [0.028, 0.034, 0.012])); } sc.geo(loSph, '#5e1f2c', 'head', mtx(0, y0 + 0.11, 0.245, 0, 0, 0, [0.055, 0.024, 0.014])); }
  return { sc, J, headF: field(headP), hc, y0 };
}

/** A posable, skinned character. pose() blends towards procedural animations. */
const V = new THREE.Vector3();
export class Actor {
  static all = [];
  /** Skip drawing characters that are too far away to make out. */
  static cull(cam) { const d = detail.low ? 42 : 80; for (const a of Actor.all) a.root.visible = a.group.getWorldPosition(V).distanceToSquared(cam) < d * d; }
  constructor(o = {}) {
    this.o = o; Actor.all.push(this); const { sc, J, headF, y0 } = o.make ? o.make(joints(o), Sculptor) : humanGeometry(o); this.J = J; this.rest = J;
    this.group = new THREE.Group(); this.group.userData.actor = true; this.root = new THREE.Group(); this.group.add(this.root); this.bones = {}; const list = [];
    for (const n of BONES) { const b = new THREE.Bone(); b.name = n; this.bones[n] = b; list.push(b); const p = PARENT[n], a = J[n], q = p ? J[p] : [0, 0, 0]; b.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); if (p) this.bones[p].add(b); }
    this.mesh = new THREE.SkinnedMesh(sc.build(), M.skin); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.root.add(this.bones.hips, this.mesh); this.root.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(list));
    const hg = new THREE.Group(); hg.position.set(-J.head[0], -J.head[1], -J.head[2]); this.bones.head.add(hg); this.headG = hg;
    if (headF && !o.noFace) { this.face = new Face(headF, { y: y0 + 0.235, ex: 0.094, er: 0.062, skin: o.skin || '#f2b98f', iris: o.iris, brow: o.brow || o.hairCol, mouthY: y0 + 0.098, ...o.face }); hg.add(this.face.g); }
    this.group.scale.setScalar(o.scale || 1); this.height = (y0 + 0.52) * (o.scale || 1);
    this.t = Math.random() * 10; this.ph = 0; this.r = {}; for (const n of BONES) this.r[n] = [0, 0, 0]; this.hy = 0; this.hyT = 0; this.sq = 0; this.state = 'idle'; this.speed = 0; this.talking = false; this.lean = 0; this.lookY = 0; this.lookX = 0; this.name = o.name;
  }
  get pos() { return this.group.position; }
  setMood(m) { this.face?.set(m); }
  /** Attach an object to a bone, using rest-pose model coordinates. */
  attach(obj, bone) { const g = new THREE.Group(), a = this.J[bone]; g.position.set(-a[0], -a[1], -a[2]); g.add(obj); this.bones[bone].add(g); return g; }
  play(state) { if (this.state !== state) { this.state = state; this.st = 0; } }
  update(dt) {
    this.t += dt; this.st = (this.st || 0) + dt; const R = {}, t = this.t, s = Math.sin, c = Math.cos; for (const n of BONES) R[n] = [0, 0, 0]; let hy = 0, k = 14; const st = this.state, A = (n, x, y = 0, z = 0) => { R[n][0] += x; R[n][1] += y; R[n][2] += z; };
    const br = s(t * 2.1); A('chest', br * 0.02); A('armL', 0, 0, -0.32 + br * 0.02); A('armR', 0, 0, 0.32 - br * 0.02);
    const FN = {
      idle: () => { A('head', s(t * 0.9) * 0.03, s(t * 0.45) * 0.12, s(t * 0.6) * 0.02); A('foreL', -0.2); A('foreR', -0.2); hy = br * 0.004; },
      move: () => {
        const v = this.speed, run = clamp((v - 1.6) / 4), f = lerp(5.4, 2.55, run); this.ph += dt * v * f * (run > 0.5 ? 1 : 0.85) * 0.92; const p = this.ph, a = lerp(0.42, 0.98, run) * clamp(v / 1.2), S = s(p), Cc = c(p);
        A('legL', -S * a - 0.08 * run); A('legR', S * a - 0.08 * run); A('shinL', Math.max(0, Cc) * a * 1.45 + 0.12 + run * 0.2); A('shinR', Math.max(0, -Cc) * a * 1.45 + 0.12 + run * 0.2); A('footL', -Cc * a * 0.4); A('footR', Cc * a * 0.4);
        A('armL', S * a * 1.05, 0, -0.1 * run); A('armR', -S * a * 1.05, 0, 0.1 * run); A('foreL', -0.35 - run * 1.15); A('foreR', -0.35 - run * 1.15); A('chest', 0.05 + run * 0.17, -S * 0.16 * a, 0); A('hips', run * 0.08, S * 0.1 * a, this.lean * 0.3); A('head', -run * 0.16, S * 0.05, -this.lean * 0.15); hy = Math.abs(Cc) * 0.05 * a - 0.02 - run * 0.02; k = 26;
      },
      jump: () => { A('legL', -1.05); A('shinL', 1.3); A('legR', 0.25); A('shinR', 0.55); A('armL', -2.6, 0, -0.25); A('foreL', -0.3); A('armR', 0.5, 0, 0.55); A('foreR', -0.7); A('chest', 0.06); A('head', -0.18); k = 22; },
      flip: () => { A('legL', -1.7); A('shinL', 2); A('legR', -1.7); A('shinR', 2); A('armL', -1.1); A('armR', -1.1); A('foreL', -1.4); A('foreR', -1.4); A('head', 0.4); A('chest', 0.35); k = 24; },
      roll: () => { A('hips', 0.3); A('chest', 0.75); A('head', 0.7); A('legL', -2.0); A('legR', -2.0); A('shinL', 2.2); A('shinR', 2.2); A('armL', -1.3, 0, 0.2); A('armR', -1.3, 0, -0.2); A('foreL', -1.6); A('foreR', -1.6); k = 40; },
      dive: () => { A('hips', 1.25); A('chest', 0.08); A('head', -0.75); A('armL', -2.95, 0, 0.12); A('armR', -2.95, 0, -0.12); A('foreL', -0.12); A('foreR', -0.12); A('legL', 0.12 + s(t * 16) * 0.1); A('legR', 0.12 - s(t * 16) * 0.1); A('shinL', 0.2); A('shinR', 0.3); k = 26; },
      glide: () => { const w = s(t * 3.2) * 0.12, r = clamp(this.speed / 6); A('armL', -2.95, 0, 0.3); A('armR', -2.95, 0, -0.3); A('foreL', -0.1); A('foreR', -0.1); A('head', -0.12); A('chest', 0.05 + r * 0.1, s(t * 1.3) * 0.08); A('legL', r * 0.45 + w - 0.1); A('legR', r * 0.45 - w + 0.05); A('shinL', 0.35 + r * 0.3); A('shinR', 0.6 + r * 0.3); k = 10; },
      wall: () => { A('armL', -2.5, 0, 0.35); A('armR', -1.7, 0, -0.5); A('foreL', -0.5); A('foreR', -0.6); A('legL', -1.1); A('shinL', 1.7); A('legR', -0.3); A('shinR', 1.0); A('chest', 0.12); A('head', -0.1, 0.45); k = 24; },
      slam: () => { A('legL', -1.45, 0, 0.12); A('legR', -1.45, 0, -0.12); A('shinL', 0.5); A('shinR', 0.5); A('armL', -2.7, 0, 0.5); A('armR', -2.7, 0, -0.5); A('foreL', -0.3); A('foreR', -0.3); A('chest', -0.12); A('head', 0.25); hy = -0.12; k = 30; },
      fall: () => { const w = s(t * 15) * 0.18; A('legL', -0.45); A('shinL', 0.8); A('legR', 0.2); A('shinR', 0.45); A('armL', -0.5, 0, 1.35 + w); A('armR', -0.5, 0, -1.35 - w); A('foreL', -0.35); A('foreR', -0.35); A('head', 0.14); k = 12; },
      land: () => { A('legL', -0.75); A('shinL', 1.25); A('footL', -0.45); A('legR', -0.75); A('shinR', 1.25); A('footR', -0.45); A('chest', 0.35); A('armL', -0.2, 0, 0.5); A('armR', -0.2, 0, -0.5); hy = -0.12; k = 34; },
      wave: () => { A('armR', -0.35, 0, -1.95); A('foreR', -0.3, 0, s(t * 11) * 0.5 - 0.15); A('head', 0, 0, 0.1); A('chest', 0, 0, 0.05); hy = Math.abs(s(t * 5.5)) * 0.02; },
      shrug: () => { A('armL', -0.45, 0, 0.35); A('armR', -0.45, 0, -0.35); A('foreL', -1.1, 0.9); A('foreR', -1.1, -0.9); A('head', 0.06, 0, s(t * 3) * 0.12); hy = 0.01; },
      think: () => { A('armR', -1.0, -0.3, -0.35); A('foreR', -1.9, -0.4); A('armL', -0.55, 0.45); A('foreL', -1.35, 0.7); A('head', 0.1, 0.16, -0.12); },
      order: () => { A('armR', -1.55, 0, -0.45 + s(t * 7) * 0.22); A('foreR', -0.5); A('armL', -0.9); A('foreL', -0.7); A('chest', 0.22); hy = Math.abs(s(t * 7)) * 0.05; },
      drink: () => { A('hips', 0.55); A('chest', 0.6); A('head', 0.1 + s(t * 9) * 0.05); A('armL', -1.25, 0, 0.2); A('armR', -1.25, 0, -0.2); A('foreL', -0.7); A('foreR', -0.7); A('legL', -0.75); A('shinL', 0.45); A('legR', -0.55); A('shinR', 0.25); hy = -0.05; },
      cheer: () => { const b = Math.abs(s(t * 7)); A('armL', -0.25, 0, 2.12 + s(t * 14) * 0.14); A('armR', -0.25, 0, -2.12 - s(t * 14) * 0.14); A('foreL', -0.3); A('foreR', -0.3); hy = b * 0.13; A('shinL', b * 0.5); A('shinR', b * 0.5); A('legL', -b * 0.3); A('legR', -b * 0.3); A('head', -0.18); },
      sad: () => { A('chest', 0.24); A('head', 0.4, s(t * 0.8) * 0.12); A('armL', -0.1, 0, -0.08); A('armR', -0.1, 0, 0.08); hy = -0.02; },
      sit: () => { A('legL', -1.5, 0.12); A('legR', -1.5, -0.12); A('shinL', 1.35); A('shinR', 1.35); A('armL', -0.7, 0, 0.1); A('armR', -0.7, 0, -0.1); A('foreL', -0.7); A('foreR', -0.7); hy = -0.14; A('head', s(t * 0.9) * 0.05, s(t * 0.5) * 0.2); },
      hurt: () => { A('chest', -0.4); A('head', -0.3); A('armL', -1.2, 0, 1.2); A('armR', -1.2, 0, -1.2); A('legL', -0.9); A('legR', -0.4); A('shinL', 0.8); A('shinR', 0.7); k = 24; },
      reach: () => { A('armR', -1.55, 0, 0.2); A('foreR', -0.15); A('head', 0, 0.05); A('chest', 0.08, 0.2); },
      guitar: () => { const b = t * 7.6; A('armL', -0.75, 0.25, 0.75); A('foreL', -1.2, 0.55); A('armR', -0.35, -0.25, -0.12); A('foreR', -1.2 + s(b * 2) * 0.22, -0.95); A('legL', -0.25, 0, 0.18); A('legR', 0.12, 0, -0.18); A('head', 0.12 + Math.abs(s(b / 2)) * 0.32, 0.14); A('chest', 0.06 + s(b / 2) * 0.06, 0.14); A('shinL', 0.2 + s(b / 2) * 0.14); hy = -0.03 + s(b / 2) * 0.03; },
      sing: () => { const b = t * 3.8; A('armR', -1.55, -0.55, -0.1); A('foreR', -1.75, -0.45); A('armL', -1.0 + s(b) * 0.7, 0, 1.0 + c(b * 0.7) * 0.5); A('foreL', -0.4); A('head', -0.15 + s(b * 2) * 0.12, s(b * 0.5) * 0.25); A('chest', -0.08, s(b * 0.5) * 0.18); hy = Math.abs(s(b)) * 0.05; A('shinL', 0.15); A('legL', -0.15); },
      drum: () => { const b = t * 7.6; A('legL', -1.35, 0.35); A('legR', -1.35, -0.35); A('shinL', 1.2 + s(b) * 0.12); A('shinR', 1.2 - s(b) * 0.12); A('armL', -0.85 + s(b * 2) * 0.35, 0.1, 0.25); A('armR', -0.85 - s(b * 2) * 0.35, -0.1, -0.25); A('foreL', -0.8 + s(b * 2 + 0.6) * 0.5); A('foreR', -0.8 - s(b * 2 + 0.6) * 0.5); A('head', 0.1 + s(b) * 0.22, s(b / 2) * 0.2); A('chest', 0.12); },
      putt: () => { A('armL', -0.72, 0.1, -0.34); A('armR', -0.72, -0.1, 0.34); A('foreL', -0.35, -0.2); A('foreR', -0.35, 0.2); A('chest', 0.2); A('head', 0.22); A('legL', 0.05, 0, 0.1); A('legR', 0.05, 0, -0.1); },
      sip: () => { A('armR', -1.25, -0.35, -0.2 + s(t * 3) * 0.04); A('foreR', -1.95, -0.3); A('head', -0.22 + s(t * 3) * 0.05); A('chest', -0.06); A('armL', 0.1, 0, 0.12); },
      surf: () => { A('hips', -1.5, 0, s(t * 3) * 0.08); A('armL', -0.4, 0, 1.9 + s(t * 6) * 0.3); A('armR', -0.4, 0, -1.9 - s(t * 6 + 1) * 0.3); A('legL', -0.25 + s(t * 7) * 0.2); A('legR', -0.25 - s(t * 7) * 0.2); A('shinL', 0.35); A('shinR', 0.35); A('head', -0.25, s(t * 2) * 0.3); },
      flop: () => { A('legL', -1.5, 0, 0.14); A('legR', -1.5, 0, -0.14); A('shinL', 0.08); A('shinR', 0.08); A('footL', -0.2 + s(t * 3) * 0.2); A('footR', -0.2 - s(t * 3) * 0.2); A('chest', -0.12); A('armL', 0.6, 0, 0.35); A('armR', 0.6, 0, -0.35); A('head', 0.06, s(t * 0.8) * 0.12, s(t * 1.2) * 0.06); hy = -0.36; },
      hero: () => { A('armL', 0.15, 0, 0.75); A('armR', 0.15, 0, -0.75); A('foreL', -0.5, 0, -1.75); A('foreR', -0.5, 0, 1.75); A('legL', 0, 0, 0.16); A('legR', 0, 0, -0.16); A('chest', -0.12 + s(t * 2) * 0.02); A('head', -0.12, 0.1); },
      peace: () => { A('armR', -0.5, 0, -1.9); A('foreR', -1.0, 0, 0.75 + s(t * 5) * 0.08); A('armL', 0.1, 0, 0.7); A('foreL', -0.45, 0, -1.7); A('head', 0, 0.12, 0.2); A('chest', 0, 0, 0.1); A('hips', 0, 0, -0.08); A('legL', -0.3); A('shinL', 0.9); },
      star: () => { A('armL', 0, 0, 2.05 + s(t * 9) * 0.08); A('armR', 0, 0, -2.05 - s(t * 9) * 0.08); A('legL', 0, 0, 0.62); A('legR', 0, 0, -0.62); A('head', -0.18); A('chest', -0.1); hy = 0.42 + s(t * 3) * 0.05; },
      point: () => { A('armR', -1.75, 0.1, -0.5); A('foreR', -0.1); A('armL', 0.1, 0, 0.7); A('foreL', -0.45, 0, -1.7); A('chest', 0, 0.3); A('head', -0.12, 0.1); A('legL', -0.35); A('shinL', 0.5); A('legR', 0.2); },
      dance: () => { const b = t * 5.2; A('hips', 0, s(b) * 0.3, s(b) * 0.1); A('chest', 0, -s(b) * 0.35, -s(b) * 0.12); A('armL', -0.9 + s(b * 2) * 0.5, 0, 0.75); A('armR', -0.9 - s(b * 2) * 0.5, 0, -0.75); A('foreL', -1.2); A('foreR', -1.2); A('legL', -0.2 - s(b) * 0.2); A('legR', -0.2 + s(b) * 0.2); A('shinL', 0.4 + s(b) * 0.3); A('shinR', 0.4 - s(b) * 0.3); hy = Math.abs(s(b)) * 0.05 - 0.04; A('head', 0, s(b) * 0.2, s(b) * 0.1); },
      serve: () => { const b = t * 2.6; A('armR', -1.25 + s(b) * 0.25, 0, s(b * 0.5) * 0.4); A('foreR', -0.9); A('armL', -1.1); A('foreL', -1.0 + c(b) * 0.2, 0.3); A('head', 0.12, s(b * 0.5) * 0.45); A('chest', 0.05, s(b * 0.5) * 0.25); },
      float: () => { A('armL', -0.3, 0, 1.3 + s(t * 2) * 0.1); A('armR', -0.3, 0, -1.3 - s(t * 2) * 0.1); A('legL', 0.15 + s(t * 1.7) * 0.1); A('legR', 0.25 + s(t * 1.5 + 1) * 0.1); A('shinL', 0.35); A('shinR', 0.45); A('head', -0.35); A('chest', -0.15); hy = s(t * 1.8) * 0.05; k = 5; },
    };
    if (st === 'land' && this.st > 0.16) this.state = 'idle'; (FN[st] || FN.idle)();
    A('head', this.lookY, this.lookX); if (this.o.pose) this.o.pose(A, t, this);
    const K = 1 - Math.exp(-k * dt); for (const n of BONES) { const a = this.r[n], b = R[n]; a[0] += (b[0] - a[0]) * K; a[1] += (b[1] - a[1]) * K; a[2] += (b[2] - a[2]) * K; this.bones[n].rotation.set(a[0], a[1], a[2]); }
    this.hy += (hy - this.hy) * K; this.bones.hips.position.y = this.J.hips[1] + this.hy; this.sq = damp(this.sq, 0, 11, dt); const q = 1 + this.sq; this.root.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); this.face?.update(dt, this.talking);
  }
}

export const PETEY = { name: 'Petey', skin: '#ffc79c', hair: 'petey', hairCol: '#5a3220', brow: '#2e1810', iris: '#6b3a1c', top: '#d92a30', hood: true, pants: '#2f56b5', cuff: '#7fa0e6', shoes: '#cf1f2b', toecap: true, cap: '#db2a30', capStar: '#fff6e0', pack: '#1d1828', packStar: '#ffa12e', cell: 0.024 };

/** Bop, the lost festival mascot: a stitched moon-hare. */
export const BOP = { name: 'Bop', wide: 1.35, torso: 1.1, leg: 0.62, noFace: false, skin: '#8f6bff', face: { er: 0.085, ex: 0.13, mw: 0.24 }, iris: '#2c1a55', brow: '#5a3bd0', make(J, Sc) {
  const sc = new Sc(J, 0.034), y0 = J.hd, P = '#8f6bff', D = '#6f49e8', CR = '#ffe9c9', PK = '#ff8fc7', hc = [0, y0 + 0.24, 0];
  const H = [ell(hc, [0.34, 0.29, 0.3]), ell([0.14, y0 + 0.15, 0.12], [0.17, 0.13, 0.15], { k: 0.08 }), ell([-0.14, y0 + 0.15, 0.12], [0.17, 0.13, 0.15], { k: 0.08 })];
  sc.sdf(H, (c, x, y, z) => { const b = clamp(1.6 - Math.hypot(x / 0.17, (y - y0 - 0.12) / 0.13, (z - 0.25) / 0.16)); c.set(P).lerp(new THREE.Color(CR), clamp(b * 2.5)); const q = clamp(1 - Math.hypot(Math.abs(x) - 0.23, y - y0 - 0.15, z - 0.2) / 0.08); c.lerp(new THREE.Color(PK), q * 0.8); }, ['head']);
  for (const [s, b] of [[1, 'extraL'], [-1, 'extraR']]) { const a = J[b]; sc.sdf([cap([a[0], a[1] - 0.03, -0.02], [a[0] + s * 0.07, a[1] + 0.42, -0.04], 0.075, 0.095)], P, [b]); sc.sdf([cap([a[0] + s * 0.005, a[1] + 0.08, 0.04], [a[0] + s * 0.062, a[1] + 0.38, 0.035], 0.035, 0.05)], PK, [b]); sc.geo(starGeo(), '#ffd34d', b, mtx(a[0] + s * 0.075, a[1] + 0.55, -0.05, 0, 0, s * 0.2, 0.075)); }
  sc.geo(starGeo(), '#ff5fa8', 'head', mtx(0, y0 + 0.2, 0.33, 0, 0, Math.PI, 0.045));
  const B = [ell([0, J.hy + 0.17, 0], [0.27, 0.28, 0.23]), ell([0, J.hy + 0.03, 0.01], [0.29, 0.2, 0.25], { k: 0.08 })]; for (const s of ['L', 'R']) B.push(cap(J['arm' + s], J['fore' + s], 0.09, 0.09, { k: 0.05 }), cap(J['fore' + s], J['hand' + s], 0.09, 0.1, { k: 0.04 }), cap(J['leg' + s], J['shin' + s], 0.115, 0.11, { k: 0.04 }), cap(J['shin' + s], J['foot' + s], 0.11, 0.1, { k: 0.03 }));
  sc.sdf(B, (c, x, y, z) => { c.set(P); if (z > 0.12 && Math.hypot(x / 0.17, (y - J.hy - 0.1) / 0.22) < 1) c.set(CR); }, ['hips', 'chest', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR']);
  for (const s of ['L', 'R']) sc.sdf([ell([J['foot' + s][0] * 1.1, 0.075, 0.06], [0.11, 0.08, 0.17]), box([0, -0.1, 0], [0.6, 0.1, 0.6], 0.01, { sub: 1 })], D, ['foot' + s]);
  sc.sdf([ell([0.075, J.sy + 0.03, 0.2], [0.08, 0.055, 0.035]), ell([-0.075, J.sy + 0.03, 0.2], [0.08, 0.055, 0.035]), ell([0, J.sy + 0.03, 0.225], 0.033, { k: 0.01 })], '#ffd34d', ['chest'], { cell: 0.022 }); sc.sdf([ell([0, J.hy + 0.02, -0.27], 0.09)], CR, ['hips']);
  for (let i = 0; i < 4; i++) sc.geo(new THREE.BoxGeometry(0.05, 0.012, 0.012), '#5a3bd0', 'chest', mtx(0.13, J.hy + 0.2 - i * 0.045, 0.215 + i * 0.008, 0, 0.5, 0.4)); sc.geo(new THREE.BoxGeometry(0.013, 0.17, 0.013), '#5a3bd0', 'chest', mtx(0.13, J.hy + 0.135, 0.226, 0.1, 0.5, 0));
  return { sc, J, headF: field(H), y0 };
}, pose(A, t) { A('extraL', Math.sin(t * 2.2) * 0.12, 0, -0.12 + Math.sin(t * 1.7) * 0.05); A('extraR', Math.sin(t * 2.2 + 1) * 0.15 + 0.5, 0, 0.4 + Math.sin(t * 1.7) * 0.08); } };
