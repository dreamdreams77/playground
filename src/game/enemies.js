import * as THREE from 'three';
import { sculpt, S } from '../art/sdf.js';
import { M } from '../art/materials.js';
import { Builder } from '../art/builder.js';
import { damp, dampAngle, clamp } from '../core/util.js';

let geo, mats, spikes, spring, lid, tub, seam, mask, sack, ballG, spotM; const tinted = {};
/** Body colours at the feet and at the ears. */
const TINT = { gloom: [[0.09, 0.03, 0.2], [0.25, 0.08, 0.6]], hopper: [[0.02, 0.12, 0.16], [0.08, 0.55, 0.5]], spiky: [[0.2, 0.03, 0.05], [0.62, 0.08, 0.14]], gold: [[0.55, 0.2, 0.02], [1.5, 0.95, 0.2]], smidge: [[0.2, 0.08, 0.5], [0.72, 0.42, 1.1]], guard: [[0.03, 0.06, 0.22], [0.14, 0.34, 0.95]], thrower: [[0.26, 0.06, 0.02], [1.05, 0.42, 0.07]], splitter: [[0.28, 0.02, 0.16], [1.0, 0.2, 0.62]], mini: [[0.32, 0.03, 0.2], [1.1, 0.32, 0.75]], thief: [[0.03, 0.03, 0.07], [0.2, 0.22, 0.36]] };
const paint = (kind) => { if (tinted[kind]) return tinted[kind]; const g = geo.clone(), p = g.attributes.position, [a, b] = TINT[kind], c = []; for (let i = 0; i < p.count; i++) { const t = clamp(p.getY(i)); c.push(...a.map((v, k) => v + (b[k] - v) * t)); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return (tinted[kind] = g); };
const part = (make) => { const b = new Builder({ phys: null, lights: [], atlas: null }, 'part'), g = new THREE.Group(); make(b); b.finish(g); return g; };
/** What each kind carries around with it. */
const EXTRA = {
  guard(g) { lid ||= part((b) => { b.lathe([[0, 0.1], [0.12, 0.13], [0.2, 0.05], [0.46, 0], [0.62, -0.03], [0.62, -0.055], [0.44, -0.03], [0, 0.03]], 0, 0, 0, 0xffc23a, { mat: 'gloss', seg: 26 }); for (const r of [0.3, 0.42, 0.53]) b.torus(0, 0.028 - r * 0.05, 0, r, 0.008, 0xb87a1a, { mat: 'metal', rx: Math.PI / 2, seg: 26, rs: 4 }); b.sph(0, 0.15, 0, 0.06, 0xd8303a, { mat: 'gloss', seg: 10 }); }); const s = lid.clone(); s.position.set(0, 0.98, 0); s.rotation.x = 0.08; g.add(s); g.userData.lid = s; },
  thrower(g) { tub ||= part((b) => { b.cyl(0, 0, 0, 0.15, 0.26, 0xfff2e0, { r2: 0.21, mat: 'gloss', seg: 14 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.box(Math.sin(a) * 0.182, 0.01, Math.cos(a) * 0.182, 0.07, 0.24, 0.012, 0xe23a3a, { yaw: a, rx: 0.21, mat: 'gloss' }); } for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.045 * Math.sqrt(i); b.sph(Math.cos(a) * r, 0.27 + (9 - i) * 0.008, Math.sin(a) * r, 0.062, i % 3 ? 0xfff0c0 : 0xffd878, { seg: 7 }); } }); const s = tub.clone(); s.position.set(0, 0.72, -0.02); s.rotation.x = -0.12; g.add(s); g.userData.tub = s; },
  splitter(g) { seam ||= part((b) => { for (let i = 0; i < 7; i++) { const a = 0.15 + i * 0.27; b.box(0, 0.36 + Math.cos(a) * 0.365, Math.sin(a) * 0.385, 0.13, 0.03, 0.03, 0xffe36a, { rx: a, mat: 'glow', i: 1.1 }); } }); g.add(seam.clone()); for (const c of g.children) if (c.isMesh) { c.position.x *= 1.25; } g.children[0].scale.x = 1.28; },
  thief(g) { mask ||= part((b) => { b.torus(0, 0.46, 0, 0.375, 0.07, 0xe8362e, { rx: Math.PI / 2, s: [1, 0.97, 1.15], seg: 22, rs: 6 }); b.box(0.1, 0.34, -0.42, 0.07, 0.2, 0.03, 0xe8362e, { rz: 0.4, rx: 0.4 }); b.box(-0.06, 0.32, -0.42, 0.07, 0.22, 0.03, 0xc82a26, { rz: -0.3, rx: 0.4 }); }); g.add(mask.clone()); for (const c of g.children) if (c.isMesh && c.material === mats.eye) c.position.z += 0.115; sack ||= part((b) => { b.sph(0, 0, 0, 0.26, 0xd8a868, { s: [1, 1.05, 0.95], c2: 0x8a5a30, seg: 12 }); b.cone(0, 0.2, 0, 0.12, 0.2, 0xd8a868, { rx: 0 }); b.torus(0, 0.24, 0, 0.075, 0.025, 0x8a2a3a, { rx: Math.PI / 2, seg: 12 }); b.star(0, 0, -0.25, 0.12, 0xffd860, { t: 0.1, yaw: Math.PI, mat: 'metal' }); }); const s = sack.clone(); s.position.set(0.12, 0.62, -0.38); s.scale.setScalar(0.45); g.add(s); g.userData.sack = s; },
};
export function gloom(kind = 'gloom') {
  if (!geo) { const { ell, cap } = S, g = sculpt([ell([0, 0.36, 0], [0.4, 0.36, 0.38]), cap([0.14, 0.62, 0], [0.24, 0.92, -0.05], 0.09, 0.03, { k: 0.12 }), cap([-0.14, 0.62, 0], [-0.24, 0.92, -0.05], 0.09, 0.03, { k: 0.12 }), ...[0, 1, 2, 3, 4, 5].map((i) => ell([Math.sin(i * 1.047) * 0.3, 0.1, Math.cos(i * 1.047) * 0.3], [0.14, 0.12, 0.14], { k: 0.1 }))], 0.055); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.N, 3)); geo.setIndex(g.I); mats = { eye: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.4, 0.4) }), mouth: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.4, 1.5) }) }; }
  const g = new THREE.Group(), body = new THREE.Mesh(paint(kind), M.skin); body.castShadow = true; g.add(body); const e = new THREE.SphereGeometry(1, 10, 8); for (const s of [-1, 1]) { const m = new THREE.Mesh(e, mats.eye); m.scale.set(0.075, 0.1, 0.04); m.position.set(s * 0.14, 0.46, 0.335); m.rotation.z = s * 0.35; g.add(m); } const t = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), mats.mouth); t.position.set(0, 0.27, 0.37); t.rotation.z = Math.PI; g.add(t);
  if (kind === 'spiky') { spikes ||= part((b) => { for (const [x, y, z, rx, rz] of [[0, 0.7, 0, 0, 0], [0.24, 0.6, 0.02, 0, -0.7], [-0.24, 0.6, 0.02, 0, 0.7], [0, 0.6, 0.2, 0.7, 0], [0, 0.6, -0.22, -0.7, 0], [0.34, 0.4, -0.12, -0.3, -1.25], [-0.34, 0.4, -0.12, -0.3, 1.25]]) { b.cone(x, y, z, 0.1, 0.34, 0xffb42a, { mat: 'gloss', rx, rz, seg: 8, c2: 0xfff2d0 }); } }); g.add(spikes.clone()); }
  if (kind === 'hopper') { spring ||= part((b) => { for (let i = 0; i < 4; i++) b.torus(0, -0.02 - i * 0.075, 0, 0.17 - i * 0.012, 0.028, 0xffd24a, { mat: 'metal', rx: Math.PI / 2, seg: 14, rs: 5 }); b.cyl(0, -0.31, 0, 0.17, 0.05, 0x2a6a70, { mat: 'gloss', seg: 14 }); }); const s = spring.clone(); g.add(s); g.userData.spring = s; for (const c of g.children) if (c !== s) c.position.y += 0.3; }
  EXTRA[kind]?.(g); return g;
}
/** A line about each of the awkward ones, the first time Petey meets it. */
const MEET = {
  guard: ['A gloom with a lid', 'Jumping on it only makes it ring. Roll into it, down where the lid isn’t.'],
  thrower: ['Popcorn, incoming', 'It throws where you are going to be. Roll into the popcorn to send it back.'],
  splitter: ['A gloom with a zip', 'There are two more inside, and they are quicker. Don’t stand still.'],
  thief: ['Hold on to your coins!', 'It wants your coins, not your hearts. It runs fast, but it gets tired.'],
};
/** How far each can see, and what it drops. */
const SEE = { thrower: 11, thief: 9 }, DROP = { gloom: 2, hopper: 3, spiky: 4, gold: 0, guard: 4, thrower: 4, splitter: 1, mini: 1, thief: 3 }, FULL = 8, BALL_G = 15;
/**
 * Glooms: static from between the worlds, and the only ones who can see Petey.
 *  gloom     wanders and gives chase; one good stomp is enough
 *  hopper    crouches, then springs at Petey; run underneath it or bounce on it while it crouches
 *  spiky     hurts to stomp; it takes a ground slam
 *  guard     holds a cymbal over its head: a stomp rings and bounces off, a roll or a dive bowls it over, a slam knocks the cymbal away
 *  thrower   keeps its distance and lobs popcorn; roll into the popcorn and it goes back where it came from
 *  splitter  two small quick ones in one skin
 *  thief     takes some coins and runs; it has to stop for breath, and then it gives them back
 *  gold      runs away and is worth catching (see events.js)
 * A dizzy gloom (see chords.js) hurts nobody, drops whatever it was hiding behind, and can simply be jumped on.
 */
export class Enemies {
  constructor(G) { this.G = G; this.list = []; this.shots = []; G.bus.on('pound', (p) => { const w = 2.5 * (G.boosts.wide || 1); for (const e of [...this.list]) if (this.awake(e) && Math.hypot(e.g.position.x - p.x, e.g.position.z - p.z) < w + 0.3 * (e.size - 1) && Math.abs(e.g.position.y - p.y) < 1.3) this.hit(e, 'pound'); }); }
  /** Here, up and about. */
  awake(e) { return e.R === this.G.region && !(e.dead > 0) && !e.free && !e.idle && e.g.visible; }
  add(R, x, y, z, o = {}) {
    const kind = o.kind || 'gloom', g = gloom(kind); g.position.set(x + R.ox, y, z + R.oz); R.add(g); const size = o.size || (kind === 'mini' ? 0.62 : 1), e = { R, g, kind, size, hp: o.hp || 1, full: o.hp || 1, home: g.position.clone(), when: o.when, back: o.back ?? 45, rad: o.rad ?? 5, leash: o.leash ?? 4, sp: (o.sp ?? 1) * ({ spiky: 0.8, guard: 0.85, mini: 1.35 }[kind] || 1), onKill: o.onKill, onHit: o.onHit, st: 'walk', t: Math.random() * 5, yaw: Math.random() * 6, tx: x + R.ox, tz: z + R.oz, dead: 0, wait: 0.6, dizzy: 0, bag: 0, body: { pos: g.position, vel: new THREE.Vector3(), r: 0.36 * size, h: 0.8 * size, step: 0.3 } }; g.scale.setScalar(size); this.list.push(e); return e;
  }
  /** One that is only here for now: taken out of the cupboard, and put back when it is gone. */
  spawn(R, kind, x, y, z, o = {}) {
    let e = this.list.find((q) => q.free && q.kind === kind); const size = o.size || (kind === 'mini' ? 0.62 : 1); if (!e) { e = this.add(R, 0, 0, 0, { kind }); e.pool = 1; } R.add(e.g); Object.assign(e, { R, free: 0, size, hp: o.hp || 1, full: o.hp || 1, back: 1e6, rad: o.rad ?? 5, leash: o.leash ?? 4, sp: (o.sp ?? 1) * ({ spiky: 0.8, guard: 0.85, mini: 1.35 }[kind] || 1), onKill: o.onKill, onHit: o.onHit, twist: o.twist, loot: 0, born: null, kids: null, idle: 0, inv: 0.3 }); e.body.r = 0.36 * size; e.body.h = 0.8 * size; e.home.set(x + R.ox, y, z + R.oz); this.revive(e); e.pause = o.pause ?? 0.7; e.g.scale.setScalar(0.01); e.pop = 0; e.tx = e.home.x; e.tz = e.home.z; if (o.loot) e.bag = e.loot = o.loot; return e;
  }
  drop(e) { if (e.loot) e.bag = e.loot = 0; this.give(e); e.free = 1; e.dead = 0; e.g.visible = false; e.onKill = e.onHit = e.twist = null; }
  clear(R) { for (const e of this.list) if (e.pool && !e.free && (!R || e.R === R)) this.drop(e); for (const s of this.shots) this.fizz(s, true); }
  /** Coins in a sack go back to their owner, whatever happens to the sack. */
  give(e) { if (!e.bag) return 0; const n = e.bag; e.bag = 0; this.owe(); this.G.state.coins += n; this.G.ui.hud(); return n; }
  /** Written down, so a game closed in the middle of a chase loses nothing. */
  owe() { this.G.state.flags.owed = this.list.reduce((a, e) => a + (e.loot ? 0 : e.bag || 0), 0); }

  /** Something happened to a gloom. Says what came of it: 'out', 'hit' (a big one, still standing), 'clang' or 'ouch'. */
  hit(e, how) {
    const G = this.G, P = G.player, p = e.g.position, stomp = how === 'stomp', on = stomp || how === 'slam'; if (e.dead > 0 || e.free) return 'out'; if (e.inv > 0) return 'wait';
    if (!(e.dizzy > 0)) {
      if (e.kind === 'spiky' && (stomp || how === 'spin')) return 'ouch';
      if (e.kind === 'guard' && how !== 'spin' && how !== 'star') { e.inv = 0.35; e.ring = 1; G.audio.sfx('clang', 0, p); G.fx.ring({ x: p.x, y: p.y + e.size, z: p.z }, { n: 18, color: 0xffd860, speed: 3.6, size: 0.17 }); if (stomp) { P.bounce(11.5, false); this.tip(e); return 'clang'; } this.stun(e, 3); if (how === 'slam') P.bounce(8, false); return 'clang'; }
    }
    if (e.hp > 1) { e.hp--; e.inv = 0.9; e.sq2 = 0.5; e.dizzy = 0; e.pause = 0.7; G.audio.sfx('stomp', -0.4, p); G.camera.shake(0.16); G.fx.burst({ x: p.x, y: p.y + e.size * 0.6, z: p.z }, { n: 26, color: [0x8a4aff, 0xffb040, 0xffffff], speed: 6, kind: 1, size: 0.34 }); if (on) P.bounce(9.5, false); e.body.vel.y = 3; e.onHit?.(e, how); return 'hit'; }
    this.kill(e, stomp); return 'out';
  }
  stun(e, s) { e.dizzy = Math.max(e.dizzy, s); e.pause = 0; e.wind = 0; if (e.kind === 'thief' && e.bag) { const n = this.give(e); this.scatter(e, n); } }
  scatter(e, n) { const p = e.g.position; for (let i = 0; i < Math.min(12, n); i++) this.G.fx.burst({ x: p.x, y: p.y + 0.7, z: p.z }, { n: 1, color: 0xffc040, kind: 1, size: 0.32, speed: 4, life: 0.8, up: 3 }); this.G.audio.sfx('coin', 5); }
  /** Everything within r of p sees stars for a while. */
  daze(p, r, s = 4) { let n = 0; for (const e of this.list) if (this.awake(e) && e.g.position.distanceTo(p) < r + (e.size - 1) * 0.5) { this.stun(e, e.full > 1 ? s * 0.6 : s); n++; } for (const q of this.shots) if (q.on && q.pos.distanceTo(p) < r) { this.fizz(q); n++; } return n; }
  tip(e) { const f = this.G.state.flags; if (f.lidtip) return; f.lidtip = 1; this.G.ui.toast(...MEET.guard, 'slam', 6500); }

  kill(e, bounce = true) {
    const G = this.G, P = G.player, p = e.g.position; e.dead = e.back; e.g.scale.set(1.3 * e.size, 0.4 * e.size, 1.3 * e.size); e.body.vel.set(0, 0, 0); if (bounce) P.bounce(G.input.held.jump ? 10.5 : 8, false); G.audio.sfx('stomp', e.kind === 'mini' ? 0.6 : 0, p); G.fx.burst({ x: p.x, y: p.y + 0.4, z: p.z }, { n: e.full > 1 ? 70 : 22, color: e.kind === 'gold' ? [0xffd860, 0xffffff] : [0x8a4aff, 0xffb040], speed: e.full > 1 ? 8 : 4.5, kind: 1, size: 0.28 }); if (e.bag) this.scatter(e, this.give(e)); G.items.spill(p.x, p.y + 0.6, p.z, DROP[e.kind] * (e.full > 1 ? 3 : 1));
    if (e.kind === 'splitter') { const a = e.yaw + Math.PI / 2; for (const s of [-1, 1]) { const big = e.size > 1.2, x = p.x + Math.sin(a) * s * 0.5 * e.size, z = p.z + Math.cos(a) * s * 0.5 * e.size, ok = G.phys.heightBelow(x, z, p.y + 0.5) > p.y - 1, q = this.spawn(e.R, big ? 'splitter' : 'mini', (ok ? x : p.x) - e.R.ox, p.y + 0.1, (ok ? z : p.z) - e.R.oz, { size: big ? 1.15 : undefined, rad: e.rad, leash: e.leash + 2, onKill: e.kids, pause: 0.35 }); q.kids = e.kids; q.home.copy(e.home); q.body.vel.set(Math.sin(a) * s * 4, 6, Math.cos(a) * s * 4); q.inv = 0.45; e.born?.(q); } }
    G.bus.emit('stomp', e); e.onKill?.(e);
  }
  revive(e) { e.dead = 0; e.g.visible = true; e.g.scale.setScalar(e.size); e.g.position.copy(e.home); e.body.vel.set(0, 0, 0); e.st = 'walk'; e.wait = 0.8; e.dizzy = e.bag = e.wind = 0; e.hp = e.full; e.load = 1.2; e.puff = 0; }
  update(dt) {
    const G = this.G, P = G.player; this.fly(dt); for (const e of this.list) {
      if (e.free) continue; if (e.R !== G.region && (e.pool || e.bag)) { if (e.pool) this.drop(e); else { this.give(e); e.st = 'walk'; } continue; }
      if (e.R !== G.region || G.mode === 'photo' || (G.realNow && e.R.id === 'park')) continue; if (e.when && !e.when()) { this.give(e); e.g.visible = false; e.idle = 1; continue; } if (e.idle) { e.idle = 0; this.revive(e); e.pause = 1.2; }
      if (e.dead > 0) { e.dead -= dt; e.g.scale.set(1.4 * e.size, Math.max(0.01, e.g.scale.y * Math.exp(-dt * 16)), 1.4 * e.size); if (e.dead < e.back - 0.4) { e.g.visible = false; if (e.pool) { this.drop(e); continue; } } if (e.dead <= 0) this.revive(e); continue; }
      const p = e.g.position, dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz), dy = P.pos.y - p.y; if (d > 45) continue; e.t += dt; e.inv = Math.max(0, (e.inv || 0) - dt); const live = G.mode === 'play', hd = Math.hypot(P.pos.x - e.home.x, P.pos.z - e.home.z), v = e.body.vel, daze = e.dizzy > 0; if (daze) this.seeStars(e, dt);
      if (live && d < 7 && MEET[e.kind] && !G.state.flags[`met_${e.kind}`]) { G.state.flags[`met_${e.kind}`] = 1; G.ui.toast(...MEET[e.kind], 'slam', 7000); }
      const see = SEE[e.kind] || 6.5, near = live && !daze && d < see * (e.full > 1 ? 1.8 : 1) && Math.abs(dy) < (e.kind === 'thrower' ? 4 : 2) + e.size - 1 && hd < e.rad + e.leash + (e.kind === 'thrower' ? 5 : 0);
      if (e.kind !== 'gold' && !(e.kind === 'thief' && e.bag)) { if (near) { if (e.st !== 'chase') { e.st = 'chase'; e.pause = 0.45; if (e.kind !== 'hopper') v.y = 4; G.audio.sfx('blip', -8, p); } e.tx = P.pos.x; e.tz = P.pos.z; } else if (e.st === 'chase') { e.st = 'walk'; e.tx = e.home.x; e.tz = e.home.z; } }
      if (e.kind === 'thrower' && e.st === 'chase') this.aim(e, d, dx, dz, dt); if (e.kind === 'thief') this.sneak(e, d, dx, dz, dt);
      e.pause = Math.max(0, (e.pause || 0) - dt); const ex = e.tx - p.x, ez = e.tz - p.z, ed = Math.hypot(ex, ez); if (ed < 0.4 && e.st === 'walk') { e.pause = 0.8; const a = Math.random() * 6.28, r = Math.random() * e.rad; e.tx = e.home.x + Math.cos(a) * r; e.tz = e.home.z + Math.sin(a) * r; }
      const hop = e.kind === 'hopper' && !daze, sp = daze ? this.rest(v, dt) : hop ? this.hop(e, ex, ez, ed, dt) : this.walk(e, ex, ez, ed, dt); v.y -= 25 * dt; const ox = p.x, oz = p.z; G.phys.move(e.body, dt); if (e.body.grounded === false && G.phys.heightBelow(p.x, p.z, p.y) < p.y - (e.kind === 'hopper' ? 3.5 : 1.2 + (v.y > 0 ? 1 : 0))) { p.x = ox; p.z = oz; if (e.kind === 'hopper') v.x = v.z = 0; e.tx = e.home.x; e.tz = e.home.z; } if (p.y < e.home.y - 8) p.copy(e.home);
      if (!daze && (sp || e.st === 'chase')) e.yaw = dampAngle(e.yaw, e.look ?? Math.atan2(ex, ez), 7, dt); this.pose(e, sp, hop, daze, dt);
      const s = e.size, top = 1.15 * s + (e.kind === 'hopper' ? 0.3 : e.kind === 'guard' && !daze ? 0.1 : 0); if (live && !(e.inv > 0) && d < 0.46 + 0.36 * s && dy > -0.9 && dy < top) this.meet(e, d, dy, p);
    }
  }
  /** Petey and a gloom in the same place. */
  meet(e, d, dy, p) {
    const G = this.G, P = G.player, spin = P.rollT > 0 || P.dive, how = P.slam ? 'slam' : spin ? 'spin' : P.vel.y < -1 && dy > 0.32 * e.size ? 'stomp' : null; if (e.kind === 'gold') return this.kill(e, !P.slam && !spin);
    if (how) { const r = this.hit(e, how); if (r !== 'ouch') { if (r === 'hit' && how === 'spin') { P.dive = false; P.rollT = 0; const [kx, kz] = P.safeKnock(P.pos.x - p.x, P.pos.z - p.z); P.vel.set(kx * 6, 6, kz * 6); P.body.grounded = false; } return; } }
    if (e.dizzy > 0) return; if (e.kind === 'thief') return e.bag || e.puff > 0 ? this.kill(e, false) : this.steal(e);
    if (P.hurt(p)) { if (how === 'stomp' && !this.told) { this.told = 1; G.ui.toast('Too prickly to stomp', G.slamHint(), 'slam', 6000); } G.bus.emit('hurt', e); }
  }
  pose(e, sp, hop, daze, dt) {
    const s = e.size, g = e.g, u = g.userData; g.rotation.y = e.yaw; e.pop = Math.min(1, (e.pop ?? 1) + dt * 4); e.sq2 = damp(e.sq2 || 0, 0, 5, dt); const big = s * (e.pop < 1 ? 1 - (1 - e.pop) ** 3 : 1), q2 = e.sq2 * Math.cos(e.t * 18); g.rotation.z = daze ? Math.sin(e.t * 5) * 0.16 : damp(g.rotation.z, 0, 8, dt);
    if (hop) { const q = e.body.grounded ? 0.28 * clamp(1 - e.wait / 0.5) : -0.12; e.sq = damp(e.sq || 0, q, 14, dt); g.scale.set((1 + e.sq * 0.5) * big, (1 - e.sq - q2) * big, (1 + e.sq * 0.5) * big); }
    else { const w = daze ? 0.05 : e.kind === 'thief' && e.puff > 0 ? Math.sin(e.t * 13) * 0.09 : Math.sin(e.t * (4 + sp * 3)) * 0.07, k = (e.wind || 0) * 0.2; g.scale.set((1 - w - k + q2) * big, (1 + w + k - q2) * big, (1 - w - k + q2) * big); }
    if (u.lid) { e.ring = damp(e.ring || 0, 0, 2.6, dt); const L = u.lid, y = daze ? 0.05 : 0.98; L.position.y = damp(L.position.y, y, 9, dt); L.position.z = damp(L.position.z, daze ? 0.66 : 0, 9, dt); L.rotation.x = (daze ? 0.05 : 0.08) + Math.sin(e.t * 46) * 0.3 * e.ring; L.rotation.z = Math.cos(e.t * 41) * 0.24 * e.ring; }
    if (u.sack) u.sack.scale.setScalar(damp(u.sack.scale.x, e.bag ? 1.15 : 0.45, 8, dt)); if (u.tub) u.tub.rotation.x = -0.12 - (e.wind || 0) * 0.5;
  }
  rest(v, dt) { v.x = damp(v.x, 0, 6, dt); v.z = damp(v.z, 0, 6, dt); return 0; }
  seeStars(e, dt) { e.dizzy -= dt; if ((e.star = (e.star || 0) - dt) > 0) return; e.star = 0.11; const a = e.t * 6, r = 0.34 * e.size, p = e.g.position; this.G.fx.one(p.x + Math.cos(a) * r, p.y + 1.08 * e.size, p.z + Math.sin(a) * r, 0, 0.25, 0, 0xffe27a, 0.2, 0.5, 0, 0, 1, 2); if (e.dizzy <= 0) { e.pause = 0.4; e.body.vel.y = 3.5; } }

  /** Keep away, take aim at where Petey is going, and throw. */
  aim(e, d, dx, dz, dt) {
    const G = this.G, P = G.player, p = e.g.position; e.look = Math.atan2(dx, dz); if (d < 3.4 && !(e.wind > 0)) { const [x, z] = this.away(e, 2.5); e.tx = x; e.tz = z; } else { e.tx = p.x; e.tz = p.z; if (d > 8.5) { e.tx = P.pos.x; e.tz = P.pos.z; } }
    if (e.wind > 0) { e.tx = p.x; e.tz = p.z; if ((e.wind += dt / 0.55) >= 1) { e.wind = 0; e.load = (e.full > 1 ? 1.5 : 2.3) / (G.mirror ? 1.15 : 1); const n = e.full > 1 ? 3 : 1; for (let i = 0; i < n; i++) this.toss(e, (i - (n - 1) / 2) * 0.42); } } else if ((e.load -= dt) <= 0 && d < 10.5 + e.size && e.body.grounded) { e.wind = 0.01; G.audio.sfx('grum', 0.5, p); }
  }
  /** A spot further from Petey, but still on the ground and near home. */
  away(e, r) { const P = this.G.player.pos, p = e.g.position; let best = -1e9, X = p.x, Z = p.z; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (this.G.phys.heightBelow(x, z, p.y + 0.6) < p.y - 0.8 || this.G.phys.heightBelow(x, z, p.y + 2) > p.y + 0.5) continue; const s = Math.hypot(x - P.x, z - P.z) - Math.max(0, Math.hypot(x - e.home.x, z - e.home.z) - e.rad - e.leash) * 2 + (Math.cos(a - e.yaw)) * 0.4; if (s > best) { best = s; X = x; Z = z; } } return [X, Z]; }
  toss(e, off = 0) {
    const G = this.G, P = G.player, p = e.g.position, T = clamp(0.62 + Math.hypot(P.pos.x - p.x, P.pos.z - p.z) * 0.055, 0.7, 1.25), lead = 0.55; let x = P.pos.x + P.vel.x * T * lead, z = P.pos.z + P.vel.z * T * lead; if (off) { const dx = x - p.x, dz = z - p.z, c = Math.cos(off), s = Math.sin(off); x = p.x + dx * c + dz * s; z = p.z - dx * s + dz * c; } const y = Math.max(P.pos.y - 3, G.phys.heightBelow(x, z, P.pos.y + 0.4)); this.shoot(e.R, { x: p.x, y: p.y + 1.0 * e.size, z: p.z }, { x, y: y > -90 ? y : P.pos.y, z }, T, e); G.audio.sfx('toss', 0, p);
  }
  /** Throw a ball of popcorn from a to b in T seconds. */
  shoot(R, a, b, T, by) {
    ballG ||= part((q) => { for (let i = 0; i < 9; i++) { const t = i * 2.4, y = 1 - i / 4, r = Math.sqrt(Math.max(0, 1 - y * y)); q.sph(Math.cos(t) * r * 0.15, y * 0.15, Math.sin(t) * r * 0.15, 0.13, i % 3 ? 0xfff0c0 : 0xffc860, { seg: 7 }); } }); let s = this.shots.find((q) => !q.on); if (!s) { s = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), g: ballG.clone(), m: new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 28), (spotM ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.5, 0.4), transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }))) }; s.m.rotation.x = -Math.PI / 2; this.shots.push(s); }
    Object.assign(s, { on: true, by, back: false, t: 0, T, R }); s.pos.set(a.x, a.y, a.z); s.vel.set((b.x - a.x) / T, (b.y + 0.1 - a.y) / T + BALL_G * T / 2, (b.z - a.z) / T); R.add(s.g); R.add(s.m); s.g.visible = s.m.visible = true; s.m.position.set(b.x, b.y + 0.05, b.z); return s;
  }
  fizz(s, quiet) { if (!s.on) return; s.on = false; s.g.visible = s.m.visible = false; if (!quiet) this.G.fx.burst(s.pos, { n: 9, color: [0xfff0c0, 0xffc860], speed: 2.6, size: 0.17, life: 0.45, grav: 8, up: 1.5 }); }
  fly(dt) {
    const G = this.G, P = G.player; for (const s of this.shots) {
      if (!s.on) continue; if (s.R !== G.region) { this.fizz(s, true); continue; } if (G.mode === 'photo') continue; s.t += dt; s.vel.y -= BALL_G * dt; s.pos.addScaledVector(s.vel, dt); s.g.position.copy(s.pos); s.g.rotation.set(s.t * 7, s.t * 5, 0); s.m.scale.setScalar(clamp(1.7 - s.t / s.T, 0.6, 2) * (1 + Math.sin(s.t * 20) * 0.06));
      if (G.mode === 'play' && !s.back) { const d = Math.hypot(P.pos.x - s.pos.x, P.pos.y + 0.65 - s.pos.y, P.pos.z - s.pos.z), spin = P.rollT > 0 || P.dive || P.slam; if (d < (spin ? 1.25 : 0.72)) { if (spin) { this.bat(s); continue; } P.hurt(s.pos); this.fizz(s); continue; } }
      if (s.back) for (const e of this.list) if (this.awake(e) && Math.hypot(e.g.position.x - s.pos.x, e.g.position.y + 0.5 * e.size - s.pos.y, e.g.position.z - s.pos.z) < 0.5 + 0.5 * e.size) { this.hit(e, 'ball'); this.fizz(s); break; }
      if (s.on && s.pos.y < G.phys.heightBelow(s.pos.x, s.pos.z, s.pos.y + 0.5) + 0.1) { G.audio.sfx('step', 0.5, s.pos); this.fizz(s); } else if (s.t > 5) this.fizz(s, true);
    }
  }
  /** Return to sender. */
  bat(s) {
    const G = this.G; let e = s.by && this.awake(s.by) ? s.by : null; if (!e) { let bd = 14; for (const q of this.list) if (this.awake(q)) { const d = q.g.position.distanceTo(s.pos); if (d < bd) { bd = d; e = q; } } } s.back = true; s.t = 0; s.m.visible = false; const T = 0.45; if (e) { const p = e.g.position; s.vel.set((p.x - s.pos.x) / T, (p.y + 0.5 * e.size - s.pos.y) / T + BALL_G * T / 2, (p.z - s.pos.z) / T); } else s.vel.set(-s.vel.x, 6, -s.vel.z); G.audio.sfx('whack', 0, s.pos); G.fx.ring(s.pos, { n: 14, color: 0xfff0c0, speed: 3.4 }); G.bus.emit('bat', e);
  }

  steal(e) {
    const G = this.G, n = Math.min(FULL, G.state.coins), p = e.g.position; e.bag = n; e.run = 5.5; e.st = 'flee'; e.pause = 0; e.inv = 0.6; e.turn = 0; if (n) { G.addCoins(-n); this.owe(); G.ui.toast(`${n} coins gone!`, 'After it! It can’t keep that up for long.', 'coin', 3200); } else { e.puff = 3; e.st = 'walk'; e.run = 0; } G.audio.sfx('steal', 0, p); G.fx.burst({ x: p.x, y: p.y + 0.8, z: p.z }, { n: 10, color: 0xffc040, kind: 1, size: 0.26, speed: 3, life: 0.5 });
  }
  /** After it has taken something: run, get out of breath, run again. */
  sneak(e, d, dx, dz, dt) {
    e.look = undefined; if (e.puff > 0) { e.puff -= dt; e.pause = 0.1; if (Math.random() < dt * 6) this.G.fx.one(e.g.position.x, e.g.position.y + 0.8, e.g.position.z, 0, 1, 0, 0xd8e8ff, 0.2, 0.6, 0, 0, 0, 1); if (e.puff <= 0) e.run = 4; return; } if (!e.bag) { if (e.st === 'flee') e.st = 'walk'; return; }
    e.st = 'flee'; if ((e.run -= dt) <= 0) { e.puff = 3.2; return; } if ((e.turn -= dt) <= 0) { e.turn = 0.22; const [x, z] = this.away(e, 2.4); e.tx = x; e.tz = z; } if (d > 12) { e.tx = e.g.position.x; e.tz = e.g.position.z; }
  }
  walk(e, ex, ez, ed, dt) { const v = e.body.vel, sp = e.pause > 0 || ed < 0.1 ? 0 : (e.st === 'flee' ? 5.6 : e.st === 'chase' ? (e.kind === 'thief' ? 4.4 : e.kind === 'thrower' ? 2.6 : 3.1) : 1.2) * e.sp * (this.G.mirror ? 1.22 : 1); v.x = damp(v.x, sp ? ex / ed * sp : 0, 6, dt); v.z = damp(v.z, sp ? ez / ed * sp : 0, 6, dt); return sp; }
  /** Crouch, then spring: a hopper only ever moves through the air. */
  hop(e, ex, ez, ed, dt) {
    const v = e.body.vel, G = this.G; if (!e.body.grounded) return 1; v.x = v.z = 0; if (e.air) { e.air = 0; e.wait = e.st === 'chase' ? 0.75 : 1.3; if (e.st === 'chase') { G.audio.sfx('land', 0, e.g.position); G.fx.ring(e.g.position, { n: 10, color: 0x8affe0, speed: 2.2, size: 0.12 }); e.twist?.land?.(e); } } if (e.pause > 0 || (e.wait -= dt) > 0 || ed < 0.3) return 0;
    const far = Math.min(ed, e.st === 'chase' ? 3.4 : 1.6), up = e.st === 'chase' ? 8.2 : 5, T = 2 * up / 25; v.x = ex / ed * far / T; v.z = ez / ed * far / T; v.y = up; e.body.grounded = false; e.air = 1; if (e.st === 'chase') G.audio.sfx('blip', 7, e.g.position); return 1;
  }
}
