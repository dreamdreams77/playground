import * as THREE from 'three';
import { sculpt, S } from '../art/sdf.js';
import { M } from '../art/materials.js';
import { Builder } from '../art/builder.js';
import { damp, dampAngle, clamp } from '../core/util.js';

let geo, mats, spikes, spring; const tinted = {};
/** Body colours at the feet and at the ears. */
const TINT = { gloom: [[0.09, 0.03, 0.2], [0.25, 0.08, 0.6]], hopper: [[0.02, 0.12, 0.16], [0.08, 0.55, 0.5]], spiky: [[0.2, 0.03, 0.05], [0.62, 0.08, 0.14]], gold: [[0.55, 0.2, 0.02], [1.5, 0.95, 0.2]], smidge: [[0.2, 0.08, 0.5], [0.72, 0.42, 1.1]] };
const paint = (kind) => { if (tinted[kind]) return tinted[kind]; const g = geo.clone(), p = g.attributes.position, [a, b] = TINT[kind], c = []; for (let i = 0; i < p.count; i++) { const t = clamp(p.getY(i)); c.push(...a.map((v, k) => v + (b[k] - v) * t)); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return (tinted[kind] = g); };
const part = (make) => { const b = new Builder({ phys: null, lights: [], atlas: null }, 'part'), g = new THREE.Group(); make(b); b.finish(g); return g; };
export function gloom(kind = 'gloom') {
  if (!geo) { const { ell, cap } = S, g = sculpt([ell([0, 0.36, 0], [0.4, 0.36, 0.38]), cap([0.14, 0.62, 0], [0.24, 0.92, -0.05], 0.09, 0.03, { k: 0.12 }), cap([-0.14, 0.62, 0], [-0.24, 0.92, -0.05], 0.09, 0.03, { k: 0.12 }), ...[0, 1, 2, 3, 4, 5].map((i) => ell([Math.sin(i * 1.047) * 0.3, 0.1, Math.cos(i * 1.047) * 0.3], [0.14, 0.12, 0.14], { k: 0.1 }))], 0.055); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.N, 3)); geo.setIndex(g.I); mats = { eye: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.4, 0.4) }), mouth: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.4, 1.5) }) }; }
  const g = new THREE.Group(), body = new THREE.Mesh(paint(kind), M.skin); body.castShadow = true; g.add(body); const e = new THREE.SphereGeometry(1, 10, 8); for (const s of [-1, 1]) { const m = new THREE.Mesh(e, mats.eye); m.scale.set(0.075, 0.1, 0.04); m.position.set(s * 0.14, 0.46, 0.335); m.rotation.z = s * 0.35; g.add(m); } const t = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), mats.mouth); t.position.set(0, 0.27, 0.37); t.rotation.z = Math.PI; g.add(t);
  if (kind === 'spiky') { spikes ||= part((b) => { for (const [x, y, z, rx, rz] of [[0, 0.7, 0, 0, 0], [0.24, 0.6, 0.02, 0, -0.7], [-0.24, 0.6, 0.02, 0, 0.7], [0, 0.6, 0.2, 0.7, 0], [0, 0.6, -0.22, -0.7, 0], [0.34, 0.4, -0.12, -0.3, -1.25], [-0.34, 0.4, -0.12, -0.3, 1.25]]) { b.cone(x, y, z, 0.1, 0.34, 0xffb42a, { mat: 'gloss', rx, rz, seg: 8, c2: 0xfff2d0 }); } }); g.add(spikes.clone()); }
  if (kind === 'hopper') { spring ||= part((b) => { for (let i = 0; i < 4; i++) b.torus(0, -0.02 - i * 0.075, 0, 0.17 - i * 0.012, 0.028, 0xffd24a, { mat: 'metal', rx: Math.PI / 2, seg: 14, rs: 5 }); b.cyl(0, -0.31, 0, 0.17, 0.05, 0x2a6a70, { mat: 'gloss', seg: 14 }); }); const s = spring.clone(); g.add(s); g.userData.spring = s; for (const c of g.children) if (c !== s) c.position.y += 0.3; }
  return g;
}
/**
 * Glooms: static from between the worlds, and the only ones who can see Petey.
 *  gloom   wanders and gives chase; one good stomp is enough
 *  hopper  crouches, then springs at Petey; run underneath it or bounce on it while it crouches
 *  spiky   hurts to stomp; it takes a ground slam
 *  gold    runs away and is worth catching (see events.js)
 */
export class Enemies {
  constructor(G) { this.G = G; this.list = []; G.bus.on('pound', (p) => { for (const e of this.list) if (e.R === G.region && !(e.dead > 0) && e.g.visible && Math.hypot(e.g.position.x - p.x, e.g.position.z - p.z) < 2.5 && Math.abs(e.g.position.y - p.y) < 1.3) this.kill(e, false); }); }
  add(R, x, y, z, o = {}) {
    const kind = o.kind || 'gloom', g = gloom(kind); g.position.set(x + R.ox, y, z + R.oz); R.add(g); const e = { R, g, kind, home: g.position.clone(), when: o.when, back: o.back ?? 45, rad: o.rad ?? 5, leash: o.leash ?? 4, sp: (o.sp ?? 1) * (kind === 'spiky' ? 0.8 : 1), onKill: o.onKill, st: 'walk', t: Math.random() * 5, yaw: Math.random() * 6, tx: x + R.ox, tz: z + R.oz, dead: 0, wait: 0.6, body: { pos: g.position, vel: new THREE.Vector3(), r: 0.36, h: 0.8, step: 0.3 } }; this.list.push(e); return e;
  }
  kill(e, bounce = true) {
    const G = this.G, P = G.player, p = e.g.position; e.dead = e.back; e.g.scale.set(1.3, 0.4, 1.3); e.body.vel.set(0, 0, 0); if (bounce) P.bounce(G.input.held.jump ? 10.5 : 8, false); G.audio.sfx('stomp', 0, p); G.fx.burst({ x: p.x, y: p.y + 0.4, z: p.z }, { n: 22, color: e.kind === 'gold' ? [0xffd860, 0xffffff] : [0x8a4aff, 0xffb040], speed: 4.5, kind: 1, size: 0.28 }); G.items.spill(p.x, p.y + 0.6, p.z, { gloom: 2, hopper: 3, spiky: 4, gold: 0 }[e.kind]); G.bus.emit('stomp', e); e.onKill?.(e);
  }
  revive(e) { e.dead = 0; e.g.visible = true; e.g.scale.setScalar(1); e.g.position.copy(e.home); e.body.vel.set(0, 0, 0); e.st = 'walk'; e.wait = 0.8; }
  update(dt) {
    const G = this.G, P = G.player; for (const e of this.list) {
      if (e.R !== G.region || G.mode === 'photo' || (G.realNow && e.R.id === 'park')) continue; if (e.when && !e.when()) { e.g.visible = false; e.idle = 1; continue; } if (e.idle) { e.idle = 0; this.revive(e); e.pause = 1.2; }
      if (e.dead > 0) { e.dead -= dt; e.g.scale.set(1.4, Math.max(0.01, e.g.scale.y * Math.exp(-dt * 16)), 1.4); if (e.dead < e.back - 0.4) e.g.visible = false; if (e.dead <= 0) this.revive(e); continue; }
      const p = e.g.position, dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz), dy = P.pos.y - p.y; if (d > 45) continue; e.t += dt; const live = G.mode === 'play', hd = Math.hypot(P.pos.x - e.home.x, P.pos.z - e.home.z), v = e.body.vel;
      if (e.kind !== 'gold') { if (live && d < 6.5 && Math.abs(dy) < 2 && hd < e.rad + e.leash) { if (e.st !== 'chase') { e.st = 'chase'; e.pause = 0.45; if (e.kind !== 'hopper') v.y = 4; G.audio.sfx('blip', -8, p); } e.tx = P.pos.x; e.tz = P.pos.z; } else if (e.st === 'chase') { e.st = 'walk'; e.tx = e.home.x; e.tz = e.home.z; } }
      e.pause = Math.max(0, (e.pause || 0) - dt); const ex = e.tx - p.x, ez = e.tz - p.z, ed = Math.hypot(ex, ez); if (ed < 0.4 && e.st === 'walk') { e.pause = 0.8; const a = Math.random() * 6.28, r = Math.random() * e.rad; e.tx = e.home.x + Math.cos(a) * r; e.tz = e.home.z + Math.sin(a) * r; }
      const sp = e.kind === 'hopper' ? this.hop(e, ex, ez, ed, dt) : this.walk(e, ex, ez, ed, dt); v.y -= 25 * dt; const ox = p.x, oz = p.z; G.phys.move(e.body, dt); if (e.body.grounded === false && G.phys.heightBelow(p.x, p.z, p.y) < p.y - (e.kind === 'hopper' ? 3.5 : 1.2)) { p.x = ox; p.z = oz; if (e.kind === 'hopper') v.x = v.z = 0; e.tx = e.home.x; e.tz = e.home.z; } if (p.y < e.home.y - 8) p.copy(e.home);
      if (sp || e.st === 'chase') e.yaw = dampAngle(e.yaw, Math.atan2(ex, ez), 7, dt); e.g.rotation.y = e.yaw; if (e.kind === 'hopper') { const q = e.body.grounded ? 0.28 * clamp(1 - e.wait / 0.5) : -0.12; e.sq = damp(e.sq || 0, q, 14, dt); e.g.scale.set(1 + e.sq * 0.5, 1 - e.sq, 1 + e.sq * 0.5); } else { const w = Math.sin(e.t * (4 + sp * 3)) * 0.07; e.g.scale.set(1 - w, 1 + w, 1 - w); }
      if (live && d < 0.82 && dy > -0.9 && dy < (e.kind === 'hopper' ? 1.45 : 1.15)) { const spin = (P.rollT > 0 || P.dive) && e.kind !== 'spiky', above = (P.vel.y < -1 && dy > 0.32) || P.slam || spin; if (e.kind === 'gold' || (above && (e.kind !== 'spiky' || P.slam))) this.kill(e, !P.slam && !spin); else if (P.hurt(p) && above && !this.told) { this.told = 1; G.ui.toast('Too prickly to stomp', G.slamHint(), 'slam', 6000); } }
    }
  }
  walk(e, ex, ez, ed, dt) { const v = e.body.vel, sp = e.pause > 0 || ed < 0.1 ? 0 : (e.st === 'flee' ? 5.6 : e.st === 'chase' ? 3.1 : 1.2) * e.sp * (this.G.mirror ? 1.22 : 1); v.x = damp(v.x, sp ? ex / ed * sp : 0, 6, dt); v.z = damp(v.z, sp ? ez / ed * sp : 0, 6, dt); return sp; }
  /** Crouch, then spring: a hopper only ever moves through the air. */
  hop(e, ex, ez, ed, dt) {
    const v = e.body.vel, G = this.G; if (!e.body.grounded) return 1; v.x = v.z = 0; if (e.air) { e.air = 0; e.wait = e.st === 'chase' ? 0.75 : 1.3; if (e.st === 'chase') { G.audio.sfx('land', 0, e.g.position); G.fx.ring(e.g.position, { n: 10, color: 0x8affe0, speed: 2.2, size: 0.12 }); } } if (e.pause > 0 || (e.wait -= dt) > 0 || ed < 0.3) return 0;
    const far = Math.min(ed, e.st === 'chase' ? 3.4 : 1.6), up = e.st === 'chase' ? 8.2 : 5, T = 2 * up / 25; v.x = ex / ed * far / T; v.z = ez / ed * far / T; v.y = up; e.body.grounded = false; e.air = 1; if (e.st === 'chase') G.audio.sfx('blip', 7, e.g.position); return 1;
  }
}
