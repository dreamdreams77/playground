/** Signed-distance sculpting: blends simple shapes smoothly, then meshes them with surface nets. */
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const ell = (c, r, o = {}) => ({ t: 'e', c, r: typeof r === 'number' ? [r, r, r] : r, ...o });
const cap = (a, b, ra, rb = ra, o = {}) => ({ t: 'c', a, b, ra, rb, ...o });
const box = (c, h, rd = 0.03, o = {}) => ({ t: 'b', c, h, rd, ...o });
const tor = (c, R, r, o = {}) => ({ t: 't', c, R, r, ...o });
export const S = { ell, cap, box, tor };

function rot(p, x, y, z) { // inverse-rotate a point into a primitive's frame (rx then rz)
  if (p.rx) { const c = Math.cos(-p.rx), s = Math.sin(-p.rx), ny = y * c - z * s; z = y * s + z * c; y = ny; }
  if (p.rz) { const c = Math.cos(-p.rz), s = Math.sin(-p.rz), nx = x * c - y * s; y = x * s + y * c; x = nx; }
  return [x, y, z];
}
function dist(p, X, Y, Z) {
  if (p.t === 'c') {
    const bx = p.b[0] - p.a[0], by = p.b[1] - p.a[1], bz = p.b[2] - p.a[2], ax = X - p.a[0], ay = Y - p.a[1], az = Z - p.a[2];
    let h = (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz); h = h < 0 ? 0 : h > 1 ? 1 : h;
    return Math.hypot(ax - bx * h, ay - by * h, az - bz * h) - (p.ra + (p.rb - p.ra) * h);
  }
  let x = X - p.c[0], y = Y - p.c[1], z = Z - p.c[2]; if (p.rx || p.rz) [x, y, z] = rot(p, x, y, z);
  if (p.t === 'e') { const [a, b, c] = p.r, k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; }
  if (p.t === 'b') { const qx = Math.abs(x) - p.h[0] + p.rd, qy = Math.abs(y) - p.h[1] + p.rd, qz = Math.abs(z) - p.h[2] + p.rd; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - p.rd; }
  const q = Math.hypot(x, z) - p.R; return Math.hypot(q, y) - p.r;
}
export function field(prims) {
  return (x, y, z) => { let d = 1e3; for (const p of prims) { const e = dist(p, x, y, z); if (p.sub) d = -smin(-d, e, p.k || 0.01); else if (p.int) d = Math.max(d, e); else d = smin(d, e, p.k ?? 0.03); } return d; };
}
function bounds(prims, pad) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const add = (x, y, z, r) => { [x, y, z].forEach((v, i) => { lo[i] = Math.min(lo[i], v - r[i]); hi[i] = Math.max(hi[i], v + r[i]); }); };
  for (const p of prims) { if (p.sub || p.int) continue; if (p.t === 'c') { add(...p.a, [p.ra, p.ra, p.ra]); add(...p.b, [p.rb, p.rb, p.rb]); } else { let r = p.t === 'e' ? p.r : p.t === 'b' ? p.h : [p.R + p.r, p.r, p.R + p.r]; if (p.rx || p.rz) { const m = Math.max(...r); r = [m, m, m]; } add(...p.c, r); } }
  return [lo.map((v) => v - pad), hi.map((v) => v + pad)];
}
/** Naive surface nets with gradient normals. */
export function sculpt(prims, cell = 0.03) {
  const f = field(prims), [lo, hi] = bounds(prims, cell * 1.6), n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), [nx, ny, nz] = n;
  const g = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[at(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const id = new Int32Array(g.length).fill(-1), P = [], N = [], I = []; const E = [0, 1, 0, 2, 0, 4, 1, 3, 1, 5, 2, 3, 2, 6, 3, 7, 4, 5, 4, 6, 5, 7, 6, 7]; const v = new Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = g[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, c = 0;
    for (let e = 0; e < 24; e += 2) { const a = E[e], b = E[e + 1], va = v[a], vb = v[b]; if (va < 0 === vb < 0) continue; const t = va / (va - vb); x += (a & 1) + t * ((b & 1) - (a & 1)); y += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); c++; }
    let X = lo[0] + (i + x / c) * cell, Y = lo[1] + (j + y / c) * cell, Z = lo[2] + (k + z / c) * cell; const h = cell * 0.35;
    let gx, gy, gz, l; const grad = () => { gx = f(X + h, Y, Z) - f(X - h, Y, Z); gy = f(X, Y + h, Z) - f(X, Y - h, Z); gz = f(X, Y, Z + h) - f(X, Y, Z - h); l = Math.hypot(gx, gy, gz) || 1; };
    grad(); const d = f(X, Y, Z); if (Math.abs(d) < cell) { X -= gx / l * d; Y -= gy / l * d; Z -= gz / l * d; grad(); } // snap onto the surface
    id[at(i, j, k)] = P.length / 3; P.push(X, Y, Z); N.push(gx / l, gy / l, gz / l);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = g[at(i, j, k)] < 0;
    if (s !== g[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (s !== g[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
    if (s !== g[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
  }
  return { P, N, I, f };
}
