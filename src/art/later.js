import * as THREE from 'three';

/**
 * A geometry that is only made when something looks at it, which is normally the renderer, the first time it is on screen.
 * The game has more than thirty places and sixty people in it, and most of them are hours away when the title appears.
 * `bit`, if there is one, does a small piece of the work and says whether there is more, so it can also be made ahead of time a little per picture.
 */
export class Later extends THREE.BufferGeometry {
  constructor(make, bit) {
    super(); const own = { attributes: this.attributes, index: this.index, userData: this.userData }; this.waiting = true; this.bit = bit;
    const now = () => { for (const k in own) Object.defineProperty(this, k, { value: own[k], writable: true, enumerable: true, configurable: true }); this.waiting = false; this.bit = null; const f = make; make = null; f(this); };
    for (const k in own) Object.defineProperty(this, k, { configurable: true, enumerable: true, get: () => { now(); return this[k]; }, set: (v) => { now(); this[k] = v; } });
  }
  clone() { return new THREE.BufferGeometry().copy(this); }
}
/** Gets on with things nobody has asked for yet: whatever in this group is still waiting, a couple of milliseconds at a time. */
export class Ahead {
  constructor() { this.list = null; this.of = null; }
  look(group) { this.of = group; this.list = []; group.traverse((o) => { if (o.geometry?.waiting) this.list.push(o.geometry); }); }
  /** Returns true while there is something left to do. */
  work(group, ms = 2) {
    if (this.of !== group) this.look(group); const end = performance.now() + ms;
    while (this.list.length) { const g = this.list[this.list.length - 1]; if (!g.waiting) { this.list.pop(); continue; } if (!g.bit || !g.bit()) { void g.attributes; this.list.pop(); } if (performance.now() > end) return true; } return false;
  }
}
