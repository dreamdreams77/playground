/** Real touches: steering the ghost train with one finger while another presses BOO!, and nothing invisible in the way of a minigame.
 *   node tests/touch.mjs */
import { drive } from './drive.mjs'; let bad = 0; const ok = (what, yes, more = '') => { console.log(`${yes ? 'ok  ' : 'BAD '} ${what}${yes ? '' : ' ' + JSON.stringify(more)}`); if (!yes) bad++; };
await drive(async (p) => {
  const c = await p.context().newCDPSession(p), touch = async (type, pts, s = 0.1) => { await c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) }); await p.evaluate(`sim(${s})`); }, now = () => p.evaluate(() => { const m = G.ghosttrain; return { tx: m.tx, wave: m.wave || 0, down: G.input.ptr.down }; });
  await p.evaluate(async () => { Object.assign(G.state.flags, { mumble: 1, booed: 1 }); G.haunt.ride(); await sim(4); });
  /* every place a thumb might go belongs to the game, not to the walking controls behind it */
  const over = await p.evaluate(() => { const out = []; for (let x = 20; x < innerWidth; x += 25) for (let y = 130; y < innerHeight; y += 25) { const e = document.elementFromPoint(x, y); if (e.closest('#hud')) out.push(e.id || e.className); } return [...new Set(out)]; }); ok('nothing hidden catches a tap', !over.length, over);
  await touch('touchStart', [[150, 600, 1]]); await touch('touchMove', [[210, 600, 1]], 0.6); const a = await now(); ok('a drag to the right steers right', a.down && a.tx > 0.8 && a.tx < 3, a);
  const b = await p.evaluate(() => { G.ghosttrain.charge = 10; G.ghosttrain.hud(); const r = document.querySelector('#boo').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await touch('touchStart', [[210, 600, 1], [...b, 2]]); const d = await now(); ok('a second finger says BOO', d.wave > 0, d); ok('and does not steer', Math.abs(d.tx - a.tx) < 0.3 && d.down, d);
  await touch('touchEnd', [[...b, 2]]); /* the list says who leaves */ for (const x of [180, 150, 130, 110]) await touch('touchMove', [[x, 600, 1]], 0.15); await p.evaluate('sim(0.3)'); const e = await now(); ok('the first finger is still steering', e.down && e.tx < a.tx - 1.5, e); await touch('touchEnd', []); ok('letting go lets go', !(await now()).down);
}, { w: 390, h: 780, touch: true, quality: 'low' }); console.log(bad ? `${bad} bad` : 'all ok'); process.exit(bad ? 1 : 0);
