/**
 * The Big Bump, without any pictures: cars, stars and who bumped whom. The drawing is in games/bump.js.
 * x and z lie on the floor; the floor is a rectangle with round corners, HX by HZ from the middle.
 */
import { clamp, wrapAngle, TAU } from './util.js';

export const HX = 12, HZ = 7.6, ROUND = 4, CAR = 0.95, SECS = 75, TABLE = 3.7;
export const FLOORS = [{ id: 'plain', grip: 1 }, { id: 'table', grip: 1 }, { id: 'ice', grip: 0.3 }];
export const DRUMS = [[-7.4, -3.4], [7.4, -3.4], [-7.4, 3.4], [7.4, 3.4]].map(([x, z]) => ({ x, z, r: 0.75 }));
export const POWERS = { big: 7, magnet: 8, zoom: 6 };
const ACC = 19, TOP = 7.4, DASH = 8.5, REST = 2.3;
/** Everybody drives a little differently: g = greed for stars, b = eagerness to bump, w = how wobbly. */
export const STYLES = [{ g: 1, b: 0.9, w: 0.3 }, { g: 0.7, b: 1.5, w: 0.25 }, { g: 1.05, b: 0.7, w: 0.35 }, { g: 0.9, b: 1.1, w: 0.7 }, { g: 1, b: 0.3, w: 0.9 }];

export class Bump {
  /** Car 0 is steered from outside with drive(x, z, dash). hard: 0 to 1. */
  constructor({ n = 6, floor = 0, secs = SECS, hard = 0.4, on = () => {}, rand = Math.random } = {}) {
    this.on = on; this.rand = rand; this.floor = FLOORS[floor]; this.hard = hard; this.t = 0; this.left = secs; this.stars = []; this.power = null; this.powerT = 9; this.spawnT = 0; this.goldT = 16; this.id = 0; this.over = false; this.rush = false; this.turn = 0;
    this.cars = Array.from({ length: n }, (_, i) => { const a = i / n * TAU + Math.PI / 2, x = Math.cos(a) * 7.4, z = Math.sin(a) * 5; return { i, x, z, vx: 0, vz: 0, yaw: Math.atan2(-x, -z), n: 3, cool: 1.2, dash: 0, dizzy: 0, safe: 1.5, by: 0, byT: 0, pow: null, powT: 0, ax: 0, az: 0, spin: 0, bumps: 0, style: STYLES[(i + 4) % 5], think: 0, aim: null, m: 1 }; });
    for (let i = 0; i < 12; i++) this.star(); this.spots = [];
  }
  /** How far outside the walls is this point? Fills in the way back. */
  wall(x, z, r, o) { const cx = clamp(x, -HX + ROUND, HX - ROUND), cz = clamp(z, -HZ + ROUND, HZ - ROUND), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); o.d = d + r - ROUND; o.nx = d ? -dx / d : 0; o.nz = d ? -dz / d : 0; return o.d > 0; }
  place(m = 1.2) { const o = {}; for (let k = 0; k < 30; k++) { const x = (this.rand() * 2 - 1) * (HX - m), z = (this.rand() * 2 - 1) * (HZ - m); if (this.wall(x, z, m, o)) continue; if (this.floor.id === 'table' && DRUMS.some((d) => Math.hypot(d.x - x, d.z - z) < 1.5)) continue; if (this.cars?.some((c) => Math.hypot(c.x - x, c.z - z) < 1.8)) continue; return [x, z]; } return [0, 0]; }
  star(v = 1) { const [x, z] = this.place(); this.stars.push({ id: ++this.id, x, z, vx: 0, vz: 0, y: 7, vy: 0, v, wait: 0.5, t: 0 }); if (v > 1) this.on('gold', { x, z }); }
  drive(x, z, dash) { const c = this.cars[0]; c.ax = x; c.az = z; if (dash) this.dash(c); }
  dash(c) { if (c.cool > 0 || c.dizzy > 0.25) return false; const l = Math.hypot(c.ax, c.az), dx = l > 0.2 ? c.ax / l : Math.sin(c.yaw), dz = l > 0.2 ? c.az / l : Math.cos(c.yaw); c.vx = c.vx * 0.4 + dx * DASH; c.vz = c.vz * 0.4 + dz * DASH; c.dash = 0.55; c.cool = c.pow === 'zoom' ? 0.65 : REST; this.on('dash', c); return true; }
  step(dt) {
    if (this.over) return; const n = Math.ceil(dt / (1 / 120)); for (let i = 0; i < n; i++) this.move(dt / n); this.t += dt; this.left -= dt; if (!this.rush && this.left <= 15) { this.rush = true; this.on('rush'); }
    if ((this.spawnT -= dt) <= 0) { this.spawnT = this.rush ? 0.5 : 1.35; if (this.stars.length < (this.rush ? 26 : 15)) this.star(); } if ((this.goldT -= dt) <= 0) { this.goldT = this.rush ? 6 : 17; this.star(5); }
    if (!this.power && (this.powerT -= dt) <= 0) { const k = Object.keys(POWERS), [x, z] = this.place(); this.power = { x, z, k: k[Math.floor(this.rand() * k.length)], t: 0 }; this.on('power', this.power); } if (this.power) { this.power.t += dt; for (const c of this.cars) if (Math.hypot(c.x - this.power.x, c.z - this.power.z) < CAR + 0.65) { c.pow = this.power.k; c.powT = POWERS[c.pow]; if (c.pow === 'zoom') c.cool = 0; this.on('got', { c, k: c.pow }); this.power = null; this.powerT = 8 + this.rand() * 4; break; } }
    for (const c of this.cars) if (c.i) this.think(c, dt); if (this.left <= 0) { this.left = 0; this.over = true; this.on('over'); }
  }
  move(dt) {
    const o = {}, L = this.cars, table = this.floor.id === 'table'; if (table) this.turn += dt * 1.25;
    for (const c of L) {
      c.cool = Math.max(0, c.cool - dt); c.dash = Math.max(0, c.dash - dt); c.dizzy = Math.max(0, c.dizzy - dt); c.safe = Math.max(0, c.safe - dt); if (c.powT > 0 && (c.powT -= dt) <= 0) { c.pow = null; this.on('gone', c); } c.m = c.pow === 'big' ? 2.6 : 1;
      const l = Math.hypot(c.ax, c.az), k = c.dizzy > 0 ? 0.25 : 1, q = l > 1 ? 1 / l : 1, top = TOP * (c.pow === 'big' ? 0.88 : c.pow === 'zoom' ? 1.2 : 1) * (c.i ? 0.84 + this.hard * 0.16 : 1), g = this.floor.grip; c.vx += c.ax * q * ACC * k * dt * (0.4 + g * 0.6); c.vz += c.az * q * ACC * k * dt * (0.4 + g * 0.6); const sp = Math.hypot(c.vx, c.vz), drag = (ACC / TOP) * (0.4 + g * 0.6) * (l > 0.1 && k === 1 ? 1 : 0.55); if (sp > 0) { const f = Math.exp(-drag * dt * (c.dash > 0 ? 0.35 : top < TOP ? TOP / top : 1)); c.vx *= f; c.vz *= f; }
      if (table && Math.hypot(c.x, c.z) < TABLE) { const w = 1.25 * dt, x = c.x, z = c.z; c.x = x * Math.cos(w) + z * Math.sin(w); c.z = z * Math.cos(w) - x * Math.sin(w); c.yaw += w; }
      c.x += c.vx * dt; c.z += c.vz * dt; if (c.dizzy > 0) c.spin += c.dizzy * 14 * dt; else { c.spin *= Math.exp(-9 * dt); if (sp > 0.8 && l > 0.1) c.yaw += wrapAngle(Math.atan2(c.ax, c.az) - c.yaw) * (1 - Math.exp(-(7 * (0.5 + g * 0.5)) * dt)); }
      if (this.wall(c.x, c.z, CAR, o)) { c.x += o.nx * o.d; c.z += o.nz * o.d; const v = c.vx * o.nx + c.vz * o.nz; if (v < 0) { c.vx -= o.nx * v * 1.75; c.vz -= o.nz * v * 1.75; if (v < -3) this.on('wall', { c, v: -v }); } }
      if (table) for (const d of DRUMS) { const dx = c.x - d.x, dz = c.z - d.z, q2 = Math.hypot(dx, dz); if (q2 < CAR + d.r && q2 > 0) { const nx = dx / q2, nz = dz / q2; c.x = d.x + nx * (CAR + d.r); c.z = d.z + nz * (CAR + d.r); const v = c.vx * nx + c.vz * nz; if (v < 0) { const s = Math.max(6, -v * 1.2); c.vx += nx * (s - v); c.vz += nz * (s - v); this.on('drum', { d, c }); } } }
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), rr = CAR * (a.pow === 'big' ? 1.35 : 1) + CAR * (b.pow === 'big' ? 1.35 : 1); if (d >= rr || !d) continue; const nx = dx / d, nz = dz / d, p = (rr - d) / (a.m + b.m); a.x -= nx * p * b.m; a.z -= nz * p * b.m; b.x += nx * p * a.m; b.z += nz * p * a.m; const va = a.vx * nx + a.vz * nz, vb = -(b.vx * nx + b.vz * nz), v = va + vb; if (v <= 0) continue;
      const J = (v * 1.85 + 1.2) / (1 / a.m + 1 / b.m); a.vx -= nx * J / a.m; a.vz -= nz * J / a.m; b.vx += nx * J / b.m; b.vz += nz * J / b.m; if (v < 1.5) continue; const hit = va + (a.dash > 0 ? 3 : 0) + (a.pow === 'big' ? 9 : 0) >= vb + (b.dash > 0 ? 3 : 0) + (b.pow === 'big' ? 9 : 0) ? [a, b] : [b, a]; this.crash(hit[0], hit[1], v, nx, nz);
    }
    for (const s of this.stars) {
      s.t += dt; s.wait -= dt; s.vy -= 24 * dt; s.y += s.vy * dt; if (s.y < 0) { s.y = 0; s.vy = s.vy < -3 ? -s.vy * 0.45 : 0; } const f = Math.exp(-(s.y > 0.05 ? 0.5 : 4) * dt); s.vx *= f; s.vz *= f; if (table && s.y < 0.1 && Math.hypot(s.x, s.z) < TABLE) { const w = 1.25 * dt, x = s.x, z = s.z; s.x = x * Math.cos(w) + z * Math.sin(w); s.z = z * Math.cos(w) - x * Math.sin(w); } s.x += s.vx * dt; s.z += s.vz * dt; if (this.wall(s.x, s.z, 0.5, o)) { s.x += o.nx * o.d; s.z += o.nz * o.d; const v = s.vx * o.nx + s.vz * o.nz; if (v < 0) { s.vx -= o.nx * v * 1.6; s.vz -= o.nz * v * 1.6; } }
      if (s.wait > 0 || s.y > 1.4) continue; for (const c of L) { const dx = c.x - s.x, dz = c.z - s.z, d = Math.hypot(dx, dz); if (c.dizzy > 0.2) continue; if (c.pow === 'magnet' && d < 5 && d > 0.5) { s.x += dx / d * 7 * dt; s.z += dz / d * 7 * dt; } if (d < CAR + 0.42) { s.got = true; c.n += s.v; this.on('star', { c, s }); break; } }
    }
    if (this.stars.some((s) => s.got)) this.stars = this.stars.filter((s) => !s.got);
  }
  crash(a, b, v, nx, nz) {
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, hard = v > 4.4 || a.pow === 'big'; let lost = 0; if (hard && b.safe <= 0 && b.pow !== 'big') { lost = Math.min(b.n, a.pow === 'big' ? 4 : a.dash > 0 || v > 9.5 ? 3 : 2); b.n -= lost; b.dizzy = 0.65; b.safe = 1.5; b.by = a.i; b.byT = this.t; a.bumps++; for (let i = 0; i < lost; i++) { const w = Math.atan2(b.x - a.x, b.z - a.z) + (this.rand() - 0.5) * 2.4, s = 2.5 + this.rand() * 3; this.stars.push({ id: ++this.id, x: b.x, z: b.z, vx: Math.sin(w) * s, vz: Math.cos(w) * s, y: 1, vy: 6 + this.rand() * 2, v: 1, wait: 0.45, t: 0 }); } }
    this.on('crash', { a, b, v, x, z, lost, hard }); void nx; void nz;
  }
  /** Somebody else’s idea of driving. */
  think(c, dt) {
    if ((c.think -= dt) <= 0) {
      c.think = 0.22 + this.rand() * 0.3 * (1.6 - this.hard); const s = c.style; let best = 0, aim = null, run = false; for (const q of this.stars) { if (q.y > 3) continue; const d = Math.hypot(q.x - c.x, q.z - c.z), v = s.g * q.v ** 0.7 / (d + 1.4); if (v > best) { best = v; aim = { s: q }; } }
      if (this.power) { const d = Math.hypot(this.power.x - c.x, this.power.z - c.z), v = 2.1 / (d + 1.4); if (v > best) { best = v; aim = { s: this.power }; } }
      if (c.cool < 0.5) for (const q of this.cars) { if (q === c || q.safe > 0.4 || q.n < 2 || q.pow === 'big') continue; const d = Math.hypot(q.x - c.x, q.z - c.z), grudge = c.by === q.i && this.t - c.byT < 7 ? 1.7 : 1, v = s.b * grudge * (0.45 + this.hard * 0.5) * Math.min(3, Math.sqrt(q.n)) * (q.i ? 1 : 0.9) / (d + 2.5); if (v > best) { best = v; aim = { s: q, car: q }; } }
      for (const q of this.cars) if (q.pow === 'big' && q !== c && Math.hypot(q.x - c.x, q.z - c.z) < 4.5) { aim = { s: q }; run = true; } c.aim = aim; c.run = run; c.wob = (this.rand() - 0.5) * s.w * (1.4 - this.hard);
    }
    const a = c.aim; if (!a) { c.ax = c.az = 0; return; } const lead = a.car ? 0.25 : 0, x = a.s.x + (a.s.vx || 0) * lead - c.x, z = a.s.z + (a.s.vz || 0) * lead - c.z, d = Math.hypot(x, z) || 1; let w = Math.atan2(x, z) + (c.wob || 0) + (c.run ? Math.PI : 0); if (c.run && this.wall(c.x + Math.sin(w) * 2, c.z + Math.cos(w) * 2, CAR, {})) w += 1.3; if (this.floor.id === 'table') for (const q of DRUMS) { const dx = q.x - c.x, dz = q.z - c.z, e = Math.hypot(dx, dz); if (e < 2.6 && Math.abs(wrapAngle(Math.atan2(dx, dz) - w)) < 0.7) w += 0.9; } c.ax = Math.sin(w); c.az = Math.cos(w); if (a.car && d < 4.6 && c.cool <= 0 && a.car.safe <= 0 && this.rand() < dt * (2 + this.hard * 6)) this.dash(c);
  }
  /** First, second, third: 1 is best, and the same number of stars is the same place. */
  rank(i = 0) { return 1 + this.cars.filter((c) => c.n > this.cars[i].n).length; }
}
