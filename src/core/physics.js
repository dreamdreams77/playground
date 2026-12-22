import { clamp, wrapAngle } from './util.js';

/**
 * Lightweight character physics.
 * Static colliders live in a spatial hash; moving ones are checked by distance.
 * Shapes: yaw-rotated boxes (optionally with a sloped top = ramps) and vertical cylinders.
 */
const CELL = 8;
const key = (i, j) => i * 73856093 ^ j * 19349663;

export class Collider {
  constructor(o) {
    Object.assign(this, { t: 'b', x: 0, z: 0, y0: 0, y1: 1, hx: 0.5, hz: 0.5, r: 0, yaw: 0, ya: null, yb: null, enabled: true, cam: true, oneWay: false }, o);
    this.c = Math.cos(this.yaw); this.s = Math.sin(this.yaw);
    this.px = this.x; this.pz = this.z; this.py = this.y1; this.pyaw = this.yaw;
    this.moving = !!o.moving;
  }
  get bound() { return this.t === 'c' ? this.r : Math.hypot(this.hx, this.hz); }
  /** Move a kinematic collider; the previous pose is kept so riders are carried along. */
  pose(x, y1, z, yaw = this.yaw) {
    const h = this.y1 - this.y0;
    this.x = x; this.z = z; this.y1 = y1; this.y0 = y1 - h;
    if (yaw !== this.yaw) { this.yaw = yaw; this.c = Math.cos(yaw); this.s = Math.sin(yaw); }
  }
  /** Closest point on the footprint. Returns [dx,dz,dist,inside,top,lx,lz]. */
  near(px, pz, out) {
    const dx = px - this.x, dz = pz - this.z;
    if (this.t === 'c') {
      const d = Math.hypot(dx, dz);
      out.d = d - this.r; const i = d > 1e-5 ? 1 / d : 0;
      out.nx = i ? dx * i : 1; out.nz = dz * i; out.top = this.y1; return out;
    }
    const lx = dx * this.c - dz * this.s, lz = dx * this.s + dz * this.c;
    const cx = clamp(lx, -this.hx, this.hx), cz = clamp(lz, -this.hz, this.hz);
    let ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez);
    if (d > 1e-6) { ex /= d; ez /= d; }
    else {
      const ox = this.hx - Math.abs(lx), oz = this.hz - Math.abs(lz);
      if (ox < oz) { ex = lx < 0 ? -1 : 1; ez = 0; d = -ox; } else { ex = 0; ez = lz < 0 ? -1 : 1; d = -oz; }
    }
    out.d = d; out.nx = ex * this.c + ez * this.s; out.nz = -ex * this.s + ez * this.c;
    out.top = this.ya == null ? this.y1 : this.ya + (this.yb - this.ya) * ((cz + this.hz) / (2 * this.hz));
    return out;
  }
}

const o = { d: 0, nx: 0, nz: 0, top: 0 };

export class Physics {
  constructor() { this.grid = new Map(); this.dyn = []; this.floors = []; this.count = 0; }
  add(def) {
    const c = def instanceof Collider ? def : new Collider(def);
    this.count++;
    if (c.moving) { this.dyn.push(c); return c; }
    const b = c.bound + 0.8;
    for (let i = Math.floor((c.x - b) / CELL); i <= Math.floor((c.x + b) / CELL); i++)
      for (let j = Math.floor((c.z - b) / CELL); j <= Math.floor((c.z + b) / CELL); j++) {
        const k = key(i, j); let l = this.grid.get(k); if (!l) this.grid.set(k, (l = [])); l.push(c);
      }
    return c;
  }
  box(x, y, z, w, h, d, yaw = 0, extra) { return this.add({ x, z, y0: y, y1: y + h, hx: w / 2, hz: d / 2, yaw, ...extra }); }
  cyl(x, y, z, r, h, extra) { return this.add({ t: 'c', x, z, r, y0: y, y1: y + h, ...extra }); }
  /** Ramp: top goes from ya at local -z to yb at local +z. */
  ramp(x, y, z, w, d, ya, yb, yaw = 0, extra) { return this.add({ x, z, y0: y, y1: Math.max(ya, yb), hx: w / 2, hz: d / 2, yaw, ya, yb, ...extra }); }
  floor(x0, z0, x1, z1, y = 0) { this.floors.push({ x0, z0, x1, z1, y }); }
  floorAt(x, z) { for (const f of this.floors) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) return f.y; return -Infinity; }
  near(x, z, rad, out = []) {
    out.length = 0;
    const l = this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (l) for (const c of l) if (c.enabled) out.push(c);
    for (const c of this.dyn) if (c.enabled && Math.hypot(c.x - x, c.z - z) < c.bound + rad + 1) out.push(c);
    return out;
  }
  /** Call at the start of a step, before kinematic colliders are re-posed. */
  begin() { for (const c of this.dyn) { c.px = c.x; c.pz = c.z; c.py = c.y1; c.pyaw = c.yaw; } }

  /** Advance a character body {pos,vel,r,h,step,grounded,ground}. */
  move(b, dt) {
    const p = b.pos, v = b.vel;
    b.wall = null; b.landed = false; b.head = false;
    const g = b.ground;
    if (b.grounded && g && g.moving && g.enabled) { // ride along
      const da = wrapAngle(g.yaw - g.pyaw), c = Math.cos(da), s = Math.sin(da), rx = p.x - g.px, rz = p.z - g.pz;
      p.x = g.x + rx * c + rz * s; p.z = g.z - rx * s + rz * c; p.y += g.y1 - g.py; b.carryYaw = da;
      b.pvx = (g.x - g.px) / dt; b.pvy = (g.y1 - g.py) / dt; b.pvz = (g.z - g.pz) / dt;
    } else { b.carryYaw = 0; b.pvx = b.pvy = b.pvz = 0; }
    const n = Math.max(1, Math.ceil(Math.hypot(v.x, v.z) * dt / 0.2));
    const was = b.grounded, step = was ? (b.step ?? 0.45) : 0.12;
    const list = (b._l ||= []);
    for (let i = 0; i < n; i++) {
      p.x += v.x * dt / n; p.z += v.z * dt / n;
      this.near(p.x, p.z, b.r, list);
      for (let it = 0; it < 3; it++) {
        let hit = false;
        for (const c of list) {
          if (c.oneWay || p.y + b.h <= c.y0 + 0.02) continue;
          c.near(p.x, p.z, o);
          if (o.d >= b.r - 1e-4 || o.top <= p.y + step) continue;
          const push = b.r - o.d; p.x += o.nx * push; p.z += o.nz * push;
          const vn = v.x * o.nx + v.z * o.nz; if (vn < 0) { v.x -= vn * o.nx; v.z -= vn * o.nz; }
          b.wall = c; b.wnx = o.nx; b.wnz = o.nz; hit = true;
        }
        if (!hit) break;
      }
    }
    // vertical
    this.near(p.x, p.z, b.r, list);
    const y0 = p.y, ny = p.y + v.y * dt; let best = -Infinity, bc = null, ceil = Infinity;
    const f = this.floorAt(p.x, p.z);
    if (f <= y0 + step + 0.05) best = f;
    for (const c of list) {
      c.near(p.x, p.z, o);
      if (o.d < b.r * 0.75 && o.top <= y0 + step + 0.02 && o.top > best) { best = o.top; bc = c; }
      if (o.d < b.r * 0.6 && !c.oneWay && c.y0 >= y0 + b.h - 0.12 && c.y0 < ceil) ceil = c.y0;
    }
    if (v.y > 0) {
      b.grounded = false; b.ground = null; p.y = ny;
      if (ny + b.h > ceil) { p.y = Math.max(y0, ceil - b.h); v.y = 0; b.head = true; }
    } else if (best >= ny - (was ? 0.32 : 0)) {
      b.landed = !was; b.impact = -v.y; p.y = best; v.y = 0; b.grounded = true; b.ground = bc;
    } else { p.y = ny; b.grounded = false; b.ground = null; }
    return b;
  }
  /** Height of the highest surface at or below y (for blob shadows, drops, AI). */
  heightBelow(x, z, y) {
    let best = this.floorAt(x, z); if (best > y + 0.3) best = -Infinity;
    for (const c of this.near(x, z, 0.1, (this._h ||= []))) { c.near(x, z, o); if (o.d < 0.1 && o.top <= y + 0.3 && o.top > best) best = o.top; }
    return best;
  }
  /** Fraction (0..1) of a segment that is free of camera-blocking colliders. */
  ray(ax, ay, az, bx, by, bz, pad = 0.25) {
    const L = Math.hypot(bx - ax, by - ay, bz - az), n = Math.ceil(L / 0.3); const list = (this._r ||= []);
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
      if (y < this.floorAt(x, z) + 0.15) return Math.max(0, (i - 1) / n);
      for (const c of this.near(x, z, pad, list)) {
        if (!c.cam || y < c.y0 - pad || y > c.y1 + pad) continue;
        c.near(x, z, o); if (o.d < pad && y < o.top + pad) return Math.max(0, (i - 1) / n);
      }
    }
    return 1;
  }
}
