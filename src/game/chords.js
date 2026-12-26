import * as THREE from 'three';
import { Builder } from '../art/builder.js';
import { Collider } from '../core/physics.js';
import { glowSprite } from '../art/fx.js';
import { guitarGeo } from '../world/stage.js';
import { PAL, speaker } from '../world/props.js';
import { OUTFITS } from './data.js';
import { I } from '../ui/icons.js';
import { clamp, damp, smooth, wrapAngle } from '../core/util.js';

const h = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstChild; };
/** Three chords. cool: seconds before it can be played again; r: how far it carries. */
export const CHORDS = [
  { id: 'loud', name: 'The Loud One', icon: 'slam', col: 0xff5fae, cool: 5, r: 6.5, does: 'Dazes every gloom that can hear it. A dizzy gloom hurts nobody, and can simply be jumped on.' },
  { id: 'early', name: 'The Early One', icon: 'sun', col: 0xffc84a, cool: 1.4, r: 15, does: 'Wakes anything that is asleep. Sleeping cushions rise, and stay up for a little while.' },
  { id: 'long', name: 'The Long One', icon: 'star', col: 0x5ac8ff, cool: 0.35, r: 18, does: 'Pulls Petey to a hanging star. Jump to let go, or play it again to swing to the next.' },
];
const AWAKE = 9;

/* ---------------- things that listen ---------------- */
let art; const make = () => {
  const part = (fn) => { const b = new Builder({ phys: null, lights: [], atlas: null }, 'chord'), g = new THREE.Group(); fn(b); b.finish(g); return g; };
  const cushion = (c, c2, w) => part((b) => { b.box(0, -0.46, 0, w, 0.46, w, c, { bevel: 0.2, c2, mat: 'gloss' }); b.box(0, -0.27, 0, w + 0.06, 0.07, w + 0.06, PAL.gold, { bevel: 0.03 }); for (const x of [-1, 1]) for (const z of [-1, 1]) { b.sph(x * w * 0.49, -0.24, z * w * 0.49, 0.1, PAL.gold, { seg: 8 }); b.cone(x * w * 0.52, -0.56, z * w * 0.52, 0.09, 0.3, 0xffe08a, { seg: 8 }); } b.star(0, 0.005, 0, w * 0.2, 0xffffff, { t: 0.05, rx: -Math.PI / 2, mat: 'gloss' }); });
  const face = (open) => part((b) => { for (const s of [-1, 1]) { if (open) { b.sph(s * 0.32, 0, 0, 0.085, 0x2a1440, { s: [0.8, 1.15, 0.4], mat: 'gloss' }); b.sph(s * 0.32 + 0.025, 0.035, 0.03, 0.028, 0xffffff, { mat: 'glow', i: 1, seg: 6 }); } else b.torus(s * 0.32, 0.03, 0, 0.09, 0.022, 0x2a1440, { arc: Math.PI, rz: Math.PI, seg: 10, rs: 5 }); b.sph(s * 0.52, -0.07, -0.01, 0.075, 0xff8ab8, { s: [1.1, 0.7, 0.3] }); } if (open) b.torus(0, -0.02, 0, 0.085, 0.02, 0x2a1440, { arc: Math.PI, rz: Math.PI, seg: 10, rs: 5 }); else b.sph(0, -0.07, 0, 0.04, 0x2a1440, { s: [1, 1.2, 0.4], seg: 8 }); });
  const star = part((b) => { b.star(0, 0, 0, 0.42, 0x9ae4ff, { mat: 'glow', i: 1.3, t: 0.3 }); b.torus(0, 0, 0, 0.72, 0.06, PAL.gold, { mat: 'metal', seg: 28 }); b.torus(0, 0.8, 0, 0.11, 0.03, PAL.gold, { mat: 'metal', seg: 12 }); b.torus(0, -0.92, 0, 0.2, 0.045, PAL.red, { mat: 'gloss', seg: 16 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.sph(s * (0.86 + i * 0.13), 0.12 + i * 0.12, -0.02, 0.17 - i * 0.03, 0xffffff, { s: [1.5, 0.55, 0.3], rz: s * (0.4 + i * 0.12), seg: 8 }); });
  const islet = part((b) => { for (const [x, y, z, r] of [[0, -0.7, 0, 1.25], [1.0, -0.62, 0.3, 0.9], [-1.0, -0.62, -0.2, 0.95], [0.3, -0.6, -1.0, 0.9], [-0.3, -0.62, 1.0, 0.9], [0.1, -1.35, 0, 0.8]]) b.sph(x, y, z, r, 0xf6e8ff, { c2: 0xb48ae0, s: [1, 0.72, 1], seg: 14 }); b.cyl(0, -0.14, 0, 1.55, 0.14, 0x7ad89a, { r2: 1.42, seg: 22, c2: 0x3a9a6a }); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; b.sph(Math.sin(a) * 1.25, 0.05, Math.cos(a) * 1.25, 0.07, [0xff8ac8, 0xffe08a, 0xffffff][i % 3], { seg: 6 }); } });
  const pick = part((b) => { const s = 1; b.sph(0, 0.12, 0, 0.34, 0xffc23a, { mat: 'metal', s: [1, 0.86, 0.2], seg: 18 }); b.cone(0, -0.42, 0, 0.31, 0.56 * s, 0xffc23a, { mat: 'metal', rx: Math.PI, s: 1 }); b.star(0, 0.1, 0, 0.16, 0xffffff, { mat: 'glow', i: 1, t: 0.6 }); });
  return { A: cushion(0xc49af0, 0x7a4ac0, 2.3), B: cushion(0x8ac8ff, 0x3a6ac8, 1.7), C: cushion(0xffa8d0, 0xc04a90, 3.2), W: { A: 2.3, B: 1.7, C: 3.2 }, shut: face(false), open: face(true), star, islet, pick, S: {} };
};

/** The haunted guitar: what it can do, who teaches Petey, and where it takes him. */
export function buildChords(G) {
  art ||= make(); const P = G.player, A = G.audio, Q = G.quests, ui = G.ui, F = () => G.state.flags, park = G.park, S = (G.chords = { cushions: [], stars: [], list: CHORDS, cool: [0, 0, 0], hang: null, fast: 1, wide: 1 });
  S.n = () => F().chord || 0;
  /** Not in races, not while Petey is somebody else, and not where he has other things in his hands. */
  S.can = () => S.n() > 0 && G.region && !G.region.moves && !G.region.still && !G.region.form && !P.form && !G.region.noChords && !G.race?.on && !G.race?.building && !P.hidden;

  /* ---- sleeping cushions ---- */
  /** x, z where it stands when awake; y0 asleep, y1 awake. `to` is where it goes to when it is not straight up. */
  S.cushion = (R, { x, z, y0 = 0.46, y1 = 3, fx, fz, yaw = 0, kind = 'A', stay = AWAKE }) => {
    const g = new THREE.Group(), shut = art.shut.clone(), open = art.open.clone(), w = art.W[kind]; g.add(art[kind].clone()); for (const f of [shut, open]) { f.position.set(0, -0.2, w / 2 + 0.02); g.add(f); } open.visible = false; R.add(g);
    const c = { R, g, shut, open, w, k: 0, left: 0, stay, on: true, t: Math.random() * 9, col: G.phys.add(new Collider({ hx: w / 2 - 0.02, hz: w / 2 - 0.02, y0: 0, y1: 0.46, moving: true, cam: false, noKick: true })) };
    c.set = (o) => { Object.assign(c, { a: [o.fx ?? o.x, o.y0 ?? 0.46, o.fz ?? o.z], b: [o.x, o.y1, o.z], yaw: o.yaw ?? 0, stay: o.stay ?? AWAKE, k: 0, left: 0, on: true }); c.move(0); return c; };
    c.move = (dt) => {
      c.t += dt; if (c.left > 0) { const was = c.left; c.left -= dt; if (was > 2.2 && c.left <= 2.2) A.sfx('yawn', 0, g.position, 26); } const up = c.left > 0; c.k = clamp(c.k + (up ? dt / 0.85 : -dt / 2.6)); const k = smooth(c.k), tired = up && c.left < 2.2, x = c.a[0] + (c.b[0] - c.a[0]) * k + R.ox, y = c.a[1] + (c.b[1] - c.a[1]) * k + (c.k > 0.98 ? Math.sin(c.t * 1.6) * 0.05 : 0), z = c.a[2] + (c.b[2] - c.a[2]) * k; c.col.pose(x, y, z, c.yaw); c.col.enabled = c.on; g.visible = c.on; g.position.set(x, y, z); g.rotation.set(0, c.yaw, tired ? Math.sin(c.t * 16) * 0.035 : 0); const b = up ? 0 : Math.sin(c.t * 1.9) * 0.035; g.scale.set(1 - b * 0.4, 1 + b, 1 - b * 0.4); open.visible = up && !tired; shut.visible = !open.visible;
      if (c.on && !up && c.k < 0.05 && R === G.region && (c.z = (c.z ?? Math.random() * 2) - dt) < 0 && dt) { c.z = 2.6; const d = P.pos.distanceTo(g.position); if (d < 20) { A.sfx('snore', 0, g.position, 16); for (let i = 0; i < 3; i++) G.fx.one(x + 0.5 + i * 0.12, y + 0.4 + i * 0.25, z + 0.3, 0.12, 0.5, 0, 0xe8dcff, 0.16 + i * 0.05, 1.5, 0, 0, 0, 1.4); } }
    };
    c.wake = () => { if (c.left <= 0) A.sfx('blip', 4 + Math.random() * 5, g.position); c.left = c.stay; }; S.cushions.push(c); return c.set({ x, z, y0, y1, fx, fz, yaw, stay });
  };

  /* ---- hanging stars ---- */
  S.star = (R, x, y, z) => { const g = art.star.clone(), s = glowSprite(0x7ad8ff, 3.4, 0.5); R.add(g); R.add(s); const q = { R, g, s, on: true, t: Math.random() * 9, pos: new THREE.Vector3() }; q.set = (a, b, c) => { q.on = true; q.home = [a + R.ox, b, c]; q.move(0); return q; }; q.move = (dt) => { q.t += dt; const lit = S.aim === q, on = q.on && (S.n() > 2 || q.always); g.visible = s.visible = on; q.pos.set(q.home[0], q.home[1] + Math.sin(q.t * 1.3) * 0.12, q.home[2]); g.position.copy(q.pos); s.position.copy(q.pos); g.rotation.y = lit ? damp(wrapAngle(g.rotation.y), G.camera.yaw, 9, dt || 1) : g.rotation.y + dt * 0.8; g.scale.setScalar(damp(g.scale.x, lit ? 1.3 + Math.sin(q.t * 9) * 0.07 : 1, 10, dt)); s.material.opacity = 1; s.scale.setScalar(lit ? 5.4 : 3.2); }; S.stars.push(q); return q.set(x, y, z); };
  const C = new THREE.Vector3(), V = new THREE.Vector3();
  /** The star the camera is looking towards, if there is nothing in the way. */
  const seek = () => {
    if (S.n() < 3 || !S.can()) return null; C.set(P.pos.x, P.pos.y + 1, P.pos.z); let best = null, bs = 1e9; const fx = -Math.sin(G.camera.yaw), fz = -Math.cos(G.camera.yaw); for (const q of S.stars) { if (q.R !== G.region || !q.on || q === S.hang?.q) continue; V.copy(q.pos).sub(C); const d = V.length(); if (d > CHORDS[2].r || d < 2.2) continue; const l = Math.hypot(V.x, V.z) || 1e-3, a = l < 1.6 ? 0.4 : Math.acos(clamp((V.x * fx + V.z * fz) / l, -1, 1)); if (a > 1.05) continue; const s = a * 7 + d * 0.35; if (s >= bs) continue; if (G.phys.ray(C.x, C.y, C.z, q.pos.x, q.pos.y - 0.9, q.pos.z, 0.1) < 0.93) continue; bs = s; best = q; } return best;
  };

  /* ---- the guitar itself ---- */
  const gtr = guitarGeo(park, 0xd92a30, 0xfff6e0); gtr.position.set(0.02, P.me.J.hy + 0.1, 0.24); gtr.rotation.set(0, 0, -1.15); gtr.scale.setScalar(1.05); const held = P.me.attach(gtr, 'chest'); held.visible = false; let show = 0, strum = 0;
  const wave = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 48), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = Math.PI / 2; m.visible = false; m.t = 9; G.engine.scene.add(m); return m; });
  const ripple = (col, r) => { const q = wave.find((m) => m.t > 0.7) || wave[0]; q.t = 0; q.r = r; q.material.color.set(col).multiplyScalar(2); q.position.set(P.pos.x, P.pos.y + 0.6, P.pos.z); };
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 2.4, 3) })); rope.visible = false; G.engine.scene.add(rope);
  const nothing = (i) => { S.cool[i] = 0.5; A.sfx('no'); };
  S.play = (i) => {
    if (G.mode !== 'play' || i >= S.n() || !S.can() || S.cool[i] > 0 || P.stun > 0) return false; const c = CHORDS[i], q = i === 2 ? S.aim : null; if (i === 2 && !q) { nothing(2); if (!S.told) { S.told = 1; ui.toast(c.name, 'Look towards a hanging star first. It lights up when the chord can reach it.', 'star', 5000); } return false; }
    A.sfx(`chord${i}`); G.input.rumble([0.7, 0.3, 0.45][i], 160, 0.6); show = 1.1; strum = 0.3; S.cool[i] = c.cool * (i === 0 ? S.fast : 1); if (P.body.grounded && P.sp < 0.6 && i < 2) { P.setEmote('guitar', 'happy'); S.em = 0.8; }
    const notes = [0xff8ad0, 0xffe08a, 0x9ae8ff]; G.fx.burst({ x: P.pos.x, y: P.pos.y + 0.9, z: P.pos.z }, { n: 14, color: notes[i], kind: 1, size: 0.26, speed: 4, life: 0.7, up: 2 });
    if (i === 0) { const r = c.r * S.wide * (F().strings ? 1.4 : 1); ripple(c.col, r); G.camera.shake(0.12); const n = G.enemies.daze(P.pos, r, 4.5); if (n) Q.add('chords', 'daze', n); S.on0?.(r); }
    if (i === 1) { ripple(c.col, c.r); let n = 0; for (const k of S.cushions) if (k.R === G.region && k.on && k.g.position.distanceTo(P.pos) < c.r) { k.wake(); n++; } S.on1?.(); S.woke = n; }
    if (i === 2) pull(q); G.bus.emit('chord', i); return true;
  };
  /** Off the ground and up to the star: quick, straight, and with a stop at the end. */
  const pull = (q) => { P.calm(); S.hang = { q, t: 0, from: P.pos.clone(), at: false, d: Math.max(0.16, P.pos.distanceTo(q.pos) / 26), sway: 0 }; P.body.grounded = false; P.body.ground = null; P.emote = 'glide'; P.lockEmote = true; };
  S.drop = (jump) => { const H = S.hang; if (!H) return; S.hang = null; rope.visible = false; P.lockEmote = false; P.setEmote(null); P.canDouble = P.canDive = true; P.extra = G.boosts.air || 0; P.airPress = false; P.fallFrom = P.pos.y; if (jump) { const a = G.input.axis(), cy = G.camera.yaw, x = a.x * P.invertX, y = a.y * P.invertY, s = Math.sin(cy), c = Math.cos(cy); P.vel.set((x * c + y * s) * 7, 10.2, (-x * s + y * c) * 7); P.jumping = false; P.flip = 0.42; A.sfx('jump2'); } };
  { const up = P.update.bind(P); P.update = (dt) => {
    let H = S.hang; if (H && (G.mode !== 'play' || P.stun > 0 || P.form || H.q.R !== G.region || !H.q.on)) { S.drop(); H = null; } if (H && H.at && G.input.hit('jump')) { S.drop(true); H = null; } if (H) { G.input.edge.jump = G.input.edge.roll = false; P.buf = 0; P.vel.set(0, 0, 0); } up(dt); H = S.hang; if (!H) return;
    H.t += dt; const e = H.q.pos, k = clamp(H.t / H.d), s = k * k * (3 - 2 * k), y = e.y - 2.35; H.sway *= Math.exp(-dt * 1.6); if (k >= 1 && !H.at) { H.at = true; H.sway = 0.5; A.sfx('bleep', 0.2); G.fx.ring({ x: e.x, y: e.y - 0.8, z: e.z }, { n: 16, color: 0x9ae8ff, speed: 3 }); } const w = H.at ? Math.sin(H.t * 5) * H.sway : 0, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); P.pos.set(H.from.x + (e.x - H.from.x) * s + fx * w, H.from.y + (y - H.from.y) * s, H.from.z + (e.z - H.from.z) * s + fz * w); P.vel.set(0, 0, 0); P.body.grounded = false; P.fallFrom = P.pos.y; P.coyote = -1; if (!H.at) P.yaw = Math.atan2(e.x - H.from.x, e.z - H.from.z); P.sync(0); P.shadow.visible = false;
    V.set(P.pos.x, P.pos.y + 1.55, P.pos.z); const b = C.set(e.x, e.y - 0.9, e.z), L = V.distanceTo(b); rope.visible = L > 0.3; rope.position.copy(V).add(b).multiplyScalar(0.5); rope.scale.set(1, L, 1); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(V).normalize());
  }; }
  { const pl = P.place.bind(P); P.place = (p) => { if (S.hang) { S.hang = null; rope.visible = false; P.lockEmote = false; P.setEmote(null); } pl(p); }; }

  /* ---- buttons ---- */
  const bar = h(`<div id="chords" class="hide">${CHORDS.map((c, i) => `<button class="cb c${i}" aria-label="${c.name}">${I[c.icon]}<kbd>${i + 1}</kbd><i></i></button>`).join('')}</div>`); ui.$('#hud').append(bar); const B = [...bar.children]; B.forEach((b, i) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); G.input.press(`chord${i}`); }); for (const q of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(q, () => G.input.release(`chord${i}`)); }); S.bar = bar; let was = '';
  G.tickers.push((dt) => {
    for (const c of S.cushions) if (c.R === G.region) c.move(dt); S.aim = G.mode === 'play' ? seek() : null; for (const q of S.stars) if (q.R === G.region) q.move(dt); for (const m of wave) { m.t += dt; const k = m.t / 0.55; m.visible = k < 1; if (k < 1) { m.scale.setScalar(0.5 + (m.r - 0.5) * Math.sqrt(k)); m.material.opacity = (1 - k) * 0.8; } }
    for (let i = 0; i < 3; i++) S.cool[i] = Math.max(0, S.cool[i] - dt); show -= dt; strum = Math.max(0, strum - dt); held.visible = (show > 0 && !S.hang) || !!S.wear; gtr.rotation.z = -1.15 + Math.sin(strum * 40) * strum * 0.3; if (S.em > 0 && (S.em -= dt) <= 0 && P.emote === 'guitar' && !P.lockEmote) P.setEmote(null);
    if (G.mode === 'play' && !G.race?.on) for (let i = 0; i < 3; i++) if (G.input.hit(`chord${i}`)) S.play(i);
    const n = S.can() ? S.n() : 0, key = n + '|' + S.cool.map((v, i) => Math.ceil(v / CHORDS[i].cool * 12)).join() + '|' + !!S.aim; if (key !== was) { was = key; bar.classList.toggle('hide', !n); B.forEach((b, i) => { b.classList.toggle('hide', i >= n); b.style.setProperty('--c', `${Math.min(1, S.cool[i] / CHORDS[i].cool) * 360}deg`); b.classList.toggle('dim', i === 2 && !S.aim); }); }
  });

  /* ---------------- routes in the old places ---------------- */
  const solid = [], open = () => S.n() >= 2;
  S.islet = (R, x, y, z) => { const g = art.islet.clone(); g.position.set(x + R.ox, y, z); R.add(g); const c = G.phys.cyl(x + R.ox, y - 0.6, z, 1.5, 0.6, { oneWay: true, cam: false }); solid.push([g, c]); return { g, c }; };
  const picks = [], pick = (R, id, x, y, z) => { const g = art.pick.clone(), s = glowSprite(0xffd860, 2.4, 0.6); R.add(g); R.add(s); const p = { R, id, g, s, x: x + R.ox, y: y + 1, z, t: Math.random() * 6 }; picks.push(p); return p; }; S.picks = picks;
  const cu = (R, L, kind) => L.forEach(([x, y, z, yaw = 0, k]) => S.cushion(R, { x, z, y1: y, yaw, kind: k || kind || 'A' })), st = (R, L) => L.forEach((q) => S.star(R, ...q));
  /* the story: a stair behind the coaster, and stars all the way back to the stage */
  cu(park, [[56, 1.5, -104], [58.6, 3, -106.4], [56, 4.5, -109], [53.2, 6, -111.4]]); S.islet(park, 50, 7.4, -114.4); pick(park, 'pick3', 50, 7.4, -114.4); st(park, [[40, 14, -110], [28, 17.5, -103], [15, 23, -95], [3.2, 23.2, -84]]); S.islet(park, 0, 20.5, -79);
  /* the wall behind the stage goes up for ever until the concert is over; now he can swing across the top of it */
  const wall = G.phys.near(0, -86, 1, []).find((c) => c.y1 > 30 && Math.abs(c.z + 86) < 0.1), tall = wall?.y1;
  /* and six more for people who look up */
  cu(park, [[90, 1.5, 80], [92.4, 3, 82.4]]); st(park, [[88, 13, 88]]); S.islet(park, 83, 10.2, 90); pick(park, 'str0', 83, 10.2, 90);
  cu(park, [[12, 1.5, 11.5]]); st(park, [[5, 10.5, 8], [-5, 15.5, 3]]); S.islet(park, -7, 12.8, 8.3); pick(park, 'str1', -7, 12.8, 8.3);
  cu(park, [[-92, 1.5, -116.4], [-89, 3, -115.6], [-86, 4.5, -116.6]]); st(park, [[-78, 12.5, -116]]); S.islet(park, -72.4, 9.7, -116); pick(park, 'str2', -72.4, 9.7, -116);
  { const R = G.regions.isles; st(R, [[31, 12, -56], [31, 15.5, -68]]); S.islet(R, 26.5, 12.8, -71.5); pick(R, 'str3', 26.5, 12.8, -71.5); }
  { const R = G.regions.lake; st(R, [[9, 8, 47], [20, 10.5, 40]]); S.islet(R, 25, 7.8, 37.4); pick(R, 'str4', 25, 7.8, 37.4); }
  { const R = G.regions.works; st(R, [[20, 10.5, -20], [14, 13, -30]]); S.islet(R, 14, 10.3, -35.6); pick(R, 'str5', 14, 10.3, -35.6); }
  /** The second pick lies in the long grass, and two glooms think it is theirs. */
  pick(park, 'pick2', 56, 0, -98);
  const later = () => Q.st('concert') === 2; for (const [x, z, kind] of [[54, -95, 'guard'], [58.5, -100.5, 'thrower'], [28, 82, 'guard'], [-92, -112, 'splitter'], [30, -118, 'thrower'], [78, 80, 'thief'], [-30, 74, 'splitter'], [-60, 62, 'thief'], [92, -60, 'guard']]) G.enemies.add(park, x, 0.1, z, { kind, rad: 3, leash: 5, when: later });
  { const R = G.regions.isles; G.enemies.add(R, 25, 5.7, -44, { kind: 'thrower', rad: 1.6, leash: 3, when: later }); }

  /* ---- the picks ---- */
  const left = (id) => !G.state.got[id], strings = () => [0, 1, 2, 3, 4, 5].filter((i) => !left(`str${i}`)).length; S.strings = strings;
  const want = (id) => (id === 'pick2' ? Q.st('chords') === 1 && S.n() === 1 && Q.prog('chords', 'daze') >= 3 : id === 'pick3' ? S.n() === 2 : S.n() >= 3) && left(id);
  const learn = (n) => {
    F().chord = n; const c = CHORDS[n - 1]; A.sfx('level'); A.sfx(`chord${n - 1}`); G.fx.burst({ x: P.pos.x, y: P.pos.y + 1, z: P.pos.z }, { n: 60, color: [c.col, 0xffffff, 0xffe08a], kind: 1, size: 0.34, speed: 6, life: 1.2 }); G.save(); const was = G.mode; if (was === 'play') G.setMode('dialogue'); show = 3; P.setEmote('guitar', 'happy');
    return ui.modal(`<div class="chordm c${n - 1}">${I[c.icon]}</div><h2>${c.name}</h2><p>${c.does}</p><p class="why">${G.input.touch ? 'There is a new button on the screen.' : G.input.byPad ? ['Press the left shoulder button.', 'Press the right shoulder button.', 'Press the right trigger.'][n - 1] : ['Press 1.', 'Press 2.', 'Press 3.'][n - 1]}</p>`, [{ t: 'Got it', v: 1, gold: 1, auto: 1 }]).then(() => { P.setEmote(null); if (was === 'play') G.setMode('play'); });
  };
  S.learn = learn;
  G.tickers.push((dt) => {
    if (!G.region) return; const live = G.mode === 'play'; for (const [g, c] of solid) { const on = open(); if (c.enabled !== on || g.visible !== on) { c.enabled = on; g.visible = on; } }
    if (wall) wall.y1 = open() ? 17 : tall;
    for (const p of picks) { if (p.R !== G.region) continue; const on = want(p.id); p.g.visible = p.s.visible = on; if (!on) continue; p.t += dt; p.g.position.set(p.x, p.y + Math.sin(p.t * 2) * 0.12, p.z); p.s.position.copy(p.g.position); p.g.rotation.y = p.t * 1.6; if (live && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 1.1 && Math.abs(P.pos.y + 0.8 - p.y) < 1.5) take(p); }
  });
  const take = (p) => {
    G.state.got[p.id] = 1; A.sfx('ticket'); G.fx.burst(p.g.position, { n: 40, color: [0xffd860, 0xffffff], kind: 1, size: 0.32, speed: 5, life: 1 }); if (p.id === 'pick2') { Q.add('chords', 'pick2'); learn(2); return; } if (p.id === 'pick3') { Q.add('chords', 'climb'); learn(3).then(() => { Q.start('strings'); }); return; }
    const n = strings(); G.addCoins(10); Q.add('strings', 'n'); if (n < 6) ui.toast('A guitar string', `${n} of 6. ${['', 'It twangs.', 'It twangs back.', 'Half a guitar.', 'It is nearly in tune.', 'One more.'][n]}`, 'note2', 5000); else { F().strings = 1; G.ach('strings'); ui.toast('Six new strings', 'The Loud One carries much further now.', 'note2', 8000); } G.save();
  };

  /* ---------------- who is humming? ---------------- */
  const at = { x: 25, z: -65.4 }, amp = new THREE.Group(), stand = guitarGeo(park, 0xd92a30, 0xfff6e0); { const b = new Builder({ phys: { box() {} }, lights: [], atlas: null }, 'amp'); speaker(b, 0, 0, 0, 1.3, 1.25, 1); b.box(0, 1.25, 0, 1.36, 0.22, 0.9, 0x2a2238, { mat: 'gloss' }); for (let i = 0; i < 5; i++) b.cyl(-0.42 + i * 0.21, 1.32, 0.47, 0.045, 0.05, i ? 0xf4ead0 : PAL.red, { rx: Math.PI / 2, seg: 10 }); b.finish(amp); } amp.position.set(at.x, 0, at.z); stand.position.set(at.x + 0.15, 0.36, at.z + 0.62); stand.rotation.set(-0.16, 0, 0.1); stand.scale.setScalar(1.25); const halo = glowSprite(0xff8ad0, 3, 0.6); halo.position.set(at.x, 0.9, at.z + 0.7); park.add(amp); park.add(stand); park.add(halo); const ac = G.phys.box(at.x, 0, at.z, 1.36, 1.4, 0.95, 0, { cam: false });
  const petey = (t, m = 'talk') => { P.actor.setMood(m); return ui.say('petey', t, { name: 'Petey' }); }, axe = (t) => { A.sfx('hum'); return ui.say('', t, { name: 'The haunted guitar' }); }, wide = () => (innerWidth > innerHeight ? 1 : 1.5);
  const meet = () => G.scene(async () => {
    P.place({ x: at.x - 1.0, y: 0, z: at.z + 1.7, r: 2.4 }); G.camera.to([at.x + 1.6, 1.7, at.z + 4.6 * wide()], [at.x - 0.2, 0.9, at.z + 0.6], 0.8); await G.clock.wait(0.7); await petey('…You’re still humming. The concert’s finished. You can stop.', 'think'); await axe('♪ Mmmm-hm.'); await petey('Was that a yes?', 'surprise'); await axe('♪ Mm-mm.'); P.setEmote('think', 'smirk'); await petey('Right. I’ve been on my feet for thirty-four years and now I’m arguing with a guitar.', 'flat'); await axe('♪ Mm-hm-HMMM!'); P.setEmote(null); await petey('All right, all right! One more song.', 'happy');
  }).then(async () => { Q.add('chords', 'hum'); await learn(1); });
  /* the end of the road: a bell on the roof of the stage */
  const bell = { x: 0, y: 20.5, z: -79 }, bg = new THREE.Group(); { const b = new Builder(park, 'bell'); for (const s of [-1, 1]) b.rod([s * 0.75, 0, 0], [s * 0.5, 2.1, 0], 0.06, PAL.gold, { mat: 'metal' }); b.rod([-0.6, 2.1, 0], [0.6, 2.1, 0], 0.07, PAL.gold, { mat: 'metal' }); b.lathe([[0.42, 0], [0.36, 0.1], [0.27, 0.36], [0.2, 0.52], [0, 0.58]], 0, 1.42, 0, 0xffc23a, { mat: 'metal', seg: 22 }); b.sph(0, 1.4, 0, 0.1, PAL.red, { mat: 'gloss' }); b.star(0, 2.35, 0, 0.24, 0xffe08a, { mat: 'glow', i: 1.4 }); b.finish(bg); } bg.position.set(bell.x, bell.y, bell.z - 0.7); park.add(bg);
  const ring = () => G.scene(async () => {
    const first = Q.st('chords') === 1, w = wide(); P.place({ x: bell.x, y: bell.y, z: bell.z + 0.3, r: 0 }); G.camera.to([bell.x + 2.6, bell.y + 2.1, bell.z + 6.2 * w], [bell.x, bell.y + 0.9, bell.z], 0.8); await G.clock.wait(0.8); P.setEmote('cheer', 'happy'); for (let i = 0; i < 3; i++) { A.sfx('bell'); G.fx.ring({ x: bell.x, y: bell.y + 1.6, z: bell.z - 0.7 }, { n: 26, color: 0xffe08a, speed: 5 }); await G.clock.wait(0.45); }
    G.camera.to([bell.x + 7, bell.y + 5, bell.z - 9 * w], [bell.x, bell.y - 6, bell.z + 34], 2.4); A.sfx('cheer'); for (let i = 0; i < 6; i++) { G.fx.burst({ x: (i % 2 ? 1 : -1) * (3 + i * 1.6), y: bell.y + 2 + (i % 3), z: bell.z + 8 }, { n: 50, color: [[0xff6fb0, 0xffe08a], [0x6fd8ff, 0xffffff], [0xb08aff, 0xffb0e0]][i % 3], kind: 1, speed: 8, size: 0.44, life: 1.8 }); A.sfx('pop'); await G.clock.wait(0.35); }
    if (first) { P.setEmote('guitar', 'happy'); show = 9; A.sfx('chord1'); await petey('You can see everything from up here. The whole festival. Every single light.', 'smile'); await axe('♪ Mmmmm.'); await petey('Yeah. I know. Best seats in the house, and nobody knew they were here.', 'happy'); }
  }).then(() => { if (Q.st('chords') !== 1) return; G.state.up.packAxe = 1; Q.add('chords', 'bell'); G.ach('chords'); const o = OUTFITS.find((q) => q.id === 'packAxe'); ui.toast('Something new to wear', o.name, 'bag', 6000); G.save(); });
  G.things.push({ R: park, x: at.x, z: at.z + 0.9, r: 2, pri: 0.4, w: 'dusk', label: () => (Q.st('chords') === 1 && !S.n() ? 'Listen to the guitar' : null), act: meet }, { R: park, x: bell.x, y: bell.y, z: bell.z, r: 2, pri: 0.4, label: () => (S.n() >= 3 ? 'Ring the bell' : null), act: ring });
  let hum = 2; park.tick((dt) => { const on = Q.st('chords') === 1 && !S.n(); amp.visible = !!Q.st('chords'); ac.enabled = amp.visible; stand.visible = halo.visible = on; bg.visible = S.n() >= 2; if (on) { stand.rotation.z = 0.1 + Math.sin(G.t * 7) * 0.02; halo.material.opacity = 0.5 + Math.sin(G.t * 3) * 0.2; if ((hum -= dt) < 0) { hum = 3.4; A.sfx('hum', 0, { x: at.x, y: 1, z: at.z }, 34); G.fx.one(at.x + 0.3, 1.5, at.z + 0.7, 0.2, 0.8, 0, 0xff9ad8, 0.3, 1.4, 0, 0, 1, 2); } } });
  const T = G.targets; T['chords.hum'] = { x: at.x, y: 0, z: at.z + 1, region: 'park' }; T['chords.daze'] = () => { let b = null, bd = 1e9; for (const e of G.enemies.list) if (e.R === park && !e.pool && e.kind !== 'gold' && !(e.dead > 0) && !(e.when && !e.when())) { const d = G.region === park ? e.g.position.distanceTo(P.pos) : 0; if (d < bd) { bd = d; b = e; } } return b ? { x: b.g.position.x, y: 0, z: b.g.position.z, region: 'park' } : null; }; T['chords.pick2'] = { x: 56, y: 0, z: -98, region: 'park' }; T['chords.climb'] = { x: 56, y: 0, z: -101, region: 'park' }; T['chords.bell'] = () => (P.pos.y > 6 && G.region === park ? { ...bell, region: 'park' } : { x: 56, y: 0, z: -101, region: 'park' });
  T.strings = () => { const L = picks.filter((p) => p.id.startsWith('str') && left(p.id)), p = L.find((q) => q.R === G.region) || L[0]; return p ? { x: p.x, y: p.y, z: p.z, region: p.R.id } : null; };
  { const ap = G.story.apply; G.story.apply = () => { ap(); const f = F(); if (f.owed) { G.state.coins += f.owed; f.owed = 0; } S.cool.fill(0); }; } return S;
}
