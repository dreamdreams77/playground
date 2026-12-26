import { LittleFestival, board } from '../games/pinball.js';
import { runMini } from '../games/shell.js';
import { CAB, cabinet } from '../world/pinball.js';
import { MEDALS, OUTFITS } from './data.js';

/** A pinball machine the size of a house, and the pangolin who used to be the ball. */
export function buildPinballLife(G) {
  const park = G.park, P = G.player, Q = G.quests, ui = G.ui, A = G.audio, F = () => G.state.flags, S = (G.pinball = {}), o = (S.roley = cabinet(park)), R = G.regions.pinball, mini = (S.mini = new LittleFestival(G)), wide = () => (innerWidth > innerHeight ? 1 : 1.5); R.back = { x: CAB.x, y: 0, z: CAB.z - 5.1, r: 0 };
  park.tick((dt) => { if (Math.hypot(P.pos.x - o.pos.x, P.pos.z - o.pos.z) < 60) o.update(dt); }); const say = async (t, m = 'smile') => { o.setMood(m); o.talking = true; try { return await ui.say('roley', t, { name: 'Roley' }); } finally { o.talking = false; } }, petey = (t, m = 'talk') => { P.actor.setMood(m); return ui.say('petey', t, { name: 'Petey' }); }, num = (v) => Math.round(v).toLocaleString('en');
  S.play = async () => {
    if (G.mode !== 'play') return; await G.fade(1, 0.3); const was = G.musicOverride; A.sfx('coin'); G.enter('pinball'); mini.balls = 3; let done = 0, rides = 0, fin = 0; const run = runMini(G, mini, { medal: 'pinball', song: 'pinball', win: (r) => { done++; rides = Math.max(rides, r.rides); fin += r.finales; return r.score >= MEDALS.pinball.at[0]; }, title: () => 'The Little Festival', lines: (r) => `<div class="big">${num(r.score)}</div>${board(r)}` }); await G.fade(0, 0.3); const r = await run;
    G.setMode('cutscene'); await G.fade(1, 0.3); G.musicOverride = was; G.camera.shot = null; G.enter('park', { ...R.back }); G.camera.release(0); if (done) Q.add('sideshow', 'pin'); if (fin) G.ach('parade6'); let won = false; if (rides >= 3) { G.ach('rides3'); if (!G.state.up.popbump) { G.state.up.popbump = 1; won = true; } } G.save(); await G.fade(0, 0.3); G.setMode('play'); Q.checkAll();
    if (won) { const it = OUTFITS.find((q) => q.id === 'popbump'); A.sfx('quest'); if (it) ui.toast('Something new to wear', it.name, 'bag', 6000); G.talk(async () => { await say('Three rides in one go. I never managed more than two. Here. It came off in seventy-six, and it still dings.', 'happy'); }, o.pos); } return r;
  };
  const hello = () => G.scene(async () => {
    P.faceTo = { x: o.pos.x, z: o.pos.z }; P.place({ x: o.pos.x + 1.6, y: 0, z: o.pos.z - 0.3, r: -1.4 }); o.g.rotation.y = 2.0; G.camera.to([o.pos.x + 2.2, 1.5, o.pos.z - 3.6 * wide()], [o.pos.x + 0.7, wide() === 1 ? 0.75 : 1.0, o.pos.z], 0.8); await G.clock.wait(0.7);
    await say('Out of order, I’m afraid. There’s nothing wrong with the machine. It’s the ball.', 'sad'); await petey('What’s the matter with the ball?', 'think'); await say('Her back went. Tuesday. Reaching for a biscuit.'); await petey('…YOU’RE the ball?', 'surprise'); await say('Roley. Fifty-three years, and never once tilted. It’s all one festival in there, you see. A little one. Somebody has to go round and light it up.', 'smile'); await petey('I’m quite small. And I can roll.', 'smirk'); await say('…You CAN, can’t you? Tuck your chin in. And if you see a boy in teal, he’s with you.', 'happy');
  }).then(() => { F().pinned = 1; Q.start('sideshow', true); o.g.rotation.y = Math.PI - 0.3; G.save(); });
  const CHAT = ['Knock all three cans down and the stage opens. Get in behind them.', 'The little lamps at the sides make a safety net. Light both.', 'Up the middle lanes and over everybody’s heads. That’s the Comet. Do it twice in a row.', 'The doctor says no rolling for six weeks. I rolled over in bed and she KNEW.', 'All six lights at once and the whole table goes. I saw it in nineteen eighty-eight.']; let k = -1;
  G.things.push({ R: park, x: o.pos.x, y: 0, z: o.pos.z, r: 1.9, pri: 0.3, label: () => 'Talk to the pangolin', act: () => (!F().pinned ? hello() : G.talk(async () => { await say(CHAT[(k = (k + 1) % CHAT.length)], 'smile'); }, o.pos)) });
  G.things.push({ R: park, x: CAB.x + 0.2, y: 0, z: CAB.z - 3.9, r: 1.8, pri: 0.4, label: () => 'Play The Little Festival', act: async () => { if (!F().pinned) await hello(); return S.play(); } });
  G.targets['sideshow.pin'] = { x: CAB.x, y: 0, z: CAB.z - 4.3, region: 'park' }; return S;
}
