/**
 * Plays the whole game headless, from "New game" to the credits.
 *   node tests/run.mjs              full adventure in one sitting (saves a checkpoint after every chapter)
 *   node tests/run.mjs isles        one chapter, from the last checkpoint before it
 *   node tests/run.mjs isles door   a range
 *   node tests/run.mjs isles --alone   one chapter from a synthetic save, no checkpoint needed
 * Set SUB=2 to run the game at 120 steps a second, as on a fast screen.
 * Set GENTLE=1 to fight the bosses with the gentle setting.
 * Set MIRROR=1 to play the backwards festival, and SPEAK=fr or SPEAK=it to play in French or Italian.
 * Set GAME_URL to test a built copy, for example the one served by `npm run preview`.
 */
import { drive } from './drive.mjs'; import fs from 'fs';
const dir = new URL(process.env.MIRROR ? './shots/ckptm/' : './shots/ckpt/', import.meta.url).pathname; fs.mkdirSync(dir, { recursive: true }); const args = process.argv.slice(2), alone = args.includes('--alone'), [a, b] = args.filter((x) => x[0] !== '-'); let bad = 0;
await drive(async (p, shot) => {
  for (const f of ['./bot.js', './racer.js']) await p.evaluate(fs.readFileSync(new URL(f, import.meta.url), 'utf8')); await p.evaluate(`B.sub=${+process.env.SUB || 1};B.dbg=${+process.env.DBG || 0};B.from=${+process.env.FROM || 0}`); const all = await p.evaluate('B.order'); let from = a ? all.indexOf(a) : 0, to = a ? all.indexOf(b || a) : all.length - 1; if (from < 0 || to < 0) throw new Error('unknown chapter');
  if (from === 0) await p.evaluate('(async()=>{ document.getElementById("title")?.remove(); G.halt=true; G.begin(false); })()'); else if (alone) { await p.evaluate(`(async()=>{ document.getElementById('title')?.remove(); G.halt=true; G.auto=true; G.wipe(); G.started=true; G.story.apply(); G.player.lockEmote=false; G.player.setEmote(null); G.camera.shot=null; G.enter('park'); G.ui.show(true); G.setMode('play'); B.grant(${JSON.stringify(all.slice(0, from))}); for(let i=0;i<60;i++){G.step(); await tick();} G.auto=false; })()`); }
  else { const s = JSON.parse(fs.readFileSync(dir + all[from - 1] + '.json', 'utf8')); await p.evaluate((s) => { document.getElementById('title')?.remove(); localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }, s); await p.reload(); await p.waitForFunction('window.G', null, { timeout: 60000 }); await p.evaluate('G.halt=true;G.engine.autoRes=false;'); await p.evaluate(`window.tick=(()=>{const ch=new MessageChannel();let r;ch.port1.onmessage=()=>r();return()=>new Promise(q=>{r=q;ch.port2.postMessage(0)})})();window.draw=()=>G.view(0);`); for (const f of ['./bot.js', './racer.js']) await p.evaluate(fs.readFileSync(new URL(f, import.meta.url), 'utf8')); await p.evaluate('(async()=>{ document.getElementById("title")?.remove(); G.begin(true); })()'); await p.evaluate(`B.sub=${+process.env.SUB || 1};B.dbg=${+process.env.DBG || 0};B.from=${+process.env.FROM || 0}`); }
  if (process.env.GENTLE) await p.evaluate('G.settings.gentle=true');
  for (let i = from; i <= to; i++) { try { console.log(await p.evaluate(`B.run('${all[i]}')`)); const s = await p.evaluate('(()=>{G.save();const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o})()'); if (!alone) fs.writeFileSync(dir + all[i] + '.json', JSON.stringify(s)); } catch (e) { bad++; console.log(`${all[i]} FAILED: ${String(e.message).split('\n')[0]}`); console.log('    ' + (await p.evaluate('B.log.slice(-30)')).join('\n    ')); await shot('fail_' + all[i]); break; } }
  if (!bad) console.log(await p.evaluate('JSON.stringify({time:G.state.stats.time|0,quests:Object.fromEntries(Object.entries(G.state.quests).map(([k,v])=>[k,v.st])),awards:Object.keys(G.state.ach).length,coins:G.state.coins,errors:0})')); if (p.errors.length) bad++;
}, { begin: false, quality: 'low', url: process.env.GAME_URL && process.env.GAME_URL + '?quality=low', port: 5200 + (process.pid % 700) });
process.exit(bad ? 1 : 0);
