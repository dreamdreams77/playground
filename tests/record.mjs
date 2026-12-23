/** Records Yetep's race runs from real play: the pilot in racer.js runs each course a few times and the best run is kept in src/game/ghosts.js.
 *   node tests/record.mjs [course …]     --keep: only print, change nothing */
import { drive } from './drive.mjs'; import fs from 'fs';
const file = new URL('../src/game/ghosts.js', import.meta.url).pathname, args = process.argv.slice(2), keep = args.includes('--keep'), want = args.filter((a) => a[0] !== '-'), tries = +(process.env.RUNS || 2);
await drive(async (p, shot) => {
  for (const f of ['bot.js', 'racer.js']) await p.evaluate(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
  const out = await p.evaluate(async ({ want, tries, dbg }) => {
    const G = window.G, B = window.B, P = G.player, all = {}; B.dbg = dbg; G.auto = false; G.state.flags.balloon = 1; Object.assign(G.state.up, {}); const M = ['move', 'jump', 'fall', 'roll', 'dive', 'glide', 'wall', 'flip'];
    for (const id of want.length ? want : Object.keys(G.race.COURSES)) { let best = null; const log = []; for (let k = 0; k < tries; k++) {
      let S = null, C = null, f = 0, n = 0; B.onStart = () => { S = []; C = []; f = 0; n = 0; }; B.onFrame = () => { if (!S || G.race.over) return; if (G.race.n > n) { n = G.race.n; C.push(+G.race.t.toFixed(2)); } if (f++ % 6 === 0) S.push([P.pos.x - G.region.ox, P.pos.y, P.pos.z, Math.max(0, M.indexOf(P.actor.state))]); }; let r = null; B.onDone = (q) => { if (!C) return; if (C.length < G.race.COURSES[id].hoops.length) C.push(+q.t.toFixed(2)); r = { t: +q.t.toFixed(2), pen: G.race.pen, S, C, falls: q.falls }; B.pick = 'Back to Swift'; };
      B.log.length = 0; try { await B.race(id, 3); } catch (e) { log.push(e.message.slice(0, 200)); } B.pick = null; log.push(...B.log); if (G.race.on) { log.push('left running'); break; } if (r) { log.push(`${id}: ${r.t} s, penalty ${r.pen}, falls ${r.falls || 0}, hoops ${r.C.join(' ')}`); if (!r.pen && (!best || r.t < best.t)) best = r; } }
      all[id] = { best, log }; }
    return all;
  }, { want, tries, dbg: +process.env.DBG || 0 });
  const src = fs.readFileSync(file, 'utf8'), old = Object.fromEntries([...src.matchAll(/^ {2}(\w+): (\{.*\}),$/gm)].map((m) => [m[1], m[2]]));
  for (const id in out) { console.log(out[id].log.join('\n')); const b = out[id].best; if (!b) { console.log(`${id}: no clean run`); await shot('race_' + id); continue; } let x = 0, y = 0, z = 0; const d = []; for (const s of b.S) { const q = [s[0], s[1], s[2]].map((v) => Math.round(v * 20)); d.push(q[0] - x, q[1] - y, q[2] - z, s[3]); [x, y, z] = q; } old[id] = `{ t: ${b.t}, c: [${b.C.join(', ')}], d: [${d.join(',')}] }`; }
  if (!keep) fs.writeFileSync(file, src.slice(0, src.indexOf('export')) + 'export const GHOSTS = {\n' + Object.entries(old).map(([k, v]) => `  ${k}: ${v},\n`).join('') + '};\n');
}, { quality: 'low', port: 5300 + (process.pid % 300) });
process.exit(0);
