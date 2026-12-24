/** Checks the comfort options and outfits: off by default, do what they say, and are still there after a reload.  node tests/comfort.mjs */
import { drive } from './drive.mjs';
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(`${v ? 'ok  ' : 'FAIL'} ${n} ${x}`); };
await drive(async (p) => {
  const ev = (f, a) => p.evaluate(f, a);
  ok('all off in a new game', await ev(() => !G.settings.gentle && !G.settings.big && !G.settings.buzz && !document.body.classList.contains('bigt')));
  const buzz = await ev(() => { const v = []; Object.defineProperty(navigator, 'vibrate', { value: (x) => v.push(x), configurable: true }); G.audio.sfx('hurt'); const a = v.length; G.settings.buzz = true; G.applySettings(); const b = v.length; G.applySettings(); const c = v.length; G.audio.sfx('hurt'); G.audio.sfx('step'); return [a, b, c, v.length]; }); ok('vibration only when turned on', String(buzz) === '0,1,1,2', buzz);
  const hits = (id, gentle) => ev(async ([id, gentle]) => { G.settings.gentle = gentle; G.enter(id); G.region.fight.on = true; G.setMode('play'); const P = G.player; P.hp = P.maxHp = 8; P.graze = false; const o = []; for (let i = 0; i < 4; i++) { P.inv = 0; P.hurt({ x: P.pos.x + 1, z: P.pos.z }); o.push(P.hp); } G.region.fight.on = false; return [o.join(), P.inv, G.region.fight.ease]; }, [id, gentle]);
  for (const id of ['quiet', 'glass']) { const a = await hits(id, false), b = await hits(id, true); ok(`${id}: normal`, a[0] === '7,6,5,4' && a[1] === 1.6 && a[2] === 0, a); ok(`${id}: gentle`, b[0] === '8,7,7,6', b); ok(`${id}: gentle eases the attacks`, b[2] === 2); }
  ok('gentle changes nothing outside a boss fight', await ev(() => { G.settings.gentle = true; G.enter('park'); G.setMode('play'); const P = G.player; P.hp = 3; P.inv = 0; P.hurt({ x: P.pos.x + 1, z: P.pos.z }); return P.hp === 2; }));
  await ev(() => { G.noSave = false; G.settings.big = G.settings.gentle = true; G.applySettings(); Object.assign(G.state, { hat: 'crown', top: 'topBee', pack: 'wings' }); Object.assign(G.state.up, { crown: 1, topBee: 1, wings: 1 }); G.refresh(); G.save(); G.saveSettings?.(); }); const old = await ev(() => { const o = {}; for (const k in localStorage) if (k.startsWith('petey')) o[k] = localStorage[k]; return o; });
  const load = async () => { await p.reload(); await p.waitForFunction('window.G&&document.querySelector("#title")', null, { timeout: 60000 }); await ev(() => { G.halt = true; G.begin(true); for (let i = 0; i < 30; i++) G.step(); }); return ev(() => ({ on: G.wardrobe.on, big: document.body.classList.contains('big'), s: G.settings.gentle })); };
  const r = await load(); ok('kept after a reload', r.on.hat === 'crown' && r.on.top === 'topBee' && r.on.pack === 'wings', JSON.stringify(r)); console.log('stored keys', Object.keys(old));
  await ev(() => { G.noSave = true; const k = 'petey-festival-save-v1', d = JSON.parse(localStorage[k]); delete d.state.top; delete d.state.pack; d.state.hat = 'capGold'; d.state.up = { capGold: 1 }; localStorage[k] = JSON.stringify(d); }); const q = await load(); ok('an older save with a shop cap', q.on.hat === 'capGold' && !q.on.top && !q.on.pack, JSON.stringify(q.on));
  ok('nothing broke on the way', !p.errors.length, p.errors.slice(0, 2));
}, { quality: 'low', port: 5900 + (process.pid % 90) });
process.exit(bad ? 1 : 0);
