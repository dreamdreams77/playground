/**
 * The Little Festival, without any pictures: a pinball table and its rules.
 * x runs across (-5 to 5, the launching lane is at 5 to 5.9), y runs up the table (0 at the drain, 18 at the top). Works the same everywhere; the drawing is in games/pinball.js.
 */
import { clamp } from './util.js';

export const R = 0.3, TOP = 17.95, ARC = { x: 0.45, y: 12.5, r: 5.45 }, LANE = 5.45, REST = 1.0, G0 = 11;
const FAST = 27, STEP = 1 / 480;
/** The six attractions on the table, and what each of them asks for. */
export const RIDES = [
  { id: 'corn', need: 25 }, { id: 'midway', need: 2 }, { id: 'stage', need: 1 }, { id: 'wheel', need: 3 }, { id: 'manor', need: 5 }, { id: 'comet', need: 4 },
];
export const NEED = Object.fromEntries(RIDES.map((r) => [r.id, r.need]));
export const PAY = { bump: 100, sling: 20, lane: 250, skill: 2500, lamp: 300, can: 500, bank: 1500, comet: 1000, combo: 500, wheel: 1500, manor: 1000, gloom: 800, stage: 3000, ride: 5000, party: 40000 };
export const BUMPERS = [[0, 12.05], [-1.95, 13.75], [1.95, 13.75]].map(([x, y]) => ({ x, y, r: 0.62 }));
export const HOLES = { wheel: { x: -4.25, y: 8.75, hold: 2.6 }, manor: { x: 4.25, y: 8.75, hold: 1.3 }, stage: { x: 0, y: 9.55, hold: 1.7 } };
export const LANES = [-1, 0, 1], LANE_Y = 15.4, CANS = [-0.83, 0, 0.83], CAN_Y = 8.75;
export const LAMPS = [{ x: -5, y: 7.0 }, { x: 5, y: 7.0 }];
export const GLOOMS = [[-2.7, 7.6], [2.7, 7.6], [0, 6.9], [-3.4, 11.4], [3.4, 11.4]];
export const FLIP = { x: 1.98, y: 2.62, len: 1.62, rest: -0.5, up: 0.52 };
/* walls: [ax, ay, bx, by, bounce, kind] */
const W = [];
const wall = (P, e = 0.35, kind = '') => { for (let i = 1; i < P.length; i++) W.push({ a: P[i - 1], b: P[i], e, kind }); };
wall([[-5, 12.5], [-5, -1]]); wall([[5.9, 12.5], [5.9, 0.7]]); wall([[5, 11.9], [5, -1]]); wall([[5, 0.7], [5.9, 0.7]], 0.05);
wall([[5, 11.9], [5.9, 12.45]], 0.2, 'gate'); wall([[-2.75, 17.0], [-2.1, 15.95]], 0.12); /* stops a launched ball over the little lanes */
for (const s of [-1, 1]) {
  wall([[s * 4.15, 6.1], [s * 4.15, 3.95], [s * 2.05, 2.8]], 0.25);
  wall([[s * 3.3, 6.2], [s * 3.3, 4.4], [s * 2.05, 3.68]], 0.3); wall([[s * 3.3, 6.2], [s * 2.05, 3.68]], 0.5, 'sling');
  wall([[s * 5, 10.35], [s * 4.1, 9.85]], 0.3); wall([[s * 4.1, 9.85], [s * 5, 9.6]], 0.2);
  wall([[s * 1.25, 8.75], [s * 1.25, 10.3]], 0.3); wall([[s * 2.5, 8.95], [s * 2.5, 9.7], [s * 1.25, 10.35]], 0.3); wall([[s * 1.25, 10.35], [0, 10.75]], 0.3); wall([[s * 0.5, 14.95], [s * 0.5, 15.85]], 0.35); wall([[s * 1.5, 14.95], [s * 1.5, 15.85]], 0.35);
}
export const WALLS = W;

export class Pinball {
  /** on(what, detail) is told about everything worth a sound or a light. */
  constructor({ balls = 3, on = () => {}, rand = Math.random } = {}) { this.on = on; this.rand = rand; this.total = balls; this.reset(); }
  reset() {
    Object.assign(this, { t: 0, acc: 0, score: 0, ball: 1, left: this.total, balls: [], over: false, mult: 1, lanes: [0, 0, 0], skill: 1, cans: [1, 1, 1], canT: 0, lamps: [0, 0], save: 0, saved: false, combo: 0, comboT: 0, party: 0, parties: 0, extra: false, hunt: 0, glooms: GLOOMS.map(() => 0), nudgeT: 0, got: Object.fromEntries(RIDES.map((r) => [r.id, 0])), done: {}, held: [false, false], wait: 0, bumpT: [0, 0, 0], slingT: [0, 0], waiting: 0, hits: 0 });
    this.flip = [-1, 1].map((s) => ({ s, a: FLIP.rest, w: 0 })); this.serve();
  }
  /** A new ball on the plunger. */
  serve(auto = false, who = 0) { const b = { x: LANE, y: REST, vx: 0, vy: 0, z: 0, lane: true, who, still: 0, cool: 0, hold: null, rail: null, auto: auto ? 0.6 : 0, spin: 0 }; this.balls.push(b); if (!auto) { this.skill = Math.floor(this.rand() * 3); this.fresh = true; } this.on('serve', b); return b; }
  /** Is there a ball waiting to be launched by hand? */
  ready() { return this.balls.find((b) => b.lane && !b.auto && !b.hold && Math.abs(b.vy) < 0.4 && b.y < REST + 0.25); }
  launch(p) { const b = this.ready(); if (!b) return false; b.vy = 18.7 + 4.7 * clamp(p); b.vx = 0; if (!this.saved) this.save = 14; this.on('launch', p); return true; }
  press(side, down) { const i = side < 0 ? 0 : 1; if (down && !this.held[i]) { this.on('flip', side); /* the lit lanes move along */ const L = this.lanes; if (side < 0) L.push(L.shift()); else L.unshift(L.pop()); } this.held[i] = down; }
  nudge(dx) { if (this.nudgeT > 0) return false; this.nudgeT = 2.2; for (const b of this.balls) if (!b.hold && !b.rail && !b.lane) { b.vx += dx * 2.6; b.vy += 2.4; } this.on('nudge', dx); return true; }
  pay(n) { const v = n * this.mult * (this.party > 0 ? 2 : 1); this.score += v; return v; }
  /** One step nearer to finishing an attraction. */
  gain(id, n = 1) {
    if (this.done[id] || this.party > 0) return; this.got[id] = Math.min(NEED[id], this.got[id] + n); if (this.got[id] < NEED[id]) return; this.done[id] = 1; this.on('ride', { id, v: this.pay(PAY.ride) });
    if (RIDES.every((r) => this.done[r.id])) { this.party = 40; this.parties++; this.save = Math.max(this.save, 40); this.saved = false; const v = this.pay(PAY.party / 2); this.on('party', { v }); if (this.balls.length < 2) this.serve(true, 1); }
  }
  step(dt) { if (this.over) return; this.acc = Math.min(this.acc + dt, 0.1); while (this.acc >= STEP) { this.acc -= STEP; this.tick(STEP); if (this.over) return; } }
  tick(dt) {
    this.t += dt; const out = this.balls.some((b) => !b.lane); if (this.save > 0 && out) this.save -= dt; if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0; if (this.nudgeT > 0) this.nudgeT -= dt; for (let i = 0; i < 3; i++) if (this.bumpT[i] > 0) this.bumpT[i] -= dt; for (let i = 0; i < 2; i++) if (this.slingT[i] > 0) this.slingT[i] -= dt;
    if (this.canT > 0 && (this.canT -= dt) <= 0) { this.cans = [1, 1, 1]; this.on('cans'); } if (this.hunt > 0 && (this.hunt -= dt) <= 0) { this.glooms.fill(0); this.on('hunted', false); }
    if (this.party > 0 && (this.party -= dt) <= 0) { this.party = 0; this.done = {}; for (const k in this.got) this.got[k] = 0; this.on('partyover'); }
    for (const f of this.flip) { const h = this.held[f.s < 0 ? 0 : 1], to = h ? FLIP.up : FLIP.rest, v = h ? 21 : -13, a = f.a + v * dt; f.w = v; f.a = h ? Math.min(to, a) : Math.max(to, a); if (f.a === to) f.w = 0; }
    for (let i = this.balls.length; i--; ) this.move(this.balls[i], dt); if (this.balls.length > 1) this.knock();
    if (!this.balls.length) { if (this.wait <= 0) { this.wait = 1.1; } else if ((this.wait -= dt) <= 0) { if (this.left > 0) { this.ball++; this.saved = false; this.mult = 1; this.lanes = [0, 0, 0]; this.serve(); } else { this.over = true; this.on('over', this.score); } } }
  }
  move(b, dt) {
    b.cool = Math.max(0, b.cool - dt);
    if (b.rail) { const r = b.rail; r.t += dt; if (r.t >= r.T) { b.rail = null; b.x = r.x; b.y = r.y; b.vx = 0; b.vy = -3; b.cool = 0.5; this.on('land', b); } return; }
    if (b.hold) { const h = b.hold; h.t -= dt; if (h.t <= 0) this.free(b, h.id); return; }
    if (b.auto) { b.auto -= dt; if (b.auto <= 0) { b.auto = 0; b.vy = 21 + this.rand() * 2; this.on('launch', 1); } }
    b.vy -= G0 * dt; const k = 1 - 0.09 * dt; b.vx *= k; b.vy *= k; const sp = Math.hypot(b.vx, b.vy); if (sp > FAST) { b.vx *= FAST / sp; b.vy *= FAST / sp; } const y0 = b.y; b.x += b.vx * dt; b.y += b.vy * dt;
    /* the arch over the top */ if (b.y > ARC.y) { const dx = b.x - ARC.x, dy = b.y - ARC.y, d = Math.hypot(dx, dy); if (d > ARC.r - R) this.push(b, -dx / d, -dy / d, d - ARC.r + R, 0.12); }
    for (const w of W) {
      if (b.y < Math.min(w.a[1], w.b[1]) - 0.4 || b.y > Math.max(w.a[1], w.b[1]) + 0.4) continue; const ex = w.b[0] - w.a[0], ey = w.b[1] - w.a[1], L = ex * ex + ey * ey, u = clamp(((b.x - w.a[0]) * ex + (b.y - w.a[1]) * ey) / L), dx = b.x - w.a[0] - ex * u, dy = b.y - w.a[1] - ey * u, d = Math.hypot(dx, dy); if (d >= R || d < 1e-6) continue;
      if (w.kind === 'gate') { if (b.vy > 0 || dy < 0) continue; } const nx = dx / d, ny = dy / d, hit = -(b.vx * nx + b.vy * ny);
      if (w.kind === 'sling' && hit > 2.4 && Math.sign(nx) !== Math.sign(w.a[0])) { const s = w.a[0] < 0 ? 0 : 1; if (this.slingT[s] <= 0) { this.slingT[s] = 0.12; this.push(b, nx, ny, R - d, 0); { const k = 4.6 + this.rand() * 2.2; b.vx += nx * k; b.vy += ny * k; } this.pay(PAY.sling); this.on('sling', s); continue; } }
      this.push(b, nx, ny, R - d, w.e); if (hit > 3) this.on('wall', { b, hit });
    }
    for (let i = 0; i < 3; i++) { const q = BUMPERS[i], dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy); if (d < q.r + R && d > 0) { const nx = dx / d, ny = dy / d; this.push(b, nx, ny, q.r + R - d, 0.2); const out = b.vx * nx + b.vy * ny; if (out < 8.6) { b.vx += nx * (8.6 - out); b.vy += ny * (8.6 - out); } if (this.bumpT[i] <= 0) { this.bumpT[i] = 0.14; const v = this.pay(PAY.bump); this.hits++; this.on('bump', { i, v }); this.gain('corn'); } } }
    if (this.hunt > 0) for (let i = 0; i < GLOOMS.length; i++) if (this.glooms[i]) { const [x, y] = GLOOMS[i], dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy); if (d < 0.46 + R && d > 0) { this.push(b, dx / d, dy / d, 0, 0.7); this.glooms[i] = 0; const v = this.pay(PAY.gloom); this.on('gloom', { i, v }); this.gain('manor'); if (!this.glooms.some(Boolean)) { this.hunt = 0; this.on('hunted', true); } } }
    for (let i = 0; i < 3; i++) if (this.cans[i]) { const x = CANS[i], dx = b.x - clamp(b.x, x - 0.36, x + 0.36), dy = b.y - clamp(b.y, CAN_Y - 0.08, CAN_Y + 0.08), d = Math.hypot(dx, dy); if (d < R && d > 0) { const hit = -(b.vx * dx + b.vy * dy) / d; this.push(b, dx / d, dy / d, R - d, 0.45); if (hit > 0.6) { this.cans[i] = 0; const v = this.pay(PAY.can); this.on('can', { i, v }); if (!this.cans.some(Boolean)) { this.on('bank', { v: this.pay(PAY.bank) }); this.gain('midway'); this.canT = 22; } } } }
    for (let i = 0; i < 2; i++) { const q = LAMPS[i]; if (Math.abs(b.y - q.y) < 0.55 && Math.abs(b.x - q.x) < R + 0.12 && !b.lane && b.lampT !== i) { b.lampT = i; if (!this.lamps[i]) { this.lamps[i] = 1; this.on('lamp', { i, v: this.pay(PAY.lamp) }); if (this.lamps[0] && this.lamps[1]) { this.lamps = [0, 0]; this.save = Math.max(this.save, 12); this.saved = false; this.on('shield'); } } else this.on('lamp', { i, v: this.pay(PAY.lamp / 3) }); } else if (b.lampT === i && Math.abs(b.x - q.x) > 0.9) b.lampT = -1; }
    /* the three little lanes */ if ((y0 - LANE_Y) * (b.y - LANE_Y) <= 0 && Math.abs(b.x) < 1.5) { const i = Math.round(b.x) + 1; if (this.fresh) { this.fresh = false; if (i === this.skill) this.on('skill', { v: this.pay(PAY.skill) }); } if (!this.lanes[i]) { this.lanes[i] = 1; this.on('lane', { i, v: this.pay(PAY.lane) }); if (this.lanes.every(Boolean)) { this.lanes = [0, 0, 0]; this.mult = Math.min(5, this.mult + 1); this.on('mult', this.mult); } } }
    /* the Comet: in at the bottom, over everybody's heads, and out by the flipper on the other side */ if (b.vy > 6.5 && y0 < 9.35 && b.y >= 9.35 && Math.abs(b.x) > 1.25 && Math.abs(b.x) < 2.5) { const s = Math.sign(b.x); this.combo = this.comboT > 0 ? this.combo + 1 : 0; this.comboT = 7; const v = this.pay(PAY.comet + PAY.combo * this.combo); b.rail = { id: 'comet', s, t: 0, T: 1.5, x: -s * 3.72, y: 5.7 }; this.on('comet', { v, combo: this.combo }); this.gain('comet'); return; }
    if (!b.cool) for (const id in HOLES) { const q = HOLES[id]; if (Math.hypot(b.x - q.x, b.y - q.y) < 0.36 && (id !== 'stage' || this.canT > 0)) { b.hold = { id, t: q.hold }; b.x = q.x; b.y = q.y; b.vx = b.vy = 0; this.into(id, b); return; } }
    for (const f of this.flip) this.paddle(b, f);
    if (b.lane && b.x < 4.7) { b.lane = false; this.on('field', b); } if (b.lane && b.y > REST - 0.1 && b.y < REST && b.vy < 0) { b.y = REST; b.vy = b.vy < -2 ? -b.vy * 0.2 : 0; }
    b.still = Math.hypot(b.vx, b.vy) < 0.35 && !b.lane && !this.held[0] && !this.held[1] ? b.still + dt : 0; if (b.still > 1.6) { b.still = 0; b.vx += (this.rand() - 0.5) * 5; b.vy += 4; this.on('nudge', 0); }
    if (b.y < -0.6) this.drain(b);
  }
  /** Out of a wall by d along (nx, ny), and back the way it came with a share e of its speed. */
  push(b, nx, ny, d, e) { b.x += nx * d; b.y += ny * d; const v = b.vx * nx + b.vy * ny; if (v < 0) { const k = v < -0.7 ? 1 + e : 1; b.vx -= nx * v * k; b.vy -= ny * v * k; } }
  paddle(b, f) {
    const px = f.s * FLIP.x, dx0 = -f.s * Math.cos(f.a), dy0 = Math.sin(f.a), u = clamp((b.x - px) * dx0 + (b.y - FLIP.y) * dy0, 0, FLIP.len), cx = px + dx0 * u, cy = FLIP.y + dy0 * u, dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), rr = R + 0.24 - 0.1 * (u / FLIP.len); if (d >= rr || d < 1e-6) return; const nx = dx / d, ny = dy / d, vx = f.w * u * f.s * Math.sin(f.a), vy = f.w * u * Math.cos(f.a); b.x += nx * (rr - d); b.y += ny * (rr - d);
    const rel = (b.vx - vx) * nx + (b.vy - vy) * ny; if (rel < 0) { const k = 1 + (rel < -1 ? (f.w > 0 ? 0.12 : 0.28) : 0); b.vx -= nx * rel * k; b.vy -= ny * rel * k; } b.cool = 0;
  }
  into(id, b) {
    const v = this.pay(PAY[id]); this.on('hole', { id, v, b });
    if (id === 'wheel') this.gain('wheel'); if (id === 'manor' && this.hunt <= 0) { this.hunt = 40; this.glooms.fill(1); this.on('hunt'); } if (id === 'stage') { this.gain('stage'); this.canT = 0.01; if (this.balls.length < 2) { this.serve(true, 1); this.save = Math.max(this.save, 12); this.saved = false; } }
  }
  free(b, id) { b.hold = null; b.cool = 0.7; const r = this.rand() - 0.5; if (id === 'wheel') { b.x = -3.72; b.y = 5.9; b.vx = 0; b.vy = -2; } else if (id === 'manor') { b.vx = -5.5 + r; b.vy = -5 + r; b.x -= 0.3; b.y -= 0.3; } else { b.y = CAN_Y - 0.5; b.vx = (r > 0 ? 1 : -1) * (2.2 + Math.abs(r)); b.vy = -5; } this.on('out', { id, b }); }
  knock() { for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) { const a = this.balls[i], b = this.balls[j]; if (a.hold || b.hold || a.rail || b.rail) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 2 * R || d < 1e-6) continue; const nx = dx / d, ny = dy / d, o = (2 * R - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const k = v * 0.95; a.vx += nx * k; a.vy += ny * k; b.vx -= nx * k; b.vy -= ny * k; this.on('clack', -v); } } }
  drain(b) {
    this.balls.splice(this.balls.indexOf(b), 1); if (this.save > 0) { if (this.party <= 0) this.saved = true; if (this.party <= 0) this.save = 0; this.on('saved', b); this.serve(true, b.who); return; }
    if (this.balls.length) { this.on('gone', b); return; } if (b.who) this.on('gone', b); this.left--; this.hunt = 0; this.glooms.fill(0); this.combo = 0; this.lamps = [0, 0]; this.on('drain', { left: this.left });
  }
}
