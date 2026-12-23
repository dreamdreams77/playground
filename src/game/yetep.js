import * as THREE from 'three';
import { Actor, PETEY } from '../art/characters.js';
import { M } from '../art/materials.js';
import { glowSprite } from '../art/fx.js';
import { Builder } from '../art/builder.js';
import { laneMesh, RIM, RING } from '../world/glass.js';
import { clamp, damp, dampAngle, wrapAngle, TAU } from '../core/util.js';

/** Petey the other way round: every colour is the opposite one. */
export const YETEP = { ...PETEY, name: 'Yetep', skin: '#cdbcf4', hairCol: '#dfe6f6', brow: '#8a94c8', iris: '#1fc8c0', top: '#1fb8ac', pants: '#e8a83a', cuff: '#fff0c0', shoes: '#18a8b8', cap: '#16b0a6', capStar: '#2a1446', pack: '#eef2ff', packStar: '#3a86ff', cell: 0.034 };
const HX = 1200, HZ = -56, PAD = 9.2, DASH = 17;

/** The second boss: the boy who only exists while Petey is looking. He mirrors every step, and he charges in straight lines. */
export function buildYetep(G) {
  const R = G.regions.glass, maze = G.regions.maze, P = G.player, Q = G.quests, ui = G.ui, T = G.targets, F = () => G.state.flags, ox = R.ox, six = R.six;
  const petey = (t, m = 'talk') => { P.actor.setMood(m); return ui.say('petey', t, { name: 'Petey' }); }, yet = (a, t, m = 'talk') => { a.setMood(m); return ui.say('yetep', t, { name: 'Yetep' }); }, wide = () => (innerWidth > innerHeight ? 1 : 1.55);
  const S = (G.yetep = R.fight = { on: false, losses: 0, get ease() { return S.losses + (G.settings.gentle ? 2 : 0); }, get broken() { return six.filter((m) => m.broken).length; }, get phase() { return Math.min(2, S.broken >> 1); } });

  /* ---------------- him, and two reflections of him ---------------- */
  const ghostMat = M.skin.clone(); ghostMat.onBeforeCompile = M.skin.onBeforeCompile; ghostMat.customProgramCacheKey = M.skin.customProgramCacheKey; ghostMat.transparent = true; ghostMat.opacity = 0.5; ghostMat.depthWrite = true;
  const mk = (i) => { const a = new Actor(YETEP), lane = laneMesh(), glow = glowSprite(i ? 0x8ab8ff : 0x5affe8, 2.6, 0.45); glow.position.y = 0.8; a.group.add(glow); if (i) { a.mesh.material = ghostMat; a.mesh.castShadow = false; } a.group.scale.setScalar(1.18); R.add(a.group); R.add(lane); return { i, a, lane, glow, pos: a.group.position, st: 'off', t: 0, yaw: 0, dir: 0, len: 0, hit: false, v: 0 }; };
  const men = [0, 1, 2].map(mk), boss = men[0]; S.boss = boss; S.men = men;
  const blob = new THREE.Mesh(P.shadow.geometry, P.shadow.material.clone()); blob.rotation.x = -Math.PI / 2; R.add(blob);
  /* a place to stand in front of every mirror that is still whole */
  const pads = six.map((m) => { const b = new Builder(R, 'gpad'); b.torus(0, 0.05, 0, 0.95, 0.05, 0xffd860, { mat: 'glow', i: 1.4, rx: Math.PI / 2, seg: 32, rs: 5 }); b.star(0, 0.05, 0, 0.55, 0xffd860, { mat: 'glow', i: 1.1, rx: -Math.PI / 2, t: 0.02 }); const g = new THREE.Group(); b.finish(g); g.position.set(ox + Math.sin(m.a) * PAD, 0, Math.cos(m.a) * PAD); R.add(g); G.phys.box(m.x, 0, m.z, 3.2, 4.4, 0.5, m.yaw, { cam: false }); return g; });
  /* splinters he leaves behind when he runs too fast */
  const shards = Array.from({ length: 26 }, (_, i) => { const b = new Builder(R, 'splint'); for (let k = 0; k < 4; k++) { const a = k * 1.7 + i; b.cone(Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22, 0.13, 0.3 + (k % 3) * 0.16, k % 2 ? 0xff9ad8 : 0x9affea, { mat: 'glow', i: 0.9, seg: 4, rx: Math.cos(a) * 0.4, rz: -Math.sin(a) * 0.4 }); } const g = new THREE.Group(); b.finish(g); g.visible = false; R.add(g); return { g, t: -1 }; });
  const pop = (s) => { G.fx.burst(s.g.position, { n: 6, color: [0x9affea, 0xffffff], speed: 3, size: 0.2 }); s.t = -1; s.g.visible = false; };

  /* ---------------- the bar at the top ---------------- */
  const bar = document.createElement('div'); bar.className = 'bossbar glass hide'; bar.innerHTML = '<b>Yetep</b><div></div><span></span>'; ui.el.append(bar); let tip = '';
  const hud = (t) => { if (t !== undefined) tip = t; bar.classList.toggle('hide', !S.on); document.body.classList.toggle('boss', S.on); bar.children[1].innerHTML = six.map((_, i) => `<i class="${i < 6 - S.broken ? '' : 'off'}"></i>`).join(''); bar.children[2].textContent = tip; };
  const TIP = ['Stand on a star, then get out of his way', 'Only the solid one can break a mirror', 'He runs twice now. Slam the splinters away'];

  /* ---------------- the fight ---------------- */
  const off = (m) => { m.st = 'off'; m.a.group.visible = false; m.lane.visible = false; m.len0 = 0; m.lock = false; }, clear = () => { for (const m of men) m.lane.visible = false; off(men[1]); off(men[2]); for (const s of shards) { s.t = -1; s.g.visible = false; } };
  const angleOf = (p) => Math.atan2(p.x - ox, p.z);
  /** Where a reflection of Petey stands: opposite him, or a third of a turn round for the copies. */
  const spotFor = (m) => { const r = Math.hypot(P.pos.x - ox, P.pos.z), a = (r > 0.8 ? (S.pa = angleOf(P.pos)) : S.pa || 0) + Math.PI + (m.i === 1 ? 1.05 : m.i === 2 ? -1.05 : 0); return { x: ox + Math.sin(a) * clamp(r, 5.4, 8.6), z: Math.cos(a) * clamp(r, 5.4, 8.6) }; };
  const stroll = (t = 0) => { boss.st = 'stroll'; boss.t = 0; S.rest = t || [1.7, 1.5, 1.15][S.phase] + S.ease * 0.25; S.dashes = 0; boss.lane.visible = false; hud(TIP[S.phase]); const n = [0, 2, 1][S.phase]; for (let i = 1; i <= 2; i++) { const m = men[i]; if (i <= n && m.st === 'off') { const q = spotFor(m); m.pos.set(q.x, 0, q.z); m.st = 'stroll'; m.a.group.visible = true; G.fx.burst({ x: q.x, y: 0.9, z: q.z }, { n: 20, color: [0x8ab8ff, 0xffffff], speed: 3, size: 0.24 }); G.audio.sfx('magic'); } } };
  const wind = (m, len) => { m.st = 'wind'; m.t = 0; m.len = len; m.lock = false; m.hit = false; m.lane.visible = true; m.lane.material.uniforms.lock.value = 0; if (!m.i) G.audio.sfx('blip', -8); };
  /** The point where a straight line from (x, z) leaves a circle of radius r around the middle. */
  const leave = (x, z, a, r) => { const s = Math.sin(a), c = Math.cos(a), b = (x - ox) * s + z * c, k = (x - ox) ** 2 + z * z - r * r; return -b + Math.sqrt(Math.max(0, b * b - k)); };
  const aim = (m) => Math.atan2(P.pos.x - m.pos.x, P.pos.z - m.pos.z);
  /** Help the charge line up with a whole mirror when it is already close to one. */
  const snap = (m) => { if (m.i) return; const d = leave(m.pos.x, m.pos.z, m.dir, RING), e = Math.atan2(m.pos.x + Math.sin(m.dir) * d - ox, m.pos.z + Math.cos(m.dir) * d); let best = null, bd = 0.2 + Math.min(0.2, (S.miss + S.ease * 2) * 0.05); for (const q of six) { const k = Math.abs(wrapAngle(q.a - e)); if (!q.broken && k < bd) { bd = k; best = q; } } if (best) m.dir = Math.atan2(best.x - m.pos.x, best.z - m.pos.z); };
  /** He stops at the glass if there is any in the way, and otherwise only at the very edge. */
  const reach = (m) => { const e = leave(m.pos.x, m.pos.z, m.dir, RING - 0.75), a = Math.atan2(m.pos.x + Math.sin(m.dir) * e - ox, m.pos.z + Math.cos(m.dir) * e); return !m.i && six.some((q) => !q.broken && Math.abs(wrapAngle(q.a - a)) < 0.17) ? e : leave(m.pos.x, m.pos.z, m.dir, RIM - 0.7); };
  const begin = () => { S.on = true; S.losses = 0; S.miss = 0; boss.glow.material.opacity = 1; six.forEach((m) => m.setBroken(false)); clear(); const q = spotFor(boss); boss.pos.set(q.x, 0, q.z); boss.a.group.visible = true; boss.a.setMood('smirk'); G.music(); stroll(2.6); };
  const crash = (m, q) => {
    m.lane.visible = false; q.setBroken(true); S.miss = 0; G.audio.sfx('glass'); G.audio.sfx('boom'); G.camera.shake(0.55); G.fx.burst({ x: q.x, y: 1.8, z: q.z }, { n: 90, color: [0x9affea, 0xffffff, 0x8ab8ff], kind: 1, speed: 8, size: 0.36, life: 1.4, r: 1 }); m.st = 'dizzy'; m.t = 0; m.a.setMood('shock'); m.pos.set(ox + Math.sin(q.a) * (RING - 1.1), 0, Math.cos(q.a) * (RING - 1.1)); for (const o of [men[1], men[2]]) if (o.st !== 'off') { G.fx.burst({ x: o.pos.x, y: 0.9, z: o.pos.z }, { n: 16, color: 0x8ab8ff, speed: 4 }); off(o); }
    G.addCoins(1); const n = S.broken; hud(n < 6 ? ['', 'One down! Five to go', 'Now there are three of him', 'Halfway!', 'He’s getting faster', 'One more!'][n] : 'That was the last one'); if (n >= 6) win();
  };
  const skid = (m) => { m.st = 'skid'; m.t = 0; m.lane.visible = false; if (m.i) { G.fx.burst({ x: m.pos.x, y: 0.9, z: m.pos.z }, { n: 24, color: [0x8ab8ff, 0xffffff], kind: 1, speed: 5 }); G.audio.sfx('pop'); off(m); return; } G.audio.sfx('bonk'); G.camera.shake(0.2); S.miss++; const e = angleOf(m.pos), near = six.find((q) => q.broken && Math.abs(wrapAngle(q.a - e)) < 0.2); if (S.miss > 1) hud(near ? 'That one is already broken. Try another star' : 'Stand on a glowing star before he runs'); };
  const dash = (m, dt, live) => {
    const step = Math.min(m.v * dt, m.len - m.run), px = m.pos.x, pz = m.pos.z; m.run += step; m.pos.x += Math.sin(m.dir) * step; m.pos.z += Math.cos(m.dir) * step;
    if (live && !m.hit) { const s = Math.sin(m.dir), c = Math.cos(m.dir), k = clamp((P.pos.x - px) * s + (P.pos.z - pz) * c, 0, step), d = Math.hypot(P.pos.x - px - s * k, P.pos.z - pz - c * k); if (d < 0.86 && P.pos.y < 1.05) { if (m.i && P.slam) { off(m); G.audio.sfx('pop'); return; } m.hit = true; if (P.hurt({ x: px, z: pz })) hud('Step sideways once the line turns red'); } }
    if (!m.i && S.phase === 2 && live && m.run - (m.sp || 0) > 1.7) { m.sp = m.run; const s = shards.find((q) => q.t < 0); if (s && Math.hypot(m.pos.x - ox, m.pos.z) < 8) { s.t = 0; s.g.visible = true; s.g.position.set(m.pos.x, 0, m.pos.z); } }
    if (Math.random() < 0.7) G.fx.one(m.pos.x, 0.3 + Math.random(), m.pos.z, 0, 0.6, 0, m.i ? 0x8ab8ff : 0x7affe8, 0.3, 0.45, 0, 0, 1, 2);
    if (m.run >= m.len - 1e-3) { const e = angleOf(m.pos), q = !m.i && six.find((k) => !k.broken && Math.abs(wrapAngle(k.a - e)) < 0.17 && Math.hypot(m.pos.x - ox, m.pos.z) < RING); if (q) crash(m, q); else skid(m); }
  };
  G.bus.on('pound', (p) => { if (G.region !== R || !S.on) return; let n = 0; for (const s of shards) if (s.t >= 0 && Math.hypot(s.g.position.x - p.x, s.g.position.z - p.z) < 3.6) { pop(s); n++; } for (const m of [men[1], men[2]]) if (m.st !== 'off' && Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < 3.2) { G.fx.burst({ x: m.pos.x, y: 0.9, z: m.pos.z }, { n: 24, color: 0x8ab8ff, speed: 5 }); off(m); n++; } if (n) G.audio.sfx('glass'); });

  R.tick((dt) => {
    const live = S.on && G.mode === 'play', cam = G.engine.cam.position;
    for (const m of men) {
      m.a.update(dt); if (m.st === 'off' || !S.on) continue; m.t += dt; if (!live && m.st !== 'dizzy') { m.t -= dt; continue; } let run = 0, pose = 'idle', yaw = aim(m);
      if (m.st === 'stroll') { const q = spotFor(m), dx = q.x - m.pos.x, dz = q.z - m.pos.z, l = Math.hypot(dx, dz), v = Math.min(l * 5, 8.4); m.vv = damp(m.vv || 0, v, 10, dt); if (l > 0.05) { m.pos.x += dx / l * Math.min(l, m.vv * dt); m.pos.z += dz / l * Math.min(l, m.vv * dt); } if (v > 0.7) { run = m.vv; yaw = Math.atan2(dx, dz); } if (!P.body.grounded) pose = 'jump'; if (m.t > S.rest && !m.i && l < 2.2) { wind(m, [1.25, 1.2, 1.0][S.phase] + S.ease * 0.12); men.forEach((o, i) => { if (i && o.st === 'stroll') { o.st = 'wait'; o.t = 0; } }); } }
      else if (m.st === 'wait') { pose = 'hero'; if (m.t > m.i * 0.42) wind(m, 1.25); }
      else if (m.st === 'wind') {
        const w = m.len0 || (m.len0 = m.len), lockAt = w - 0.36; pose = 'point'; if (m.t < lockAt) { m.dir = aim(m); m.last = m.dir; } else if (!m.lock) { m.lock = true; snap(m); G.audio.sfx('blip', m.i ? 4 : 0); m.lane.material.uniforms.lock.value = 1; m.a.setMood('angry'); } yaw = m.dir; const L = reach(m), u = m.lane.material.uniforms; m.lane.position.set(m.pos.x, 0.05 + m.i * 0.004, m.pos.z); m.lane.rotation.y = m.dir; m.lane.scale.set(1, 1, L); u.len.value = L; u.k.value = clamp(m.t / (w * 0.45)); u.t.value = G.t; if (m.t >= w) { m.st = 'dash'; m.t = 0; m.len0 = 0; m.len = L; m.run = 0; m.sp = 0; m.v = DASH + S.phase * 1.5 - Math.min(3, S.ease); G.audio.sfx('whoosh'); }
      } else if (m.st === 'dash') { run = 9; yaw = m.dir; m.lane.material.uniforms.t.value = G.t * 2; dash(m, dt, live); if (m.st === 'off' || !S.on) continue; }
      else if (m.st === 'skid') { pose = 'hurt'; yaw = m.dir; if (m.t > 0.55) { m.a.setMood('smirk'); if (S.phase === 2 && S.dashes < 1 && S.ease < 3) { S.dashes++; wind(m, 0.95); } else if (m.t > 1.1) stroll(); } }
      else if (m.st === 'dizzy') { pose = 'flop'; yaw = m.dir; if (Math.random() < 0.2) G.fx.one(m.pos.x + Math.sin(G.t * 6) * 0.5, 1.5, m.pos.z + Math.cos(G.t * 6) * 0.5, 0, 0.2, 0, 0xffe08a, 0.24, 0.5, 1, 0, 1, 2); if (m.t > 2.2 && live) { m.a.setMood(S.broken > 3 ? 'sad' : 'flat'); G.fx.ring({ x: m.pos.x, y: 0.1, z: m.pos.z }, { n: 16, color: 0x7affe8, speed: 3 }); stroll(); } }
      m.yaw = dampAngle(m.yaw, yaw, 12, dt); m.a.group.rotation.y = m.yaw; m.a.speed = run; m.a.play(run ? 'move' : pose);
    }
    for (const s of shards) { if (s.t < 0) continue; if (live) s.t += dt; s.g.scale.setScalar(clamp(s.t * 5) * clamp((7 - s.t) * 2)); if (s.t > 7) { s.t = -1; s.g.visible = false; continue; } if (live && s.t > 0.35 && Math.hypot(P.pos.x - s.g.position.x, P.pos.z - s.g.position.z) < 0.6 && P.pos.y < 0.4) { if (P.slam) continue; if (P.hurt(s.g.position)) hud(G.slamHint()); pop(s); } }
    pads.forEach((g, i) => { g.visible = S.on && !six[i].broken; const near = Math.hypot(P.pos.x - g.position.x, P.pos.z - g.position.z) < 1.3; g.scale.setScalar((near ? 1.1 : 1) + Math.sin(G.t * 4 + i) * 0.06); });
    /* a mirror between the camera and Petey steps out of the picture */
    for (const m of six) { const b = (cam.x - m.x) * Math.sin(m.yaw) + (cam.z - m.z) * Math.cos(m.yaw) < 0.4 && Math.abs(wrapAngle(Math.atan2(cam.x - ox, cam.z) - m.a)) < 0.5; m.g.visible = !b; if (m.cracks) m.cracks.visible = m.broken && !b; }
    blob.visible = boss.a.group.visible; blob.position.set(boss.pos.x, 0.03, boss.pos.z); boss.pos.y = 0;
  });
  G.items.prop(R, 'heart', 'h_g1', 4.6, 0, 7.6); G.items.prop(R, 'heart', 'h_g2', -4.6, 0, 7.6);
  R.onRespawn = () => { if (!S.on) return; if (P.hp === P.maxHp) S.losses++; clear(); stroll(2.4); }; R.onEnter = () => { S.on = false; six.forEach((m) => m.setBroken(false)); clear(); }; R.exit = ((f) => () => { f.call(R); S.on = false; hud(''); clear(); })(R.exit);

  /* ---------------- the boy in the Hall of Eight ---------------- */
  const npc = new Actor({ ...YETEP }); S.npc = npc; npc.group.position.set(HX, 0.22, HZ); maze.add(npc.group); const body = G.phys.cyl(HX, 0.2, HZ, 0.42, 1.4, { cam: false }); let pose = null;
  S.apply = () => { npc.group.visible = body.enabled = !!F().hall; npc.setMood(F().yetep ? 'smile' : 'flat'); }; const A = G.story.apply; G.story.apply = () => { A(); S.apply(); }; const MA = G.mazeApply; G.mazeApply = () => { MA(); S.apply(); };
  maze.tick((dt) => { if (!npc.group.visible) return; const d = Math.hypot(P.pos.x - HX, P.pos.z - HZ); npc.group.rotation.y = dampAngle(npc.group.rotation.y, Math.atan2(P.pos.x - HX, P.pos.z - HZ), 7, dt); npc.play(pose || (d < 9 && (P.emote || (F().yetep && d > 3 && d < 6 && 'wave'))) || 'idle'); npc.update(dt); });
  const spot = { x: HX, z: HZ }, face = () => { const a = Math.atan2(P.pos.x - HX, P.pos.z - HZ); return (r, y, w) => [HX + Math.sin(a + w) * r * wide(), y, HZ + Math.cos(a + w) * r * wide()]; };
  const meet = async () => {
    G.audio.ctx && G.audio.render('glass'); await G.scene(async () => {
      const a = Math.atan2(P.pos.x - HX, P.pos.z - HZ), k = face(), c = G.camera, mid = [HX + Math.sin(a) * 1.0, 1.15, HZ + Math.cos(a) * 1.0]; P.place({ x: HX + Math.sin(a) * 2.3, y: 0.22, z: HZ + Math.cos(a) * 2.3 }); P.faceTo = spot; c.to(k(3.4, 1.9, 1.15), mid, 0.8);
      P.setEmote('wave', 'smile'); await petey('Oh good. Another mirror. Looking sharp, Petey.', 'smile'); P.setEmote('think', 'flat'); pose = 'wave'; await G.clock.wait(0.8); await petey('…I’ve stopped waving. Why am I still waving?', 'shock'); pose = 'idle'; c.to(k(4.6, 1.6, -0.5), [HX, 1.25, HZ], 1);
      await yet(npc, '.olleH', 'flat'); pose = 'shrug'; await yet(npc, 'Sorry. Habit. Hello. I’m Yetep. I’m you, the other way round.', 'smirk'); P.setEmote('point', 'surprise'); await petey('You were in the room with the plates! You kept walking into walls!', 'surprise'); await yet(npc, 'You kept walking me into walls.', 'flat'); P.setEmote(null); await petey('…That’s fair. Well, it was nice to meet me. I’ve got a mirror to catch.', 'smile');
      pose = 'sad'; c.to(k(2.9, 1.5, -0.35), [HX, 1.3, HZ], 1); await yet(npc, 'And then what? You step through, and nobody looks in from this side ever again. If nobody looks in, there isn’t a me.', 'sad'); pose = 'hero'; await yet(npc, 'So no. You’re not going home. You’re staying in here, where I can see you.', 'angry'); G.audio.sfx('glass'); c.shake(0.3); P.setEmote('hurt', 'shock'); await petey('Can we maybe talk about this in a room with a fl—', 'shock');
    }); pose = null;
  };
  const first = async () => { await G.scene(async () => { const c = G.camera; boss.a.group.visible = true; boss.pos.set(ox, 0, -5); boss.yaw = 0; boss.a.group.rotation.y = 0; boss.a.setMood('angry'); boss.a.play('hero'); c.to((t) => [ox + 9 - t * 0.8, 6.5, 13 * wide()], [ox, 1.2, -1], 0); P.setEmote('think', 'surprise'); await G.clock.wait(1.4); await petey('Upside-down festival. Shiny floor. Six mirrors. Okay. This is fine.', 'flat'); c.to([ox + 1.4, 1.5, -1.6], [ox, 1.05, -5], 1); await yet(boss.a, 'Everywhere you go, I go. That’s the rule. Except when I run. When I run, I’m rubbish at stopping.', 'smirk'); c.to([ox + 2.2, 1.7, 9.6 * wide()], [ox, 1.1, 5], 1); await petey('He’s going to run straight at me. And there’s a mirror behind me. Oh, he is going to be SO cross.', 'smirk'); }); };
  const fight = async () => { const fresh = !S.met && !F().yetep; await G.go('glass', null, { name: 'The Other Side', sub: 'edis rehtO ehT' }); if (fresh) { S.met = 1; await first(); } G.camera.snap(0); begin(); ui.toast('He mirrors you', 'Stand on a star in front of a mirror. When the line turns red, step aside or jump over him.', 'star', 7500); }; S.fight = fight;
  G.things.push({ R: maze, x: HX, z: HZ, r: 4.2, h: 1.6, pri: 1, label: () => (!F().hall || !Q.st('yetep') ? null : F().yetep ? 'Wave to Yetep' : Q.prog('yetep', 'meet') ? 'Face Yetep' : 'Talk to… Petey?'), act: async () => {
    if (!F().yetep) { if (!Q.prog('yetep', 'meet')) { await meet(); Q.add('yetep', 'meet'); } return fight(); }
    let v = 2; await G.talk(async () => { P.setEmote('wave', 'happy'); pose = 'wave'; v = await ui.say('yetep', ['You waved first. You’re getting good at that.', 'Hello, me.', 'Your hat’s crooked. So is mine.'][(Math.random() * 3) | 0], { name: 'Yetep', choices: ['How is it in there?', 'Race you again?', 'See you in the mirror'] }); pose = null; if (v === 0) await yet(npc, ['Shiny. Roomy. Everybody writes backwards, but you get used to it.', 'Quiet, till you brush your teeth. Then it’s a party.'][(Math.random() * 2) | 0], 'smile'); if (v === 1) await yet(npc, 'I have been practising my stopping. A bit.', 'smirk'); if (v === 2) await yet(npc, '.eyB', 'smile'); }, spot); pose = null; if (v === 1 && G.mode === 'play') fight();
  } });
  G.things.push({ R, x: ox, z: 12.2, r: 1.2, h: 1.5, label: () => (S.on ? 'Step back out' : null), act: () => G.go('maze', { x: HX, y: 0, z: -46, r: Math.PI }, { name: 'The Hall of Eight' }) });
  const hall = { x: HX, y: 0.3, z: HZ, region: 'maze' }; Object.assign(T, { 'yetep.meet': hall, 'yetep.glass': () => { if (G.region !== R) return hall; let b = null, bd = 1e9; pads.forEach((g, i) => { if (six[i].broken) return; const d = Math.hypot(g.position.x - P.pos.x, g.position.z - P.pos.z); if (d < bd) { bd = d; b = g.position; } }); return b && { x: b.x, y: 0, z: b.z, region: 'glass' }; } });
  const wt = G.wayTo; G.wayTo = (r) => (G.region === R ? null : wt(r));

  /* ---------------- making friends with yourself ---------------- */
  const win = () => {
    S.on = false; G.setMode('cutscene'); G.audio.music('main', null, 0.5); const again = F().yetep, losses = S.losses; G.scene(async () => {
      const c = G.camera, w = wide(), y = boss.a; for (let i = 0; i < 60 && !P.body.grounded; i++) await G.clock.wait(0.05); clear(); c.to([ox + 7, 4, 10 * w], [ox, 1, 0], 0.8); hud(''); for (let i = 0; i < 3; i++) { G.audio.sfx('glass', -i * 0.1); c.shake(0.2); await G.clock.wait(0.35); }
      await G.fade(1, 0.35, 0x0a2a3a); boss.pos.set(ox - 0.95, 0, 0); boss.yaw = Math.PI / 2; y.group.rotation.y = boss.yaw; y.play('sad'); y.setMood('sad'); P.place({ x: ox + 1.1, y: 0.02, z: 0, r: -Math.PI / 2 }); P.faceTo = { x: ox - 0.95, z: 0 }; c.shot = null; c.to([ox + 0.2, 1.45, 4.3 * w], [ox, 0.95, 0], 0); await G.fade(0, 0.5, 0x0a2a3a); boss.glow.material.opacity = 0.15; G.audio.music('main', 'garden', 1.5, 0.7);
      if (again) { y.play('shrug'); await yet(y, 'Fine. FINE. My stopping still needs work.', 'smirk'); P.setEmote('cheer', 'happy'); await petey('Best of five?', 'happy'); y.play('cheer'); y.setMood('happy'); await G.clock.wait(0.9); return; }
      await yet(y, 'That was the last one. Go on, then. Go home. It goes dark now.', 'sad'); P.setEmote('think', 'sad'); await petey('What’s it like? The dark?', 'sad'); await yet(y, 'It isn’t like anything. You look away, and I stop.', 'sad'); c.to(w > 1 ? [ox + 0.5, 1.4, 4.3] : [ox + 1.9, 1.4, 2.6], [ox - 0.6 / w ** 4, 1.0, 0], 1.6); P.setEmote('shrug', 'smirk'); await petey('Yetep. I look in mirrors about forty times a day. It’s the hat.', 'smirk'); await yet(y, 'You look at the HAT.', 'flat'); P.setEmote(null); await petey('…Okay. Then here’s the deal. From now on I look at you. Every mirror, every time. And I’ll wave first.', 'smile'); await yet(y, 'You’ll feel silly.', 'flat'); P.setEmote('shrug', 'happy'); await petey('I spent all night shouting at people who couldn’t see me. I’m well past silly.', 'happy');
      y.play('idle'); await yet(y, '…?esimorP', 'surprise'); await yet(y, 'Sorry. Promise?', 'smile'); c.to([ox + 0.1, 1.3, 3.0 * w], [ox, 1.05, 0], 1.2); y.play('reach'); P.setEmote('reach', 'happy'); await petey('.esimorP', 'happy'); G.audio.sfx('heart'); G.fx.burst({ x: ox, y: 1.2, z: 0.1 }, { n: 50, color: [0x7affe8, 0xff8ad0, 0xffd860], kind: 1, speed: 3.4, size: 0.3 }); await G.clock.wait(0.6);
      c.to((t) => [ox + 6 - t * 0.5, 3.4, 10.5 * w], [ox, 1.6, 0], 1.6); y.play('cheer'); P.setEmote('cheer', 'happy'); for (const m of six) { m.setBroken(false); m.u.flash.value = 1; G.clock.tween(0.8, (k) => { m.u.flash.value = 1 - k; }); G.audio.sfx('ticket', six.indexOf(m) * 2); G.fx.burst({ x: m.x, y: 2, z: m.z }, { n: 30, color: [0x9affea, 0xffffff], kind: 1, speed: 4, r: 1 }); await G.clock.wait(0.22); } await G.clock.wait(0.8); c.to([ox + 0.2, 1.45, 4.0 * w], [ox, 1.0, 0], 1); y.play('wave'); await yet(y, 'Go home, Petey. Somebody has to be on this side to wave back.', 'happy');
    }).then(async () => { F().yetep = 1; S.met = 1; if (!again) { Q.add('yetep', 'glass'); if (Q.st('yetep') === 1) Q.finish('yetep'); G.ach('glass'); } else G.addCoins(10); if (!losses) G.ach('clean'); S.apply(); await G.go('maze', { x: HX, y: 0.22, z: HZ + 3, r: Math.PI }, { name: 'The Hall of Eight', sub: again ? 'One of them is honest' : 'Eight mirrors. One way home.' }); });
  };
  S.apply();
}
