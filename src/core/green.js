/** A golf hole somebody built themselves: seven squares by twelve, one thing on each, water wherever there is nothing. No graphics in here. */
import { C, Course } from './putt.js';
export const W = 7, H = 12, NAME = 18, PLOT9 = 9;
/** What a square can hold. turns: how many ways round it goes. The order is what the codes are made of. */
export const BITS = [
  { id: 'water', name: 'Water' }, { id: 'grass', name: 'Grass' }, { id: 'hedge', name: 'Wall' }, { id: 'corner', name: 'Corner', turns: 4 }, { id: 'hill', name: 'Hill' }, { id: 'ramp', name: 'Ramp', turns: 4 },
  { id: 'mill', name: 'Windmill', turns: 2, most: 6 }, { id: 'tunnel', name: 'Tunnel', turns: 4, most: 6 }, { id: 'drum', name: 'Bouncer', most: 12 }, { id: 'arrow', name: 'Arrows', turns: 4 }, { id: 'sand', name: 'Sand' }, { id: 'ghost', name: 'Ghost', turns: 2, most: 6 },
];
export const [WATER, GRASS, HEDGE, CORNER, HILL, RAMP, MILL, TUNNEL, DRUM, ARROW, SAND, GHOST] = BITS.map((_, i) => i);
export const LOOKS = ['Meadow', 'Clouds', 'Midnight', 'Sweets', 'Sunset'];
/** Which way a piece looks: away from the tee, right, back, left. */
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const E = C / 2, UP = 0.5, HILLH = 0.36, HILLR = 1.0, CUTS = ['q', 'w', 'x', 'z'], { round, hypot, abs, sin, cos, min, max, PI } = Math, HP = PI / 2;
export const type = (v) => v & 15, turn = (v) => (v >> 4) & 3, pair = (v) => (v >> 6) & 3, make = (t, r = 0, p = 0) => t | (r << 4) | (p << 6);
const flat = (v) => type(v) === GRASS || type(v) === SAND;
export const blank = () => { const g = new Array(W * H).fill(0); for (let j = 1; j < 11; j++) for (let i = 2; i < 5; i++) g[j * W + i] = GRASS; return { g, t: 9 * W + 3, o: 2 * W + 3, p: 0, n: '', by: '', s: 0 }; };
/** Whatever came out of a save or a message, made into something that can be played; null when it cannot. */
export function mend(q) {
  if (!q || !Array.isArray(q.g) || q.g.length !== W * H) return null; const most = BITS.map(() => 0), pairs = [0, 0, 0, 0], g = q.g.map((v) => { if (!Number.isInteger(v) || v < 0) return 0; const t = type(v), b = BITS[t]; if (!b) return 0; if (b.most && ++most[t] > b.most) return GRASS; let p = 0; if (t === TUNNEL) { p = pair(v) % 3; if (++pairs[p] > 2) { p = [0, 1, 2].find((k) => pairs[k] < 2) ?? 0; pairs[p]++; } } return make(t, b.turns ? turn(v) % b.turns : 0, p); });
  const ok = (k) => Number.isInteger(k) && k >= 0 && k < W * H; if (!ok(q.t) || !ok(q.o) || q.t === q.o) return null; for (const k of [q.t, q.o]) if (!flat(g[k])) g[k] = GRASS; return { g, t: q.t, o: q.o };
}
/** Puts something on a square. Returns what is wrong with that, or nothing. */
export function put(q, k, t, r = 0) {
  if (k < 0 || k >= W * H) return ' '; if ((k === q.t || k === q.o) && !(t === GRASS || t === SAND)) return k === q.t ? 'The tee is there. Move it first.' : 'The hole is there. Move it first.'; const b = BITS[t], was = type(q.g[k]); if (b.most && was !== t && q.g.filter((v) => type(v) === t).length >= b.most) return 'That is as many of those as there are.';
  let p = 0; if (t === TUNNEL) { if (was === TUNNEL) p = pair(q.g[k]); else { const n = [0, 0, 0]; for (const v of q.g) if (type(v) === TUNNEL) n[pair(v)]++; p = [0, 1, 2].find((i) => n[i] === 1) ?? [0, 1, 2].find((i) => !n[i]) ?? 0; } } q.g[k] = make(t, b.turns ? r % b.turns : 0, p); return '';
}
export const move = (q, what, k) => { const o = what === 't' ? 'o' : 't'; if (q[o] === k) return what === 't' ? 'The hole is there. Move it first.' : 'The tee is there. Move it first.'; if (!flat(q.g[k])) q.g[k] = GRASS; q[what] = k; return ''; };

/** The same thing with a ball on it. Everything is measured from the tee, like the other nine. */
export class Green extends Course {
  constructor(q) {
    super(PLOT9, { bare: 1 }); const g = (this.g = q.g), ti = q.t % W, tj = Math.floor(q.t / W); Object.assign(this, { n: PLOT9, id: 'own', name: q.n || 'Untitled', water: true, posts: [], moving: [], blocks: [], tracks: [], warps: [], guides: [], walls: [], cells: new Map(), ti, tj, lip: 0.12, cup: [((q.o % W) - ti) * C, (Math.floor(q.o / W) - tj) * C], bits: [], hills: [] });
    const T = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? 0 : g[j * W + i]), cut = (v) => (type(v) === CORNER ? turn(v) : -1), OUT = [[3, 0], [0, 1], [1, 2], [2, 3]]; /* sides a corner has lost */
    const has = (v, d) => type(v) && !(cut(v) >= 0 && OUT[cut(v)].includes(d)), ends = [[], [], [], []];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const v = T(i, j), t = type(v), r = turn(v), x = (i - ti) * C, z = (j - tj) * C, [dx, dz] = DIR[r]; if (!t) continue; this.cells.set(`${i - ti},${j - tj}`, t === CORNER ? CUTS[r] : '.'); this.bits.push({ t, r, p: pair(v), x, z, i, j });
      if (t === CORNER) { const s = r === 0 || r === 2 ? 1 : -1; this.walls.push([x + E * -1, z + E * s, x + E, z - E * s]); }
      for (let d = 0; d < 4; d++) { if (!has(v, d)) continue; const [a, b] = DIR[d], w = T(i + a, j + b); if (type(w)) { if (has(w, (d + 2) % 4) || type(w) === CORNER) continue; } if (t === RAMP && d === r) continue; if (!type(w) && this.lands(T, i, j, d)) continue; this.walls.push(a ? [x + a * E, z - E, x + a * E, z + E] : [x - E, z + b * E, x + E, z + b * E]); }
      if (t === HEDGE) this.blocks.push({ x, z, hx: E - 0.04, hz: E - 0.04, h: 0.62 });
      if (t === HILL) this.hills.push([x, z]);
      if (t === MILL) { const px = dz, pz = dx; for (const s of [-1, 1]) this.blocks.push({ x: x + px * s * 0.53, z: z + pz * s * 0.53, hx: r ? 0.46 : 0.17, hz: r ? 0.17 : 0.46, h: 3 }); for (const f of [-1, 1]) for (let k = 0; k < 3; k++) this.moving.push({ hx: 0.15, hz: 0.06, h: 0.6, kind: 'blade', pose: (m) => { const a = this.spin(m, x, z) + (k * PI * 2) / 3; if (-cos(a) < 0.9) return null; const u = sin(a) * 1.5; return r ? [x + f * 0.58, z + u, HP] : [x + u, z + f * 0.58, 0]; } }); }
      if (t === DRUM) this.posts.push({ x, z, r: 0.33, k: 1, kick: 4.2, drum: 1 });
      if (t === GHOST) { const ph = i * 1.7 + j * 0.9; this.moving.push({ r: 0.34, kind: 'ghost', b: this.bits.length - 1, pose: (m) => { const u = sin(m * 1.1 + ph) * 1.35, f = cos(m * 1.1 + ph) > 0 ? HP : -HP; return r ? [x, z + u, f - HP] : [x + u, z, f]; } }); }
      if (t === TUNNEL) { ends[pair(v)].push({ x, z, d: [dx, dz] }); this.blocks.push({ x: x - dx * 0.27, z: z - dz * 0.27, hx: dx ? 0.36 : 0.6, hz: dz ? 0.36 : 0.6, h: 1.2 }); }
    }
    /* what goes in at one end comes out at the other */ this.loose = []; for (const [k, L] of ends.entries()) { if (L.length === 1) this.loose.push(k); if (L.length !== 2) continue; for (const [a, b] of [L, [L[1], L[0]]]) { const n = 26, p = [], s = [0], far = max(1, hypot(a.x - b.x, a.z - b.z)), A = [a.x + a.d[0] * 0.24, a.z + a.d[1] * 0.24], B = [b.x + b.d[0] * 0.24, b.z + b.d[1] * 0.24]; for (let i = 0; i <= n; i++) { const u = i / n, e = u * u * (3 - 2 * u); p.push([A[0] + (B[0] - A[0]) * e, -min(1.2, far) * sin(u * PI), A[1] + (B[1] - A[1]) * e]); if (i) s.push(s[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2])); } this.tracks.push({ x: A[0], z: A[1], hw: 0.4, f: [-a.d[0], -a.d[1]], o: b.d, hide: 1, least: 3, most: 6.5, kind: 'tunnel', p, s, L: s[n], pair: k }); } }
    this.think(); this.par = min(6, max(2, round(1.4 + (this.far(0, 0) === 99 ? 12 : this.far(0, 0)) / 6.5 + this.bits.filter((b) => b.t === MILL || b.t === GHOST).length * 0.3)));
  }
  spin(m, x, z) { return m * 0.95 + (x * 0.7 + z * 0.31); }
  /** Is there a ramp out there that could land somebody on this side of a square? */
  lands(T, i, j, d) { const [a, b] = DIR[d]; for (let n = 1; n <= 4; n++) { const w = T(i + a * n, j + b * n); if (type(w)) return type(w) === RAMP && turn(w) === (d + 2) % 4; } return false; }
  at(x, z) { const i = round(x / C) + this.ti, j = round(z / C) + this.tj; return i < 0 || j < 0 || i >= W || j >= H ? 0 : this.g[j * W + i]; }
  /** The height of one square, even a little past its edges. */
  hin(i, j, x, z) { const v = this.g[(j + this.tj) * W + i + this.ti] || 0; let y = 0; if (type(v) === RAMP) { const [a, b] = DIR[turn(v)], u = min(1, max(0, ((x - i * C) * a + (z - j * C) * b) / C + 0.5)); y = UP * u ** 1.3; } for (const [hx, hz] of this.hills) { const d = hypot(x - hx, z - hz); if (d < HILLR) y += HILLH * (0.5 + 0.5 * cos((d / HILLR) * PI)); } return y; }
  /** 0 flat, 1 rolling, 2 a ramp, whose sides one can see. */
  bumpy(i, j) { const v = this.g[(j + this.tj) * W + i + this.ti] || 0; return type(v) === RAMP ? 2 : this.hills.some(([x, z]) => Math.max(abs(x / C - i), abs(z / C - j)) < 1.2) ? 1 : 0; }
  cell(x, z) { let i = round(x / C), j = round(z / C); if (this.at(x, z)) return [i, j]; const u = x - i * C, w = z - j * C; const n = abs(u) > abs(w) ? [[i + Math.sign(u), j], [i, j + Math.sign(w)]] : [[i, j + Math.sign(w)], [i + Math.sign(u), j]]; for (const [a, b] of n) if (this.at(a * C, b * C)) return [a, b]; return [i, j]; }
  h(x, z) { const [i, j] = this.cell(x, z); return this.hin(i, j, x, z); }
  grad(x, z) { const e = 0.02, [i, j] = this.cell(x, z), v = this.g[(j + this.tj) * W + i + this.ti] || 0; let gx = 0, gz = 0; if (type(v) === RAMP) { const [a, b] = DIR[turn(v)], u = min(1, max(0.02, ((x - i * C) * a + (z - j * C) * b) / C + 0.5)), s = (UP * 1.3 * u ** 0.3) / C; gx = a * s; gz = b * s; } for (const [hx, hz] of this.hills) { const d = hypot(x - hx, z - hz); if (d < HILLR && d > e) { const s = (-HILLH * 0.5 * PI * sin((d / HILLR) * PI)) / HILLR / d; gx += s * (x - hx); gz += s * (z - hz); } } return [gx, gz]; }
  rough(x, z) { return type(this.at(x, z)) === SAND ? 4.5 : 1; }
  push(b, dt) { const v = this.at(b.x, b.z); if (type(v) !== ARROW) return; const [a, c] = DIR[turn(v)], s = b.vx * a + b.vz * c; if (s < 7.5) { b.vx += a * 11 * dt; b.vz += c * 11 * dt; b.rest = 0; } if (!b.zip) { b.zip = 1; b.ev.push(['zip', 0]); } }
  /** The shortest way round from everywhere, worked out from the cup backwards. */
  think() {
    const N = W * H, D = (this.D = new Array(N).fill(1e9)), nx = (this.nx = new Array(N).fill(-1)), g = this.g, from = Array.from({ length: N }, () => []), ok = (k) => type(g[k]) && type(g[k]) !== HEDGE && type(g[k]) !== TUNNEL, cost = (k) => (type(g[k]) === DRUM ? 2 : type(g[k]) === SAND ? 1.8 : type(g[k]) === MILL || type(g[k]) === GHOST ? 1.6 : 1), can = (k, m, d) => { /* may it roll from k to m, going d? */ const a = g[k], b = g[m], q = (d + 2) % 4; if (!ok(k) || !ok(m)) return false; if ((type(a) === MILL && turn(a) !== d % 2) || (type(b) === MILL && turn(b) !== d % 2)) return false; if (type(a) === CORNER && [[3, 0], [0, 1], [1, 2], [2, 3]][turn(a)].includes(d)) return false; if (type(b) === CORNER && [[3, 0], [0, 1], [1, 2], [2, 3]][turn(b)].includes(q)) return false; if (type(b) === RAMP && turn(b) !== d) return false; if (type(a) === ARROW && turn(a) === q) return false; if (type(b) === ARROW && turn(b) === q) return false; return true; }, link = (a, b, c, via) => from[b].push([a, c, via]);
    const ends = {}; for (let k = 0; k < N; k++) if (type(g[k]) === TUNNEL) (ends[pair(g[k])] ||= []).push(k); const front = (k) => { const [a, b] = DIR[turn(g[k])], i = (k % W) + a, j = Math.floor(k / W) + b; return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
    for (let k = 0; k < N; k++) { const i = k % W, j = Math.floor(k / W); for (let d = 0; d < 4; d++) { const [a, b] = DIR[d], x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < W && z < H) { const m = z * W + x; if (can(k, m, d)) link(k, m, cost(m)); } if (type(g[k]) === RAMP && turn(g[k]) === d) for (let n = 2; n <= 4; n++) { const X = i + a * n, Z = j + b * n; if (X < 0 || Z < 0 || X >= W || Z >= H) break; const m = Z * W + X; if (ok(m)) { link(k, m, n + 1.5, m); break; } } } }
    for (const L of Object.values(ends)) if (L.length === 2) for (const [a, b] of [L, [L[1], L[0]]]) { const s = front(a), e = front(b); if (s >= 0 && e >= 0 && ok(s) && ok(e)) link(s, e, 1.5, a); }
    this.via = {}; const cup = round(this.cup[1] / C + this.tj) * W + round(this.cup[0] / C + this.ti), done = new Set(); D[cup] = 0; for (;;) { let k = -1; for (let i = 0; i < N; i++) if (!done.has(i) && D[i] < 1e9 && (k < 0 || D[i] < D[k])) k = i; if (k < 0) break; done.add(k); for (const [a, c, via] of from[k]) if (D[k] + c < D[a]) { D[a] = D[k] + c; nx[a] = k; this.via[a] = via; } }
  }
  idx(x, z) { const i = round(x / C) + this.ti, j = round(z / C) + this.tj; return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; }
  mid(k) { return [((k % W) - this.ti) * C, (Math.floor(k / W) - this.tj) * C]; }
  /** Squares still to go; 99 when there is no way at all. */
  far(x, z) { const d = this.D[this.idx(x, z)]; return d === undefined || d >= 1e9 ? 99 : d; }
  left(x, z) { const k = this.idx(x, z), n = this.nx[k], d = this.far(x, z); if (d === 99) return 200; if (!d) return hypot(x - this.cup[0], z - this.cup[1]); const [a, b] = n >= 0 ? this.mid(this.via[k] ?? n) : this.cup, [e, f] = this.mid(k); return d * C + (hypot(x - a, z - b) - hypot(e - a, f - b)); }
  clear(x, z, a, b) { const l = hypot(a - x, b - z), n = Math.ceil(l / 0.2), px = -(b - z) / l, pz = (a - x) / l, dx = abs(a - x), dz = abs(b - z); for (let i = 0; i <= n; i++) for (const s of [-0.26, 0, 0.26]) { const X = x + ((a - x) * i) / n + px * s, Z = z + ((b - z) * i) / n + pz * s, v = this.at(X, Z), t = type(v); if (!t || t === HEDGE || t === DRUM || !this.floor(X, Z)) return false; if (t === TUNNEL) return false; if (t === MILL && (turn(v) ? dz > 0.3 : dx > 0.3)) return false; if (t === RAMP) { const [e, f] = DIR[turn(v)]; if (((a - x) * e + (b - z) * f) / l < 0.8) return false; } } return true; }
  /** Where to look from here: as far along the way as one can see. */
  ahead(x, z) { let k = this.idx(x, z), best = null; if (this.far(x, z) === 99) return this.cup; for (let n = 0; n < 40 && this.nx[k] >= 0; n++) { const m = this.nx[k], via = this.via[k]; if (via !== undefined) { const p = this.mid(via), q = this.mid(k); if (!best || this.clear(x, z, ...q)) return type(this.g[via]) === TUNNEL || !best || this.clear(x, z, ...q) ? p : best; return best; } const p = this.mid(m); if (this.clear(x, z, ...p)) best = p; else if (best) return best; else best = p; k = m; } return best || this.cup; }
}
/* A few to begin with, drawn as text. Digits are tunnels: which way they look and which pair they belong to follow the map. */
const CH = { ' ': 0, '.': GRASS, '#': HEDGE, q: make(CORNER, 0), w: make(CORNER, 1), x: make(CORNER, 2), z: make(CORNER, 3), n: HILL, u: make(RAMP, 0), r: make(RAMP, 1), d: make(RAMP, 2), l: make(RAMP, 3), M: make(MILL, 0), W: make(MILL, 1), o: DRUM, '^': make(ARROW, 0), '>': make(ARROW, 1), v: make(ARROW, 2), '<': make(ARROW, 3), ',': SAND, G: make(GHOST, 0), H: make(GHOST, 1), T: GRASS, O: GRASS };
export const draw = (rows, tun = []) => { const q = { g: [], t: 0, o: 0 }; let n = 0; rows.forEach((s, j) => { for (let i = 0; i < W; i++) { const c = s[i] || ' ', k = j * W + i; if (c === 'T') q.t = k; if (c === 'O') q.o = k; if (/\d/.test(c)) { const [r, p] = tun[n++]; q.g[k] = make(TUNNEL, r, p); } else q.g[k] = CH[c]; } }); for (let k = rows.length * W; k < W * H; k++) q.g[k] = 0; return q; };
export const STARTS = [
  { n: 'Over the Pond', p: 0, ...draw(['', ' q...w ', ' ..O.. ', ' ..... ', ' z...x ', '       ', '       ', '  .u.  ', '  ...  ', '  .T.  ', '  ...  ']) },
  { n: 'Round the Mill', p: 1, ...draw(['q.....w', '.......', '..#O#..', '..###..', '.......', 'z..n..x', '###M###', '  ...  ', '  ...  ', '  .T.  ', '  ...  ']) },
  { n: 'Down and Along', p: 2, ...draw(['q..w   ', '.O.1   ', '...    ', 'z..    ', '       ', '   1.. ', '   ...w', '   ....', '  G....', '   ....', '   z.T.', '    ...'], [[3, 0], [1, 0]]) },
  { n: 'Sugar Rush', p: 3, ...draw(['q.....w', '....o..', '..<<<<.', '.O.....', '..o..^.', 'z..x.^.', '    .^.', '    .^.', ' ,,..^.', ' ,,....', ' .T...x', ' ....  ']) },
  { n: 'The Long Way', p: 4, ...draw(['q>>>>>w', '^.....v', '^.###.v', '^.#O#.v', '^.#.#.v', '^.#...v', '^.####v', '^.    .', '^.     ', '^...   ', '..T.   ', '....   ']) },
];
