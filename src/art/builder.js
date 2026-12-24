import { english } from '../lang/index.js';
import * as THREE from 'three';
import { TAU, rng } from '../core/util.js';
import { M } from './materials.js';
import { Later } from './later.js';

const _c = new THREE.Color(), _c2 = new THREE.Color(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
const cache = new Map();
const cached = (k, f) => { let g = cache.get(k); if (!g) cache.set(k, (g = f())); return g; };

/** 24-vertex box whose edges are bevelled by letting face normals blend across the chamfer. */
function bevelBox(w, h, d, b) {
  const x = w / 2, y = h / 2, z = d / 2; b = Math.min(b, x * 0.6, y * 0.6, z * 0.6);
  const P = [], N = [], I = []; const id = (sx, sy, sz, a) => ((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + a;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    P.push(sx * x, sy * (y - b), sz * (z - b), sx * (x - b), sy * y, sz * (z - b), sx * (x - b), sy * (y - b), sz * z);
    N.push(sx, 0, 0, 0, sy, 0, 0, 0, sz);
  }
  const tri = (a, b2, c) => { // orient outward
    const g = (i) => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); const A = g(a), B = g(b2), D = g(c);
    const n = B.clone().sub(A).cross(D.clone().sub(A)); if (n.dot(A.add(B).add(D)) < 0) I.push(a, c, b2); else I.push(a, b2, c);
  };
  const qd = (a, b2, c, d2) => { tri(a, b2, c); tri(a, c, d2); }; const S = [-1, 1];
  for (const s of S) { qd(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0)); qd(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1)); qd(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2)); }
  for (const a of S) for (const c of S) { qd(id(a, c, -1, 0), id(a, c, 1, 0), id(a, c, 1, 1), id(a, c, -1, 1)); qd(id(a, -1, c, 0), id(a, 1, c, 0), id(a, 1, c, 2), id(a, -1, c, 2)); qd(id(-1, a, c, 1), id(1, a, c, 1), id(1, a, c, 2), id(-1, a, c, 2)); }
  for (const a of S) for (const c of S) for (const e of S) tri(id(a, c, e, 0), id(a, c, e, 1), id(a, c, e, 2));
  return { P, N, I };
}

let ruler;
/** All signage lives in one atlas so every sign in a region is a single draw call. */
export class SignAtlas {
  constructor(size = 2048) {
    this.size = size; this.x = 4; this.y = 4; this.row = 0; this.map = new Map(); this.jobs = [];
    this.tex = new THREE.CanvasTexture(); this.tex.version = 0; this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.tex.generateMipmaps = true;
  }
  /** Signs are measured and given a place at once, but the paint only comes out when one of them is about to be seen. */
  show() { if (this.cv) return; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = this.size; this.g = this.cv.getContext('2d'); for (const j of this.jobs) this.brush(...j); this.jobs = null; this.tex.image = this.cv; this.tex.needsUpdate = true; }
  brush(s, w, h, fn) { const g = this.g; g.save(); g.translate(s.x, s.y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(g, w, h); g.restore(); this.tex.needsUpdate = true; }
  slot(w, h) {
    if (this.x + w + 4 > this.size) { this.x = 4; this.y += this.row + 6; this.row = 0; }
    const r = { x: this.x, y: this.y, w, h }; this.x += w + 6; this.row = Math.max(this.row, h);
    if (this.y + h > this.size) console.warn('sign atlas full', this.y + h); return r;
  }
  /** Paint(g,w,h) draws into a fresh slot; returns uv rect. */
  paint(key, w, h, fn) {
    if (this.map.has(key)) return this.map.get(key);
    const s = this.slot(w, h); if (this.cv) this.brush(s, w, h, fn); else this.jobs.push([s, w, h, fn]);
    const uv = [s.x / this.size, 1 - (s.y + h) / this.size, (s.x + w) / this.size, 1 - s.y / this.size]; this.map.set(key, uv); return uv;
  }
  text(txt, { px = 64, fg = '#fff4c8', bg = '#5b1f9e', edge = '#ffc94a', glow = '#ff9a2e', w, font = 'Lilita One', neon = false, sub } = {}) {
    px = Math.round(px * 0.68); const k = [txt, fg, bg, edge, w, neon].join('|'), g = (ruler ||= document.createElement('canvas').getContext('2d')); g.font = `${px}px "${font}"`;
    const lines = txt.split('\n'), tw = Math.max(...lines.map((l) => g.measureText(l).width)), src = english(txt), room = src === txt ? 900 : 1.18 * Math.max(...src.split('\n').map((l) => g.measureText(l).width)) + px * 0.9;
    const W = Math.ceil(Math.min(900, w || Math.min(room, tw + px * 0.9))), H = Math.ceil(px * (1.05 * lines.length + 0.45));
    const uv = this.paint(k, W, H, (c) => {
      if (bg) { c.fillStyle = bg; c.beginPath(); c.roundRect(3, 3, W - 6, H - 6, px * 0.28); c.fill(); const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = gr; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = px * 0.08; c.stroke(); } }
      c.font = `${px}px "${font}"`; c.textAlign = 'center'; c.textBaseline = 'middle'; const sc = Math.min(1, (W - px * 0.4) / tw);
      lines.forEach((l, i) => { c.save(); c.translate(W / 2, H / 2 + (i - (lines.length - 1) / 2) * px * 1.05 + px * 0.04); c.scale(sc, Math.min(1, sc * 1.3));
        c.shadowColor = glow; c.shadowBlur = px * (neon ? 0.4 : 0.22); c.lineJoin = 'round';
        if (neon) { c.strokeStyle = glow; c.lineWidth = px * 0.12; c.strokeText(l, 0, 0); c.strokeText(l, 0, 0); }
        else { c.strokeStyle = 'rgba(40,8,60,.85)'; c.lineWidth = px * 0.14; c.strokeText(l, 0, 0); }
        c.fillStyle = fg; c.fillText(l, 0, 0); c.restore(); });
    });
    return { uv, ar: W / H };
  }
}

/**
 * Geometry collector. Everything is pushed into one buffer per material, so a whole zone of detailed
 * props costs a handful of draw calls. Transforms nest through push()/pop(), and colliders follow them.
 */
export class Builder {
  constructor(region, name = '') {
    this.region = region; this.phys = region.phys; this.atlas = region.atlas; this.name = name; this.lights = region.lights;
    this.b = {}; this.stack = [new THREE.Matrix4()]; this.yaw = [0]; this.M4 = THREE.Matrix4; this.rnd = rng(name.length * 977 + 13);
  }
  get m() { return this.stack[this.stack.length - 1]; }
  push(x = 0, y = 0, z = 0, yaw = 0) { const m = this.m.clone().multiply(_m.makeRotationY(yaw).setPosition(x, y, z)); this.stack.push(m); this.yaw.push(this.yaw[this.yaw.length - 1] + yaw); return this; }
  pop() { this.stack.pop(); this.yaw.pop(); return this; }
  at(x, y, z, yaw, fn) { this.push(x, y, z, yaw); fn(this); this.pop(); return this; }
  w(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
  /** Shapes are only written down here. fill() turns the list into corners when somebody looks. */
  raw(P, N, I, mat4, color, o = {}) { (this.b[o.mat || 'matte'] ||= []).push(P, N, I, new THREE.Matrix4().multiplyMatrices(this.m, mat4).elements, color, o); return this; }
  geo(g, x, y, z, color, o = {}) {
    const a = g.attributes, idx = g.index ? g.index.array : (g.userData.each ||= Uint16Array.from({ length: a.position.count }, (_, i) => i));
    const s = o.s ?? 1; _q.setFromEuler(_e.set(o.rx || 0, o.yaw || 0, o.rz || 0, 'YXZ')); if (Array.isArray(s)) _s.set(...s); else _s.setScalar(s);
    return this.raw(a.position.array, a.normal.array, idx, new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s), color, o);
  }
  col(def) { return this.region.noCol ? null : this.phys.add(def); }
  /** Box standing on y. Collides by default when o.col is set. */
  box(x, y, z, w, h, d, color, o = {}) {
    const g = cached(`bb${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${o.bevel}`, () => bevelBox(w, h, d, o.bevel ?? Math.min(0.06, Math.min(w, h, d) * 0.18)));
    _q.setFromEuler(_e.set(o.rx || 0, o.yaw || 0, o.rz || 0, 'YXZ'));
    this.raw(g.P, g.N, g.I, new THREE.Matrix4().compose(_p.set(x, y + h / 2, z), _q, _s.set(1, 1, 1)), color, o);
    if (o.col) this.solid(x, y, z, w, h, d, { yaw: o.yaw || 0, ...(typeof o.col === 'object' ? o.col : {}) }); return this;
  }
  solid(x, y, z, w, h, d, o = {}) { const p = this.w(x, y, z), { yaw = 0, ...r } = o; return this.phys.box(p.x, p.y, p.z, w, h, d, this.yaw[this.yaw.length - 1] + yaw, r); }
  solidCyl(x, y, z, r, h, o) { const p = this.w(x, y, z); return this.phys.cyl(p.x, p.y, p.z, r, h, o); }
  ramp(x, y, z, w, d, ya, yb, color, o = {}) {
    const yaw = o.yaw || 0, hw = w / 2, hd = d / 2, t = o.t ?? 0; const lo = o.thin ? -o.thin : null;
    const a = [-hw, lo != null ? ya + lo : t, -hd], P = [], N = [], I = []; const q = (p, n) => { const b = P.length / 3; p.forEach((v) => { P.push(...v); N.push(...n); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const b0 = a[1], b1 = lo != null ? yb + lo : t, L = Math.hypot(d, yb - ya), ny = d / L, nz = -(yb - ya) / L;
    q([[-hw, ya, -hd], [-hw, yb, hd], [hw, yb, hd], [hw, ya, -hd]], [0, ny, nz]);
    q([[-hw, b0, -hd], [-hw, b1, hd], [-hw, yb, hd], [-hw, ya, -hd]], [-1, 0, 0]); q([[hw, b0, -hd], [hw, ya, -hd], [hw, yb, hd], [hw, b1, hd]], [1, 0, 0]);
    q([[-hw, b1, hd], [hw, b1, hd], [hw, yb, hd], [-hw, yb, hd]], [0, 0, 1]); q([[-hw, b0, -hd], [-hw, ya, -hd], [hw, ya, -hd], [hw, b0, -hd]], [0, 0, -1]);
    this.raw(P, N, I, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), color, o);
    const p = this.w(x, y, z); this.phys.ramp(p.x, p.y, p.z, w, d, p.y + ya, p.y + yb, this.yaw[this.yaw.length - 1] + yaw); return this;
  }
  cyl(x, y, z, r, h, color, o = {}) {
    const r2 = o.r2 ?? r, seg = o.seg || 14, g = cached(`c${(r2 / r).toFixed(3)},${seg},${!!o.open}`, () => new THREE.CylinderGeometry(r2 / r, 1, 1, seg, 1, !!o.open));
    this.geo(g, x, o.mid ? y : y + h / 2, z, color, { ...o, s: [r, h, r] }); if (o.col) this.solidCyl(x, y, z, Math.max(r, r2), h, typeof o.col === 'object' ? o.col : {}); return this;
  }
  cone(x, y, z, r, h, color, o = {}) { return this.cyl(x, y, z, r, h, color, { ...o, r2: r * 0.001 }); }
  sph(x, y, z, r, color, o = {}) { const g = cached(`s${o.seg || 12}`, () => new THREE.SphereGeometry(1, o.seg || 12, Math.ceil((o.seg || 12) * 0.7))); return this.geo(g, x, y, z, color, { ...o, s: o.s ? o.s.map((k) => k * r) : r }); }
  dome(x, y, z, r, color, o = {}) { const g = cached(`d${o.seg || 16}`, () => new THREE.SphereGeometry(1, o.seg || 16, 8, 0, TAU, 0, Math.PI / 2)); return this.geo(g, x, y, z, color, { ...o, s: [r, o.h ?? r, r] }); }
  torus(x, y, z, R, r, color, o = {}) { const g = cached(`t${(r / R).toFixed(4)},${o.seg || 32},${o.arc || 0},${o.rs || 8}`, () => new THREE.TorusGeometry(1, r / R, o.rs || 8, o.seg || 32, o.arc || TAU)); return this.geo(g, x, y, z, color, { ...o, s: o.s ? o.s.map((k) => k * R) : R }); }
  star(x, y, z, r, color, o = {}) {
    const g = cached(`star${o.t || 0.3}`, () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? 0.46 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const e = new THREE.ExtrudeGeometry(s, { depth: o.t || 0.3, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 1 }); e.translate(0, 0, -(o.t || 0.3) / 2); return e; });
    return this.geo(g, x, y, z, color, { ...o, s: r });
  }
  lathe(profile, x, y, z, color, o = {}) { const g = new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), o.seg || 24); g.computeVertexNormals(); return this.geo(g, x, y, z, color, o); }
  tube(pts, r, color, o = {}) { const cv = o.curve || new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), !!o.closed); return this.geo(new THREE.TubeGeometry(cv, o.seg || pts.length * 5, r, o.rs || 6, !!o.closed), 0, 0, 0, color, o); }
  /** Cylinder between two points. */
  rod(a, b, r, color, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), g = cached(`c1.000,${o.seg || 6},false`, () => new THREE.CylinderGeometry(1, 1, 1, o.seg || 6)), at = g.attributes;
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, L, r));
    return this.raw(at.position.array, at.normal.array, g.index.array, m, color, o);
  }
  bulb(x, y, z, r, color, phase = -1, i = 3) { return this.geo(cached('oct', () => new THREE.IcosahedronGeometry(1, 0)), x, y, z, color, { mat: 'glow', s: r, phase, i }); }
  /** Light strings with a natural sag. */
  string(a, b, sag, n, cols, r = 0.085, wire = 0x1c1030) {
    let prev = null; for (let k = 0; k <= n; k++) { const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; if (prev) this.rod(prev, p, 0.018, wire, { seg: 3 }); if (k && k < n) this.bulb(p[0], p[1] - r * 1.1, p[2], r, cols[k % cols.length], -1, 3.2); prev = p; } return this;
  }
  bunting(a, b, sag, n, cols) {
    const P = [], N = [], I = []; let pv = null; for (let k = 0; k <= n; k++) { const t = k / n, p = new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t); if (pv) { const c = pv.clone().lerp(p, 0.5); c.y -= 0.42; this.raw([pv.x, pv.y, pv.z, p.x, p.y, p.z, c.x, c.y, c.z, pv.x, pv.y, pv.z, p.x, p.y, p.z, c.x, c.y, c.z], [0, 0.3, 1, 0, 0.3, 1, 0, 0.3, 1, 0, 0.3, -1, 0, 0.3, -1, 0, 0.3, -1], [0, 2, 1, 3, 4, 5], new THREE.Matrix4(), cols[k % cols.length]); } pv = p; } return this;
  }
  /** Flat textured panel facing local +z. */
  panel(uv, x, y, z, w, h, o = {}) {
    const g = [-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0], u = [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]];
    _q.setFromEuler(_e.set(o.rx || 0, o.yaw || 0, o.rz || 0, 'YXZ')); const m = new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(1, 1, 1)); this.raw(g, [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], [0, 2, 1, 0, 3, 2], m, 0xffffff, { mat: 'sign', uv: [uv[2], uv[1], uv[0], uv[1], uv[0], uv[3], uv[2], uv[3]] }); // the back reads correctly too
    return this.raw(g, [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2, 0, 2, 3], m, 0xffffff, { mat: 'sign', uv: u });
  }
  /** Lettered sign centred at x,y,z; ring adds marquee bulbs. */
  sign(txt, x, y, z, h, o = {}) {
    const { uv, ar } = this.atlas.text(txt, o), w = h * ar; this.panel(uv, x, y, z, w, h, o);
    if (o.ring) this.at(x, y, z, o.yaw || 0, () => { const nx = Math.max(3, Math.round(w / 0.42)), ny = Math.max(1, Math.round(h / 0.42)), c = o.ringCol || 0xffc355; let k = 0; const N = (nx + ny) * 2;
      for (let i = 0; i < nx; i++) this.bulb(-w / 2 + (i / nx) * w, h / 2 + 0.06, 0.05, 0.07, c, (k++ % 4) / 4); for (let i = 0; i < ny; i++) this.bulb(w / 2 + 0.06, h / 2 - (i / ny) * h, 0.05, 0.07, c, (k++ % 4) / 4);
      for (let i = 0; i < nx; i++) this.bulb(w / 2 - (i / nx) * w, -h / 2 - 0.06, 0.05, 0.07, c, (k++ % 4) / 4); for (let i = 0; i < ny; i++) this.bulb(-w / 2 - 0.06, -h / 2 + (i / ny) * h, 0.05, 0.07, c, (k++ % 4) / 4); });
    return w;
  }
  /** Register a baked lamp. */
  light(x, z, r, color, i = 1) { const p = this.w(x, 0, z); this.lights.push({ x: p.x, z: p.z, r, c: new THREE.Color(color), i }); return this; }

  finish(group, { cast = true } = {}) {
    for (const n in this.b) {
      const L = this.b[n], g = new Later((q) => { if (n === 'sign') this.atlas?.show(); fill(q, L, n); });
      const mat = n === 'sign' ? this.region.signMat : M[n] || this.region.mats?.[n]; if (!mat) throw new Error('no material ' + n);
      const me = new THREE.Mesh(g, mat); me.name = this.name + ':' + n; const lit = n === 'matte' || n === 'gloss' || n === 'metal'; me.castShadow = cast && lit; me.receiveShadow = lit; if (n === 'glass') me.renderOrder = 3;
      group.add(me);
    }
    this.b = {}; return group;
  }
}
const _n3 = new THREE.Matrix3(), _m4 = new THREE.Matrix4();
/** One buffer for a whole list of shapes: [corners, normals, faces, matrix, colour, options] and so on. */
function fill(g, L, n) {
  let nv = 0, ni = 0, uv = false; for (let k = 0; k < L.length; k += 6) { nv += L[k].length / 3; ni += L[k + 2].length; if (L[k + 5].uv) uv = true; }
  const p = new Float32Array(nv * 3), nr = new Float32Array(nv * 3), c = new Float32Array(nv * 3), ph = n === 'glow' ? new Float32Array(nv) : null, u = uv ? new Float32Array(nv * 2) : null, ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, q = 0, t2 = 0;
  for (let k = 0; k < L.length; k += 6) {
    const P = L[k], N = L[k + 1], I = L[k + 2], o = L[k + 5], M4 = _m4.fromArray(L[k + 3]), nm = _n3.getNormalMatrix(M4), base = v / 3;
    _c.set(L[k + 4]); if (o.i) _c.multiplyScalar(o.i); const two = o.c2 !== undefined; if (two) { _c2.set(o.c2); if (o.i) _c2.multiplyScalar(o.i); }
    let lo = 0, hi = 1; if (two) { lo = Infinity; hi = -Infinity; for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } }
    for (let i = 0; i < P.length; i += 3, v += 3) {
      _v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(M4); p[v] = _v.x; p[v + 1] = _v.y; p[v + 2] = _v.z;
      _v.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(nm).normalize(); nr[v] = _v.x; nr[v + 1] = _v.y; nr[v + 2] = _v.z;
      if (two) { const t = (P[i + 1] - lo) / (hi - lo || 1); c[v] = _c2.r + (_c.r - _c2.r) * t; c[v + 1] = _c2.g + (_c.g - _c2.g) * t; c[v + 2] = _c2.b + (_c.b - _c2.b) * t; } else { c[v] = _c.r; c[v + 1] = _c.g; c[v + 2] = _c.b; }
      if (ph) ph[v / 3] = o.phase ?? -1;
    }
    const flip = M4.determinant() < 0; for (let i = 0; i < I.length; i += 3) { ix[q++] = base + I[i]; ix[q++] = base + I[i + (flip ? 2 : 1)]; ix[q++] = base + I[i + (flip ? 1 : 2)]; }
    if (o.uv) { u.set(o.uv, t2); t2 += o.uv.length; }
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (ph) g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1)); if (u) g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
}
