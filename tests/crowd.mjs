/** Somebody walks right into Petey while he stands still. He slips round them, and never leaves the festival.
 *   node tests/crowd.mjs */
import { drive } from './drive.mjs'; let bad = 0; const ok = (what, yes, more = '') => { console.log(`${yes ? 'ok  ' : 'BAD '} ${what}${yes ? '' : ' ' + JSON.stringify(more)}`); if (!yes) bad++; };
await drive(async (p) => {
  for (const mode of ['cutscene', 'dialogue', 'menu']) {
    const far = await p.evaluate(async (mode) => { const P = G.player, a = G.story.npcs.gus, home = a.group.position.clone(); let far = 0; for (let k = 0; k < 24; k++) { P.place({ x: 0, y: 0, z: 93, r: 0 }); G.setMode('play'); const I = G.input; I.stick.y = -1; await sim(0.3); I.stick.y = 0; G.setMode(mode); await sim(2 + k * 0.15); const f = P.pos.clone(); a.group.position.set(f.x + Math.sin(k) * 0.3, f.y, f.z + Math.cos(k) * 0.3); G.setMode('play'); I.stick.x = Math.sin(k * 2); I.stick.y = Math.cos(k * 2); for (let i = 0; i < 12; i++) { const q = P.pos.clone(); await sim(1 / 60); far = Math.max(far, P.pos.distanceTo(q)); } I.stick.x = I.stick.y = 0; } a.group.position.copy(home); return far; }, mode).catch((e) => e.message);
    ok(`no leap after a ${mode}: ${typeof far === 'number' ? far.toFixed(2) : far} m in one step`, far < 0.7, far);
  }
}, { w: 390, h: 780, touch: true, quality: 'low' }); console.log(bad ? `${bad} bad` : 'all ok'); process.exit(bad ? 1 : 0);
