import { clamp, rng, smooth } from './util.js';
/**
 * Roller coasters as a list of numbers. Everything here is plain arithmetic: where the pieces go, how fast the cart is,
 * where the stars are and how much people would scream. The same list always gives the same ride, on every machine.
 * a: heading in radians, 0 looks along -z and left is positive. All lengths in metres.
 */
const PI = Math.PI, Q = PI / 4;
export const PIECES = [
  { id: 'flat', name: 'Straight', L: 8 }, { id: 'left', name: 'Left', L: 8, turn: Q }, { id: 'right', name: 'Right', L: 8, turn: -Q }, { id: 'up', name: 'Climb', L: 8, dy: 4 }, { id: 'down', name: 'Drop', L: 8, dy: -4 }, { id: 'dive', name: 'Big drop', L: 10, dy: -10 }, { id: 'hump', name: 'Hump', L: 12, lv: 1 },
  { id: 'loop', name: 'Loop', L: 40, lv: 1, v: 14 }, { id: 'roll', name: 'Corkscrew', L: 15, lv: 1, v: 11 }, { id: 'jump', name: 'Jump', L: 16, lv: 1, v: 12 }, { id: 'boost', name: 'Rocket', L: 8 }, { id: 'spinl', name: 'Spiral left', L: 25, turn: PI, dy: -5 }, { id: 'spinr', name: 'Spiral right', L: 25, turn: -PI, dy: -5 }, { id: 'tunnel', name: 'Tunnel', L: 12, lv: 1 },
];
export const MAX = 36, FEW = 6, NAME = 20, START = [0, 2, 0], AREA = [-92, -150, 92, 40], TOP = 42, D = 0.8, PAINTS = ['Candy', 'Comet', 'Ocean', 'Forest', 'Night'];
export const ID = Object.fromEntries(PIECES.map((p, i) => [p.id, i]));
const G2 = 20, DRAG = 0.0085, SLOW = 6.5, CHAIN = 7.5, LAUNCH = 10, FASTEST = 30, LOOP = 5, SIDE = 6.3, LEAD = 3;
const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, UP = [0, 1, 0];
const dirOf = (a) => [-Math.sin(a), 0, -Math.cos(a)], rightOf = (a) => [Math.cos(a), 0, -Math.sin(a)];

/** The middle of the rails as a chain of close points: [position, up, bank, piece, in the air]. */
function line(list) {
  const S = list.map((k) => { const p = PIECES[k]; return p.lv ? null : (p.dy || 0) / p.L; }), m = [0]; for (let i = 1; i < list.length; i++) { const a = S[i - 1], b = S[i]; m.push(a && b && a * b > 0 ? (2 * a * b) / (a + b) : 0); } m.push(0); /* neighbouring climbs run into one smooth hill */
  const out = []; let p = [...START], a = 0; const put = (q, up, bank, i, air = 0, st = 0) => out.push({ p: q, up, bank, i, air, st }); for (let z = 10; z > 0.2; z -= 0.4) put([0, START[1], z], UP, 0, -1); const ends = [];
  list.forEach((k, i) => {
    const o = PIECES[k], f = dirOf(a), r = rightOf(a), n = Math.max(8, Math.round(o.L / 0.4)), at = (x, y, s) => add(add(add(p, f, x), UP, y), r, s); ends.push({ p, a });
    if (o.id === 'loop') { for (let j = 0; j < 8; j++) put(at((LEAD * j) / 8, 0, 0), UP, 0, i); for (let j = 0; j <= 84; j++) { const u = j / 84, w = u * 2 * PI; put(at(LEAD + LOOP * Math.sin(w), LOOP * (1 - Math.cos(w)), SIDE * smooth(u)), add(add([0, 0, 0], f, -Math.sin(w)), UP, Math.cos(w)), 0, i, 0, 1); } for (let j = 1; j < 8; j++) put(at(LEAD + (LEAD * j) / 8, 0, SIDE), UP, 0, i); p = at(LEAD * 2, 0, SIDE); return; }
    if (o.id === 'roll') { for (let j = 0; j < n; j++) { const u = j / n, w = smooth(u) * 2 * PI, up = add(add([0, 0, 0], UP, Math.cos(w)), r, Math.sin(w)); put(add(at(o.L * u, 1.5, 0), up, -1.5), up, 0, i, 0, 1); } p = at(o.L, 0, 0); return; }
    if (o.id === 'jump') { const y = (u) => (u < 0.3 ? 1.5 * (u / 0.3) ** 2 : u > 0.7 ? 1.5 * ((1 - u) / 0.3) ** 2 : 1.5 + 10 * (u - 0.3) - 25 * (u - 0.3) ** 2); for (let j = 0; j < n; j++) put(at(o.L * (j / n), y(j / n), 0), UP, 0, i, j / n > 0.3 && j / n < 0.7 ? 1 : 0); p = at(o.L, 0, 0); return; }
    const h0 = m[i] * o.L, h1 = m[i + 1] * o.L, dy = o.dy || 0, y = (u) => (o.id === 'hump' ? 3.4 * Math.sin(PI * u) ** 2 : h0 * u * (1 - u) ** 2 + dy * u * u * (3 - 2 * u) - h1 * u * u * (1 - u)); const R = o.turn ? o.L / Math.abs(o.turn) : 0, s = Math.sign(o.turn || 0), c = o.turn ? add(p, r, -s * R) : null, on = (u) => { if (!o.turn) return at(o.L * u, y(u), 0); const q = add(c, rightOf(a + o.turn * u), s * R); q[1] = p[1] + y(u); return q; };
    for (let j = 0; j < n; j++) put(on(j / n), UP, o.turn ? s * (R < 9 ? 0.75 : 0.5) : 0, i); p = on(1); a += o.turn || 0;
  }); ends.push({ p, a }); return { out, p, a, ends };
}
/** Everything about a ride: frames every D metres, the speed and the time at each of them, and the end. `why` says what is wrong with the last piece. */
export function plan(list, { ride = true } = {}) {
  const { out, p, a, ends } = line(list), v = [], f = dirOf(a), T = { list, ends, end: { p, a } }; out.push({ p: [...p], up: UP, bank: 0, i: list.length - 1, air: 0 });
  const res = (pts, d0) => { const F = []; let s = 0, next = d0; for (let i = 0; i + 1 < pts.length; i++) { const A = pts[i], B = pts[i + 1], l = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1], B.p[2] - A.p[2]); while (next <= s + l && l > 0) { const k = (next - s) / l, mix = (x, y) => x.map((q, j) => q + (y[j] - q) * k); F.push({ p: mix(A.p, B.p), u: mix(A.up, B.up), bank: A.bank, i: A.i, air: A.air, st: A.st || 0 }); next += D; } s += l; } return F; };
  const F = res(out, 0), N = F.length; T.rails = N; T.board = Math.round(6 / D); /* the cart waits in the station */
  /* speed: height is speed, wheels rub a little, chains and tyres never let it stop */ let q = LAUNCH; for (let i = 0; i < N; i++) { const o = PIECES[list[F[i].i]]; if (i) { q = Math.sqrt(Math.max(0, q * q - G2 * (F[i].p[1] - F[i - 1].p[1]))) * (1 - DRAG * D * 0.5); if (o?.id === 'boost') q += 1.15 * D; } q = clamp(q, o?.id === 'up' ? CHAIN : SLOW, FASTEST); v[i] = q; } T.out = q;
  if (ride) { const go = clamp(q, 8, 15), drop = p[1] - 1.9, tt = drop > 0 ? Math.sqrt((2 * drop) / G2) : 0, fly = []; for (let j = 1; j <= 40; j++) { const t = (tt * j) / 40; fly.push({ p: add(add(p, f, go * t), UP, -0.5 * G2 * t * t), up: UP, bank: 0, i: list.length, air: 1 }); } const X = res([{ ...fly[0], p: F[N - 1].p }, ...fly], D); for (const e of X) { F.push(e); v.push(Math.hypot(go, Math.sqrt(Math.max(0, G2 * (p[1] - e.p[1]))))); } const c = fly[39].p; T.pad = [c[0] + f[0] * 1.5, 0, c[2] + f[2] * 1.5]; }
  const B = F.map((_, i) => { let s = 0, n = 0; for (let j = -5; j <= 5; j++) if (F[i + j]) { s += F[i + j].bank; n++; } return s / n; });
  T.F = F.map((e, i) => { const A = F[Math.max(0, i - 1)].p, C = F[Math.min(F.length - 1, i + 1)].p, t = unit([C[0] - A[0], C[1] - A[1], C[2] - A[2]]); let up = e.u; if (B[i]) up = add(up, unit(cross(t, UP)), -B[i]); const r = unit(cross(t, up)), n = unit(cross(r, t)); return { p: e.p, t, r, n, i: e.i, air: e.air, st: e.st }; });
  T.v = v; T.time = [0]; for (let i = 1; i < v.length; i++) T.time[i] = T.time[i - 1] + (2 * D) / (v[i] + v[i - 1]); T.N = F.length; T.L = T.N * D; return T;
}
/** Can this ride have piece k on the end of it? Returns '' or the reason why not. */
export function refuse(list, k, T = plan(list, { ride: false })) {
  if (list.length >= MAX) return 'That is all the track there is.'; const o = PIECES[k]; if (o.v && T.out < o.v) return o.id === 'loop' ? 'Too slow for a loop here. Try a big drop first, or a rocket.' : o.id === 'jump' ? 'Too slow to jump from here. It needs a drop or a rocket first.' : 'Too slow for a corkscrew here. It needs a drop or a rocket first.';
  const U = plan([...list, k], { ride: false }), n0 = U.F.findIndex((e) => e.i === list.length); let low = 99; for (let i = n0; i < U.rails; i++) { const [x, y, z] = U.F[i].p; low = Math.min(low, y); if (x < AREA[0] || x > AREA[2] || z < AREA[1] || z > AREA[3]) return 'That goes over the edge of the paper.'; if (y > TOP) return 'That is as high as the paper goes.'; }
  if (low < 1.35) return 'That would go through the floor.'; const own = Math.round(9 / D), wide = 4.9 * 4.9; for (let i = n0; i < U.rails; i += 2) { const p = U.F[i].p; for (let j = 0; j < i - own && j < n0; j += 2) { const q = U.F[j].p; if (Math.abs(p[1] - q[1]) < 3 && (p[0] - q[0]) ** 2 + (p[2] - q[2]) ** 2 < wide) return 'There is already some track there.'; } } return '';
}
/** Nothing but pieces that fit. Used for whatever comes out of a code or a save. */
export const fits = (list) => { const L = []; for (const k of list) { if (!Number.isInteger(k) || !PIECES[k] || refuse(L, k)) return null; L.push(k); } return L; };
/** How loudly people scream, out of 100, and what for. */
export function screams(list, T = plan(list, { ride: false })) {
  const n = (id) => list.filter((k) => PIECES[k].id === id).length, less = (c, a, k) => { let s = 0; for (let i = 0; i < c; i++) s += a * k ** i; return s; }; let top = 0, drop = 0, hi = START[1], y1 = START[1]; for (let i = 0; i < T.rails; i++) { const e = T.F[i]; if (e.st) continue; top = Math.max(top, T.v[i]); const y = e.p[1]; if (y > y1 + 0.02) hi = y; y1 = y; drop = Math.max(drop, hi - y); }
  const kinds = new Set(list).size, sum = Math.min(24, drop * 1.15) + clamp((top - 10) * 1.05, 0, 19) + less(n('loop'), 10, 0.6) + less(n('roll'), 7, 0.6) + less(n('jump'), 7, 0.55) + less(n('hump'), 4, 0.6) + less(n('spinl') + n('spinr'), 5, 0.55) + less(n('tunnel'), 2, 0.5) + Math.min(5, (n('left') + n('right')) * 0.7) + kinds * 0.9 + Math.min(5, list.length * 0.18); return { n: Math.round(clamp(sum, 0, 100)), drop: Math.round(drop), top, len: Math.round(T.rails * D) };
}
const hash = (list) => { let h = 2166136261; for (const k of list) h = Math.imul(h ^ (k + 1), 16777619); return h >>> 0; };
/** Stars and barriers, about three a second however fast the cart is. */
export function stars(T) {
  const r = rng(hash(T.list)), out = []; let lane = 1, k = 0; for (let t = T.time[T.board] + 1.3; t < T.time[T.rails - 1] - 0.25; t += 0.3, k++) { let i = 0; while (T.time[i] < t) i++; const f = T.F[i], id = PIECES[T.list[f.i]]?.id, wild = f.st || id === 'jump'; if (k % 6 === 0 && !wild) lane = clamp(lane + (r() < 0.5 ? -1 : 1), 0, 2); if (f.air) { out.push({ at: i, lane, hi: 0 }); continue; } if (k % 6 === 5 && !wild && k > 8) { const free = r.int(0, 2); for (let q = 0; q < 3; q++) if (q !== free && r() < 0.5) out.push({ at: i, lane: q, bar: 1 }); } else if (k % 6 && !(k % 6 === 5)) out.push({ at: i, lane, hi: !wild && ((k / 6) | 0) % 4 === 3 && k % 6 === 3 }); } return out;
}
/** Something to start from: a different good ride every time. */
export function surprise(rand = Math.random) {
  const want = ['up', 'up', 'up', 'up', 'dive', 'loop', 'left', 'hump', 'right', 'boost', 'jump', 'roll', 'spinl', 'spinr', 'tunnel', 'up', 'up', 'dive', 'left', 'left', 'right', 'down', 'hump', 'flat'], L = [], size = 13 + Math.floor(rand() * 9), h = 3 + Math.floor(rand() * 3); for (let i = 0; i < h; i++) L.push(ID.up); L.push(ID.dive); for (let t = 0; L.length < size && t < 160; t++) { const k = ID[want[Math.floor(rand() * want.length)]]; if (k === L[L.length - 1] && PIECES[k].id !== 'up') continue; if (!refuse(L, k)) L.push(k); } return L;
}
