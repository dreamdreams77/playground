import * as THREE from 'three';
import { Builder } from '../art/builder.js';
import { PAL } from '../world/props.js';
import { DOORS, tinyDoor } from '../world/small.js';
import { PET_HATS } from './data.js';
import { TAU } from '../core/util.js';

const ROOMS = {
  smallA: { prize: 'The Golden Crumb', coins: 15, says: ['Is that… a crumb? A GOLD crumb?', 'You went all that way for a crumb. I have never been more proud.'], again: 'He is just going back in for a snack.' },
  smallB: { prize: 'The Smallest Bell', coins: 15, says: ['A bell! It’s so small. Does it even —', 'It does. It really does.'], again: 'He hums the tune for the rest of the evening.' },
  smallC: { prize: 'The Lucky Token', coins: 15, says: ['You’ve been inside the MACHINE?', 'So THAT’S why Brick Nation has been making that noise.'], again: 'High score. Probably.' },
};
/** Doors that Petey cannot fit through, and somebody who can. Inside, the player is Smidge. */
export function buildSmall(G) {
  const P = G.player, Q = G.quests, ui = G.ui, park = G.regions.park, F = () => G.state.flags, st = () => (G.state.small ||= {}), S = (G.small = { rooms: ROOMS, t: 0, busy: false }), petey = (t, m = 'talk') => { P.actor.setMood(m); return ui.say('petey', t, { name: 'Petey' }); }, eep = (t) => { G.audio.sfx('blip', 12); return ui.say('smidge', t, { name: 'Smidge' }); };
  const front = (id, d = 1.5) => { const o = DOORS[id]; return { x: o.x + Math.sin(o.yaw) * d, y: 0, z: o.z + Math.cos(o.yaw) * d }; }; S.front = front; S.done = (id) => !!st()[id]; S.count = () => Object.keys(ROOMS).filter(S.done).length;
  /* ---- the doors, and the music box one of them belongs to ---- */
  const b = new Builder(park, 'tinydoors'); for (const [id, c] of [['smallA', 0xd8404a], ['smallB', 0x6a3ad0], ['smallC', 0x1fa8d8]]) { const o = DOORS[id]; tinyDoor(b, o.x, 0, o.z, o.yaw, 1, c); }
  { const o = DOORS.smallB; b.at(o.x - Math.sin(o.yaw) * 0.72, 0, o.z - Math.cos(o.yaw) * 0.72, o.yaw, () => { b.box(0, 0, 0, 1.9, 0.12, 1.5, PAL.gold, { mat: 'metal' }); b.box(0, 0.1, 0, 1.7, 1.0, 1.36, 0x8a2a9a, { mat: 'gloss', c2: 0x4a1a7a }); b.box(0, 1.08, 0, 1.86, 0.1, 1.5, PAL.gold, { mat: 'metal' }); b.box(0, 1.55, -0.66, 1.7, 0.95, 0.1, 0x8a2a9a, { mat: 'gloss', rx: -0.18 }); b.box(0, 1.6, -0.59, 1.45, 0.75, 0.04, 0xffd0e8, { rx: -0.18 }); for (const s of [-1, 1]) { b.star(s * 0.58, 0.55, 0.69, 0.13, PAL.gold, { mat: 'metal', t: 0.1 }); for (const z of [-0.6, 0.6]) b.sph(s * 0.82, 0.06, z, 0.1, PAL.gold, { mat: 'metal', seg: 8 }); } b.solid(0, 0, 0, 1.8, 1.18, 1.44); b.solid(0, 1.1, -0.68, 1.7, 1.0, 0.3); }); }
  b.finish(park.group); const top = new THREE.Group(), key = new THREE.Group(); { const o = DOORS.smallB, w = [o.x - Math.sin(o.yaw) * 0.72, o.z - Math.cos(o.yaw) * 0.72]; const m = (fn, g) => { const q = new Builder({ phys: null, noCol: 1, lights: [], atlas: null }, 'mbox'); fn(q); q.finish(g); park.add(g); }; m((q) => { q.cyl(0, 0, 0, 0.34, 0.06, PAL.gold, { mat: 'metal', seg: 20 }); q.cyl(0, 0.06, 0, 0.025, 0.3, 0xffd8c0, { seg: 6 }); q.cyl(0, 0.34, 0, 0.2, 0.07, 0xff9ad0, { mat: 'gloss', r2: 0.05, seg: 16 }); q.cyl(0, 0.38, 0, 0.045, 0.14, 0xff6ab8, { r2: 0.055, seg: 8 }); q.sph(0, 0.58, 0, 0.065, 0xffd8c0, { seg: 10 }); q.sph(0, 0.61, -0.015, 0.065, 0x6a3020, { seg: 10 }); for (const s of [-1, 1]) q.rod([s * 0.05, 0.51, 0], [s * 0.04, 0.74, 0.02], 0.014, 0xffd8c0, { seg: 5 }); }, top); top.position.set(w[0], 1.18, w[1]); m((q) => { q.cyl(0, 0, 0, 0.04, 0.4, PAL.gold, { mat: 'metal', rx: Math.PI / 2, mid: true, seg: 8 }); for (const s of [-1, 1]) q.torus(s * 0.16, 0, 0.2, 0.13, 0.04, PAL.gold, { mat: 'metal', seg: 14 }); }, key); key.position.set(w[0] + Math.cos(o.yaw) * 0.98, 0.6, w[1] - Math.sin(o.yaw) * 0.98); key.rotation.order = 'YXZ'; key.rotation.y = o.yaw + Math.PI / 2; park.tick((dt, t) => { top.rotation.y = t * 0.9; key.rotation.z = -t * 0.9; }); }

  const pal = () => !!F().pet, first = () => !F().tiny;
  const enter = async (id) => { S.id = id; S.t = 0; await G.go(id, null, { name: DOORS[id].name, sub: DOORS[id].sub }); if (!F().tinyIn) { F().tinyIn = 1; ui.toast('You are Smidge now', G.input.touch ? 'He is very light: tap JUMP again in the air to jump twice.' : 'He is very light: press jump again in the air to jump twice.', 'star', 7500); } };
  const leave = async (won) => { const o = DOORS[S.id], f = front(S.id); S.busy = true; await G.go('park', { ...f, r: o.yaw + Math.PI }, { portal: false }); S.busy = false; G.pet.heel?.(0.5); if (won) await home(won); };
  for (const id in ROOMS) {
    G.things.push({ R: park, ...front(id, 0.9), r: 1.9, h: 1.4, pri: 0.6, label: () => (pal() ? (G.pet.here() || G.mode !== 'play' ? `Send Smidge in${S.done(id) ? ' again' : ''}` : null) : 'Look at the tiny door'), act: async () => {
      if (!pal()) { await G.talk(async () => { P.setEmote('think', 'surprise'); await petey(['A door. For… whom? A very organised mouse?', 'I can get one arm in. Well. One hand.', 'I need somebody a LOT smaller than me.'][S.look = ((S.look ?? -1) + 1) % 3], 'surprise'); if (Q.st('invisible') === 2) Q.start('small', true); }, DOORS[id]); return; }
      if (first()) { let go = 0; await G.talk(async () => { P.setEmote('think', 'smile'); await petey('It’s a door. It’s about as tall as my knee.', 'surprise'); await eep('Eep.'); await petey('You want to go in there? On your own?', 'surprise'); await eep('Eep!'); P.setEmote('peace', 'happy'); go = await ui.say('petey', 'All right. I’ll be right here. Bring me something.', { name: 'Petey', choices: ['Not yet', 'In you go, Smidge'] }); }, DOORS[id]); if (!go && G.auto !== true) return; F().tiny = 1; Q.start('small', true); }
      return enter(id);
    } });
    const R = G.regions[id]; G.things.push({ R, x: R.ox, y: 0, z: 3.6, r: 1.9, label: 'Back outside', act: () => leave(null) });
  }
  /* ---- reaching the end ---- */
  const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
  const finish = async (id) => {
    S.busy = true; const R = G.regions[id], g = R.goal, t = S.t, o = st(), was = o[id], best = !was || t < was, w = innerWidth > innerHeight ? 1 : 1.45; await G.scene(async () => { P.vel.set(0, 0, 0); G.audio.sfx('ticket'); G.audio.sfx('magic'); g.g.visible = g.s.visible = false; G.fx.burst({ x: g.x, y: g.y + 1, z: g.z }, { n: 70, color: [0xffe08a, 0xff8ad0, 0x8ae8ff], kind: 1, speed: 5, size: 0.32, life: 1.3 }); S.hold = g.g; g.g.visible = true; P.yaw = 0; const c = () => [P.pos.x, P.pos.y, P.pos.z]; G.camera.to(() => { const [x, y, z] = c(); return [x + 0.8, y + 1.5, z + 4.6 * w]; }, () => { const [x, y, z] = c(); return [x, y + 1.15, z]; }, 0.7); for (let i = 0; i < 3; i++) { G.audio.sfx('blip', 9 + i * 3); P.vel.y = 5; P.body.grounded = false; await G.clock.wait(0.5); } await G.clock.wait(0.5); });
    S.hold = null; o[id] = best ? Math.round(t * 100) / 100 : was; S.busy = false; await leave({ id, t, was, best }); g.g.visible = g.s.visible = true;
  };
  const home = async ({ id, t, was, best }) => {
    const r = ROOMS[id], o = DOORS[id]; if (!was) { await G.talk(async () => { await eep('EEP!'); P.setEmote('cheer', 'happy'); await petey(r.says[0], 'surprise'); await petey(r.says[1], 'happy'); }, o); G.addCoins(r.coins); G.pet.love?.(2); Q.start('small', true); Q.checkAll(); ui.toast(r.prize, `Smidge found it in ${fmt(t)}. Come back and beat that.`, 'star', 6500); } else { G.addCoins(best ? 5 : 2); ui.toast(best ? `New best: ${fmt(t)}` : `${fmt(t)}. Best: ${fmt(was)}`, r.again, 'star', 6000); }
    if (S.count() === 3 && !F().tinyAll) { F().tinyAll = 1; const p = G.state.pet, h = PET_HATS.find((q) => q.id === 'star'); p.own.star = 1; G.ach('small'); await G.clock.wait(1.2); if (G.mode === 'play') G.pet.wear('star'); else p.hat = 'star'; ui.toast(h.name, h.desc, 'hat', 7000); } G.save();
  };
  /* the prize spins over his head for a moment */
  G.tickers.push((dt) => {
    const R = G.region; if (!ROOMS[R?.id]) return; if (S.hold) S.hold.position.set(P.pos.x, P.pos.y + 1.95, P.pos.z); if (G.mode !== 'play' || S.busy) return; if (S.id !== R.id) { S.id = R.id; S.t = 0; } S.t += dt; const g = R.goal; if (P.body.grounded && Math.hypot(P.pos.x - g.x, P.pos.z - g.z) < 1.35 && Math.abs(P.pos.y - g.y) < 1) finish(R.id);
  });
  G.targets['small.doors'] = () => { const R = G.region; if (ROOMS[R.id]) return { x: R.goal.x, y: R.goal.y + 1, z: R.goal.z, region: R.id }; let q = null, bd = 1e9; for (const id in ROOMS) { if (S.done(id)) continue; const f = front(id, 0.3), d = Math.hypot(f.x - P.pos.x, f.z - P.pos.z); if (d < bd) { bd = d; q = f; } } return q && { ...q, y: 0, region: 'park' }; };
  const wt = G.wayTo; G.wayTo = (r) => (ROOMS[G.region.id] ? { x: G.region.goal.x, y: G.region.goal.y + 1, z: G.region.goal.z } : wt(r));
  /* he notices them himself the first time he passes one */
  let near = 0; G.tickers.push((dt) => { if (G.mode !== 'play' || G.region !== park || !pal() || F().tiny || F().tinyHint || (near -= dt) > 0) return; near = 0.6; for (const id in ROOMS) { const f = front(id, 1); if (Math.hypot(P.pos.x - f.x, P.pos.z - f.z) < 9 && G.pet.here()) { F().tinyHint = 1; G.audio.sfx('blip', 14); ui.toast('Smidge has seen a door', 'It is about his size. Nothing else about it makes sense.', 'pin', 7000); Q.start('small', true); G.save(); return; } } });
}
