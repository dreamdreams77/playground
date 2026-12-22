import * as THREE from 'three';
export const TAU = Math.PI * 2;
/** Set before the world is built: phones get lighter crowds, trees and coins. */
export const detail = { low: false };
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
/** Frame-rate independent exponential approach. */
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapAngle = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
export const dampAngle = (a, b, k, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-k * dt));
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.int = (lo, hi) => Math.floor(f.range(lo, hi + 1));
  return f;
}
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = (c) => new THREE.Color(c);

/** Tiny event bus: gameplay systems talk to quests/achievements through this. */
export class Bus {
  constructor() { this.m = new Map(); }
  on(e, f) { if (!this.m.has(e)) this.m.set(e, []); this.m.get(e).push(f); return () => { const l = this.m.get(e); l.splice(l.indexOf(f), 1); }; }
  emit(e, d) { for (const f of [...(this.m.get(e) || [])]) f(d); for (const f of [...(this.m.get('*') || [])]) f(e, d); }
}

/** Simulation-time scheduler. Scripts await these, so they pause with the game and can be fast-forwarded in tests. */
export class Clock {
  constructor() { this.t = 0; this.tasks = []; }
  wait(s) { return new Promise((r) => this.tasks.push({ at: this.t + s, r })); }
  /** Calls fn(k) each step with k going 0..1. */
  tween(dur, fn, ease = smooth) { return new Promise((r) => this.tasks.push({ t0: this.t, dur, fn, ease, r })); }
  update(dt) {
    this.t += dt;
    const list = this.tasks; this.tasks = [];
    for (const k of list) {
      if (k.fn) { const u = clamp((this.t - k.t0) / k.dur); k.fn(k.ease(u)); if (u >= 1) k.r(); else this.tasks.push(k); }
      else if (this.t >= k.at) k.r(); else this.tasks.push(k);
    }
  }
}
