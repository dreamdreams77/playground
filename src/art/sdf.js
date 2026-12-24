/** Signed-distance sculpting: blends simple shapes smoothly, then meshes them with surface nets. */
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const ell = (c, r, o = {}) => ({ t: 'e', c, r: typeof r === 'number' ? [r, r, r] : r, ...o });
const cap = (a, b, ra, rb = ra, o = {}) => ({ t: 'c', a, b, ra, rb, ...o });
const box = (c, h, rd = 0.03, o = {}) => ({ t: 'b', c, h, rd, ...o });
const tor = (c, R, r, o = {}) => ({ t: 't', c, R, r, ...o });
export const S = { ell, cap, box, tor };

/** One shape as a function of a point. Everything that does not depend on the point is worked out once. */
function shape(p) {
  if (p.t === 'c') {
    const [ax, ay, az] = p.a, bx = p.b[0] - ax, by = p.b[1] - ay, bz = p.b[2] - az, l = bx * bx + by * by + bz * bz, ra = p.ra, dr = p.rb - p.ra;
    return (X, Y, Z) => { const x = X - ax, y = Y - ay, z = Z - az; let h = (x * bx + y * by + z * bz) / l; h = h < 0 ? 0 : h > 1 ? 1 : h; const u = x - bx * h, v = y - by * h, w = z - bz * h; return Math.sqrt(u * u + v * v + w * w) - (ra + dr * h); };
  }
  const [cx, cy, cz] = p.c, cX = Math.cos(-(p.rx || 0)), sX = Math.sin(-(p.rx || 0)), cZ = Math.cos(-(p.rz || 0)), sZ = Math.sin(-(p.rz || 0)), turned = !!(p.rx || p.rz); let core;
  if (p.t === 'e') { const [a, b, c] = p.r, m = Math.min(a, b, c), a2 = a * a, b2 = b * b, c2 = c * c; core = (x, y, z) => { let u = x / a, v = y / b, w = z / c; const k0 = Math.sqrt(u * u + v * v + w * w); u = x / a2; v = y / b2; w = z / c2; const k1 = Math.sqrt(u * u + v * v + w * w); return k1 < 1e-6 ? -m : (k0 * (k0 - 1)) / k1; }; }
  else if (p.t === 'b') { const [a, b, c] = p.h, r = p.rd; core = (x, y, z) => { const u = Math.abs(x) - a + r, v = Math.abs(y) - b + r, w = Math.abs(z) - c + r, U = u > 0 ? u : 0, V = v > 0 ? v : 0, W = w > 0 ? w : 0; return Math.sqrt(U * U + V * V + W * W) + Math.min(Math.max(u, v, w), 0) - r; }; }
  else { const { R, r } = p; core = (x, y, z) => { const q = Math.sqrt(x * x + z * z) - R; return Math.sqrt(q * q + y * y) - r; }; }
  if (!turned) return (X, Y, Z) => core(X - cx, Y - cy, Z - cz);
  return (X, Y, Z) => { let x = X - cx, y = Y - cy, z = Z - cz; const Y1 = y * cX - z * sX; z = y * sX + z * cX; y = Y1; const X1 = x * cZ - y * sZ; y = x * sZ + y * cZ; return core(X1, y, z); }; /* rx, then rz */
}
export function field(prims) {
  const fn = prims.map(shape), how = prims.map((p) => (p.sub ? 2 : p.int ? 1 : 0)), ks = prims.map((p) => (p.sub ? p.k || 0.01 : p.k ?? 0.03)), n = fn.length;
  return (x, y, z) => { let d = 1e3; for (let i = 0; i < n; i++) { const e = fn[i](x, y, z), w = how[i]; if (w === 2) d = -smin(-d, e, ks[i]); else if (w === 1) d = Math.max(d, e); else d = smin(d, e, ks[i]); } return d; };
}
function bounds(prims, pad) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const add = (x, y, z, r) => { [x, y, z].forEach((v, i) => { lo[i] = Math.min(lo[i], v - r[i]); hi[i] = Math.max(hi[i], v + r[i]); }); };
  for (const p of prims) { if (p.sub || p.int) continue; if (p.t === 'c') { add(...p.a, [p.ra, p.ra, p.ra]); add(...p.b, [p.rb, p.rb, p.rb]); } else { let r = p.t === 'e' ? p.r : p.t === 'b' ? p.h : [p.R + p.r, p.r, p.R + p.r]; if (p.rx || p.rz) { const m = Math.max(...r); r = [m, m, m]; } add(...p.c, r); } }
  return [lo.map((v) => v - pad), hi.map((v) => v + pad)];
}
/** Naive surface nets with gradient normals. */
export function sculpt(prims, cell) { const s = sculpting(prims, cell); for (;;) { const r = s.next(); if (r.done) return r.value; } }
/** The same with pauses in it, so that it can be spread over many pictures. */
export function* sculpting(prims, cell = 0.03) {
  const f = field(prims), [lo, hi] = bounds(prims, cell * 1.6), n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), [nx, ny, nz] = n;
  const g = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  /* Only the skin matters. Blocks that are clearly all air or all inside are filled in one go; the wide margin is there because an ellipsoid's distance is only a good guess. */
  const W = 4, far = cell * 8.5; for (let K = 0; K < nz; K += W, yield) for (let J = 0; J < ny; J += W) for (let Q = 0; Q < nx; Q += W) {
    const k1 = Math.min(nz, K + W), j1 = Math.min(ny, J + W), i1 = Math.min(nx, Q + W), d = f(lo[0] + (Q + 1.5) * cell, lo[1] + (J + 1.5) * cell, lo[2] + (K + 1.5) * cell);
    if (Math.abs(d) > far) { for (let k = K; k < k1; k++) for (let j = J; j < j1; j++) for (let i = Q; i < i1; i++) g[at(i, j, k)] = d; } else for (let k = K; k < k1; k++) for (let j = J; j < j1; j++) for (let i = Q; i < i1; i++) g[at(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  }
  const id = new Int32Array(g.length).fill(-1), P = [], N = [], I = []; const E = [0, 1, 0, 2, 0, 4, 1, 3, 1, 5, 2, 3, 2, 6, 3, 7, 4, 5, 4, 6, 5, 7, 6, 7]; const v = new Array(8);
  for (let k = 0; k < nz - 1; k++) { if (k % 6 === 5) yield; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = g[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, c = 0;
    for (let e = 0; e < 24; e += 2) { const a = E[e], b = E[e + 1], va = v[a], vb = v[b]; if (va < 0 === vb < 0) continue; const t = va / (va - vb); x += (a & 1) + t * ((b & 1) - (a & 1)); y += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); c++; }
    let X = lo[0] + (i + x / c) * cell, Y = lo[1] + (j + y / c) * cell, Z = lo[2] + (k + z / c) * cell; const h = cell * 0.35;
    let gx, gy, gz, l; const grad = () => { gx = f(X + h, Y, Z) - f(X - h, Y, Z); gy = f(X, Y + h, Z) - f(X, Y - h, Z); gz = f(X, Y, Z + h) - f(X, Y, Z - h); l = Math.hypot(gx, gy, gz) || 1; };
    grad(); const d = f(X, Y, Z); if (Math.abs(d) < cell) { X -= gx / l * d; Y -= gy / l * d; Z -= gz / l * d; grad(); } // snap onto the surface
    id[at(i, j, k)] = P.length / 3; P.push(X, Y, Z); N.push(gx / l, gy / l, gz / l);
  } }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = g[at(i, j, k)] < 0;
    if (s !== g[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (s !== g[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
    if (s !== g[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
  }
  return { P, N, I, f };
}
