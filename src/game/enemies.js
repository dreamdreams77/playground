import * as THREE from 'three';
import { sculpt, S } from '../art/sdf.js';
import { M } from '../art/materials.js';
import { damp, dampAngle, clamp } from '../core/util.js';

let geo, mats;
export function gloom() {
  if (!geo) { const { ell, cap } = S, g = sculpt([ell([0, 0.36, 0], [0.4, 0.36, 0.38]), cap([0.14, 0.62, 0], [0.24, 0.92, -0.05], 0.09, 0.03, { k: 0.12 }), cap([-0.14, 0.62, 0], [-0.24, 0.92, -0.05], 0.09, 0.03, { k: 0.12 }), ...[0, 1, 2, 3, 4, 5].map((i) => ell([Math.sin(i * 1.047) * 0.3, 0.1, Math.cos(i * 1.047) * 0.3], [0.14, 0.12, 0.14], { k: 0.1 }))], 0.055); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.N, 3)); const c = []; for (let i = 1; i < g.P.length; i += 3) { const t = clamp(g.P[i]); c.push(0.09 + t * 0.16, 0.03 + t * 0.05, 0.2 + t * 0.4); } geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.setIndex(g.I); mats = { eye: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.4, 0.4) }), mouth: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.4, 1.5) }) }; }
  const g = new THREE.Group(), body = new THREE.Mesh(geo, M.skin); body.castShadow = true; g.add(body); const e = new THREE.SphereGeometry(1, 10, 8); for (const s of [-1, 1]) { const m = new THREE.Mesh(e, mats.eye); m.scale.set(0.075, 0.1, 0.04); m.position.set(s * 0.14, 0.46, 0.335); m.rotation.z = s * 0.35; g.add(m); } const t = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), mats.mouth); t.position.set(0, 0.27, 0.37); t.rotation.z = Math.PI; g.add(t); return g;
}
/** Glooms: static from between the worlds. They are the only ones who can see Petey, and they can be stomped. */
export class Enemies {
  constructor(G) { this.G = G; this.list = []; }
  add(R, x, y, z, o = {}) { const g = gloom(); g.position.set(x + R.ox, y, z + R.oz); R.add(g); this.list.push({ R, g, home: g.position.clone(), when: o.when, back: o.back ?? 45, rad: o.rad ?? 5, leash: o.leash ?? 4, sp: o.sp ?? 1, st: 'walk', t: Math.random() * 5, yaw: Math.random() * 6, tx: x + R.ox, tz: z + R.oz, sq: 0, dead: 0, body: { pos: g.position, vel: new THREE.Vector3(), r: 0.36, h: 0.8, step: 0.3 } }); }
  update(dt) {
    const G = this.G, P = G.player; for (const e of this.list) {
      if (e.R !== G.region || (G.realNow && e.R.id === 'park')) continue; if (e.when && !e.when()) { e.g.visible = false; e.idle = 1; continue; } if (e.idle) { e.idle = 0; e.dead = 0; e.g.visible = true; e.g.scale.setScalar(1); e.g.position.copy(e.home); e.pause = 1.2; } if (e.dead > 0) { e.dead -= dt; e.g.scale.set(1.4, Math.max(0.01, e.g.scale.y * Math.exp(-dt * 16)), 1.4); if (e.dead < e.back - 0.4) e.g.visible = false; if (e.dead <= 0) { e.g.visible = true; e.g.scale.setScalar(1); e.g.position.copy(e.home); e.st = 'walk'; } continue; }
      const p = e.g.position, dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz), dy = P.pos.y - p.y; if (d > 45) continue; e.t += dt; const live = G.mode === 'play', hd = Math.hypot(P.pos.x - e.home.x, P.pos.z - e.home.z);
      if (live && d < 6.5 && Math.abs(dy) < 2 && hd < e.rad + e.leash) { if (e.st !== 'chase') { e.st = 'chase'; e.pause = 0.45; e.body.vel.y = 4; G.audio.sfx('blip', -8); } e.tx = P.pos.x; e.tz = P.pos.z; } else if (e.st === 'chase') { e.st = 'walk'; e.tx = e.home.x; e.tz = e.home.z; }
      e.pause = Math.max(0, (e.pause || 0) - dt); const ex = e.tx - p.x, ez = e.tz - p.z, ed = Math.hypot(ex, ez); if (ed < 0.4 && e.st === 'walk') { e.pause = 0.8; const a = Math.random() * 6.28, r = Math.random() * e.rad; e.tx = e.home.x + Math.cos(a) * r; e.tz = e.home.z + Math.sin(a) * r; }
      const sp = e.pause > 0 || ed < 0.1 ? 0 : (e.st === 'chase' ? 3.1 : 1.2) * e.sp; e.body.vel.x = damp(e.body.vel.x, sp ? ex / ed * sp : 0, 6, dt); e.body.vel.z = damp(e.body.vel.z, sp ? ez / ed * sp : 0, 6, dt); e.body.vel.y -= 25 * dt; const ox = p.x, oz = p.z; G.phys.move(e.body, dt); if (e.body.grounded === false && G.phys.heightBelow(p.x, p.z, p.y) < p.y - 1.2) { p.x = ox; p.z = oz; e.tx = e.home.x; e.tz = e.home.z; } if (p.y < e.home.y - 8) p.copy(e.home);
      if (sp || e.st === 'chase') e.yaw = dampAngle(e.yaw, Math.atan2(ex, ez), 7, dt); e.g.rotation.y = e.yaw; const w = Math.sin(e.t * (4 + sp * 3)) * 0.07; e.g.scale.set(1 - w, 1 + w, 1 - w);
      if (live && d < 0.82 && dy > -0.9 && dy < 1.15) { if (P.vel.y < -1 && dy > 0.32) { e.dead = e.back; e.g.scale.set(1.3, 0.4, 1.3); P.bounce(G.input.held.jump ? 10.5 : 8, false); G.audio.sfx('stomp'); G.fx.burst({ x: p.x, y: p.y + 0.4, z: p.z }, { n: 22, color: [0x8a4aff, 0xffb040], speed: 4.5, kind: 1, size: 0.28 }); G.items.spill(p.x, p.y + 0.6, p.z, 2); G.bus.emit('stomp'); } else P.hurt(p); }
    }
  }
}
