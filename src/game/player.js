import * as THREE from 'three';
import { Actor, PETEY } from '../art/characters.js';
import { clamp, damp, dampAngle, wrapAngle } from '../core/util.js';
import { glowDot } from '../art/textures.js';
import { Builder } from '../art/builder.js';
import { Crowd } from '../art/crowd.js';

const JUMP = 9.2, G_UP = 25, G_DOWN = 33, RUN = 6.3;
/** Petey: acceleration, coyote time, jump buffering, variable height, optional double jump, stomping, ground slam, wall jump, roll and dive, and a balloon to glide on. */
export class Player {
  constructor(G) {
    this.G = G; this.body = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), r: 0.33, h: 1.35, step: 0.45, grounded: false }; this.pos = this.body.pos; this.vel = this.body.vel; this.actor = this.me = new Actor(PETEY); G.engine.scene.add(this.actor.group); this.yaw = Math.PI; this.coyote = 0; this.buf = 0; this.air = 0; this.inv = 0; this.canDouble = false; this.ctrl = true; this.emote = null; this.speedMul = 1; this.invertX = 1; this.invertY = 1; this.safe = { x: 0, y: 0, z: 0, yaw: 0 }; this.idle = 0; this.stepT = 0; this.fallFrom = 0;
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: glowDot(), color: 0x140828, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.renderOrder = 1; G.engine.scene.add(this.shadow);
    this.hp = 3; this.maxHp = 3;
  }
  place(p) { this.pos.set(p.x, p.y ?? 0, p.z); this.vel.set(0, 0, 0); this.fallFrom = this.pos.y; this.calm(); if (p.r !== undefined) { this.yaw = p.r; this.G.camera.snap(p.r + Math.PI); } this.body.grounded = false; this.body.ground = null; this.checkpoint(p); this.sync(0); }
  /** Be somebody else for a while: the same body, another person to look at. */
  as(a) { const n = a || this.me; if (n === this.actor) return; this.actor.group.visible = false; this.actor = n; n.group.visible = true; n.speed = 0; this.setEmote(null); }
  /** Drop every special move. */
  calm() { this.slam = this.rollT = this.burst = this.kickT = this.wallT = this.lifted = 0; this.dive = this.glide = this.airPress = false; this.lastWall = null; }
  checkpoint(p) { this.safe = { x: p.x, y: p.y ?? 0, z: p.z, r: p.r ?? this.yaw }; }
  sync(dt) { const a = this.actor; this.lift = dt ? damp(this.lift || 0, 0, 15, dt) : 0; a.group.position.copy(this.pos); a.group.position.y += this.lift; a.group.rotation.y = this.yaw; }
  setEmote(state, mood) { this.emote = state; if (mood) this.actor.setMood(mood); if (!state) this.actor.setMood('smile'); }
  bounce(v, fx = true) { this.vel.y = v; this.calm(); this.canDive = true; this.body.grounded = false; this.coyote = 0; this.jumping = false; this.canDouble = true; this.extra = this.G.boosts.air || 0; this.actor.sq = 0.3; if (fx) this.G.audio.sfx('bounce'); }
  hurt(from, msg) {
    if (this.inv > 0 || this.G.mode !== 'play' || this.G.race?.on) return false; if (this.G.region.spare?.('hit')) { this.inv = 1.4; this.actor.sq = -0.2; return false; } const G = this.G, soft = G.settings.gentle && G.region.fight?.on; this.graze = soft && !this.graze; if (!this.graze) this.hp--; this.inv = soft ? 2.6 : 1.6; this.calm(); G.audio.sfx('hurt'); G.camera.shake(0.35); const dx = this.pos.x - (from?.x ?? this.pos.x), dz = this.pos.z - (from?.z ?? this.pos.z), l = Math.hypot(dx, dz) || 1; const [kx, kz] = this.safeKnock(dx / l, dz / l); this.vel.set(kx * 6, 6, kz * 6); this.body.grounded = false; this.stun = 0.35; this.actor.setMood('shock'); G.fx.burst({ x: this.pos.x, y: this.pos.y + 0.8, z: this.pos.z }, { n: 14, color: [0xff6a8a, 0xffffff], kind: 1, size: 0.25 }); G.ui.hud(); if (this.hp <= 0) G.faint(); else if (msg) G.ui.toast(msg); return true;
  }
  /** Direction to be knocked in: away from the danger, but never off a ledge. */
  safeKnock(x, z) {
    const p = this.pos, ground = (a, b, d) => this.G.phys.heightBelow(p.x + a * d, p.z + b * d, p.y + 0.6) > p.y - 1.2;
    for (const t of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) { const s = Math.sin(t), c = Math.cos(t), a = x * c - z * s, b = x * s + z * c; if ([0.7, 1.5, 2.3, 3.2, 4].every((d) => ground(a, b, d))) return [a, b]; }
    return [0, 0];
  }
  fall() { const G = this.G; if (this.falling) return; if (G.race?.on) { G.race.retry(); return; } this.falling = true; if (!G.region.soft && !G.region.spare?.('fall')) this.hp--; G.audio.sfx('hurt'); G.ui.hud(); if (this.hp <= 0) { this.falling = false; G.faint(); return; } G.respawn().then(() => { this.falling = false; }); }
  /** Tuck, hang for a blink, then come down like a dropped bass amp. A jump right after landing goes extra high. */
  canSlam() { return !this.G.region.noSlam && !this.body.grounded && !this.slam && this.stun <= 0 && this.ctrl && this.coyote < 0 && ((h) => h > 0.6 && h < 60)(this.pos.y - this.G.phys.heightBelow(this.pos.x, this.pos.z, this.pos.y)); }
  startSlam() { this.slam = 0.16; this.jumping = false; this.buf = 0; this.flip = 0; this.G.audio.sfx('jump2'); this.G.fx.ring({ x: this.pos.x, y: this.pos.y + 0.5, z: this.pos.z }, { n: 12, color: 0xffd860, speed: 1.8, size: 0.13 }); }
  update(dt) {
    const G = this.G, b = this.body, v = this.vel, inp = G.input, a = this.actor; let mx = 0, mz = 0, mag = 0; this.inv = Math.max(0, this.inv - dt); this.stun = Math.max(0, (this.stun || 0) - dt); const can = this.ctrl && G.mode === 'play' && this.stun <= 0;
    if (can) { const ax = inp.axis(), cy = G.camera.yaw; this.sx = damp(this.sx || 0, ax.x, 26, dt); this.sy = damp(this.sy || 0, ax.y, 26, dt); const x = this.sx * this.invertX, y = this.sy * this.invertY; mag = Math.min(1, Math.hypot(x, y)); if (mag > 0.08) { const s = Math.sin(cy), c = Math.cos(cy); mx = (x * c + y * s); mz = (-x * s + y * c); this.idle = 0; if (this.emote && !this.lockEmote) this.setEmote(null); } else mag = 0; if (inp.hit('jump')) { this.buf = 0.13; if (!b.grounded && this.coyote <= 0) this.airPress = true; /* only a press made in the air can open the balloon */ } } else this.sx = this.sy = 0;
    if (this.script) { const s = this.script, dx = s.x - this.pos.x, dz = s.z - this.pos.z, d = Math.hypot(dx, dz); if (d < 0.14) { this.script = null; s.done(); } else { mag = s.sp ?? 0.5; mx = dx / d * mag; mz = dz / d * mag; } }
    let go = can && inp.hit('roll'); if (go && G.region.onRoll) { go = false; G.region.onRoll(); } const slide = this.moves(dt, can, mag, mx, mz, go); if (this.rollT > 0 || this.dive) { mx = this.rx; mz = this.rz; mag = 1; } else if (this.kickT > 0) { mx = this.rx * 0.9; mz = this.rz * 0.9; mag = 1; }
    if (this.slam) mx = mz = mag = 0; this.slamT = Math.max(0, (this.slamT || 0) - dt);
    const max = (RUN * this.speedMul + (this.burst || 0)) * (G.boosts.speed || 1) * (G.boosts.rush || 1) * (this.glide ? 1.06 : 1), tx = mx * max, tz = mz * max, acc = b.grounded ? (mag ? 11.5 : 13) : this.glide ? (mag ? 3.4 : 1.2) : (mag ? 6.5 : 1.6);
    this.wx = damp(this.wx || 0, tx, acc, dt); this.wz = damp(this.wz || 0, tz, acc, dt); if (this.stun <= 0) { v.x = damp(v.x, tx, acc, dt); v.z = damp(v.z, tz, acc, dt); }
    this.coyote = b.grounded ? 0.12 : this.coyote - dt; this.buf -= dt;
    if (b.grounded) this.airPress = false;
    if (this.buf > 0 && this.coyote > 0) { this.jump(this.slamT > 0 ? JUMP * 1.24 : JUMP); if (this.slamT > 0) { this.flip = 0.42; G.audio.sfx('bounce'); G.fx.ring(this.pos, { n: 16, color: 0xffd860, speed: 3 }); } } else if (!this.slam && this.buf > 0 && this.wallT > 0) this.kick(); else if (!this.slam && this.buf > 0 && !b.grounded && (this.springy() || this.extra > 0)) { this.buf = 0; if (this.springy()) this.canDouble = false; else this.extra--; v.y = JUMP * 0.92; this.jumping = true; this.flip = 0.42; G.audio.sfx('jump2'); G.fx.ring(this.pos, { n: 14, color: 0x9ae8ff, speed: 2.4 }); G.bus.emit('doublejump'); }
    if (this.jumping && !inp.held.jump && v.y > 3 && can && !G.auto) { v.y = 3; this.jumping = false; }
    if (this.body.grounded && !this.hidden) this.mingle(dt);
    this.balloon(dt, can); if (this.glide) v.y = damp(v.y, this.lifted || -1.9, this.lifted ? 3.2 : v.y > 0 ? 2.2 : 7, dt); else { v.y -= (v.y > 0 ? G_UP : G_DOWN) * dt; if (slide && v.y < -2.4) v.y = damp(v.y, -2.4, 14, dt); } if (v.y < -26) v.y = -26; if (this.slam) { v.x = damp(v.x, 0, 14, dt); v.z = damp(v.z, 0, 14, dt); if (this.slam > dt) { this.slam -= dt; v.y = 0.8; } else { this.slam = dt * 0.5; v.y = -25; if (Math.random() < 0.6) G.fx.one(this.pos.x, this.pos.y + 1, this.pos.z, 0, 3, 0, 0xffe08a, 0.2, 0.3, 0, 0, 1, 2); } } if (b.grounded && v.y < 0) v.y = -2;
    const wasG = b.grounded; if (wasG) this.fallFrom = this.pos.y; else this.fallFrom = Math.max(this.fallFrom, this.pos.y); const y0 = this.pos.y; G.phys.move(b, dt); if (wasG && b.grounded) { const up = this.pos.y - y0 - (b.pvy || 0) * dt; if (Math.abs(up) > 0.03 && Math.abs(up) < 0.6) this.lift = clamp((this.lift || 0) - up, -0.5, 0.5); } /* kerbs and steps: the body snaps, the picture glides */ this.yaw += b.carryYaw || 0; if (b.carryYaw && !inp.lookIdle) G.camera.yaw += 0;
    this.touchWall(dt, mx, mz, mag);
    if (b.landed) { if (this.dive) { this.dive = false; if (this.sp > 3) { this.rollT = 0.34; this.burst = Math.max(this.burst, 3); } } this.canDive = true; this.lastWall = null; }
    if (b.landed && this.slam) { this.slam = 0; this.slamT = 0.24; a.sq = -0.4; G.audio.sfx('slam'); G.camera.shake(0.26); G.fx.ring(this.pos, { n: 26, color: 0xffd860, speed: 6.5, size: 0.2, life: 0.45 }); G.fx.burst(this.pos, { n: 14, color: [0xffe6b0, 0xd8c0ff], speed: 3.4, size: 0.2, life: 0.5, up: 2.4 }); G.bus.emit('pound', { x: this.pos.x, y: this.pos.y, z: this.pos.z, on: b.ground }); }
    if (b.landed) { const h = this.fallFrom - this.pos.y; this.canDouble = true; this.extra = G.boosts.air || 0; a.sq = -clamp(b.impact * 0.022, 0.04, 0.34); if (b.impact > 5) { G.audio.sfx('land'); G.input.rumble(Math.min(0.55, b.impact * 0.018), 70, 0.1); a.play('land'); G.fx.ring(this.pos, { n: 10, color: 0xd8c0ff, speed: 1.6 + b.impact * 0.08, size: 0.11 }); } if (h > 25) { G.camera.shake(0.5); G.audio.sfx('boom'); G.bus.emit('bigfall', h); } if (b.ground?.bounce) this.bounce(b.ground.bounce); b.ground?.onLand?.(this); }
    if (b.grounded) this.extra = G.boosts.air || 0; if (b.ground?.onStand) b.ground.onStand(this, dt); if (b.grounded && !b.ground?.moving && !b.ground?.unsafe && b.pvx === 0 && !(this._st > 0)) { this._st = 0.5; if (G.region.autoSafe !== false) this.safe = { x: this.pos.x, y: this.pos.y, z: this.pos.z, r: this.yaw }; } this._st = (this._st || 0) - dt;
    if (this.pos.y < G.region.killY && G.mode === 'play') this.fall();
    const sp = Math.hypot(v.x, v.z); this.sp = sp; if (sp > 0.4 && mag > 0.05) { const t = Math.atan2(v.x, v.z), d = wrapAngle(t - this.yaw); a.lean = damp(a.lean, clamp(-d * 0.9, -0.5, 0.5), 8, dt); this.yaw = dampAngle(this.yaw, t, b.grounded ? 12 : 8, dt); } else a.lean = damp(a.lean, 0, 8, dt);
    if (this.faceTo && mag < 0.05) this.yaw = dampAngle(this.yaw, Math.atan2(this.faceTo.x - this.pos.x, this.faceTo.z - this.pos.z), 9, dt);
    // animation state
    this.flip = Math.max(0, (this.flip || 0) - dt); a.root.rotation.x = this.rollT > 0 && b.grounded ? (this.rollA = (this.rollA || 0) + dt * 15) % (Math.PI * 2) : this.slam > dt ? (1 - this.slam / 0.16) * Math.PI * 2 : this.flip > 0 ? (1 - this.flip / 0.42) * Math.PI * 2 : 0; a.root.position.y = this.rollT > 0 && b.grounded ? 0.42 - Math.cos(this.rollA) * 0.42 : this.flip > 0 ? Math.sin((1 - this.flip / 0.42) * Math.PI) * 0.35 : 0; a.speed = sp;
    if (this.emote && (b.grounded || this.lockEmote)) a.play(this.emote); else if (this.stun > 0) a.play('hurt'); else if (this.slam) a.play('slam'); else if (this.rollT > 0 && b.grounded) a.play('roll'); else if (this.glide) a.play('glide'); else if (this.dive) a.play('dive'); else if (slide) a.play('wall'); else if (!b.grounded && this.coyote < 0.04) a.play(this.flip > 0 ? 'flip' : v.y > 1 ? 'jump' : 'fall'); else if (sp > 0.5) a.play('move'); else if (a.state !== 'land') { a.play('idle'); this.idle += dt; }
    if (this.stun <= 0 && a.face.mood === 'shock' && !this.emote && this.inv < 1) a.setMood('smile');
    if (b.grounded && sp > 2) { this.stepT -= dt * sp; if (this.stepT < 0) { this.stepT = 2.3; G.audio.sfx('step'); if (sp > 5.5) G.fx.burst(this.pos, { n: 2, color: 0xc0a0e0, speed: 0.6, size: 0.12, life: 0.35, grav: -1, up: 0.4, i: 0.5 }); } }
    a.group.visible = !(this.inv > 0 && this.inv < 1.3 && Math.floor(this.inv * 14) % 2) && !this.hidden && !this.form && !(this.hideNear && G.mode === 'play'); this.sync(dt); a.update(dt);
    const gy = G.phys.heightBelow(this.pos.x, this.pos.z, this.pos.y + 0.1), hh = this.pos.y - gy; this.shadow.visible = gy > -100 && !this.hidden; this.shadow.position.set(this.pos.x, gy + 0.03, this.pos.z); this.shadow.material.opacity = clamp(0.8 - hh * 0.05, 0.25, 0.8); this.shadow.scale.setScalar(clamp(1 - hh * 0.03, 0.55, 1));
  }
  /** Roll on the ground, dive in the air. One dive per jump; rolls need a breath in between. */
  moves(dt, can, mag, mx, mz, go) {
    const G = this.G, b = this.body, v = this.vel; this.rollT = Math.max(0, (this.rollT || 0) - dt); this.rollCd = Math.max(0, (this.rollCd || 0) - dt); this.kickT = Math.max(0, (this.kickT || 0) - dt); this.burst = Math.max(0, (this.burst || 0) - dt * (this.rollT > 0 ? 3.5 : b.grounded ? 14 : 2.5));
    if (!can) { this.rollT = this.kickT = 0; this.dive = false; return false; }
    if (go && !this.slam && (b.grounded ? this.rollCd <= 0 : this.canDive !== false && !this.dive)) {
      const l = Math.hypot(mx, mz), q = l > 0.1 ? 1 / l : 0; this.rx = q ? mx * q : Math.sin(this.yaw); this.rz = q ? mz * q : Math.cos(this.yaw); this.burst = 4.4; this.kickT = 0; this.yaw = Math.atan2(this.rx, this.rz); const s = RUN * 1.6 * (G.boosts.speed || 1);
      v.x = this.rx * s; v.z = this.rz * s; this.flip = 0; if (b.grounded) { this.rollT = 0.46; this.rollCd = 0.95; this.rollA = 0; this.actor.sq = -0.15; } else { this.dive = true; this.diveT = 0; this.canDive = false; this.glide = this.airPress = false; this.jumping = false; v.y = Math.max(v.y * 0.4, 4.6); }
      G.audio.sfx('roll'); G.fx.burst(this.pos, { n: 8, color: [0xffffff, 0xd8c0ff], speed: 2, size: 0.2, life: 0.4, up: 1 }); G.bus.emit(b.grounded ? 'roll' : 'dive');
    }
    if ((this.rollT > 0 || this.dive) && mag > 0.2) { const l = Math.hypot(mx, mz) || 1, k = 1 - Math.exp(-(this.dive ? 2.4 : 3.6) * dt); this.rx += (mx / l - this.rx) * k; this.rz += (mz / l - this.rz) * k; const n = Math.hypot(this.rx, this.rz) || 1; this.rx /= n; this.rz /= n; } /* steer it a little */
    if (this.dive) this.diveT += dt; if (this.dive && (b.wall || this.slam || this.stun > 0)) this.dive = false;
    return !b.grounded && this.wallT > 0.06 && this.pushing && !this.slam && v.y < 0 && !this.glide;
  }
  /** Remember the last real wall Petey leaned on. Invisible park limits and waist-high things do not count. */
  touchWall(dt, mx, mz, mag) {
    const b = this.body, w = b.wall; this.wallT = b.grounded ? 0 : Math.max(0, (this.wallT || 0) - dt); if (b.grounded || !w || this.slam || this.G.region.still) return; if (w.noKick || w.y1 - w.y0 > 18 || w.y1 < this.pos.y + 0.9 || w.y0 > this.pos.y + 0.7) return;
    this.pushing = mag > 0.2 && mx * b.wnx + mz * b.wnz < -0.25; if (!this.pushing && this.kickT > 0) return; this.wnx = b.wnx; this.wnz = b.wnz; const L = this.lastWall; if (L && L.nx * b.wnx + L.nz * b.wnz > 0.5) { this.wallT = 0; return; } /* the same face again: slide off */ this.wallT = 0.16;
    if (this.pushing && this.vel.y < -1) { this.yaw = dampAngle(this.yaw, Math.atan2(-b.wnx, -b.wnz), 14, dt); if (Math.random() < dt * 20) this.G.fx.one(this.pos.x - b.wnx * 0.3, this.pos.y + 0.2, this.pos.z - b.wnz * 0.3, b.wnx * 0.5, 1, b.wnz * 0.5, 0xd8c0ff, 0.14, 0.4, 0, 0, 0, 2); }
  }
  kick() {
    const v = this.vel, G = this.G; this.buf = 0; this.wallT = 0; this.lastWall = { nx: this.wnx, nz: this.wnz }; this.rx = this.wnx; this.rz = this.wnz; this.kickT = 0.2; this.dive = false; this.glide = false; this.canDive = true; this.canDouble = true; this.airPress = false; v.x = this.wnx * RUN * 1.08; v.z = this.wnz * RUN * 1.08; v.y = JUMP * 1.0; this.jumping = true; this.yaw = Math.atan2(this.wnx, this.wnz); this.actor.sq = 0.2; this.fallFrom = this.pos.y;
    G.audio.sfx('jump', 0.3); G.audio.sfx('step'); G.fx.ring({ x: this.pos.x - this.wnx * 0.3, y: this.pos.y + 0.4, z: this.pos.z - this.wnz * 0.3 }, { n: 12, color: 0xffd8f4, speed: 2.2 }); G.bus.emit('walljump');
  }
  /** Is there a second jump left, and has he got the shoes for it? */
  springy() { const G = this.G; return this.canDouble && !!(G.region.moves ? G.region.moves.double : G.boosts.double || this.form); }
  /** People do not stop Petey, but he slips round them instead of walking through them. */
  mingle(dt) {
    const G = this.G, p = this.pos; if (G.mode !== 'play' || G.race?.on || this.falling || G.region.still) return; const k = Math.min(1, dt * 26), away = (x, y, z) => { const dx = p.x - x, dz = p.z - z; if (dx > 0.55 || dx < -0.55 || dz > 0.55 || dz < -0.55 || Math.abs(p.y - y) > 1.2) return; const d = Math.hypot(dx, dz); if (d >= 0.55) return; const n = (0.55 - d) * k, a = d > 0.02 ? 1 / d : 0; p.x += (a ? dx * a : -this.rz || 0.7) * n; p.z += (a ? dz * a : this.rx || 0.7) * n; /* and a little to the side, so he never sticks to someone standing in the way */ const s = dx * this.vel.z - dz * this.vel.x > 0 ? 1 : -1, v = Math.max(1, Math.hypot(this.vel.x, this.vel.z)); p.x += this.vel.z / v * s * n * 0.8; p.z -= this.vel.x / v * s * n * 0.8; };
    for (const c of Crowd.all) { if (!c.group.visible || c.group.parent !== G.region.group) continue; for (const q of c.list) if (!q.gone) away(q.x, q.y || 0, q.z); }
    for (const a of Actor.all) { if (a === this.actor || a === G.race?.yet || a.thin || !a.group.visible || a.group.parent !== G.region.group) continue; const q = a.group.position; away(q.x, q.y, q.z); }
  }
  /** Swift's balloon: press jump in the air and keep hold of it. `lifted` is set by updraughts. */
  balloon(dt, can) {
    const G = this.G, v = this.vel, on = can && !!G.state.flags.balloon && !G.region.moves && !G.region.still && !this.form && !this.body.grounded && !this.slam && !(this.dive && this.diveT < 0.22) && this.airPress && G.input.held.jump && (this.glide || (v.y < 1 && this.flip <= 0.1)); if (on && !this.glide) { v.y = Math.max(v.y, -5); G.audio.sfx('inflate'); G.bus.emit('glide'); } if (!on) this.lifted = 0; this.glide = on; if (on) { this.dive = false; this.fallFrom = this.pos.y; }
    this.bk = damp(this.bk || 0, on ? 1 : 0, on ? 13 : 20, dt); if (this.bk > 0.02 && !this.bal) this.actor.group.add((this.bal = this.makeBalloon())); const m = this.bal; if (!m) return; m.visible = this.bk > 0.02 && !this.hidden; if (!m.visible) return; const k = this.bk * (1 + Math.sin(this.bk * Math.PI) * 0.25); m.scale.setScalar(k); m.position.set(0, 1.52, 0.02); m.rotation.set(Math.sin(G.t * 2.1) * 0.07 - Math.min(0.35, this.sp * 0.04), 0, Math.sin(G.t * 1.7) * 0.09);
  }
  makeBalloon(c = 0xff4f6a) { const b = new Builder(this.G.park, 'glider'), g = new THREE.Group(); b.sph(0, 1.5, 0, 0.62, c, { mat: 'gloss', s: [1, 1.14, 1], seg: 20 }); b.cone(0, 0.72, 0, 0.13, 0.14, c, { seg: 10 }); b.star(0, 1.55, 0.6, 0.26, 0xffffff, { mat: 'gloss', t: 0.12 }); b.star(0, 1.55, -0.6, 0.26, 0xffffff, { mat: 'gloss', t: 0.12, yaw: Math.PI }); b.rod([0, 0.75, 0], [0, 0, 0], 0.014, 0xffffff, { seg: 5 }); b.finish(g); return g; }
  jump(v) { this.buf = 0; this.coyote = 0; this.vel.y = v + Math.max(0, this.body.pvy || 0) * 0.5; this.vel.x += (this.body.pvx || 0) * 0.6; this.vel.z += (this.body.pvz || 0) * 0.6; this.body.grounded = false; this.jumping = true; this.canDouble = true; this.actor.sq = 0.2; this.G.audio.sfx('jump', Math.random() * 0.12); this.G.bus.emit('jump'); }
  /** Cutscene helper: walk to a point. */
  walkTo(x, z, sp = 0.5) { return new Promise((done) => { this.script = { x, z, sp, done }; }); }
}
