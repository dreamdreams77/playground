import * as THREE from 'three';
import { clamp, damp, dampAngle, wrapAngle, smooth, lerp } from '../core/util.js';
/** Third-person orbit camera with collision, gentle auto-follow and scripted shots. */
export class CameraRig {
  constructor(G) { this.G = G; this.cam = G.engine.cam; this.yaw = 0; this.pitch = 0.24; this.dist = 5.4; this.want = 5.4; this.t = new THREE.Vector3(); this.sh = 0; this.shot = null; this.cur = 5.4; this.roll = 0; this.fov = 0; this.tmp = new THREE.Vector3(); this.look = new THREE.Vector3(); }
  snap(yaw) { this.yaw = yaw; this.pitch = 0.22; const p = this.G.player.pos; this.t.set(p.x, p.y + 1.25, p.z); this.cur = this.wd = this.want + (this.G.region?.camDist || 0); this.fol = 0; this.ry = 9; this.px = this.py = 0; }
  shake(v) { if (v > this.sh + 0.05) this.G.input.rumble(v * 1.1, 90 + v * 380); this.sh = Math.max(this.sh, v); }
  /** Cut or ease to a fixed view. pos/look are arrays or functions of time returning arrays. */
  to(pos, look, dur = 1.2) { this.shot = { pos, look, dur, t: 0, p0: this.cam.position.clone(), l0: this.look.clone() }; }
  release(dur = 0.8) { if (this.shot) { this.back = { t: 0, dur, p0: this.cam.position.clone(), l0: this.look.clone() }; this.shot = null; } }
  update(dt) {
    const G = this.G, i = G.input, P = G.player, c = this.cam; this.time = (this.time || 0) + dt; this.sh = damp(this.sh, 0, 5, dt); let p, l;
    const play = G.mode === 'play' || G.mode === 'dialogue'; if (play && !this.shot) { this.px = (this.px || 0) + i.lookX; this.py = (this.py || 0) + i.lookY; const e = 1 - Math.exp(-38 * dt), qx = this.px * e, qy = this.py * e; this.px -= qx; this.py -= qy; this.yaw -= qx; this.pitch = clamp(this.pitch + qy, -0.35, 1.2); if (i.zoom) this.want = clamp(this.want + i.zoom * 0.5, 3, 9); if (i.held.camL) this.yaw += dt * 2.4; if (i.held.camR) this.yaw -= dt * 2.4; }
    i.lookX = i.lookY = i.zoom = 0;
    /* swing round behind him, easing in and out, and leaving him be when he runs towards the camera */
    const auto = P.sp > 1 && i.lookIdle > (i.touch ? 0.9 : 1.8) && play && !G.region.fixedYaw && !G.region.fight?.on, d0 = wrapAngle(P.yaw + Math.PI - this.yaw); this.fol = damp(this.fol || 0, auto ? clamp((2.8 - Math.abs(d0)) / 0.8) : 0, auto ? 2.5 : 9, dt); if (auto) { this.yaw += clamp(d0, -1.2, 1.2) * dt * 0.95 * this.fol; this.pitch = damp(this.pitch, 0.24, 0.6 * this.fol, dt); }
    const fo = G.region.focus; if (fo && G.region.fight?.on && play && !this.shot && i.lookIdle > 0.7) { const ax = P.pos.x - fo.x, az = P.pos.z - fo.z; if (Math.hypot(ax, az) > 3) this.yaw += clamp(wrapAngle(Math.atan2(ax, az) - this.yaw), -1.6, 1.6) * Math.min(1, dt * 2.6); } /* keep the boss in view */
    const ty = P.pos.y + 1.25; this.t.x = damp(this.t.x, P.pos.x, 14, dt); this.t.z = damp(this.t.z, P.pos.z, 14, dt); this.ry = damp(this.ry ?? 9, P.body.grounded ? 8 : Math.abs(ty - this.t.y) > 1.4 ? 12 : 3.5, 10, dt); this.t.y = damp(this.t.y, ty, this.ry, dt);
    const want = (this.wd = damp(this.wd ?? this.want, this.want + clamp((P.sp - 3.5) / 2.5) * 0.5 + (G.region.camDist || 0), 4, dt)), cp = Math.cos(this.pitch), dx = Math.sin(this.yaw) * cp, dz = Math.cos(this.yaw) * cp, dy = Math.sin(this.pitch); const f = G.phys.ray(this.t.x, this.t.y, this.t.z, this.t.x + dx * want, this.t.y + dy * want, this.t.z + dz * want); const d = Math.max(0.9, want * f - 0.15); this.cur = f < 1 && d < this.cur ? damp(this.cur, d, 18, dt) : damp(this.cur, d, f < 1 ? 3.5 : 6, dt);
    p = this.tmp.set(this.t.x + dx * this.cur, this.t.y + dy * this.cur + 0.12, this.t.z + dz * this.cur); l = this._l ||= new THREE.Vector3(); l.copy(this.t); l.y += 0.12;
    if (this.shot) { const s = this.shot; s.t += dt; const k = s.dur ? smooth(s.t / s.dur) : 1, a = typeof s.pos === 'function' ? s.pos(s.t) : s.pos, b = typeof s.look === 'function' ? s.look(s.t) : s.look; p.set(lerp(s.p0.x, a[0], k), lerp(s.p0.y, a[1], k), lerp(s.p0.z, a[2], k)); l.set(lerp(s.l0.x, b[0], k), lerp(s.l0.y, b[1], k), lerp(s.l0.z, b[2], k)); }
    else if (this.back) { const s = this.back; s.t += dt; const k = smooth(s.t / s.dur); p.lerpVectors(s.p0, p.clone(), k); l.lerpVectors(s.l0, l.clone(), k); if (k >= 1) this.back = null; }
    c.position.copy(p); this.look.copy(l); if (this.sh > 0.01) { c.position.x += (Math.random() - 0.5) * this.sh * 0.5; c.position.y += (Math.random() - 0.5) * this.sh * 0.5; } c.lookAt(l); if (this.roll) c.rotateZ(this.roll);
    const fov = G.engine.baseFov + this.fov + clamp((P.sp - 6) * 1.2, 0, 5); if (Math.abs(fov - c.fov) > 0.05) { c.fov = damp(c.fov, fov, 5, dt); c.updateProjectionMatrix(); } P.hideNear = this.cur < 1.1;
  }
}
