import { TAU } from '../core/util.js';

/** The five rockets, drawn as [sideways, up] speeds: a ball, a star, a heart, a ring in a ring, and a face with a cap on. */
const line = (P, n) => { const L = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n; L.push([P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]); } return L; }, arc = (x, y, r, a, b, n) => Array.from({ length: n }, (_, i) => { const t = a + ((b - a) * i) / (n - 1); return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
export const MOVES = [
  () => Array.from({ length: 90 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + 1) / 90); return [Math.cos(a) * r, Math.sin(a) * r]; }),
  () => line(Array.from({ length: 11 }, (_, i) => { const a = Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 0.45 : 1.05; return [Math.cos(a) * r, Math.sin(a) * r]; }), 9),
  () => Array.from({ length: 84 }, (_, i) => { const t = (i / 84) * TAU; return [Math.sin(t) ** 3 * 0.95, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; }),
  () => [...arc(0, 0, 1, 0, TAU, 56), ...arc(0, 0, 0.5, 0, TAU, 30)],
  () => [...arc(0, -0.05, 0.9, Math.PI * 0.85, Math.PI * 2.15, 44), ...arc(-0.32, 0.05, 0.09, 0, TAU, 8), ...arc(0.32, 0.05, 0.09, 0, TAU, 8), ...arc(0, -0.2, 0.42, Math.PI * 1.15, Math.PI * 1.85, 18), ...arc(0, 0.38, 0.82, 0.1, Math.PI - 0.1, 30), ...line([[-0.95, 0.4], [1.25, 0.4]], 26)],
];
