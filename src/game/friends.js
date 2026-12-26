import * as THREE from 'three';
import { Actor, PETEY } from '../art/characters.js';
import { M } from '../art/materials.js';
import { I } from '../ui/icons.js';
import { Wardrobe } from './wardrobe.js';
import { encode, decode, clean, HZ, LIMIT } from './racecode.js';
import { linkTo } from './links.js';

const MOVES = ['move', 'jump', 'fall', 'roll', 'dive', 'glide', 'wall', 'flip'], KEEP = 12;
/** Writes down where Petey is five times a second while the clock runs. */
export class Recorder {
  reset() { this.p = []; this.m = []; this.c = []; this.was = null; this.long = false; }
  hoop(t) { this.c.push(Math.floor(t * 100 + 1e-6)); }
  put(a, S, P) { this.p.push([a[0] - S.R.ox, a[1], a[2]].map((v) => Math.round(v * 20))); this.m.push(Math.max(0, MOVES.indexOf(P.actor.state))); }
  /** Called before the clock moves on: S.t is the time of the last frame and Petey is already where he is now. */
  step(S, P, dt) { const b = [P.pos.x, P.pos.y, P.pos.z], a = this.was || b; this.was = b; if (!this.p.length) this.put(a, S, P); for (let t = this.p.length / HZ; t <= S.t + dt + 1e-9; t = this.p.length / HZ) { if (this.p.length >= LIMIT - 1) { this.long = true; return; } const k = (t - S.t) / dt; this.put(a.map((v, i) => v + (b[i] - v) * k), S, P); } }
  /** The finished run as a code without a name, or null when it went on for too long. */
  done(S, P, G) { if (this.long || this.p.length < 4 || S.pen > 45) return null; this.put([P.pos.x, P.pos.y, P.pos.z], S, P); const s = G.state, o = s.up; try { return encode({ id: S.id, t: Math.floor((S.t + S.pen) * 100), pen: S.pen / 3, c: this.c, p: this.p, m: this.m, wear: { hat: s.hat, top: s.top, pack: s.pack }, kit: (o.turbo ? 1 : 0) + (o.spring ? 2 : 0), name: '', course: S.COURSES[S.id].course }); } catch { return null; /* an odd run must never keep a race from ending */ } }
}
const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };

export const copyBox = async (box) => { try { await navigator.clipboard.writeText(box.value); return true; } catch { try { box.focus({ preventScroll: true }); box.select(); box.setSelectionRange(0, box.value.length); return document.execCommand('copy'); } catch { return false; } } };
/** The buttons under a message that is ready to go: straight into another app where that is possible, and always the clipboard. */
export const SEND = () => [...(navigator.share ? [{ t: 'Share', v: 'share', gold: 1 }] : []), { t: 'Copy message', v: 'copy', gold: navigator.share ? 0 : 1 }];
export const wireSend = (G, m, box, msg) => {
  const b = [...m.querySelectorAll('.btns .btn')], copy = async () => { const ok = await copyBox(box); if (!m.isConnected) return; if (ok) G.audio.sfx('coin'); msg.classList.toggle('bad', !ok); msg.textContent = ok ? 'Copied! Paste it into a message to a friend.' : 'Press and hold the text above to copy it.'; G.save(); };
  if (navigator.share) b.shift().onclick = async () => { G.audio.sfx('ui'); try { await navigator.share({ text: box.value }); G.save(); } catch (e) { if (e?.name !== 'AbortError') await copy(); /* not allowed in this frame */ } }; b[0].onclick = () => { G.audio.sfx('ui'); return copy(); };
};
/** Everything about racing other people: their ghosts, the codes, and the screens for both. */
export function buildFriends(G, S) {
  const secs = (t) => S.fmt(t / 100) + (t < 6000 ? ' seconds' : ''), ui = G.ui, st = () => G.state, mine = () => (st().runs ||= {}), list = () => (st().friends ||= []), esc = (s) => S.esc(s), F = {}, title = (r) => (r.course ? `“${r.course.name}”` : S.COURSES[r.id].name), KIT = ['', 'Turbo Soles', 'Spring Laces', 'Turbo Soles and Spring Laces'];
  /** Turn a decoded run into something the race can play back. */
  const ready = (r, own) => { const n = r.p.length, p = new Float32Array(n * 3); r.p.forEach((q, i) => p.set(q.map((v) => v / 20), i * 3)); return { ...r, own, shown: own ? 'your own ghost' : r.name || 'A friend', g: { n, p, m: Uint8Array.from(r.m), hz: HZ, t: (n - 2) / HZ, c: r.c.map((t) => t / 100) } }; };
  let act = null, dress, tag = null; const V = new THREE.Vector3();
  /** The other Petey, made the first time somebody races him. */
  F.actor = (r) => {
    if (!act) { const mat = M.skin.clone(); mat.onBeforeCompile = M.skin.onBeforeCompile; mat.customProgramCacheKey = M.skin.customProgramCacheKey; mat.transparent = true; mat.opacity = 0.84; mat.emissive.set(0x3f7cff); mat.emissiveIntensity = 0.15; mat.depthWrite = true; act = new Actor(PETEY); act.mesh.material = mat; act.mesh.castShadow = false;
      /* his outline is filled in invisibly after the world and before his face, so nobody can see his eyes through the back of his head */
      const pre = mat.clone(); pre.onBeforeCompile = mat.onBeforeCompile; pre.customProgramCacheKey = mat.customProgramCacheKey; pre.transparent = false; pre.opacity = 1; pre.colorWrite = false; Object.assign(pre, { polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 24 }); const under = new THREE.SkinnedMesh(act.mesh.geometry, pre); under.bind(act.mesh.skeleton, act.mesh.bindMatrix); under.frustumCulled = act.mesh.frustumCulled; under.renderOrder = 1; act.mesh.parent.add(under); act.face.g.traverse((o) => { if (o.isMesh) o.renderOrder = 2; }); mat.userData.pre = pre; act.group.visible = false; G.engine.scene.add(act.group); act.bal = G.player.makeBalloon(0xffc83d); act.bal.visible = false; act.group.add(act.bal); dress = new Wardrobe(G, act, mat); }
    dress.wear(r.wear); tag ||= ui.el.appendChild(el('<div class="gname hide"></div>')); tag.textContent = r.own ? 'You, earlier' : r.shown; return (F.act = act);
  };
  F.label = (p) => { if (!tag) return; G.engine.toScreen(V.set(p?.x || 0, (p?.y || 0) + 1.95, p?.z || 0)); const on = p && V.z < 1 && Math.abs(V.x) < 1.1 && !S.over; tag.classList.toggle('hide', !on); if (on) tag.style.transform = `translate(${((V.x + 1) / 2) * innerWidth}px,${((1 - V.y) / 2) * innerHeight}px) translate(-50%,-100%)`; };
  /** Keep the best run of each race, ready to send. */
  F.keep = (id, code) => { const r = decode(code), old = mine()[id]; if (r?.course) return S.maker.keep(r, code); if (r && (!old || r.t < old.t)) mine()[id] = { t: r.t, code }; };
  F.result = (r, t, ok) => { const e = list().find((q) => q.code === r.code); if (e) { if (!e.you || t < e.you) e.you = t; } if (ok && !r.own) G.ach('friend'); };
  /** Take in whatever was pasted. Returns [message, is it bad]. */
  F.add = (text) => {
    if (!text.trim()) return ['Paste a code into the box first.', true]; const r = decode(text); if (!r) return [/PETEY1/.test(text) ? 'Part of that code is missing or changed. Ask for it to be sent again.' : /PETEYGOLF1/.test(text) ? 'That is a golf hole. Take it to Divot’s hill and choose “Build a hole”.' : /PETEYRIDE1/.test(text) ? 'That is a roller coaster. Take it to the drawing board by the Comet Coaster.' : /PETEYTUNE1/.test(text) ? 'That is a tune. Take it to the board on the main stage.' : 'There is no race code in there. It starts with PETEY1.', true]; const L = list(), i = L.findIndex((q) => q.code === r.code); if (i >= 0) return ['You already have that one.', false]; if (!r.course && !S.COURSES[r.id]) return ['That race is from a newer game.', true];
    L.unshift({ code: r.code, id: r.id, t: r.t, name: r.name, kit: r.kit, ...(r.course ? { course: r.course.name } : {}) }); L.length = Math.min(L.length, KEEP); G.audio.sfx('quest'); G.save(); return [`${r.name || 'A friend'}: ${title(r)} in ${secs(r.t)}. Tap to race!`, false];
  };
  F.message = (code) => { const r = decode(code), name = clean(st().nick || ''); return `${r.course ? `I ran ${title(r)}, a home-made race,` : `I ran ${title(r)}`} in ${secs(r.t)} in Petey: The Festival Between Worlds. Can you beat my ghost? Tap to race it:\n${linkTo(encode({ ...r, name }))}`; };
  const over = (m, v, r) => { G.audio.sfx('ui'); m.remove(); ui.mod = null; r(v); };
  /** The code, ready to copy into a message. */
  F.share = (code, race) => new Promise((done) => {
    const r = decode(code); ui.modal(`<h2>Send this run</h2><p style="margin:4px 0 6px">${esc(title(r))} in ${secs(r.t)}. ${r.course ? 'The whole race goes with it, and your' : 'Your'} ghost comes along in the clothes you wore.</p><label class="lab"><span>Your name</span><input type="text" maxlength="12" autocomplete="off" spellcheck="false" placeholder="Petey"></label><textarea class="code" readonly aria-label="The message to send"></textarea><p class="msg" aria-live="polite"></p>`, [...SEND(), ...(race ? [{ t: 'Race it myself', v: 'race' }] : []), { t: 'Back', v: 0, auto: 1 }]).then(done);
    const m = ui.mod; if (!m) return; const [name, box, msg] = ['input', 'textarea', '.msg'].map((q) => m.querySelector(q)), fill = () => { box.value = F.message(code); }; name.value = st().nick || ''; name.oninput = () => { st().nick = clean(name.value); fill(); msg.textContent = ''; }; fill(); wireSend(G, m, box, msg);
  });
  const board = (lock, note) => new Promise((done) => {
    const L = list(), R = mine(), ids = Object.keys(S.COURSES).filter((id) => R[id]), row = (q, i) => { const l = lock(q.id), d = q.you ? q.you - q.t : 0; return `<div class="rcrow"><button class="rc" data-pal="${i}" ${l ? 'disabled' : ''}>${G.medals.icon(q.you && d <= 0 ? 3 : 0)}<span><b>${esc(q.name || 'A friend')}</b>${q.course ? esc(`“${q.course}”`) : S.COURSES[q.id].name}, ${S.fmt(q.t / 100)}<small>${l || (q.you ? (d <= 0 ? `Beaten by ${S.fmt(-d / 100)} s` : `Still ${S.fmt(d / 100)} s ahead of you`) : q.kit ? `Wearing ${KIT[q.kit]}` : 'Not raced yet')}</small></span></button><button class="rx" data-del="${i}" aria-label="Remove ${esc(q.name || 'this ghost')}">✕</button></div>`; };
    ui.modal(`<h2>Race a friend</h2><div class="add"><textarea placeholder="Paste a code here" aria-label="A friend’s race code" autocomplete="off" spellcheck="false"></textarea><button class="btn small gold" data-add>Add</button></div><p class="msg ${note?.[1] ? 'bad' : ''}" aria-live="polite">${esc(note?.[0] || '')}</p>${L.length ? `<div class="sec">Ghosts to race</div><div class="rcs">${L.map(row).join('')}</div>` : ''}<div class="sec">Send your best run</div>${ids.length ? `<div class="rcs">${ids.map((id) => `<button class="rc" data-run="${id}">${I.shoe}<span><b>${S.COURSES[id].name}</b>${S.fmt(R[id].t / 100)}<small>Tap for the code</small></span></button>`).join('')}</div>` : '<p style="margin:0 0 12px;font-size:16px">Finish any of Swift’s races and your run is kept here, ready to send.</p>'}`, [{ t: 'Back', v: null, auto: 1 }]).then(done);
    const m = ui.mod; if (!m) return; const box = m.querySelector('textarea'); m.querySelector('[data-add]').onclick = () => over(m, { note: F.add(box.value) }, done); m.querySelectorAll('[data-pal]').forEach((b) => (b.onclick = () => over(m, { race: L[+b.dataset.pal].code }, done))); m.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { const [q] = L.splice(+b.dataset.del, 1); G.save(); over(m, { note: [`${q.name || 'That'} ghost is gone.`, false] }, done); })); m.querySelectorAll('[data-run]').forEach((b) => (b.onclick = () => over(m, { share: R[b.dataset.run].code }, done)));
  });
  /** The whole screen. Resolves with a run to race, or null. */
  F.open = async (lock) => { for (let note = null; ;) { const v = await board(lock, note); note = null; if (!v) return null; if (v.note) { note = v.note; continue; } if (v.share) { if ((await F.share(v.share, true)) === 'race') return ready(decode(v.share), true); continue; } const r = decode(v.race); if (r) return ready(r); note = ['That ghost has faded. Add the code again.', true]; } };
  F.ready = ready; F.decode = decode; F.encode = encode; return F;
}
