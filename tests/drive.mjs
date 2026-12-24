import { serve, open, root } from './shot.mjs';
/** Boots the game headless with manual stepping. Page helpers: sim(seconds), hold(action,on), tapKey(action). */
export async function drive(fn, { w = 960, h = 540, touch = false, dpr = 1, port = 5200 + (process.pid % 300), quality = 'medium', begin = true, url } = {}) {
  const srv = url ? null : await serve(port); const { b, p } = await open((url || `http://localhost:${port}/?quality=${quality}`) + (process.env.SPEAK ? `&lang=${process.env.SPEAK}` : ''), { w, h, touch, dpr });
  try {
    const up = p.waitForFunction('window.G', null, { timeout: 60000 }); up.catch(() => 0); let over = false; up.then(() => (over = true), () => (over = true)); while (!over) { if (p.errors.some((e) => /Error:/.test(e))) throw new Error('the game did not start: ' + p.errors[0].slice(0, 300)); await new Promise((r) => setTimeout(r, 200)); } await up;
    if (process.env.MIRROR) { await p.waitForFunction('document.getElementById("title")', null, { timeout: 60000 }); await p.evaluate(() => { localStorage.setItem('petey-festival-save-v1', JSON.stringify({ state: { ...G.state, mirror: 1 }, pos: { region: 'park', x: 0, y: 0, z: 93, r: Math.PI } })); G.noSave = true; }); await p.reload(); await p.waitForFunction('window.G?.mirror', null, { timeout: 60000 }); } /* the backwards festival */
    await p.evaluate(async ({ begin, quality }) => {
      const G = window.G; G.halt = true; G.engine.autoRes = false; G.noSave = false; if (quality) { G.settings.quality = quality; G.quality(); G.engine.autoRes = false; }
      const ch = new MessageChannel(); let res; ch.port1.onmessage = () => res(); window.tick = () => new Promise((r) => { res = r; ch.port2.postMessage(0); });
      window.sim = async (s, each) => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { if (each && (await each(i)) === false) return i / 60; G.step(); G.camera.update(1 / 60); await tick(); } return s; };
      window.draw = () => { G.view(0); }; window.go2 = (id, x, y, z, yaw) => { G.enter(id, { x, y, z, r: yaw ?? Math.PI }); };
      if (begin) { document.getElementById('title')?.remove(); G.auto = 'view'; G.started = true; G.wipe(); G.started = true; G.story.apply(); G.player.lockEmote = false; G.player.setEmote(null); G.camera.shot = null; G.enter('park'); G.ui.show(true); G.setMode('play'); }
    }, { begin, quality });
    const shot = async (name) => { await p.evaluate('draw()'); await p.screenshot({ path: `${root}tests/shots/${name}.png`, timeout: 60000 }); };
    await fn(p, shot); if (p.errors.length) console.log('ERRORS', p.errors.length, p.errors.slice(0, 5).map((e) => e.slice(0, 300)));
  } finally { await b.close(); srv?.kill(); }
}
