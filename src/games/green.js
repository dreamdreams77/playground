import * as THREE from 'three';
import { Mini } from './shell.js';
import { clamp } from '../core/util.js';
import { C } from '../core/putt.js';
import { BITS, CORNER, GRASS, H, HEDGE, SAND, W, WATER, move, put, turn, type } from '../core/green.js';

const g = (d) => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`, ICON = {
  grass: g('<rect x="5" y="5" width="22" height="22" rx="3" fill="#3fb86a" stroke="none"/><path d="M11 22l1-6M16 22v-9M21 22l-1-6" stroke="#d8ffe0"/>'), hedge: g('<rect x="5" y="9" width="22" height="15" rx="5" fill="#1f7a44"/><path d="M5 14q5.500 4 11 0t11 0"/>'), corner: g('<path d="M27 5v22H5z" fill="#3fb86a"/><path d="M27 5L5 27" stroke="#ffe08a" stroke-width="4"/>'), hill: g('<path d="M3 24q13-24 26 0z" fill="#3fb86a"/>'), ramp: g('<path d="M4 25L27 11v14z" fill="#3fb86a"/>'),
  mill: g('<path d="M12 27l2-12h4l2 12z" fill="#e0456a"/><path d="M16 14L8 6M16 14l8-8M16 14l-9 7M16 14l9 7"/>'), tunnel: g('<path d="M4 26a12 12 0 0 1 24 0z" fill="#6a4a8a"/><path d="M11 26a5 5 0 0 1 10 0z" fill="#120a24"/>'), drum: g('<path d="M13 17h6v9h-6z" fill="#fff"/><path d="M5 17a11 9 0 0 1 22 0z" fill="#ff5f7a"/>'), arrow: g('<path d="M7 9l7 7-7 7M17 9l7 7-7 7" stroke="#ffe04a" stroke-width="4"/>'), sand: g('<rect x="5" y="5" width="22" height="22" rx="3" fill="#f0d8a0" stroke="none"/><path d="M9 12q3.500-3 7 0t7 0M9 20q3.500-3 7 0t7 0" stroke="#b8905a"/>'), ghost: g('<path d="M8 26V14a8 8 0 0 1 16 0v12l-4-3-4 3-4-3z" fill="#e8e0ff"/><path d="M13 14v2M19 14v2" stroke="#2a1c4a"/>'),
  water: g('<rect x="5" y="5" width="22" height="22" rx="3" fill="#2a66d8" stroke="none"/><path d="M9 13q3.500-3 7 0t7 0M9 20q3.500-3 7 0t7 0" stroke="#bfe4ff"/>'), tee: g('<path d="M11 13h10l-3.500 5v8h-3v-8z" fill="#ffe08a"/><circle cx="16" cy="8" r="4" fill="#fff"/>'), cup: g('<ellipse cx="15" cy="25" rx="8" ry="3" fill="#140a20"/><path d="M15 25V5"/><path d="M15 5l11 4-11 5z" fill="#ff4f7a"/>') };
/** What there is to choose from, in this order. */
export const TOOLS = [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0].map((t) => ({ id: BITS[t].id, name: BITS[t].name, t })), { id: 'tee', name: 'Tee', at: 't' }, { id: 'cup', name: 'Hole', at: 'o' }];
const PAINT = [GRASS, HEDGE, SAND, WATER], Q = (q) => ({ g: q.g.slice(), t: q.t, o: q.o, by: q.by, s: q.s, b: q.b });

/** The big tray from above, and a shelf of things to put on it. */
export class Digger extends Mini {
  constructor(G) { super(G, {}); this.keepTaps = false; this.E = G.regions.golf.refs; this.sel = 0; this.cur = 9 * W + 3; this.turns = {}; this.past = []; }
  session(q, on) {
    const G = this.G, P = G.player; this.q = q; this.on = on; this.open(); this.live = true; this.state = 'play'; this.keepEdge = false; P.hidden = false; P.lockEmote = true; P.setEmote('sit', 'happy'); this.el.classList.add('making', 'digging'); this.$('#mgx').onclick = (e) => { e.stopPropagation(); this.leave(); }; this.E.flag.visible = true; this.E.live = -1; this.wet = G.input.ptr.down;
    const d = document.createElement('div'); d.id = 'pieces'; d.innerHTML = `<p aria-live="polite"></p><div class="pcs">${TOOLS.map((p, i) => `<button data-i="${i}" aria-label="${p.name}">${ICON[p.id]}<span>${p.name}</span></button>`).join('')}</div>`; const u = document.createElement('div'); u.id = 'boardbar'; u.innerHTML = '<button class="btn small gold" data-k="play">Play it</button><button class="btn small" data-k="undo">Undo</button><button class="btn small" data-k="more">More</button>'; this.el.append(u, d); this.msg = d.querySelector('p');
    d.querySelectorAll('[data-i]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); this.choose(+b.dataset.i); })); u.querySelectorAll('[data-k]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); this.act(b.dataset.k); }));
    if (!this.box) { const E = C / 2 - 0.04, L = new THREE.BufferGeometry().setFromPoints([[-E, -E], [E, -E], [E, E], [-E, E]].map(([x, z]) => new THREE.Vector3(x, 0, z))); this.box = new THREE.LineLoop(L, new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false })); this.box.renderOrder = 9; const pts = [], w = (W * C) / 2, h = (H * C) / 2; for (let i = 0; i <= W; i++) pts.push(new THREE.Vector3(-w + i * C, 0, -h), new THREE.Vector3(-w + i * C, 0, h)); for (let j = 0; j <= H; j++) pts.push(new THREE.Vector3(-w, 0, -h + j * C), new THREE.Vector3(w, 0, -h + j * C)); this.net = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false })); this.net.position.y = -0.36; for (const m of [this.box, this.net]) this.E.own.g.add(m); }
    this.box.visible = this.net.visible = true; this.fresh(); this.pointer = false; return new Promise((r) => { this.resolve = r; });
  }
  leave() { if (this.state === 'over') return; this.state = 'over'; this.G.audio.sfx('back'); this.shut(); this.resolve(null); }
  shut() { this.pin = null; this.G.player.lockEmote = false; this.el.classList.remove('making', 'digging'); this.box.visible = this.net.visible = false; }
  fresh() { const c = (this.c = this.E.own.set(this.q)); this.E.flag.position.set(this.E.own.X + c.cup[0], 0, this.E.own.Z + c.cup[1]); this.ui(); }
  ui() { this.el.querySelectorAll('[data-i]').forEach((b, i) => { b.classList.toggle('sel', i === this.sel); b.setAttribute('aria-pressed', i === this.sel); }); this.$('[data-k=undo]').disabled = !this.past.length; this.pill('p', `Par ${this.c.par}`); if (this.q.b) this.pill('b', `Best: ${this.q.b}`); else { this.pills.b?.remove(); delete this.pills.b; } this.say(this.hintText()); }
  hintText() { const p = TOOLS[this.sel], c = this.c; return c.loose.length ? 'That tunnel needs another end.' : c.far(0, 0) === 99 ? 'There is no way to the hole yet.' : p.at ? 'Tap a square to move it there.' : BITS[p.t].turns ? 'Tap a square to put it down. Tap it again to turn it.' : 'Tap a square, or draw with your finger.'; }
  say(t, bad) { this.msg.textContent = t; this.msg.classList.toggle('bad', !!bad); }
  choose(i) { if (this.state !== 'play') return; this.sel = i; this.G.audio.sfx('ui'); this.ui(); }
  /** Whatever is in hand goes on this square. again: the finger was already down. */
  place(k, again) {
    const q = this.q, p = TOOLS[this.sel], A = this.G.audio; if (k < 0 || this.state !== 'play') return; this.cur = k; if (again && (p.at || !PAINT.includes(p.t))) return; const was = Q(q); let bad = '';
    if (p.at) { if (q[p.at] === k) return; bad = move(q, p.at, k); } else { const v = q.g[k], n = BITS[p.t].turns; if (type(v) === p.t) { if (!n || again) return; const r = (turn(v) + 1) % n; this.turns[p.t] = r; bad = put(q, k, p.t, r); } else { if ((k === q.t || k === q.o) && again) return; bad = put(q, k, p.t, this.turns[p.t] ?? (p.t === CORNER ? this.guess(k) : 0)); } }
    if (bad) { Object.assign(q, was); A.sfx('no'); this.say(bad, 1); return; } this.past.push(was); if (this.past.length > 80) this.past.shift(); this.on.change?.(); this.fresh(); A.sfx(p.t === WATER ? 'drip' : 'pop', 0.3 + (this.past.length % 6) * 0.1); const e = this.spot(k); this.G.fx.burst({ x: e[0], y: 0.4, z: e[1] }, { n: 7, color: p.t === WATER ? [0x9ad0ff, 0xffffff] : [0xffffff, 0xffe08a], kind: 1, speed: 2.2, size: 0.22 });
  }
  /** The first corner on a lawn cuts off the side that has nothing next to it. */
  guess(k) { const i = k % W, j = Math.floor(k / W), T = (a, b) => (a < 0 || b < 0 || a >= W || b >= H ? 0 : type(this.q.g[b * W + a])), u = T(i, j - 1), d = T(i, j + 1), l = T(i - 1, j), r = T(i + 1, j); return !u && !l ? 0 : !u && !r ? 1 : !d && !r ? 2 : !d && !l ? 3 : 0; }
  act(k) {
    if (this.state !== 'play') return; const A = this.G.audio, q = this.q; if (k === 'undo') { const w = this.past.pop(); if (!w) return A.sfx('no'); Object.assign(q, w); this.on.keep?.(); A.sfx('back'); this.fresh(); } else if (k === 'more') { A.sfx('ui'); this.on.more(); } else if (k === 'play') { if (this.c.far(0, 0) === 99) { A.sfx('no'); this.say(this.c.loose.length ? 'That tunnel needs another end.' : 'There is no way to the hole yet.', 1); return; } A.sfx('bell'); this.state = 'over'; this.shut(); this.resolve('play'); }
  }
  spot(k) { const b = this.E.own.base; return [b.x + ((k % W) - (W - 1) / 2) * C, b.z + (Math.floor(k / W) - (H - 1) / 2) * C]; }
  /** Which square is under the finger? */
  under(p) { const r = this.cast(p), b = this.E.own.base, t = -r.origin.y / r.direction.y; if (!(t > 0)) return -1; const x = r.origin.x + r.direction.x * t - b.x, z = r.origin.z + r.direction.z * t - b.z, i = Math.floor(x / C + W / 2), j = Math.floor(z / C + H / 2); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; }
  update(dt) {
    const G = this.G, i = G.input, port = innerHeight > innerWidth; if (this.state === 'play') {
      if (i.hit('pause')) { this.leave(); return; } const p = i.ptr; if (!p.down) { this.wet = false; this.last = -1; } else if (!this.wet) { const k = this.under(p); if (k !== this.last) { if (k >= 0) { this.pointer = true; this.place(k, this.last >= 0); } this.last = k; } }
      /* keys: the arrows walk about, Space puts it down */ const a = i.axis(true), X = Math.abs(a.x) > 0.5 ? Math.sign(a.x) * i.flip : 0, Y = Math.abs(a.y) > 0.5 ? Math.sign(a.y) : 0; if (X || Y) { this.wait = (this.wait || 0) - dt; if (this.wait <= 0) { this.wait = this.going ? 0.13 : 0.32; this.going = 1; let x = this.cur % W, y = Math.floor(this.cur / W); if (port) { x += X; y += Y; } else { y -= X; x += Y; } x = clamp(x, 0, W - 1); y = clamp(y, 0, H - 1); this.cur = y * W + x; this.pointer = false; G.audio.sfx('tick'); } } else { this.wait = 0; this.going = 0; }
      if (i.hit('jump')) { this.pointer = false; this.place(this.cur); } if (i.hit('camL') || i.zoom < 0) this.choose((this.sel + TOOLS.length - 1) % TOOLS.length); if (i.hit('camR') || i.zoom > 0) this.choose((this.sel + 1) % TOOLS.length); if (i.hit('roll')) this.act('undo'); if (i.hit('use')) this.act('play'); if (i.hit('journal')) this.act('more');
    }
    const [x, z] = this.spot(this.cur), b = this.E.own.base; this.T = (this.T || 0) + dt; this.box.position.set(x - b.x, 0.68 + Math.sin(this.T * 5) * 0.04, z - b.z); this.box.visible = this.state === 'play'; if (this.state === 'play') this.pin = [b.x - (W * C) / 2 - 0.3, -0.12, b.z + ((H * C) / 2 - 0.5) * (port ? -1 : 1)]; this.py = port ? 0.7 : 2.2;
    this.E.pose(9, this.T, dt); this.cam(port); i.taps.length = 0; for (const k in i.edge) i.edge[k] = false;
  }
  /** Straight down, nearly. On a wide screen the tee is on the left. */
  cam(port) {
    const b = this.E.own.base, cam = this.G.engine.cam, r = this.el.getBoundingClientRect(), A = this.$('#boardbar')?.getBoundingClientRect(), B = this.$('#pieces')?.getBoundingClientRect(), top = A ? (A.height > A.width ? 8 : A.bottom - r.top + 6) : 60, low = B ? r.bottom - B.top + 4 : 90, vh = Math.max(80, r.height - top - low), w = W * C + 1.1, h = H * C + 1.1, t = Math.tan(((cam.fov || 50) * Math.PI) / 360), [sx, sy] = port ? [w, h] : [h, w], f = Math.max(((sy * 0.98) / 2 / t) * (r.height / vh), sx / 2 / t / (r.width / r.height)) + 0.8, off = ((low - top) / 2 / r.height) * 2 * t * f, q = 0.2;
    const cx = port ? 0 : off, cz = port ? off : 0; this.cp = port ? [b.x + cx, f * Math.cos(q), b.z + cz + f * Math.sin(q)] : [b.x + cx + f * Math.sin(q), f * Math.cos(q), b.z + cz]; this.cl = [b.x + cx, 0, b.z + cz]; if (this.G.camera.shot?.own !== this) { this.G.camera.to(() => this.cp, () => this.cl, 0); this.G.camera.shot.own = this; } this.G.focusAt = new THREE.Vector3(b.x, 0, b.z);
  }
}
