/** The trailer's shots. One bar of music at 126 beats a minute is 60 / 126 * 4 seconds; code is given as text because it runs inside the game. */
const BAR = 240 / 126, bars = (n) => Math.round(n * BAR * 30) / 30, mini = (id, more = '1') => `() => G.mini && G.mini.state === 'play' && (${more})`;
export const SHOTS = {
  gate: { save: 'arcade', secs: bars(2), play: `async () => { G.player.place({ x: 0, y: 0, z: 93, r: Math.PI }); for (;;) { K.steer(0, -1, 0.75); await K.frame(); } }`, cam: `(t) => [[0.6 - t * 0.5, 4.6 + t * 2.3, 104 - t * 2.4], [0, 5 + t * 1.2, 60]]` },
  wave: { save: 'hello', secs: bars(2), setup: `async () => { P.place({ x: 2.4, y: 0, z: 66.5, r: 0.35 }); P.setEmote('wave', 'happy'); P.lockEmote = true; const c = G.park.refs.crowd; c.list.filter((q) => !q.path).slice(0, 5).forEach((q, i) => { [q.x, q.z, q.r] = [[0.9, 65.2, 1.9], [-0.1, 64.6, 1.2], [4.0, 65.4, -2.4], [4.7, 66.6, -1.2], [1.3, 62.6, 2.6]][i]; c.place(q); }); for (const m of c.meshes) m.instanceMatrix.needsUpdate = true; }`, play: `async () => { for (;;) await K.frame(); }`, cam: `(t) => [[1.6 + t * 0.28, 1.35, 70.4 - t * 0.2], [2.3, 1.0, 62]]` },
  mirrors: { save: 'hall', secs: bars(2), setup: `async () => { G.state.flags.hall = 1; G.mazeApply(); G.enter('maze', { x: 1200, y: 0, z: -50, r: Math.PI }); }`, each: `() => { G.yetep.npc.group.visible = false; }`, play: `async () => { for (;;) { K.steer(0, -1, 0.45); await K.frame(); } }`, cam: `(t) => [[1200 + 5.6 - t * 1.2, 1.7 + t * 0.5, -46.5 - t * 0.6], [1200 - t * 0.5, 1.9, -58]]` },
  title: { save: 'arcade', secs: bars(2.5), play: `async () => { for (;;) await K.frame(); }`, cam: `(t) => [[-8 + t * 2.6, 14.5 - t * 0.5, 72 - t * 2.2], [4, 9, 0]]` },
  whack: { chapter: 'carnival', secs: bars(1), start: `() => G.mini && G.mini.state === 'play' && G.state.wins.cans`, css: '#mg{display:none!important}', skip: 4, hud: 0 },
  cans: { chapter: 'carnival', secs: bars(1), start: mini(), css: '#mg{display:none!important}', skip: 3 },
  coaster: { chapter: 'coaster', secs: bars(2), start: mini(), skip: 12 },
  sky: { chapter: 'sky', secs: bars(1), start: mini(), skip: 4 },
  burger: { chapter: 'burger', secs: bars(1), start: mini(), skip: 6 },
  roofs: { save: 'backstage', secs: bars(1), start: `() => G.race.on && G.race.go`, skip: 1.7, setup: `async () => { G.state.flags.balloon = 1; }`, play: `() => B.race('roofs')` },
  dash: { save: 'backstage', secs: bars(2), start: `() => G.race.on && G.race.go`, skip: 1, setup: `async () => { G.state.flags.balloon = 1; }`, play: `() => B.race('dash')` },
  glide: { save: 'backstage', secs: bars(2), start: `() => G.race.on && G.race.go`, skip: 7.3, setup: `async () => { G.state.flags.balloon = 1; }`, play: `() => B.race('glide')` },
  kick: { save: 'backstage', secs: bars(1), start: `() => G.race.on && G.race.go && G.race.t > 9.4`, setup: `async () => { G.state.flags.balloon = 1; }`, play: `() => B.race('roofs')`, cam: `(t) => [[-62.4, 5.6 + t * 0.5, 31.5], [-61.8, 5.4 + t * 1.1, 38]]` },
  drums: { chapter: 'isles', secs: bars(2), start: `() => G.region.id === 'isles' && P.pos.x > 643 && P.pos.z < -47 && P.vel.y > 11` },
  hush: { chapter: 'hush', secs: bars(2), start: `() => G.hush.on && G.mode === 'play'`, skip: 5.2, cam: `(t) => [[2707.2 - t * 0.95, 3 + t * 0.12, -9.8 + t * 0.2], [2700 + (P.pos.x - 2700) * 0.3, 2.1, P.pos.z * 0.3]]` },
  yetep: { chapter: 'yetep', secs: bars(2), start: `() => G.yetep.on && G.mode === 'play'`, skip: 9.8, each: `() => { G.camera.fov = -13; }` },
  show: { chapter: 'concert', secs: bars(2), start: mini(), skip: 12, css: '#mg{display:none!important}', cam: `(t) => [[-13 + t * 2.6, 6.5 + t * 0.5, -40 - t * 1.2], [0, 5.6, -80]]` },
  end: { save: 'concert', secs: bars(3), start: `() => P.glide`, skip: 0.8, setup: `async () => { G.state.flags.balloon = 1; P.place({ x: 19, y: 34, z: 82, r: Math.PI }); }`, play: `async () => { G.camera.snap(0); K.steer(0, -1); for (let i = 0; i < 24; i++) await K.frame(); G.input.press('jump'); for (;;) { K.steer(-0.08, -1); await K.frame(); } }`, cam: `(t) => [[P.pos.x - 1.6, P.pos.y + 1.5, P.pos.z + 6.2], [P.pos.x - 2.4, P.pos.y + 0.7, P.pos.z - 4]]` },
  concert: { chapter: 'concert', secs: bars(2), start: mini(), skip: 8 },
};
/** The cut: shot and length in bars. Every cut lands on a beat. */
export const CUT = [['gate', 2], ['wave', 2], ['mirrors', 2], ['title', 2], ['cans', 1], ['whack', 1], ['burger', 1], ['sky', 1], ['coaster', 2], ['dash', 2], ['roofs', 1], ['kick', 1], ['glide', 2], ['drums', 2], ['hush', 2], ['yetep', 2], ['concert', 2], ['show', 2], ['end', 3]];
/** What is written on screen: shot it starts on, seconds after its first picture, seconds shown, text ('logo' is the game's own sign). */
export const WORDS = [['gate', 0.9, 2.8, 'Petey fell through a mirror'], ['wave', 0.3, 3.4, 'Now nobody can see him'], ['mirrors', 0.2, 3.5, 'Many mirrors. One way home.'], ['title', 0, 3.8, 'logo'], ['cans', 0.1, 3.6, 'Play every stall'], ['burger', 0.05, 1.8, 'Serve the lunch rush', 'top'], ['sky', 0.05, 1.8, 'Fall in style'], ['coaster', 0.1, 3.6, 'Ride the big one'], ['dash', 0.1, 3.6, 'Race your own reflection'], ['roofs', 0.1, 3.6, 'Kick off the walls'], ['glide', 0.1, 3.6, 'Float over it all'], ['drums', 0.1, 3.6, 'Climb the floating isles'], ['hush', 0.1, 3.6, 'Wake up the Hush'], ['yetep', 0.1, 3.6, 'Stand up to Yetep'], ['show', 0.1, 3.6, 'Play the main stage'], ['end', 0.4, 5.2, 'end']];
let bar = 0; for (const [id, n] of CUT) { const a = Math.round(bar * BAR * 30), b = Math.round((bar += n) * BAR * 30); Object.assign(SHOTS[id], { from: a, frames: b - a, secs: (b - a) / 30 }); }
export const FRAMES = Math.round(bar * BAR * 30);
