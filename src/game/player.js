import * as THREE from 'three';
import { Actor, PETEY } from '../art/characters.js';
import { clamp, damp, dampAngle, wrapAngle } from '../core/util.js';
import { glowDot } from '../art/textures.js';

const JUMP = 9.2, G_UP = 25, G_DOWN = 33, RUN = 6.3;
/** Petey: acceleration, coyote time, jump buffering, variable height, optional double jump, stomping, ground slam. */
export class Player {
  constructor(G) {
    this.G = G; this.body = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), r: 0.33, h: 1.35, step: 0.45, grounded: false }; this.pos = this.body.pos; this.vel = this.body.vel; this.actor = new Actor(PETEY); G.engine.scene.add(this.actor.group); this.yaw = Math.PI; this.coyote = 0; this.buf = 0; this.air = 0; this.inv = 0; this.canDouble = false; this.ctrl = true; this.emote = null; this.speedMul = 1; this.invertX = 1; this.invertY = 1; this.safe = { x: 0, y: 0, z: 0, yaw: 0 }; this.idle = 0; this.stepT = 0; this.fallFrom = 0;
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: glowDot(), color: 0x140828, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.renderOrder = 1; G.engine.scene.add(this.shadow);
    this.hp = 3; this.maxHp = 3;
  }
  place(p) { this.pos.set(p.x, p.y ?? 0, p.z); this.vel.set(0, 0, 0); this.slam = 0; if (p.r !== undefined) { this.yaw = p.r; this.G.camera.snap(p.r + Math.PI); } this.body.grounded = false; this.body.ground = null; this.checkpoint(p); this.sync(0); }
  checkpoint(p) { this.safe = { x: p.x, y: p.y ?? 0, z: p.z, r: p.r ?? this.yaw }; }
  sync(dt) { const a = this.actor; this.lift = dt ? damp(this.lift || 0, 0, 15, dt) : 0; a.group.position.copy(this.pos); a.group.position.y += this.lift; a.group.rotation.y = this.yaw; }
  setEmote(state, mood) { this.emote = state; if (mood) this.actor.setMood(mood); if (!state) this.actor.setMood('smile'); }
  bounce(v, fx = true) { this.vel.y = v; this.slam = 0; this.body.grounded = false; this.coyote = 0; this.jumping = false; this.canDouble = true; this.actor.sq = 0.3; if (fx) this.G.audio.sfx('bounce'); }
  hurt(from, msg) {
    if (this.inv > 0 || this.G.mode !== 'play') return false; const G = this.G; this.hp--; this.inv = 1.6; this.slam = 0; G.audio.sfx('hurt'); G.camera.shake(0.35); const dx = this.pos.x - (from?.x ?? this.pos.x), dz = this.pos.z - (from?.z ?? this.pos.z), l = Math.hypot(dx, dz) || 1; const [kx, kz] = this.safeKnock(dx / l, dz / l); this.vel.set(kx * 6, 6, kz * 6); this.body.grounded = false; this.stun = 0.35; this.actor.setMood('shock'); G.fx.burst({ x: this.pos.x, y: this.pos.y + 0.8, z: this.pos.z }, { n: 14, color: [0xff6a8a, 0xffffff], kind: 1, size: 0.25 }); G.ui.hud(); if (this.hp <= 0) G.faint(); else if (msg) G.ui.toast(msg); return true;
  }
  /** Direction to be knocked in: away from the danger, but never off a ledge. */
  safeKnock(x, z) {
    const p = this.pos, ground = (a, b, d) => this.G.phys.heightBelow(p.x + a * d, p.z + b * d, p.y + 0.6) > p.y - 1.2;
    for (const t of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) { const s = Math.sin(t), c = Math.cos(t), a = x * c - z * s, b = x * s + z * c; if ([0.7, 1.5, 2.3, 3.2, 4].every((d) => ground(a, b, d))) return [a, b]; }
    return [0, 0];
  }
  fall() { const G = this.G; if (this.falling) return; this.falling = true; if (!G.region.soft) this.hp--; G.audio.sfx('hurt'); G.ui.hud(); if (this.hp <= 0) { this.falling = false; G.faint(); return; } G.respawn().then(() => { this.falling = false; }); }
  /** Tuck, hang for a blink, then come down like a dropped bass amp. A jump right after landing goes extra high. */
  canSlam() { return !this.body.grounded && !this.slam && this.stun <= 0 && this.ctrl && this.coyote < 0 && ((h) => h > 0.6 && h < 60)(this.pos.y - this.G.phys.heightBelow(this.pos.x, this.pos.z, this.pos.y)); }
  startSlam() { this.slam = 0.16; this.jumping = false; this.buf = 0; this.flip = 0; this.G.audio.sfx('jump2'); this.G.fx.ring({ x: this.pos.x, y: this.pos.y + 0.5, z: this.pos.z }, { n: 12, color: 0xffd860, speed: 1.8, size: 0.13 }); }
  update(dt) {
    const G = this.G, b = this.body, v = this.vel, inp = G.input, a = this.actor; let mx = 0, mz = 0, mag = 0; this.inv = Math.max(0, this.inv - dt); this.stun = Math.max(0, (this.stun || 0) - dt); const can = this.ctrl && G.mode === 'play' && this.stun <= 0;
    if (can) { const ax = inp.axis(), cy = G.camera.yaw; this.sx = damp(this.sx || 0, ax.x, 26, dt); this.sy = damp(this.sy || 0, ax.y, 26, dt); const x = this.sx * this.invertX, y = this.sy * this.invertY; mag = Math.min(1, Math.hypot(x, y)); if (mag > 0.08) { const s = Math.sin(cy), c = Math.cos(cy); mx = (x * c + y * s); mz = (-x * s + y * c); this.idle = 0; if (this.emote && !this.lockEmote) this.setEmote(null); } else mag = 0; if (inp.hit('jump')) this.buf = 0.13; } else this.sx = this.sy = 0;
    if (this.script) { const s = this.script, dx = s.x - this.pos.x, dz = s.z - this.pos.z, d = Math.hypot(dx, dz); if (d < 0.14) { this.script = null; s.done(); } else { mag = s.sp ?? 0.5; mx = dx / d * mag; mz = dz / d * mag; } }
    if (this.slam) mx = mz = mag = 0; this.slamT = Math.max(0, (this.slamT || 0) - dt);
    const max = RUN * this.speedMul * (G.boosts.speed || 1), tx = mx * max, tz = mz * max, acc = b.grounded ? (mag ? 11.5 : 13) : (mag ? 6.5 : 1.6);
    this.wx = damp(this.wx || 0, tx, acc, dt); this.wz = damp(this.wz || 0, tz, acc, dt); if (this.stun <= 0) { v.x = damp(v.x, tx, acc, dt); v.z = damp(v.z, tz, acc, dt); }
    this.coyote = b.grounded ? 0.12 : this.coyote - dt; this.buf -= dt;
    if (this.buf > 0 && this.coyote > 0) { this.jump(this.slamT > 0 ? JUMP * 1.24 : JUMP); if (this.slamT > 0) { this.flip = 0.42; G.audio.sfx('bounce'); G.fx.ring(this.pos, { n: 16, color: 0xffd860, speed: 3 }); } } else if (!this.slam && this.buf > 0 && this.canDouble && G.boosts.double && !b.grounded) { this.buf = 0; this.canDouble = false; v.y = JUMP * 0.92; this.jumping = true; this.flip = 0.42; G.audio.sfx('jump2'); G.fx.ring(this.pos, { n: 14, color: 0x9ae8ff, speed: 2.4 }); G.bus.emit('doublejump'); }
    if (this.jumping && !inp.held.jump && v.y > 3 && can && !G.auto) { v.y = 3; this.jumping = false; }
    v.y -= (v.y > 0 ? G_UP : G_DOWN) * dt; if (v.y < -26) v.y = -26; if (this.slam) { v.x = damp(v.x, 0, 14, dt); v.z = damp(v.z, 0, 14, dt); if (this.slam > dt) { this.slam -= dt; v.y = 0.8; } else { this.slam = dt * 0.5; v.y = -25; if (Math.random() < 0.6) G.fx.one(this.pos.x, this.pos.y + 1, this.pos.z, 0, 3, 0, 0xffe08a, 0.2, 0.3, 0, 0, 1, 2); } } if (b.grounded && v.y < 0) v.y = -2;
    const wasG = b.grounded; if (wasG) this.fallFrom = this.pos.y; else this.fallFrom = Math.max(this.fallFrom, this.pos.y); const y0 = this.pos.y; G.phys.move(b, dt); if (wasG && b.grounded) { const up = this.pos.y - y0 - (b.pvy || 0) * dt; if (Math.abs(up) > 0.03 && Math.abs(up) < 0.6) this.lift = clamp((this.lift || 0) - up, -0.5, 0.5); } /* kerbs and steps: the body snaps, the picture glides */ this.yaw += b.carryYaw || 0; if (b.carryYaw && !inp.lookIdle) G.camera.yaw += 0;
    if (b.landed && this.slam) { this.slam = 0; this.slamT = 0.24; a.sq = -0.4; G.audio.sfx('slam'); G.camera.shake(0.26); G.fx.ring(this.pos, { n: 26, color: 0xffd860, speed: 6.5, size: 0.2, life: 0.45 }); G.fx.burst(this.pos, { n: 14, color: [0xffe6b0, 0xd8c0ff], speed: 3.4, size: 0.2, life: 0.5, up: 2.4 }); G.bus.emit('pound', { x: this.pos.x, y: this.pos.y, z: this.pos.z, on: b.ground }); }
    if (b.landed) { const h = this.fallFrom - this.pos.y; this.canDouble = true; a.sq = -clamp(b.impact * 0.022, 0.04, 0.34); if (b.impact > 5) { G.audio.sfx('land'); a.play('land'); G.fx.ring(this.pos, { n: 10, color: 0xd8c0ff, speed: 1.6 + b.impact * 0.08, size: 0.11 }); } if (h > 25) { G.camera.shake(0.5); G.audio.sfx('boom'); G.bus.emit('bigfall', h); } if (b.ground?.bounce) this.bounce(b.ground.bounce); b.ground?.onLand?.(this); }
    if (b.ground?.onStand) b.ground.onStand(this, dt); if (b.grounded && !b.ground?.moving && !b.ground?.unsafe && b.pvx === 0 && !(this._st > 0)) { this._st = 0.5; if (G.region.autoSafe !== false) this.safe = { x: this.pos.x, y: this.pos.y, z: this.pos.z, r: this.yaw }; } this._st = (this._st || 0) - dt;
    if (this.pos.y < G.region.killY && G.mode === 'play') this.fall();
    const sp = Math.hypot(v.x, v.z); this.sp = sp; if (sp > 0.4 && mag > 0.05) { const t = Math.atan2(v.x, v.z), d = wrapAngle(t - this.yaw); a.lean = damp(a.lean, clamp(-d * 0.9, -0.5, 0.5), 8, dt); this.yaw = dampAngle(this.yaw, t, b.grounded ? 12 : 8, dt); } else a.lean = damp(a.lean, 0, 8, dt);
    if (this.faceTo && mag < 0.05) this.yaw = dampAngle(this.yaw, Math.atan2(this.faceTo.x - this.pos.x, this.faceTo.z - this.pos.z), 9, dt);
    // animation state
    this.flip = Math.max(0, (this.flip || 0) - dt); a.root.rotation.x = this.slam > dt ? (1 - this.slam / 0.16) * Math.PI * 2 : this.flip > 0 ? (1 - this.flip / 0.42) * Math.PI * 2 : 0; a.root.position.y = this.flip > 0 ? Math.sin((1 - this.flip / 0.42) * Math.PI) * 0.35 : 0; a.speed = sp;
    if (this.emote && (b.grounded || this.lockEmote)) a.play(this.emote); else if (this.stun > 0) a.play('hurt'); else if (this.slam) a.play('slam'); else if (!b.grounded && this.coyote < 0.04) a.play(this.flip > 0 ? 'flip' : v.y > 1 ? 'jump' : 'fall'); else if (sp > 0.5) a.play('move'); else if (a.state !== 'land') { a.play('idle'); this.idle += dt; }
    if (this.stun <= 0 && a.face.mood === 'shock' && !this.emote && this.inv < 1) a.setMood('smile');
    if (b.grounded && sp > 2) { this.stepT -= dt * sp; if (this.stepT < 0) { this.stepT = 2.3; G.audio.sfx('step'); if (sp > 5.5) G.fx.burst(this.pos, { n: 2, color: 0xc0a0e0, speed: 0.6, size: 0.12, life: 0.35, grav: -1, up: 0.4, i: 0.5 }); } }
    a.group.visible = !(this.inv > 0 && this.inv < 1.3 && Math.floor(this.inv * 14) % 2) && !this.hidden && !(this.hideNear && G.mode === 'play'); this.sync(dt); a.update(dt);
    const gy = G.phys.heightBelow(this.pos.x, this.pos.z, this.pos.y + 0.1), hh = this.pos.y - gy; this.shadow.visible = gy > -100 && !this.hidden; this.shadow.position.set(this.pos.x, gy + 0.03, this.pos.z); this.shadow.material.opacity = clamp(0.8 - hh * 0.05, 0.25, 0.8); this.shadow.scale.setScalar(clamp(1 - hh * 0.03, 0.55, 1));
  }
  jump(v) { this.buf = 0; this.coyote = 0; this.vel.y = v + Math.max(0, this.body.pvy || 0) * 0.5; this.vel.x += (this.body.pvx || 0) * 0.6; this.vel.z += (this.body.pvz || 0) * 0.6; this.body.grounded = false; this.jumping = true; this.canDouble = true; this.actor.sq = 0.2; this.G.audio.sfx('jump', Math.random() * 0.12); this.G.bus.emit('jump'); }
  /** Cutscene helper: walk to a point. */
  walkTo(x, z, sp = 0.5) { return new Promise((done) => { this.script = { x, z, sp, done }; }); }
}
