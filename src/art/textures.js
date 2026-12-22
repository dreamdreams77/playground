import * as THREE from 'three';
import { clamp, rng } from '../core/util.js';
const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let paving;
/** Tileable flagstones: jittered Voronoi cells give albedo (rgb), normals and wet/dry roughness. */
export function makePaving(N = 512, G = 9) {
  if (paving) return paving; const r = rng(77), pts = []; for (let i = 0; i < G * G; i++) pts.push([(i % G) + 0.5 + r.range(-0.33, 0.33), Math.floor(i / G) + 0.5 + r.range(-0.33, 0.33), r.range(0.72, 1.1), r()]);
  const H = new Float32Array(N * N), ID = new Uint16Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * G, v = y / N * G, ci = Math.floor(u), cj = Math.floor(v); let a = 9, b = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((cj + j + G) % G) * G + ((ci + i + G) % G), p = pts[k], dx = p[0] + (ci + i - ((ci + i + G) % G)) - u, dy = p[1] + (cj + j - ((cj + j + G) % G)) - v, d = Math.max(Math.abs(dx) * 0.6 + Math.abs(dy) * 0.6, Math.hypot(dx, dy)); if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d; }
    H[y * N + x] = clamp((b - a - 0.03) * 8); ID[y * N + x] = id;
  }
  const mk = () => { const c = canvas(N), g = c.getContext('2d'); return [c, g, g.createImageData(N, N)]; }; const [ca, ga, A] = mk(), [cn, gn, Nn] = mk(), [cr, gr, Rr] = mk(); const h = (x, y) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, q = i * 4, p = pts[ID[i]], n = r.range(0.93, 1.05), e = H[i]; const l = (0.45 + 0.55 * Math.sqrt(e)) * p[2] * n * 205;
    A.data[q] = l; A.data[q + 1] = l * 0.985; A.data[q + 2] = l * 1.03; A.data[q + 3] = 255;
    const tx = (p[3] - 0.5) * 0.12, dx = (h(x + 1, y) - h(x - 1, y)) * 0.9 + tx, dy = (h(x, y + 1) - h(x, y - 1)) * 0.9 + (p[2] - 0.9) * 0.25; const L = Math.hypot(dx, dy, 1);
    Nn.data[q] = (-dx / L * 0.5 + 0.5) * 255; Nn.data[q + 1] = (dy / L * 0.5 + 0.5) * 255; Nn.data[q + 2] = (1 / L * 0.5 + 0.5) * 255; Nn.data[q + 3] = 255;
    Rr.data[q] = 255; Rr.data[q + 1] = e > 0.4 ? 48 + p[3] * 95 : 215; Rr.data[q + 2] = 0; Rr.data[q + 3] = 255;
  }
  ga.putImageData(A, 0, 0); gn.putImageData(Nn, 0, 0); gr.putImageData(Rr, 0, 0); return (paving = { map: tex(ca, true), normalMap: tex(cn), roughnessMap: tex(cr) });
}
/** Accumulates baked lamps into a top-down light map. */
export function bakeLights(lights, [x0, z0, x1, z1], N = 1024) {
  const c = canvas(N), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter'; const sx = N / (x1 - x0), sz = N / (z1 - z0);
  for (const l of lights) { const x = (l.x - x0) * sx, z = (l.z - z0) * sz, r = l.r * sx; const col = (k) => `rgba(${Math.round(l.c.r * 255)},${Math.round(l.c.g * 255)},${Math.round(l.c.b * 255)},${clamp(k * l.i)})`; const gr = g.createRadialGradient(x, z, 0, x, z, r); gr.addColorStop(0, col(0.6)); gr.addColorStop(0.22, col(0.36)); gr.addColorStop(0.5, col(0.13)); gr.addColorStop(0.78, col(0.03)); gr.addColorStop(1, col(0)); g.fillStyle = gr; g.fillRect(x - r, z - r, r * 2, r * 2); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
let dot; export function glowDot() { if (dot) return dot; const c = canvas(64), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (dot = tex(c)); }
