/**
 * Films the trailer's shots from the running game, one picture at a time, so a slow computer still gives smooth video.
 *   node tools/trailer/film.mjs OUT_DIR shot shot …          the real thing (1920x1080, high)
 *   SCOUT=1 node tools/trailer/film.mjs OUT_DIR shot …       small and quick: one picture every half second, SECS long
 */
import { drive } from '../../tests/drive.mjs'; import { SHOTS } from './pick.mjs'; import fs from 'fs';
const [out, ...ids] = process.argv.slice(2), scout = !!process.env.SCOUT, FPS = 30, W = scout ? 480 : +process.env.W || 1920, H = W * 9 / 16; const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
for (const id of ids) {
  const S = SHOTS[id], dir = `${out}/${id}`; if (!S) throw new Error(`no shot ${id}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); const T0 = Date.now(); for (const [k, v] of [['SPEAK', S.lang], ['MIRROR', S.mirror]]) if (v) process.env[k] = v; else delete process.env[k];
  await drive(async (p) => {
    let n = 0; p.setDefaultTimeout(120000); await p.exposeFunction('snapFrame', async () => { await p.screenshot({ path: `${dir}/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: scout ? 80 : 96, animations: 'allow', timeout: 120000 }); });
    for (const f of ['../../tests/bot.js', '../../tests/racer.js']) await p.evaluate(read(f));
    await p.addStyleTag({ content: `*,*::before,*::after{animation:none!important;transition:none!important}#touch,#toasts,#mghint,#mgx,#prompt,#mark,#barks,#area,#banner{display:none!important}${S.hud ? '' : '#hud,#obj,#ui>*:not(#mg){display:none!important}'}${S.css || ''}` });
    const cut = scout ? { skip: S.skip || 0, secs: +process.env.SECS || S.secs + 2, every: 30 } : { skip: S.skip || 0, secs: S.secs, every: 60 / FPS };
    const log = await p.evaluate(async ({ S, cut }) => {
      let seed = 7; Math.random = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; let clock = 0; G.audio.beat = () => clock * 126 / 60; /* the band keeps the trailer's tempo */
      const E = (s) => new Function('G', 'B', 'P', 'K', 'T', `return (${s})`)(G, B, G.player, B.k, S0), S0 = { t: 0 }; const log = []; let state = 0, wait = 0, k = 0; const DONE = new Error('cut');
      const sfx = G.audio.sfx; G.audio.sfx = function (n, q = 0) { if (state === 2) log.push([+S0.t.toFixed(3), n, q]); return sfx.call(this, n, q); };
      const start = S.start ? E(S.start) : () => true, each = S.each ? E(S.each) : null, cam = S.cam ? E(S.cam) : null; window.CUT = null;
      B.onFrame = async () => {
        clock += 1 / 60; if (state === 0 && start()) state = 1; if (state === 1 && (wait += 1 / 60) >= cut.skip) { state = 2; if (cam) { G.camera.to((t) => cam(t)[0], (t) => cam(t)[1], 0); G.camera.update(0); } }
        if (state === 2) { each?.(S0.t); if (k % cut.every === 0) { G.view(cut.every / 60); await window.snapFrame(); } k++; S0.t = k / 60; if (S0.t >= cut.secs - 1e-6) throw DONE; }
      };
      document.getElementById('title')?.remove(); G.auto = true; G.wipe(); G.started = true; G.story.apply(); G.player.lockEmote = false; G.player.setEmote(null); G.camera.shot = null; G.settings.season = S.season || 'none'; G.applySettings(); G.enter('park'); G.setMode('play'); B.from = S.stage || 0; const to = B.order.indexOf(S.save || S.chapter || 'hello'); B.grant(B.order.slice(0, to)); const hook = B.onFrame; B.onFrame = null; for (let i = 0; i < 60; i++) { G.step(); await tick(); } G.auto = false; G.ui.toast = () => {}; B.onFrame = hook;
      try { if (S.pet) { G.state.flags.pet = 1; G.state.pet = { hat: S.pet, own: { cap: 1 }, finds: 0 }; G.story.apply(); G.pet.cool = 1e3; } if (S.setup) await E(S.setup)(); if (S.chapter) await B.chapters[S.chapter](); else await E(S.play)(); throw new Error('the scene ended before the cut'); } catch (e) { if (e !== DONE) return { fail: String(e.message), log, k }; } return { log, k };
    }, { S, cut });
    fs.writeFileSync(`${dir}/sfx.json`, JSON.stringify(log.log)); console.log(`${id}: ${n} pictures in ${((Date.now() - T0) / 1000).toFixed(0)} s${log.fail ? ' FAILED ' + log.fail : ''}`);
  }, { w: W / (S.big || 1), h: H / (S.big || 1), dpr: S.big || 1, quality: scout ? 'low' : 'high', port: 7100 + (process.pid % 900) }).catch((e) => console.log(id, 'ERROR', String(e.message).split('\n')[0]));
}
process.exit(0);
