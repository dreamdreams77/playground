import * as THREE from 'three';
import { Actor } from '../art/characters.js';
import { glowDot } from '../art/textures.js';
import { clamp, damp, dampAngle } from '../core/util.js';
import { buildCourses, raceRings, SWIFT } from '../world/courses.js';
import { YETEP } from './yetep.js';
import { GHOSTS } from './ghosts.js';
import { MEDALS } from './data.js';
import { I } from '../ui/icons.js';
import { buildBuilder } from './build.js';
import { buildFriends, Recorder } from './friends.js';

const PI = Math.PI, MOVES = ['move', 'jump', 'fall', 'roll', 'dive', 'glide', 'wall', 'flip'];
/**
 * at: start x, y, z, heading. hoops: x, y, z of each (the last one is the finish).
 * low: [from hoop, to hoop, height]: standing lower than that on that stretch means Petey fell off, and he is put back.
 * soft: a missed hoop costs three seconds instead of having to be flown again.
 */
export const COURSES = {
  dash: { name: 'Festival Dash', where: 'Once round the festival, flat out', tip: 'Roll whenever you can. Jumping out of a roll keeps the speed.', at: [0, 0, 74, PI], hoops: [[4, 1.7, 60], [20, 1.7, 50], [23, 1.7, 30], [31.5, 1.7, 11.5], [46, 1.7, 0], [31, 1.7, -9], [3, 1.7, -14], [-16, 1.7, 2], [-40, 1.7, 4], [-45, 1.7, 24], [-41, 1.7, 40], [-20, 1.7, 40], [-9, 1.7, 58], [0, 1.9, 70]] },
  roofs: { name: 'Rooftop Run', where: 'Over the midway, stall by stall', tip: 'Dive across the wide gaps. Between the billboards, jump from wall to wall.', at: [-14.2, 0, 33, -PI / 2], low: [2, 8, 2.2], hoops: [[-21.4, 4.1, 32.3], [-25.6, 4.9, 30.4], [-33.5, 5.3, 32.6], [-46, 5.3, 32.6], [-54.6, 5.6, 31.7], [-61, 5.7, 32.9], [-61, 7, 38], [-64.4, 9.9, 38], [-60.8, 9.4, 42.8], [-50, 7, 41], [-41.5, 8.6, 40], [-30, 5.6, 40], [-14, 1.9, 40]] },
  isles: { name: 'Cloudtop Dash', where: 'From the first island to the highest', tip: 'The platforms keep time. Leave the ground when they do.', region: 'isles', at: [0, 0.02, 3, PI], hoops: [[0, 1.7, -4.4], [3, 3.2, -12.6], [0, 4.3, -21.6], [0, 5.4, -42.4], [11, 6.2, -45.7], [21.6, 7.2, -44], [36.2, 7.7, -45], [46, 7.9, -46], [46, 18.9, -66.5], [46, 19, -72]] },
  glide: { name: 'Moonlight Glide', where: 'Off the Sky Perch and over everything', tip: 'Hold jump to float. Warm air lifts the balloon, and a dive is faster than waiting.', at: [-60, 39.95, -4.3, 0.9], soft: true, hoops: [[-49, 38.5, 5], [-32, 33, 17], [-15, 27.5, 28], [0, 25, 35], [21, 22, 38], [42, 15.5, 30], [53, 10, 9.6], [38, 12, -2], [18, 7, -9], [0, 1.9, -14]] },
};
/* a home-made race sits here while it is being run; out of sight of everything that goes through the list of races */
Object.defineProperty(COURSES, 'own', { enumerable: false, writable: true, value: null });
/** How hard he tries: gently the first time, properly by the third. On the isles it is the number of platform beats he waits. */
const RATE = { dash: [0.76, 0.87, 0.97], roofs: [0.55, 0.72, 0.92], isles: [3, 2, 1], glide: [0.74, 0.86, 0.97] }, BEAT = 2 * PI / 0.8;

export function buildRaces(G) {
  const W = buildCourses(G), P = G.player, ui = G.ui, Q = G.quests, T = G.targets, F = () => G.state.flags, won = () => (G.state.races ||= {}), scene = G.engine.scene, rings = raceRings(scene, G.regions.park);
  const S = (G.race = { on: false, id: null, t: 0, n: 0, world: W, COURSES, GHOSTS });
  /* the other runner */
  const yet = new Actor(YETEP); yet.group.visible = false; scene.add(yet.group); const bal = P.makeBalloon(0x3ae0d0); yet.group.add(bal); bal.visible = false; const blob = new THREE.Mesh(P.shadow.geometry, P.shadow.material.clone()); blob.rotation.x = -PI / 2; blob.visible = false; scene.add(blob);
  /* S.pal is a friend's run while racing one: then `who` is a see-through Petey in the friend's clothes, and his times are taken as they are */
  let who = yet; const pals = (S.pals = buildFriends(G, S)), rec = new Recorder(), run = (id = S.id) => S.pal?.g || (S.guest ? null : GHOSTS[id]);
  for (const id in GHOSTS) { const g = GHOSTS[id], n = g.d.length / 4; g.p = new Float32Array(n * 3); g.m = new Uint8Array(n); let x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { x += g.d[i * 4]; y += g.d[i * 4 + 1]; z += g.d[i * 4 + 2]; g.p.set([x / 20, y / 20, z / 20], i * 3); g.m[i] = g.d[i * 4 + 3]; } g.n = n; }
  const lvl = (id) => Math.min(2, won()[id] || 0), boost = () => 1 + (G.boosts.speed - 1) * 0.6;
  /** Where in the recording he is after t seconds. On the isles he waits for the platforms, whose dance repeats, so he is never out of step with them. */
  const when = (id, t) => { if (S.pal) return t; if (id === 'isles') { const w = RATE.isles[lvl(id)] * BEAT, h = GHOSTS.isles.c[2] + 1; return t < h ? t : Math.max(h, t - w); } return t * RATE[id][lvl(id)] * boost(); };
  const takes = (id, t = GHOSTS[id]?.t) => (S.pal ? (t === GHOSTS[id]?.t ? S.pal.t / 100 : t) : id === 'isles' ? (t > GHOSTS.isles.c[2] + 1 ? t + RATE.isles[lvl(id)] * BEAT : t) : t / (RATE[id][lvl(id)] * boost()));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`); S.esc = esc; const fmt = (t) => { const m = Math.floor(t / 60); return (m ? m + ':' + String(Math.floor(t % 60)).padStart(2, '0') : Math.floor(t)) + '.' + String(Math.floor((t * 100) % 100)).padStart(2, '0'); }; S.fmt = fmt; const nameOf = () => (S.pal ? S.pal.shown : F().yetep ? 'Yetep' : '???');

  /* ---- on-screen: clock, hoops, who is ahead ---- */
  const hud = document.createElement('div'); hud.id = 'race'; hud.className = 'hide'; hud.innerHTML = `<div class="rt"><b>0.00</b><button class="ib" aria-label="Race menu">${I.menu || '&#9776;'}</button></div><div class="rs"><span></span><i></i></div>`; ui.el.append(hud); const [clock, stat, gap] = ['.rt b', '.rs span', '.rs i'].map((q) => hud.querySelector(q)); hud.querySelector('button').onclick = () => S.menu();
  const flash = (txt, cls) => { gap.textContent = txt; gap.className = cls; S.gapT = 2.4; }, big = (txt) => { const e = document.createElement('div'); e.className = 'cnt'; e.textContent = txt; ui.el.append(e); setTimeout(() => e.remove(), 700); };

  const hoop = (i) => { const c = COURSES[S.id].hoops[i]; return c && { x: c[0] + S.R.ox, y: c[1], z: c[2] }; };
  const face = (g, i) => { const h = hoop(i), c = COURSES[S.id], a = i ? hoop(i - 1) : { x: c.at[0] + S.R.ox, z: c.at[2] }, b = hoop(i + 1) || h; g.position.set(h.x, h.y, h.z); const y1 = Math.atan2(h.x - a.x, h.z - a.z), y2 = b === h ? y1 : Math.atan2(b.x - h.x, b.z - h.z); g.rotation.y = Math.atan2(Math.sin(y1) + Math.sin(y2), Math.cos(y1) + Math.cos(y2) || 1e-6); };
  const dress = () => { const n = COURSES[S.id].hoops.length, last = S.n === n - 1; rings.now.visible = S.on && S.n < n && !last; rings.end.visible = S.on && S.n < n && S.n >= n - 2; rings.next.visible = S.on && S.n < n - 2; if (rings.now.visible) face(rings.now, S.n); if (rings.next.visible) face(rings.next, S.n + 1); if (rings.end.visible) face(rings.end, n - 1); };
  S.target = () => (S.on && S.go && S.n < COURSES[S.id].hoops.length ? { ...hoop(S.n), y: hoop(S.n).y - 1.4 } : null);
  const quiet = (on) => { document.body.classList.toggle('race', on); hud.classList.toggle('hide', !on); if (on && G.events?.on) G.events.end(); };

  /* ---- one attempt ---- */
  const line = async (first) => {
    const c = COURSES[S.id]; S.go = false; S.t = 0; S.n = 0; S.pen = 0; S.falls = 0; S.down = 0; S.over = false; S.count = 3.2; S.back = { x: c.at[0] + S.R.ox, y: c.at[1], z: c.at[2], r: c.at[3] }; G.setMode('cutscene'); ui.bars(false); P.ctrl = false; if (!first) await G.fade(1, 0.2); P.place(S.back); P.setEmote(null); P.actor.setMood('happy'); P.inv = 0; clock.textContent = '0.00'; rec.reset(); stat.textContent = `Hoop 0/${c.hoops.length}`; gap.textContent = ''; dress(); G.camera.shot = null; G.camera.snap(c.at[3] + PI); place(0); await G.fade(0, 0.25);
    for (const n of [3, 2, 1]) { if (!S.on) return; big(n); G.audio.sfx('blip', 0); S.count = n * 0.62; await G.clock.wait(0.62); } if (!S.on) return; S.count = 0; big('GO!'); G.audio.sfx('blip', 12); G.audio.sfx('whoosh'); P.ctrl = true; S.go = true; G.setMode('play');
  };
  S.setCourse = (c) => { COURSES.own = { name: c.name, where: 'A home-made race', tip: 'Every hoop is somewhere Petey has been.', at: c.at, hoops: c.hoops, course: { name: c.name, at: [...c.at], hoops: c.hoops.map((q) => [...q]) } }; };
  /** Where the game is saved during a race: on the starting line, never at a hoop in the air. */
  S.spot = () => { const c = COURSES[S.id]; return c && S.R ? { x: c.at[0] + S.R.ox, y: c.at[1], z: c.at[2], r: c.at[3] } : P.safe; };
  S.start = async (id, pal = null, guest = null) => {
    if (S.on || G.traveling) return; S.pal = pal; S.guest = guest; if (pal?.course) S.setCourse(pal.course); const c = COURSES[id]; S.id = id; S.R = G.regions[c.region || 'park']; S.on = true; S.result = null; quiet(true); G.musicOverride = 'race'; G.audio.music('stage', null, 0.4); G._mv = -1; const at = { x: c.at[0] + S.R.ox, y: c.at[1], z: c.at[2], r: c.at[3] };
    if (G.region !== S.R) await G.go(S.R.id, at, { name: '' }); else { G.setMode('cutscene'); await G.fade(1, 0.3); P.place(at); G.music(); } who = pal ? pals.actor(pal) : yet; who.group.visible = blob.visible = !!run(); who.setMood(pal ? 'happy' : 'smirk'); ui.area(c.name, pal ? `Against ${pal.shown}` : c.where); await line(true);
    return new Promise((r) => { S.end = r; });
  };
  const leave = async () => { S.on = S.go = false; const party = S.guest; S.guest = null; quiet(false); dress(); for (const k in rings) rings[k].visible = false; who.group.visible = blob.visible = false; pals.label(null); P.lockEmote = false; P.setEmote(null); P.ctrl = true; G.camera.shot = null; G.musicOverride = null; G._mv = -1; if (party || G.links.visit) { G.setMode('cutscene'); S.pal = null; S.end?.(S.result); S.end = null; return; } const at = { x: SWIFT.x + 2.6, y: 0, z: SWIFT.z + 0.4, r: -PI / 2 }; if (G.region.id !== 'park') await G.go('park', at, {}); else { G.setMode('cutscene'); await G.fade(1, 0.25); P.place(at); await G.fade(0, 0.3); G.setMode('play'); G.music(); } G.save(); S.pal = null; S.end?.(S.result); S.end = null; };
  /** Pause menu. The whole world stands still while it is open. */
  S.menu = async () => { if (S.building) return S.maker.menu(); if (!S.on || !S.go || S.over || G.mode !== 'play' || ui.mod) return; G.setMode('minigame'); const v = await ui.modal(`<h2>${COURSES[S.id].name}</h2><p>${COURSES[S.id].tip}</p>`, [{ t: 'Keep going', v: 0, gold: 1 }, { t: 'Restart', v: 1 }, { t: 'Give up', v: 2 }]); if (v === 1) return line(); if (v === 2) return leave(); G.setMode('play'); };
  /** Put Petey back at the last hoop. The clock keeps running. */
  S.retry = async () => { if (S.building) { P.place(S.maker.safe); return; } if (S.lift || !S.go || S.over) return; S.lift = true; S.falls = (S.falls || 0) + 1; G.audio.sfx('whoosh'); G.setMode('cutscene'); ui.bars(false); await G.fade(1, 0.14); P.place(S.back); P.inv = 0; await G.fade(0, 0.16); S.lift = false; if (S.on && !S.over) G.setMode('play'); };
  const finish = async () => {
    if (S.guest) return over(); const id = S.id, c = COURSES[id], t = S.t + S.pen, m = MEDALS['race_' + id], rival = run(id) ? takes(id) : 1e9, own = id === 'own', pal = S.pal, tie = pal && Math.floor(t * 100) === pal.t, ok = tie || t <= rival, lv = pal ? 0 : lvl(id), n0 = won()[id] || 0; S.over = true; S.go = false; S.result = { id, t, ok, rival, falls: S.falls, pal: pal?.name }; const sent = rec.done(S, P, G); if (sent) pals.keep(id, sent); if (pal) pals.result(pal, Math.floor(t * 100), ok); G.setMode('cutscene'); P.ctrl = false; G.audio.sfx(ok ? 'cheer' : 'quest'); G.fx.burst({ x: P.pos.x, y: P.pos.y + 1, z: P.pos.z }, { n: 50, color: [0xffd860, 0xff7ac0, 0x7affe0], kind: 1, speed: 6, size: 0.34, life: 1.2 }); clock.textContent = fmt(t);
    for (let i = 0; i < 90 && !P.body.grounded; i++) await G.clock.wait(0.02); P.emote = ok ? 'cheer' : 'hero'; P.lockEmote = true; P.actor.setMood('happy'); const a = P.yaw, port = innerWidth < innerHeight; G.camera.to([P.pos.x + Math.sin(a + 0.5) * (port ? 4.6 : 3.4), P.pos.y + 1.3, P.pos.z + Math.cos(a + 0.5) * (port ? 4.6 : 3.4)], [P.pos.x, P.pos.y + 0.85, P.pos.z], 0.7); await G.clock.wait(1.5);
    if (Q.st('swift') === 1) { if (!own) Q.add('swift', 'race'); if (ok && !n0 && !pal && !own) Q.add('swift', 'win'); } if (ok && !pal && !own) won()[id] = n0 + 1; const line1 = own && !pal ? (sent ? 'It can be done, and you were the first. Send it to somebody and see if they can.' : 'It can be done, but it is too long to send. Anything under three minutes fits.') : pal ? (tie ? 'The same time, to the hundredth of a second. Swift is checking his watch.' : ok ? `${fmt(Math.max(0, rival - t))} seconds ahead of ${esc(pal.shown)}. Send your run back and see what happens.` : `${esc(pal.shown)} was ${fmt(t - rival)} seconds quicker.`) : ok ? (lv < 2 ? 'He says he was going easy on you. He won’t next time.' : 'That was as fast as he goes. That was as fast as anybody goes.') : `${nameOf()} finished in ${fmt(rival)}.`;
    const med = m ? G.medals.note('race_' + id, Math.floor(t * 100)) : ''; if (ok && lv === 2 && !pal && !own) G.ach('photofinish'); if (m && Object.keys(COURSES).every((k) => G.medals.tier('race_' + k) === 3)) G.ach('quick'); G.save();
    let again; for (;;) { again = await ui.modal(`<h2>${own && !pal ? esc(c.name) : pal ? (tie ? 'A dead heat!' : ok ? `You beat ${esc(pal.shown)}!` : t - rival < 3 ? 'So close!' : `${esc(pal.shown)} got there first`) : ok ? 'You beat him!' : ['So close!', 'He got there first'][t - rival < 3 ? 0 : 1]}</h2><div class="big">${fmt(t)}</div><p>${S.pen ? `Including ${S.pen} seconds for missed hoops. ` : ''}${line1}</p>${med}`, [{ t: ok ? 'Done' : 'Try again', v: ok ? 0 : 1, gold: 1, ...(ok ? { auto: 1 } : {}) }, ok ? { t: 'Race again', v: 1 } : { t: G.links.visit ? 'Leave' : 'Back to Swift', v: 0, auto: 1 }, ...(sent ? [{ t: pal && ok ? 'Send it back' : 'Send to a friend', v: 2 }] : [])]); if (again !== 2) break; await pals.share(sent); }
    P.lockEmote = false; P.setEmote(null); if (again) { S.falls = 0; return line(); } await leave();
  };

  /** At a party the next player is already waiting, and nothing is written down. */
  const over = async () => { const t = S.t + S.pen; S.over = true; S.go = false; S.result = { id: S.id, t, sent: rec.done(S, P, G) }; G.setMode('cutscene'); P.ctrl = false; G.audio.sfx('cheer'); G.fx.burst({ x: P.pos.x, y: P.pos.y + 1, z: P.pos.z }, { n: 50, color: [0xffd860, 0xff7ac0, 0x7affe0], kind: 1, speed: 6, size: 0.34, life: 1.2 }); clock.textContent = fmt(t); P.emote = 'cheer'; P.lockEmote = true; P.actor.setMood('happy'); await G.clock.wait(1.6); await leave(); };

  buildBuilder(G, S, rings);

  /* ---- his run ---- */
  const V = new THREE.Vector3(), at = (g, s) => { const f = clamp(s * (g.hz || 10), 0, g.n - 1.001), i = Math.floor(f), k = f - i, p = g.p, c = (a, b, d, e) => { const m0 = (d - a) / 2, m1 = (e - b) / 2, q = k * k, r = q * k; return (2 * r - 3 * q + 1) * b + (r - 2 * q + k) * m0 + (3 * q - 2 * r) * d + (r - q) * m1; }, j = [Math.max(0, i - 1), i, Math.min(g.n - 1, i + 1), Math.min(g.n - 1, i + 2)]; V.set(c(...j.map((q) => p[q * 3])), c(...j.map((q) => p[q * 3 + 1])), c(...j.map((q) => p[q * 3 + 2]))); return g.m[i]; };
  let spin = 0, bk = 0; const place = (dt) => {
    const g = run(); if (!g) return; const s = when(S.id, S.t), end = s >= g.t, m = MOVES[at(g, s)], p = who.group.position, ox = p.x, oz = p.z, k = clamp(1 - S.t / 1.6), h = COURSES[S.id].at[3]; p.set(V.x + S.R.ox + Math.cos(h) * 1.5 * k, V.y, V.z - Math.sin(h) * 1.5 * k); const dx = p.x - ox, dz = p.z - oz, v = dt ? Math.hypot(dx, dz) / dt : 0; who.speed = damp(who.speed, Math.min(v, 11), 14, dt || 1); if (!dt || S.t === 0) who.group.rotation.y = h; else if (v > 0.8) who.group.rotation.y = dampAngle(who.group.rotation.y, Math.atan2(dx, dz), 13, dt);
    const roll = m === 'roll', flip = m === 'flip'; spin = roll || flip ? spin + dt * 15 : 0; who.root.rotation.x = spin % (2 * PI); who.root.position.y = roll || flip ? 0.42 - Math.cos(spin) * 0.42 : 0; who.play(end ? 'cheer' : !S.go && !S.over ? 'idle' : m === 'move' && who.speed < 0.5 ? 'idle' : m); bk = damp(bk, m === 'glide' && !end ? 1 : 0, 14, dt); const B = who === yet ? bal : who.bal; B.visible = bk > 0.03; B.scale.setScalar(bk || 0.001); B.position.set(0, 1.42, 0.02); who.update(dt);
    const gy = G.phys.heightBelow(p.x, p.z, p.y + 0.1); blob.visible = gy > -100; blob.position.set(p.x, gy + 0.03, p.z); if (S.pal) pals.label(p);
    if (dt && Math.random() < dt * 22) G.fx.one(p.x + (Math.random() - 0.5) * 0.5, p.y + Math.random() * 1.3, p.z + (Math.random() - 0.5) * 0.5, 0, 0.4, 0, S.pal ? 0xffe08a : 0x8affea, 0.16, 0.5, 0, 0, 1, 2);
  };
  const ISL = G.regions.isles, IU = ISL.update; let off = 0; ISL.update = function (dt, t) { if (S.on && S.id === 'isles' && !S.go && !S.over) off = t + (S.count || 0); IU.call(this, dt, t - off); };
  G.tickers.push((dt) => {
    if (!S.on || !S.id) return; const c = COURSES[S.id], n = c.hoops.length; if (S.go) { rec.step(S, P, dt); S.t += dt; } place(dt); const beat = 1 + Math.sin(G.t * 6) * 0.04; rings.now.scale.setScalar(beat); rings.end.scale.setScalar(beat); if ((S.gapT = (S.gapT || 0) - dt) < 0 && gap.textContent) gap.textContent = ''; if (!S.go) return; clock.textContent = fmt(S.t + S.pen); if (S.lift) return; P.inv = 0;
    const h = hoop(S.n), p = P.pos, d = Math.hypot(p.x - h.x, p.y + 0.7 - h.y, p.z - h.z), r = S.n === n - 1 ? 2.9 : 2.7; let miss = false;
    if (c.soft && d > r && S.n < n - 1) { const g = rings.now.rotation.y, a = (p.x - h.x) * Math.sin(g) + (p.z - h.z) * Math.cos(g); miss = (a > 1.2 && d < 22) || p.y < h.y - 9; }
    if (d < r || miss) {
      const i = S.n++; rec.hoop(S.t + S.pen + (miss ? 3 : 0)); S.back = { x: h.x, y: h.y - 1.2, z: h.z, r: 0 }; const nx = hoop(S.n); if (nx) S.back.r = Math.atan2(nx.x - h.x, nx.z - h.z); if (!miss) { G.audio.sfx('coin', Math.min(12, i + 2)); G.fx.ring({ x: h.x, y: h.y - 0.6, z: h.z }, { n: 22, color: 0xffe08a, speed: 4.5, size: 0.24 }); } else { S.pen += 3; G.audio.sfx('miss'); }
      if (!nx) { stat.textContent = `Hoop ${n}/${n}`; finish(); return; } dress(); stat.textContent = `Hoop ${S.n}/${n}`; if (miss) flash('+3 s, missed', 'bad'); else if (run()) { const e = S.t + S.pen - takes(S.id, run().c[i]); flash(`${e <= 0 ? '−' : '+'}${Math.abs(e).toFixed(1)} s`, e <= 0 ? 'good' : 'bad'); }
    }
    const L = c.low; if (L && S.n >= L[0] && S.n < L[1] && P.body.grounded && p.y < L[2]) { if ((S.down = (S.down || 0) + dt) > 0.35) { S.down = 0; S.retry(); } } else S.down = 0;
  });

  /* ---- Swift ---- */
  const swi = (t, o) => ui.say('swift', t, { name: 'Swift', ...o }), petey = (t, m = 'talk') => { P.actor.setMood(m); return ui.say('petey', t, { name: 'Petey' }); }, rival = (t) => ui.say(F().yetep ? 'yetep' : '', t, { name: nameOf() });
  const meet = async () => {
    await swi('Stop right there. You were doing six metres a second. Six point three on the flat.'); P.setEmote('think', 'surprise'); await petey('You can see me?', 'surprise'); await swi('I am a snail. I have been looking at this spot since Tuesday. Of course I can see you. Swift. Race official.'); P.setEmote(null); await petey('A snail. Called Swift.', 'smirk'); await swi('I hold every record at this festival. Somebody has to hold them. Hold this, too.');
    G.audio.sfx('inflate'); F().balloon = 1; P.setEmote('cheer', 'happy'); G.fx.burst({ x: P.pos.x, y: P.pos.y + 1.6, z: P.pos.z }, { n: 34, color: [0xff4f6a, 0xffd860, 0xffffff], kind: 1, speed: 4, size: 0.3 }); await swi('One balloon. Regulation red. Jump, press jump again in the air, and keep hold of it. It likes warm air.'); await petey('So who am I racing?', 'happy');
    if (F().yetep) { await swi('Him. Steps out of my mirror whenever somebody is watching. I am always watching. No eyelids.'); P.setEmote('wave', 'happy'); await petey('Yetep!', 'happy'); await rival('Told you I’d race you again.'); } else { await swi('Him. Steps out of that mirror whenever somebody is watching. I am always watching. No eyelids.'); P.setEmote('think', 'surprise'); await petey('He’s got… my hat? Sort of?', 'surprise'); await swi('He has never told me his name. Perhaps nobody has asked him nicely.'); }
  };
  const teach = () => { const t = G.input.touch; ui.toast('Swift’s balloon', t ? 'Jump, then press and hold JUMP in the air to float.' : 'Jump, then hold Space in the air to float.', 'balloon', 9000); setTimeout(() => ui.toast('Roll and dive', t ? 'ROLL on the ground, DIVE in the air.' : 'Press R to roll, or to dive in the air.', 'shoe', 8000), 3500); setTimeout(() => ui.toast('Wall jump', 'Jump at a wall, then jump again to kick off it.', 'slam', 8000), 7000); F().moves = 1; };
  const lock = (id) => (id === 'isles' && Q.st('mascot') !== 2 ? 'Find Bop on the Cloudtop Isles first' : id === 'isles' && G.realNow ? 'Only from the festival between worlds' : id === 'glide' && !G.state.ach.sky ? 'Climb to the Sky Perch first' : '');
  const board = () => { const cards = Object.entries(COURSES).map(([id, c]) => { const L = lock(id), b = G.state.best['race_' + id], t = b ? G.medals.tier('race_' + id) : 0; return `<button class="rc" data-id="${id}" ${L ? 'disabled' : ''}>${G.medals.icon(t)}<span><b>${c.name}</b>${L || c.where}<small>${b ? `Your best ${fmt(b / 100)}. ` : ''}${L ? '' : `${nameOf()}: ${fmt(takes(id))}`}</small></span></button>`; }).join('') + `<button class="rc wide" data-id="pal">${I.balloon}<span><b>Race a friend</b>Send your run as a code, or race one you were sent</span></button><button class="rc wide" data-id="make">${I.star || I.shoe}<span><b>Build a race</b>Put the hoops wherever you like</span></button><button class="rc wide" data-id="boss" ${G.marathon.open() ? '' : 'disabled'}>${G.medals.icon(Math.max(G.medals.tier('marathon'), G.medals.tier('marathonHard')))}<span><b>The Long Count</b>${G.marathon.open() ? 'All four big fights, one after another, on one clock' : `Make friends with ${G.marathon.left() === 1 ? 'one more big one' : G.marathon.left() + ' more big ones'} first`}</span></button>`; return new Promise((r) => { ui.modal(`<h2>Swift’s races</h2><div class="rcs">${cards}</div>`, [{ t: 'Not now', v: null, auto: 1 }]).then(r); const m = ui.mod; m?.querySelectorAll('.rc').forEach((e) => (e.onclick = () => { G.audio.sfx('ui'); m.remove(); ui.mod = null; r(e.dataset.id); })); }); };
  G.things.push({ R: G.regions.park, x: SWIFT.x + 1.2, z: SWIFT.z, r: 2.9, pri: 1, label: () => (Q.st('swift') || Q.st('invisible') === 2 ? 'Talk to Swift' : null), act: async () => {
    let id = null, pal = null, making = 0, long = 0; await G.talk(async () => {
      if (!Q.st('swift')) Q.start('swift', true); if (!F().balloon) { await meet(); Q.add('swift', 'meet'); S.fresh = 1; }
      else { const n = Object.keys(won()).length, L = Q.st('swift') === 2 ? ['Four races, four wins. I will tell the other snails. It may take a while.', 'You again. Already. I had only just finished blinking. That was a joke. I cannot blink.'] : n ? ['He is getting faster. So are you. I am staying the same. It is called consistency.', 'Ready when you are. I was born ready. It took a year.'] : ['On your marks. Take your time. I always do.']; await swi(L[(Math.random() * L.length) | 0]); }
      for (;;) { id = await board(); if (id === 'boss') { id = null; long = await G.marathon.menu(); if (long) { await swi(long === 2 ? 'For real, then. I have told them. The Glub cheered. It took him a while to come up.' : 'Four of them. One clock. I will be here. I am always here. Go.'); break; } continue; } if (id === 'make') { pal = await S.maker.screen(); if (pal === 'build') { id = pal = null; making = 1; break; } if (pal) { id = 'own'; break; } continue; } if (id !== 'pal') break; pal = await pals.open(lock); if (pal) { id = pal.id; break; } }
    }, SWIFT); if (S.fresh) { S.fresh = 0; teach(); } if (making) return S.maker.open(); if (long) return G.marathon.start(long === 2); if (id) return S.start(id, pal).then(after);
  } });
  /** The first time all four are won. */
  const after = async () => { if (Object.keys(won()).length < 4 || F().comet) return; F().comet = 1; await G.talk(async () => { await swi('All four. In one evening. I have never seen anything finish anything in one evening.'); P.setEmote('cheer', 'happy'); await petey('Do I get a trophy?', 'happy'); await swi('You get my trail. Mine is slime. I have had yours done in stars.'); P.setEmote('peace', 'happy'); await rival(F().yetep ? 'Best of nine?' : 'See you in the glass.'); }, SWIFT); G.ach('swift'); ui.toast('Comet trail', 'Petey leaves stars behind him when he runs.', 'star', 7000); G.save(); };
  Object.assign(T, { swift: { x: SWIFT.x + 1.2, y: 0.6, z: SWIFT.z, region: 'park' } });
  /* stars at his heels */
  let tr = 0; G.tickers.push((dt) => { if (!F().comet || P.sp < 5.2 || P.hidden || (tr -= dt * P.sp) > 0) return; tr = 1.1; G.fx.one(P.pos.x + (Math.random() - 0.5) * 0.4, P.pos.y + 0.2 + Math.random() * 0.5, P.pos.z + (Math.random() - 0.5) * 0.4, 0, 0.6, 0, [0xffd860, 0xff8ad0, 0x8ad8ff][(Math.random() * 3) | 0], 0.3, 0.8, -0.4, 1, 1, 1); });
  /* a word about the moves for anyone who has not met him yet */
  G.bus.on('walljump', () => { F().kicked = 1; }); S.yet = yet; for (const id of ['maze', 'roomA', 'roomB', 'roomC', 'glass']) G.regions[id].still = true; /* behind the mirrors there is no air to float on and no wall to trust */ return S;
}
