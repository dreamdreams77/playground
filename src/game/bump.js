import { BigBump, CREW } from '../games/bump.js';
import { runMini } from '../games/shell.js';
import { RINK, PAINT, bumpTent } from '../world/bump.js';
import { OUTFITS } from './data.js';
import { I } from '../ui/icons.js';

const FLOOR = [['The Big Top', 'Nothing clever. Just you, them and the wall.'], ['The Turntable', 'The middle goes round, and the mushrooms push back.'], ['The Ice', 'Brakes? On this?']], HARD = [0.12, 0.42, 0.6];

/** Bumper cars, and the hedgehog who has to mend them. */
export function buildBumpLife(G) {
  const park = G.park, P = G.player, Q = G.quests, ui = G.ui, A = G.audio, F = () => G.state.flags, S = (G.bump = {}), o = (S.prang = bumpTent(park)), R = G.regions.bump, mini = (S.mini = new BigBump(G)), wide = () => (innerWidth > innerHeight ? 1 : 1.5), st = () => { const q = (G.state.bump ||= {}); q.on = Math.min(2, q.on || 0); return q; }; S.st = st; R.back = { x: RINK.x - 6.9, y: 0, z: RINK.z + 0.6, r: Math.PI / 2 };
  park.tick((dt) => { if (Math.hypot(P.pos.x - o.pos.x, P.pos.z - o.pos.z) < 60) o.update(dt); }); const say = async (t, m = 'smile') => { o.setMood(m); o.talking = true; try { return await ui.say('prang', t, { name: 'Prang' }); } finally { o.talking = false; } }, petey = (t, m = 'talk') => { P.actor.setMood(m); return ui.say('petey', t, { name: 'Petey' }); };
  const nth = [/*t*/ 'First place!', /*t*/ 'Second place', /*t*/ 'Third place', /*t*/ 'Fourth place', /*t*/ 'Fifth place', /*t*/ 'Sixth place'], list = (r) => `<div class="blist">${r.list.map(([i, n]) => `<span class="${i ? '' : 'me'}" style="--c:#${PAINT[i].toString(16).padStart(6, '0')}"><i></i><b>${CREW[i]}</b><em>${I.star}${n}</em></span>`).join('')}</div>`; S.list = list;
  /** One floor, as many rounds as anybody likes. */
  S.play = async (n) => {
    if (G.mode !== 'play') return; await G.fade(1, 0.3); const was = G.musicOverride; A.sfx('gate'); G.enter('bump'); Object.assign(mini, { floor: n, hard: HARD[n], secs: 75 }); let first = false, best = 9;
    const run = runMini(G, mini, { medal: 'bump', song: 'bump', win: (q) => { best = Math.min(best, q.place); if (q.place === 1) first = true; return q.place <= 3; }, title: (q) => nth[q.place - 1], lines: (q) => list(q) + (q.place <= 3 && st().on === n && n < 2 ? `<p class="nf"><span>New floor</span> <b>${FLOOR[n + 1][0]}</b></p>` : '') }); await G.fade(0, 0.3); const r = await run;
    G.setMode('cutscene'); await G.fade(1, 0.3); G.musicOverride = was; G.camera.shot = null; G.enter('park', { ...R.back }); G.camera.release(0); P.setEmote(null); if (best <= 6) { Q.add('sideshow', 'bump'); st().n = (st().n || 0) + 1; } if (best <= 3) { G.ach('bump'); if (st().on === n && n < 2) st().on = n + 1; } if (first && n === 2) G.ach('bumpice'); let won = false; if (first && !G.state.up.crash) { G.state.up.crash = 1; won = true; } G.save(); await G.fade(0, 0.3); G.setMode('play'); Q.checkAll();
    if (won) { const it = OUTFITS.find((q) => q.id === 'crash'); A.sfx('quest'); if (it) ui.toast('Something new to wear', it.name, 'bag', 6000); G.talk(async () => { await say('You WON? Everybody wants the red one after that. Here. This has only been hit by a car nine times.', 'happy'); }, o.pos); } return r;
  };
  S.menu = async () => { const on = st().on; if (!on) return S.play(0); const v = await ui.modal(`<h2>The Big Bump</h2><p>${FLOOR[on][1]}</p>`, [...FLOOR.slice(0, on + 1).map((f, i) => ({ t: f[0], v: i + 1, gold: i === on, auto: i === on ? 1 : 0 })), { t: 'Not now', v: 0 }]); if (v) return S.play(v - 1); };
  const hello = () => G.scene(async () => {
    P.faceTo = { x: o.pos.x, z: o.pos.z }; P.place({ x: o.pos.x - 1.7, y: 0, z: o.pos.z - 0.2, r: 1.4 }); G.camera.to([o.pos.x - 2.9 * wide(), 1.55, o.pos.z + 3.1 * wide()], [o.pos.x - 0.75, wide() === 1 ? 0.75 : 1.0, o.pos.z], 0.8); await G.clock.wait(0.7);
    await say('Mind the paint! …There isn’t any. They bumped it all off.', 'happy'); await petey('You can see me too?', 'surprise'); await say('I’m a hedgehog, love. I come out at night. I see all sorts.'); await say('Prang. I mend them, they bend them. Everybody starts with three stars. Bump somebody and some of theirs fall off.', 'smile'); await petey('And that’s allowed?', 'smirk'); await say('It’s the only thing on the sign!', 'happy');
  }).then(() => { F().prang = 1; Q.start('sideshow', true); G.save(); });
  const CHAT = ['Swift’s been practising. He says he hasn’t. He has.', 'The horseshoe pulls the stars in. The big weight pushes everybody else out.', 'Charge when they’ve just charged. They can’t steer out of it.', 'If you’re winning, everybody can see you’re winning. That’s the crown. Sorry about the crown.']; let k = -1;
  G.things.push({ R: park, x: o.pos.x, y: 0, z: o.pos.z, r: 1.9, pri: 0.3, label: () => 'Talk to the hedgehog', act: () => (!F().prang ? hello() : G.talk(async () => { await say(CHAT[(k = (k + 1) % CHAT.length)], 'smile'); }, o.pos)) });
  G.things.push({ R: park, x: RINK.x - 4.6, y: 0, z: RINK.z + 0.9, r: 1.9, pri: 0.4, label: () => 'Play The Big Bump', act: async () => { if (!F().prang) await hello(); return S.menu(); } });
  G.targets['sideshow.bump'] = { x: RINK.x - 5.2, y: 0, z: RINK.z + 0.6, region: 'park' }; return S;
}
