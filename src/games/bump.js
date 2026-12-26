import * as THREE from 'three';
import { Mini } from './shell.js';
import { Actor, BOP } from '../art/characters.js';
import { YETEP } from '../game/yetep.js';
import { gloom } from '../game/enemies.js';
import { BAND } from '../world/stage.js';
import { BUMP, PAINT } from '../world/bump.js';
import { Bump, HX, HZ, POWERS } from '../core/bump.js';
import { I } from '../ui/icons.js';
import { clamp, damp, wrapAngle } from '../core/util.js';

export const CREW = [/*t*/ 'You', /*t*/ 'Swift', /*t*/ 'Riot', /*t*/ 'Yetep', /*t*/ 'Bop', /*t*/ 'A gloom'];
const GOT = { big: 'Heavy!', magnet: 'Magnet!', zoom: 'Quick!' }, hex = (c) => '#' + c.toString(16).padStart(6, '0'), O = new THREE.Object3D(), GOLD = new THREE.Color(0xfff0b0), PLAIN = new THREE.Color(0xffc81e);

/** The Big Bump: seventy-five seconds, six cars, and whoever is holding the most stars at the end. */
export class BigBump extends Mini {
  constructor(G) { super(G, { hint: 'WASD to drive, Space to charge. Bump into people to shake their stars loose.', touchHint: 'Drag anywhere to drive. Tap CHARGE to bump somebody.' }); this.floor = 0; this.hard = 0.3; this.secs = 75; this.cp = new THREE.Vector3(); this.cl = new THREE.Vector3(); }
  /** Everybody else, made the first time they are needed. */
  cast() {
    if (this.crew) return; const R = this.G.regions.bump, E = R.refs, act = (o, s, y) => { const a = new Actor({ cell: 0.036, ...o }); a.group.scale.multiplyScalar(s); a.group.position.set(0, y, -0.1); a.play('sit'); a.setMood('happy'); return { g: a.group, a }; };
    const sn = R.snail(); sn.scale.setScalar(0.95); sn.position.set(0, 0.5, -0.05); const gl = gloom('gloom'); gl.scale.setScalar(1.15); gl.position.set(0, 0.52, -0.05); this.crew = [null, { g: sn, head: sn.head }, act(BAND[0], 0.84, 0.34), act(YETEP, 0.95, 0.36), act(BOP, 0.78, 0.44), { g: gl }]; this.crew.forEach((c, i) => c && E.cars[i].add(c.g));
  }
  setup() {
    const G = this.G, P = G.player; P.lockEmote = true; this.cast(); const E = (this.E = G.regions.bump.refs); E.floor(this.floor); this.oldQ = P.actor.group.rotation.order; P.actor.group.rotation.order = 'YXZ'; this.oldS = P.actor.group.scale.x;
    const b = (this.btn = document.createElement('button')); b.className = 'btn gold'; b.id = 'boo'; b.textContent = 'CHARGE'; b.style.fontSize = '22px'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.push = 0.25; }); this.el.append(b); this.el.classList.add('bumping'); this.tags = PAINT.map((c, i) => { const e = document.createElement('div'); e.className = 'bchip'; e.style.setProperty('--c', hex(c)); this.el.append(e); if (!i) e.classList.add('me'); return e; }); this.stick = document.createElement('div'); this.stick.className = 'bstick'; this.stick.innerHTML = '<i></i>'; this.el.append(this.stick);
    this.reset(); this.cam(1, true); G.camera.to(() => this.cp.toArray(), () => this.cl.toArray(), 0);
  }
  reset() { this.w = new Bump({ floor: this.floor, hard: this.hard, secs: this.secs, on: (k, d) => this.hear(k, d) }); this.org = null; this.push = 0; this.shown = new Map(); this.endT = 0; this.said = 0; this.lead = -1; this.hud(); this.pose(0); }
  hud() { const w = this.w; this.pill('t', `<b>${Math.ceil(w.left)}</b>`); this.pill('s', `${I.star} <b>${w.cars[0].n}</b>`); this.pill('p', `<b>${w.rank()}/${w.cars.length}</b>`); this.pills.t.classList.toggle('low', w.left < 10); }
  hear(k, d) {
    const G = this.G, A = G.audio, X = BUMP, me = (c) => c && c.i === 0, p = d && { x: X + (d.x ?? d.c?.x ?? 0), y: 0.7, z: d.z ?? d.c?.z ?? 0 };
    if (k === 'crash') { A.sfx(d.hard ? 'bonk' : 'bounce', d.hard ? -0.2 : 0.4, p, 30); if (d.v > 2.5) G.fx.burst(p, { n: d.hard ? 16 : 6, color: [0xffffff, 0xffe08a, PAINT[d.a.i]], speed: d.hard ? 6 : 3, size: 0.2, life: 0.45, grav: 4 }); if (d.lost && (me(d.a) || me(d.b))) { this.pop({ x: p.x, y: 1.8, z: p.z }, me(d.a) ? 'BUMP!' : 'Ouch!', me(d.a) ? '#ffe04a' : '#ff8aa0'); G.camera.shake(me(d.b) ? 0.42 : 0.26); G.input.rumble?.(0.7, 200); G.buzz?.(me(d.b) ? 60 : 30); A.sfx(me(d.b) ? 'hurt' : 'crack'); if (me(d.b)) this.ow = 0.8; else this.yay = 0.7; } if (d.lost) this.face(d.b.i, 'oh', 0.8); }
    else if (k === 'star') { if (me(d.c)) { A.sfx('coin', Math.min(10, d.c.n % 12)); if (d.s.v > 1) { A.sfx('star'); this.pop({ x: p.x, y: 1.8, z: p.z }, `+${d.s.v}`, '#ffe04a'); } } G.fx.burst({ x: X + d.s.x, y: 0.5, z: d.s.z }, { n: 5, color: 0xffe08a, speed: 2.4, size: 0.14, life: 0.35, grav: 0 }); }
    else if (k === 'gold') A.sfx('magic'); else if (k === 'dash') { if (me(d)) A.sfx('whoosh'); } else if (k === 'wall') { if (me(d.c)) A.sfx('bounce', 0.2); } else if (k === 'drum') { A.sfx('boom', 0.5, { x: X + d.d.x, y: 0, z: d.d.z }, 26); this.E.drums[this.w && d.d ? [...this.E.drums.keys()].find((i) => Math.abs(this.E.drums[i].position.x - X - d.d.x) + Math.abs(this.E.drums[i].position.z - d.d.z) < 0.1) : 0].hit = 1; }
    else if (k === 'got') { if (me(d.c)) { A.sfx('ticket'); this.pop({ x: p.x, y: 1.8, z: p.z }, GOT[d.k], '#9ae8ff'); } else A.sfx('magic', 0.2, p, 20); } else if (k === 'rush') { this.call('RUSH!', 'Stars everywhere'); A.sfx('bell'); A.sfx('cheer'); } else if (k === 'over') { this.call('TIME!'); A.sfx('bell'); this.endT = 1.3; }
  }
  face(i, m, t) { const c = this.crew[i]; if (c?.a) { c.a.setMood(m === 'oh' ? 'surprise' : m); c.t = t; } }
  steer(dt) {
    const i = this.G.input, a = i.axis(); for (const t of i.taps.splice(0)) this.org = { x: t.px, y: t.py }; if (!i.ptr.down) this.org = null; let x = a.x, z = a.y; if (this.org && i.ptr.px !== undefined) { const dx = i.ptr.px - this.org.x, dy = i.ptr.py - this.org.y, l = Math.hypot(dx, dy), m = 46; if (l > 6) { const k = Math.min(1, l / m); x = (dx / l) * k * (this.G.mirror ? -1 : 1); z = (dy / l) * k; } if (l > m * 1.7) { this.org.x += (dx / l) * (l - m * 1.7); this.org.y += (dy / l) * (l - m * 1.7); } }
    const s = this.stick; s.style.opacity = this.org ? 1 : 0; if (this.org) { s.style.left = this.org.x + 'px'; s.style.top = this.org.y + 'px'; const l = Math.hypot(x, z), k = l > 1 ? 1 / l : 1; s.firstChild.style.transform = `translate(${x * k * 40 * (this.G.mirror ? -1 : 1)}px,${z * k * 40}px)`; }
    if (i.hit('jump') || i.hit('roll') || i.hit('use')) this.push = 0.25; const go = this.push > 0; this.push -= dt; this.w.drive(x, z, go); if (go && this.w.cars[0].dash > 0.5) this.push = 0;
  }
  play(dt) { if (this.w.over) return; this.steer(dt); this.w.step(dt); this.hud(); }
  always(dt) {
    if (this.w.over && this.state === 'play') { this.endT -= dt; if (this.endT <= 0) { const c = this.w.cars, order = c.slice().sort((a, b) => b.n - a.n || a.i - b.i); this.finish({ score: c[0].n, place: this.w.rank(), bumps: c[0].bumps, list: order.map((q) => [q.i, q.n]) }); return; } }
    this.pose(dt); this.cam(dt);
  }
  pose(dt) {
    const G = this.G, E = this.E, w = this.w, P = G.player, X = BUMP, t = (this.clk = (this.clk || 0) + dt); let best = 0; for (const c of w.cars) best = Math.max(best, c.n); const top = w.cars.filter((c) => c.n === best), lead = this.state !== 'ready' && top.length === 1 && best > 3 ? top[0].i : -1;
    w.cars.forEach((c, i) => { const g = E.cars[i], big = c.pow === 'big' ? 1.35 : 1; g.s = damp(g.s || 1, big, 9, dt); g.position.set(X + c.x, 0, c.z); g.rotation.y = c.yaw + c.spin; g.scale.setScalar(g.s); const sp = Math.hypot(c.vx, c.vz), f = (c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw)); g.tip = damp(g.tip || 0, clamp(-f * 0.012 - (c.dash > 0 ? 0.13 : 0), -0.2, 0.12), 10, dt); g.body.rotation.x = g.tip; g.body.position.y = Math.abs(Math.sin(t * 17 + i)) * Math.min(0.03, sp * 0.006); E.magnets[i].visible = c.pow === 'magnet';
      if (c.dash > 0.12 || c.pow === 'zoom') { if (dt && Math.random() < 0.55) G.fx.one(g.position.x - Math.sin(c.yaw) * 1.0, 0.3, g.position.z - Math.cos(c.yaw) * 1.0, (Math.random() - 0.5) * 2, 1.2, (Math.random() - 0.5) * 2, c.pow === 'zoom' ? 0xff9a2a : 0xffffff, 0.24, 0.4, 0, 1); }
      const q = this.crew[i]; if (q) { q.g.rotation.y = 0; if (q.a) { if (q.t > 0 && (q.t -= dt) <= 0) q.a.setMood('happy'); q.a.update(dt); } if (q.head) q.head.rotation.y = Math.sin(t * 2 + i) * 0.3; if (!q.a && !q.head) q.g.scale.set(1.15 + Math.sin(t * 9) * 0.03, 1.15 - Math.sin(t * 9) * 0.05, 1.15); }
      const e = this.tags[i], v = G.engine.toScreen(O.position.set(g.position.x, (2.75 + (i === lead ? 0.75 : 0)) * g.s, g.position.z)); e.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px) translate(-50%,-100%)`; const seen = Math.abs(v.x) < 1 - 60 / innerWidth && Math.abs(v.y) < 1; if (e._s !== seen) { e._s = seen; e.style.visibility = seen ? '' : 'hidden'; } if (e._n !== c.n) { e._n = c.n; e.innerHTML = `${I.star}${c.n}`; } });
    E.crown.visible = lead >= 0; if (lead >= 0) { const c = E.cars[lead]; if (lead !== this.lead) E.crown.position.set(c.position.x, 5, c.position.z); E.crown.position.x = c.position.x; E.crown.position.z = c.position.z; E.crown.position.y = damp(E.crown.position.y, (2.5 + Math.sin(t * 4) * 0.08) * c.s, 9, dt); E.crown.rotation.y += dt * 2; } if (lead !== this.lead && this.state === 'play' && dt) { if (lead === 0) { G.audio.sfx('ui'); this.yay = 0.6; } } this.lead = lead;
    /* Petey, in the red one */ { const c = w.cars[0], g = E.cars[0], a = P.actor; this.ow = Math.max(0, (this.ow || 0) - dt); this.yay = Math.max(0, (this.yay || 0) - dt); O.position.set(0, 0.36, -0.1).multiplyScalar(g.s).applyAxisAngle(O.up, g.rotation.y).add(g.position); P.pos.copy(O.position); P.vel.set(0, 0, 0); P.yaw = g.rotation.y; P.emote = this.yay > 0 || (w.over && w.rank() <= 3) ? 'cheer' : 'sit'; a.setMood(this.ow > 0 ? 'surprise' : 'happy'); a.lean = 0; a.play(P.emote); a.group.visible = true; a.group.position.copy(P.pos); a.group.scale.setScalar(this.oldS * 0.97 * g.s); a.group.rotation.set(g.tip, g.rotation.y, 0, 'YXZ'); a.root.rotation.x = 0; a.root.position.y = 0; a.lookX = 0; a.lookY = clamp(wrapAngle(Math.atan2(c.ax, c.az) - c.yaw), -0.6, 0.6) * (Math.hypot(c.ax, c.az) > 0.1 ? 1 : 0); a.update(dt); P.shadow.visible = false; P.body.grounded = true; G.focusAt = P.pos; }
    let n = 0, m = 0; for (const s of w.stars) { if (n >= 72) break; const k = s.v > 1 ? 1.7 : 1, y = Math.max(0.42 * k, s.y + 0.42 * k); O.position.set(X + s.x, y + Math.sin(t * 3 + s.id) * 0.06, s.z); O.rotation.set(-0.6, Math.sin(t * 2.6 + s.id) * 0.75, 0); O.scale.setScalar(k); O.updateMatrix(); E.stars.setMatrixAt(n, O.matrix); E.stars.setColorAt(n, s.v > 1 ? GOLD : PLAIN); n++; O.position.set(X + s.x, 0, s.z); O.rotation.set(0, 0, 0); O.scale.setScalar(k * clamp(1.2 - s.y * 0.1, 0.4, 1)); O.updateMatrix(); E.dots.setMatrixAt(m++, O.matrix); if (s.v > 1 && dt && Math.random() < 0.2) G.fx.one(X + s.x + (Math.random() - 0.5), y, s.z + (Math.random() - 0.5), 0, 1, 0, 0xffe08a, 0.16, 0.5, 0, 1); }
    for (const c of w.cars) { O.position.set(X + c.x, 0, c.z); O.rotation.set(0, 0, 0); O.scale.setScalar(2.7 * E.cars[c.i].s); O.updateMatrix(); E.dots.setMatrixAt(m++, O.matrix); } O.scale.setScalar(1); E.stars.count = n; E.dots.count = m; E.stars.instanceMatrix.needsUpdate = E.dots.instanceMatrix.needsUpdate = true; if (E.stars.instanceColor) E.stars.instanceColor.needsUpdate = true;
    for (const k in POWERS) { const g = E.power[k], on = w.power?.k === k; g.visible = on; if (on) { g.position.set(X + w.power.x, 1.05 + Math.sin(t * 3) * 0.12, w.power.z); g.rotation.y = t * 1.8; E.halo.position.copy(g.position); } } E.halo.visible = !!w.power; E.disc.rotation.z = E.rim.rotation.y = w.turn; for (const d of E.drums) { d.hit = Math.max(0, (d.hit || 0) - dt * 4); d.scale.set(1 + d.hit * 0.2, 1 - d.hit * 0.25, 1 + d.hit * 0.2); }
    const c = w.cars[0], k = 1 - clamp(c.cool / 2.3); this.btn.style.setProperty('--k', k); this.btn.classList.toggle('off', k < 1);
  }
  /** The camera hangs above the near side of the rink, and never turns: up on the stick is always up on the screen. */
  cam(dt, snap) {
    const G = this.G, asp = innerWidth / innerHeight, c = this.w.cars[0], tan = Math.tan((G.engine.baseFov * Math.PI) / 360), d = asp > 1 ? clamp(8.8 / tan / Math.min(1, asp / 1.5), 14, 20) : 16.5, halfW = d * tan * asp, room = Math.max(0, HX + 1.2 - halfW), x = clamp(c.x + c.vx * 0.12, -room, room), z = asp > 1 ? c.z * 0.18 : clamp(c.z * 0.55, -HZ * 0.6, HZ * 0.6), k = snap ? 1 : 1 - Math.exp(-4 * dt); this.fx = snap ? x : this.fx + (x - this.fx) * k; this.fz = snap ? z : this.fz + (z - this.fz) * k;
    this.cp.set(BUMP + this.fx, d * 0.85, this.fz + d * 0.56); this.cl.set(BUMP + this.fx, 0, this.fz + (asp > 1 ? -0.4 : 0.3));
  }
  teardown() { const G = this.G, P = G.player, a = P.actor; this.el.classList.remove('bumping'); a.group.scale.setScalar(this.oldS); a.group.rotation.order = this.oldQ; a.group.rotation.set(0, 0, 0); a.lookY = 0; P.shadow.visible = true; P.lockEmote = false; P.setEmote(null); G.focusAt = null; }
}
