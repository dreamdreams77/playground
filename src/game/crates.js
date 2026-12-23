import * as THREE from 'three';
import { Builder } from '../art/builder.js';
import { PAL } from '../world/props.js';

let model;
const build = () => { const b = new Builder({ phys: null, lights: [], atlas: null }, 'loot'), g = new THREE.Group(), s = 0.96, e = 0.13; b.box(0, 0.02, 0, 0.84, 0.86, 0.84, 0x8a4fc0, { c2: 0x4a2480 }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * (s / 2 - e / 2), 0, z * (s / 2 - e / 2), e, 0.92, e, PAL.gold, { mat: 'metal' }); for (const y of [0, 0.79]) for (const q of [-1, 1]) { b.box(0, y, q * (s / 2 - e / 2), s, e, e, PAL.gold, { mat: 'metal' }); b.box(q * (s / 2 - e / 2), y, 0, e, e, s, PAL.gold, { mat: 'metal' }); } for (const [x, z, w] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) b.star(x * 0.44, 0.45, z * 0.44, 0.2, 0xffe6a0, { t: 0.1, mat: 'glow', i: 1.1, yaw: w }); b.star(0, 0.9, 0, 0.26, 0xffe6a0, { t: 0.08, mat: 'glow', i: 1.1, rx: -Math.PI / 2 }); b.finish(g); return g; };
/** Star crates: too sturdy for a stomp, but one ground slam bursts them. Some hide a record. */
export class Crates {
  constructor(G) { this.G = G; this.list = []; G.bus.on('pound', (p) => { for (const c of this.list) if (c.R === G.region && !this.open(c) && Math.hypot(c.x - p.x, c.z - p.z) < 1.75 && Math.abs(c.y - p.y) < 1.4) this.smash(c); }); G.tickers.push(() => this.teach()); }
  open(c) { return !!this.G.state.got[c.id]; }
  add(R, id, x, y, z, { n = 4, yaw = 0.3, heart } = {}) { model ||= build(); const g = model.clone(); g.position.set(x + R.ox, y, z + R.oz); g.rotation.y = yaw; R.add(g); const c = { R, id: `cr_${id}`, g, n, heart, x: x + R.ox, y, z: z + R.oz, col: this.G.phys.box(x + R.ox, y, z + R.oz, 0.94, 0.94, 0.94, yaw, { cam: false }) }; this.list.push(c); return c; }
  /** Match the world to the save. */
  apply() { for (const c of this.list) { const o = this.open(c); c.g.visible = !o; c.col.enabled = !o; } }
  smash(c) {
    const G = this.G, p = { x: c.x, y: c.y + 0.5, z: c.z }; G.state.got[c.id] = 1; c.g.visible = false; c.col.enabled = false; G.audio.sfx('crack'); G.audio.sfx('coin', 4); G.fx.burst(p, { n: 26, color: [0x9a5ad8, 0xffc84a, 0x5a2c98], speed: 5.5, size: 0.34, life: 0.9, grav: 12, up: 3 }); G.items.spill(p.x, p.y + 0.4, p.z, c.n); if (c.heart && G.player.hp < G.player.maxHp) { G.player.hp++; G.audio.sfx('heart'); G.ui.hud(); } G.bus.emit('smash', c); G.save();
  }
  /** The first crate Petey walks up to explains itself. */
  teach() { const G = this.G; if (G.mode !== 'play' || G.state.flags.slam || (this.w = (this.w || 0) + 1) % 20) return; const p = G.player.pos; for (const c of this.list) if (c.R === G.region && !this.open(c) && Math.hypot(c.x - p.x, c.z - p.z) < 3 && Math.abs(c.y - p.y) < 2) { G.state.flags.slam = 1; G.ui.toast('A star crate!', G.slamHint(), 'slam', 8000); return; } }
}

const PARK = [['gate', -12, 92], ['plaza', 19, 55], ['plaza2', -19, 20], ['midway', -24, 46.5], ['arcade', 80, 30], ['food', 68, -13], ['food2', 30, 14], ['wheel', -77, 8], ['wheel2', -44, -10], ['coaster', 74, -52], ['coaster2', 46, -44], ['path', -66, -66], ['back', -26, -124], ['back2', 27, -118], ['arena', -27, -66]];
export function buildCrates(G) {
  const C = (G.crates = new Crates(G)), { park, isles, maze } = G.regions; PARK.forEach(([id, x, z], i) => C.add(park, id, x, 0, z, { n: 4 + (i % 3), yaw: i * 0.7, heart: i % 4 === 1 })); C.add(isles, 'isle1', 49.2, 6.2, -41.9, { n: 6, heart: true }); C.add(isles, 'isle2', 51.6, 17, -65.6, { n: 6, heart: true }); C.add(maze, 'maze', 12, 0, 0.6, { n: 5 }); C.add(maze, 'maze2', -6, 0, -12.6, { n: 5, heart: true });
  G.enemies.add(maze, 6, 0.1, -18, { kind: 'spiky', rad: 1.3, leash: 2.4 }); G.enemies.add(maze, 0, 0.1, -24, { kind: 'hopper', rad: 1.2, leash: 2.4 });
  G.bus.on('smash', () => { if (C.list.filter((c) => C.open(c)).length >= 10) G.ach('smash'); }); const A = G.story.apply; G.story.apply = () => { A(); C.apply(); }; return C;
}
