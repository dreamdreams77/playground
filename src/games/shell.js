import * as THREE from 'three';
import { clamp, damp } from '../core/util.js';

/** Common frame for every minigame: mode switch, score bar, countdown, reticle, quitting and results. */
export class Mini {
  constructor(G, { hint = '', reticle = false, touchHint } = {}) { this.G = G; this.t = 0; this.state = 'ready'; this.hint = (G.input.touch && touchHint) || hint; this.useRet = reticle; this.aim = { x: 0, y: 0 }; this.pills = {}; this.done = false; this.ray = new THREE.Raycaster(); this.fireCd = 0; }
  open() {
    const G = this.G; this.done = false; this.state = 'ready'; this.asking = false; this.pills = {}; G.setMode('minigame'); G.player.ctrl = false; G.mini = this; const m = (this.el = G.ui.$('#mg')); m.classList.remove('hide'); m.innerHTML = `<div id="mgtop"></div><button class="ib" id="mgx" aria-label="Leave the game">✕</button><div id="mghint"></div>${this.useRet ? '<div class="ret"></div>' : ''}`; this.$ = (s) => m.querySelector(s); this.$('#mghint').textContent = this.hint; this.$('#mgx').onclick = (e) => { e.stopPropagation(); this.askQuit(); }; this.ret = this.$('.ret'); clearTimeout(this.ht);
  }
  close() { const G = this.G; this.done = true; this.el.classList.add('hide'); this.el.innerHTML = ''; G.mini = null; G.player.ctrl = true; G.camera.release(0.7); G.player.setEmote(null); G.player.lockEmote = false; G.setMode('play'); }
  pill(k, v) { let e = this.pills[k]; if (!e || !e.isConnected) { e = this.pills[k] = document.createElement('span'); e.className = 'pill'; this.$('#mgtop').append(e); } if (e._v !== v) { e._v = v; e.innerHTML = v; } }
  /** Floating score text at a world or screen position. */
  pop(p, text, col) { const e = document.createElement('div'); e.className = 'pops'; e.textContent = text; if (col) e.style.color = col; let x, y; if (p.z !== undefined) { const v = this.G.engine.toScreen(new THREE.Vector3(p.x, p.y, p.z)); x = v.x; y = v.y; } else { x = p.x; y = p.y; } e.style.left = ((x + 1) / 2) * 100 + '%'; e.style.top = ((1 - y) / 2) * 100 + '%'; this.el.append(e); setTimeout(() => e.remove(), 800); }
  async count() { this.state = 'count'; const n = (this.go = (this.go || 0) + 1); for (const t of ['3', '2', '1']) { this.big(t); this.G.audio.sfx('tick'); await this.G.clock.wait(0.6); if (this.done || this.state !== 'count' || n !== this.go) return; } this.big('GO!'); this.G.audio.sfx('bell'); this.state = 'play'; this.t = 0; this.G.input.flush(); }
  big(t) { this.$('.cnt')?.remove(); const e = document.createElement('div'); e.className = 'cnt'; e.textContent = t; if (e.textContent.length > 3) e.style.fontSize = Math.min(130, (innerWidth * 2) / e.textContent.length) + 'px'; this.el.append(e); setTimeout(() => e.remove(), 620); }
  /** Something worth saying in the middle of a game, with a smaller line under it. */
  call(t, sub) { this.el.querySelector('.pcall')?.remove(); const e = document.createElement('div'); e.className = 'pcall'; e.textContent = t; if (sub) { const s = document.createElement('small'); s.textContent = sub; e.append(s); } this.el.append(e); setTimeout(() => e.remove(), 1700); }
  async askQuit() { if (this.asking || this.state === 'over') return; this.asking = true; const v = await this.G.ui.modal('<h2>Leave the game?</h2>', [{ t: 'Keep playing', v: 0, gold: 1 }, { t: 'Leave', v: 1 }]); this.asking = false; this.G.input.flush(); if (v) { this.state = 'over'; this.quit?.(); this.resolve?.({ quit: true }); } }
  finish(r) { if (this.state === 'over') return; this.state = 'over'; this.resolve?.(r); }
  /** Runs one attempt; resolves with the result passed to finish(). */
  attempt() { return new Promise((r) => { this.resolve = r; this.count(); }); }
  update(dt) {
    const i = this.G.input; this.fireCd -= dt; if (i.hit('pause')) this.askQuit(); if (this.useRet) this.reticle(dt); if (this.state === 'play') { this.t += dt; this.play?.(dt); } this.always?.(dt); if (!this.keepTaps) i.taps.length = 0; for (const k in i.edge) if (!this.keepEdge) i.edge[k] = false;
  }
  /** Reticle follows the pointer, or the arrow keys / stick; a tap, click, Space or E fires. */
  reticle(dt) {
    const i = this.G.input, a = i.axis(true), A = this.aim; if (a.x || a.y) { const s = 1.5 * dt; A.x = clamp(A.x + a.x * s, -0.95, 0.95); A.y = clamp(A.y - a.y * s * 1.4, -0.9, 0.9); this.keys = true; } else if (!this.keys || i.ptr.x !== this._px || i.ptr.y !== this._py) { A.x = i.ptr.x; A.y = i.ptr.y; this.keys = false; } this._px = i.ptr.x; this._py = i.ptr.y;
    this.ret.style.transform = `translate(${((A.x + 1) / 2) * innerWidth}px,${((1 - A.y) / 2) * innerHeight}px)`; if (this.state !== 'play') return; for (const t of i.taps.splice(0)) { A.x = t.x; A.y = t.y; if (this.fireCd <= 0) this.fire(A); } if ((i.hit('jump') || i.hit('use')) && this.fireCd <= 0) this.fire(A);
  }
  cast(a = this.aim) { this.ray.setFromCamera(new THREE.Vector2(this.G.mirror ? -a.x : a.x, a.y), this.G.engine.cam); return this.ray.ray; }
}
/** Runs a minigame with retry until the player is finished with it. */
export async function runMini(G, mini, { win, title, lines, medal, song, score = (q) => q.score, mark = score }) {
  if (song) { const o = G.musicOverride; G.musicOverride = song; G.audio.music('stage', null, 0.5); G.music(); mini.song0 = o; } mini.live = false; mini.open(); await mini.setup?.(); let won = false, r, top = null; for (;;) {
    mini.reset?.(); mini.live = true; r = await mini.attempt(); if (r.quit) break; const ok = win(r); if (!top || (ok && !win(top)) || (ok === win(top) && score(r) > score(top))) top = r; const mline = medal ? G.medals.note(medal, mark(r)) : ''; if (ok) { won = true; G.audio.sfx('cheer'); G.audio.sfx('quest'); } else G.audio.sfx('no'); await G.clock.wait(0.5); const again = await G.ui.modal(`<h2>${title(r, ok)}</h2>${lines(r, ok)}${mline}`, [ok ? { t: 'Done', v: 0, gold: 1, auto: 1 } : { t: 'Try again', v: 1, gold: 1 }, ok ? { t: 'Play again', v: 1 } : { t: 'Leave', v: 0, auto: 1 }]); if (!again) break;
  } mini.teardown?.(); mini.close(); if (song) { G.musicOverride = mini.song0 ?? null; G._mv = -1; G.music(); } return { ...(top || r), won };
}
