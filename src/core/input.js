import { clamp } from './util.js';
/** Unified keyboard + mouse, touch and gamepad input. Game code only reads the abstract state here. */
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'walk', ShiftRight: 'walk', KeyE: 'use', Enter: 'use', KeyF: 'use', KeyR: 'roll', KeyX: 'roll', KeyJ: 'journal', Tab: 'journal', KeyM: 'map', Escape: 'pause', KeyP: 'pause', KeyI: 'bag', KeyV: 'photo', KeyT: 'dance', KeyQ: 'camL', KeyC: 'camR', Digit1: 'chord0', Digit2: 'chord1', Digit3: 'chord2' };

export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.held = {}; this.edge = {}; this.raw = []; this.taps = []; this.ptr = { x: 0, y: 0, down: false };
    this.stick = { x: 0, y: 0, on: false }; this.lookX = 0; this.lookY = 0; this.zoom = 0;
    this.touch = matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window; document.body.classList.toggle('touch', !!this.touch);
    this.mode = 'play'; this.shaky = true; this.byPad = false; this.sens = 1; this.invertY = false; this.onLockLost = null; this.lookIdle = 10; this.flip = 1; /* -1 in the backwards festival */
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; /* the browser's own shortcuts */ this.byPad = false; if (e.target.matches?.('input,select,textarea') || (this.mode !== 'play' && /^(Space|Enter|Tab)$/.test(e.code) && e.target.matches?.('button'))) return;
      const a = KEYS[e.code]; if (a || e.code.startsWith('Digit')) e.preventDefault();
      if (e.repeat) return; if (a) this.press(a); this.raw.push(e.code); if (this.touch && a) this.setTouch(false);
    });
    addEventListener('keyup', (e) => { const a = KEYS[e.code]; if (a) this.held[a] = false; });
    addEventListener('blur', () => { this.held = {}; this.stick.x = this.stick.y = 0; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    addEventListener('pointermove', (e) => this.moveP(e));
    addEventListener('pointerup', (e) => this.up(e)); addEventListener('pointercancel', (e) => this.up(e));
    canvas.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === canvas; if (this.locked && !l && this.mode === 'play') this.onLockLost?.(); this.locked = l; });
    this.lookId = null;
  }
  setTouch(on) { this.touch = on; document.body.classList.toggle('touch', on); }
  press(a) { this.held[a] = true; this.edge[a] = true; }
  release(a) { this.held[a] = false; }
  /** True once per press. */
  hit(a) { if (this.edge[a]) { this.edge[a] = false; return true; } return false; }
  flush() { this.edge = {}; this.raw.length = 0; this.taps.length = 0; }
  ndc(e) { const r = this.canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1, px: e.clientX - r.left, py: e.clientY - r.top }; }
  down(e) {
    this.byPad = false;
    if (e.pointerType === 'touch' && !this.touch) this.setTouch(true);
    Object.assign(this.ptr, this.ndc(e)); this.ptr.down = true; this.ptr.id = e.pointerId;
    if (this.mode !== 'play') { this.taps.push(this.ndc(e)); return; }
    if (e.button === 2) { this.press('roll'); this.held.roll = false; return; } if (e.pointerType === 'mouse') { try { const p = this.canvas.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* not allowed in this frame */ } }
    this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY;
  }
  moveP(e) {
    if (this.ptr.down ? e.pointerId === this.ptr.id : e.target === this.canvas) Object.assign(this.ptr, this.ndc(e));
    if (this.mode !== 'play') return;
    let dx = 0, dy = 0, k = 0.0026;
    if (this.locked) { dx = e.movementX; dy = e.movementY; }
    else if (e.pointerId === this.lookId) { dx = e.clientX - this.lx; dy = e.clientY - this.ly; this.lx = e.clientX; this.ly = e.clientY; k = e.pointerType === 'touch' ? 0.0062 : 0.005; }
    else return;
    this.lookX += clamp(dx, -150, 150) * k * this.sens * this.flip; this.lookY += clamp(dy, -150, 150) * k * this.sens * (this.invertY ? -1 : 1); if (dx || dy) this.lookIdle = 0;
  }
  up(e) { if (e.pointerId === this.lookId) this.lookId = null; if (e.pointerId === this.ptr.id) this.ptr.down = false; }
  /** The controller in use, whichever socket it is in. */
  pad() { let L; try { L = navigator.getGamepads?.(); } catch { return null; /* not allowed in this frame */ } if (!L) return null; let any = null; for (const p of L) if (p?.connected) { if (p.mapping === 'standard') return p; any ||= p; } return any; }
  /** Shake the controller: k from 0 to 1. A small shake never cuts a bigger one short. */
  rumble(k, ms = 120, buzz = k) { if (!this.shaky || !this.byPad || k <= 0.02) return; const now = performance.now(); if (this._ru && now < this._ru.end && this._ru.k > k) return; const a = this.pad()?.vibrationActuator; if (!a?.playEffect) return; this._ru = { k, end: now + ms }; try { a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: clamp(k), weakMagnitude: clamp(buzz) })?.catch?.(() => {}); } catch { /* a controller without motors */ } }
  poll(dt) {
    this.lookIdle += dt;
    const pad = this.pad(); if (!pad) { if (this._pads) { this._pads = false; for (const k in this._pb) if (this._pb[k] && this._map[k]) this.release(this._map[k]); this._pb = {}; this._pn = {}; if (this._ps) { this.stick.x = this.stick.y = 0; this._ps = 0; } } return; } /* it went to sleep with the stick held over */ this._pads = true;
    const b = (i) => pad.buttons[i]?.pressed, map = { 0: 'jump', 1: 'roll', 2: 'use', 3: 'journal', 9: 'pause', 8: 'map', 12: 'dance', 4: 'chord0', 5: 'chord1', 7: 'chord2' };
    this._pb ||= {}; this._map = map;
    for (const i of [0, 1, 12, 13, 14, 15]) { if (b(i) && !this._pn?.[i] && this.onPad?.(i)) this._pb[i] = true; (this._pn ||= {})[i] = b(i); } for (const i in map) { if (b(i) && !this._pb[i]) this.press(map[i]); if (!b(i) && this._pb[i]) this.release(map[i]); this._pb[i] = b(i); }
    const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v); const [ax, ay, rx, ry] = pad.axes.map(dz);
    if (ax || ay || this._ps) { this.stick.x = ax; this.stick.y = ay; this._ps = ax || ay; }
    if (ax || ay || rx || ry || pad.buttons.some((q) => q.pressed)) this.byPad = true;
    if (rx || ry) { this.lookX += rx * dt * 2.6 * this.flip; this.lookY += ry * dt * 1.8; this.lookIdle = 0; }
  }
  /** Movement vector in stick space: x right, y down (towards camera). In a mirrored world that is the other way for anything in it; `flat` is for things drawn on the screen itself. */
  axis(flat) {
    const h = this.held, f = flat ? 1 : this.flip; let x = ((h.right ? 1 : 0) - (h.left ? 1 : 0)) * f, y = (h.down ? 1 : 0) - (h.up ? 1 : 0);
    if (x || y) { const l = Math.hypot(x, y), s = h.walk ? 0.45 : 1; return { x: (x / l) * s, y: (y / l) * s }; }
    return { x: this.stick.x * f, y: this.stick.y };
  }
}
