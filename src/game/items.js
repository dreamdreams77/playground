import * as THREE from 'three';
import { Builder } from '../art/builder.js';
import { M, festivalize } from '../art/materials.js';
import { glowSprite } from '../art/fx.js';
import { TAU, detail } from '../core/util.js';
import { COINS, STARS } from './places.js';

let coinMat, coinGeo;
function coin(R) {
  if (coinGeo) return; const b = new Builder({ phys: null, lights: [], atlas: null }, 'coin'); b.cyl(0, 0, 0, 0.27, 0.07, 0xffc02e, { rx: Math.PI / 2, mid: true, seg: detail.low ? 12 : 20 }); b.torus(0, 0, 0, 0.25, 0.045, 0xffa81a, detail.low ? { seg: 12, rs: 4 } : { seg: 20, rs: 6 }); for (const s of [1, -1]) b.star(0, 0, s * 0.03, 0.14, 0xfff0a0, { t: 0.12, yaw: s > 0 ? 0 : Math.PI }); const g = new THREE.Group(); b.finish(g); coinGeo = g.children[0].geometry;
  coinMat = festivalize(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.28, envMap: M.metal.envMap, envMapIntensity: 1.6 }), { rim: 0.6, paint: 0, key: 'coin', vert: 'float ca=cos(uTime*2.6+instanceMatrix[3].x),sa=sin(uTime*2.6+instanceMatrix[3].x);transformed.xz=mat2(ca,-sa,sa,ca)*transformed.xz;transformed.y+=sin(uTime*2.+instanceMatrix[3].z)*.06;', frag: 'totalEmissiveRadiance+=diffuseColor.rgb*.45;' });
  const o = coinMat.onBeforeCompile; coinMat.onBeforeCompile = (s) => { o(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat cq=cos(uTime*2.6+instanceMatrix[3].x),sq=sin(uTime*2.6+instanceMatrix[3].x);objectNormal.xz=mat2(cq,-sq,sq,cq)*objectNormal.xz;'); };
}
const LOOK = {
  ticket: { r: 0.9, glow: 0xffc040, make(b) { b.box(0, -0.21, 0, 0.72, 0.42, 0.05, 0xffc52e, { mat: 'metal', bevel: 0.02 }); b.box(0, -0.15, 0, 0.56, 0.3, 0.07, 0xffe08a, { mat: 'metal' }); b.star(0, 0, 0, 0.12, 0xff8a1a, { t: 0.6, mat: 'gloss' }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.sph(s * 0.36, -0.15 + i * 0.1, 0, 0.03, 0x8a4a10, { seg: 5 }); }, sfx: 'ticket' },
  star: { r: 0.9, glow: 0x7ad8ff, make(b) { b.torus(0, 0, 0, 0.36, 0.06, 0x5ab8ff, { mat: 'metal' }); b.star(0, 0, 0, 0.26, 0xdff6ff, { mat: 'glow', i: 0.9, t: 0.25 }); }, sfx: 'star' },
  shard: { r: 1, glow: 0xc8d8ff, make(b) { b.cone(0, 0, 0, 0.2, 0.5, 0xd8ecff, { mat: 'metal', seg: 5 }); b.cone(0, 0, 0, 0.2, 0.36, 0xa8c8ff, { mat: 'metal', seg: 5, rx: Math.PI }); b.cone(0, -0.36, 0, 0.2, 0.36, 0xa8c8ff, { mat: 'metal', seg: 5 }); }, sfx: 'ticket' },
  balloon: { r: 1.1, glow: 0xff7ac0, make(b, o) { b.sph(0, 0.25, 0, 0.4, o.c || 0xff5fa8, { mat: 'gloss', s: [1, 1.16, 1], seg: 16 }); b.cone(0, -0.28, 0, 0.09, 0.1, o.c || 0xff5fa8); b.rod([0, -0.25, 0], [0.04, -0.95, 0], 0.012, 0xffffff, { seg: 4 }); b.star(0, 0.28, 0.38, 0.15, 0xffffff, { t: 0.1 }); }, sfx: 'star' },
  clue: { r: 1.0, glow: 0xc08aff, make(b) { b.box(0, -0.28, 0, 0.42, 0.56, 0.04, 0xe8dcff, { mat: 'glow', i: 0.8 }); b.torus(0, 0, 0, 0.42, 0.045, 0xffc84a, { mat: 'metal', s: [0.85, 1.1, 1] }); b.star(0, 0.48, 0, 0.12, 0xffe08a, { mat: 'glow', i: 1.5 }); }, sfx: 'magic' },
  record: { r: 1, glow: 0xff9ae0, make(b, o) { b.cyl(0, 0, 0, 0.36, 0.04, 0x1a1028, { rx: Math.PI / 2, mid: true, mat: 'gloss', seg: 28 }); for (const q of [0.2, 0.27, 0.33]) b.torus(0, 0, 0, q, 0.024, 0x3a2a58, { mat: 'gloss', seg: 26, rs: 4 }); for (const s of [-1, 1]) { b.cyl(0, 0, s * 0.02, 0.14, 0.03, o.c || 0xff5f8a, { rx: Math.PI / 2, mid: true, mat: 'glow', i: 1.0, seg: 18 }); b.star(0, 0, s * 0.04, 0.07, 0xffffff, { t: 0.05, mat: 'glow', i: 1 }); } }, sfx: 'magic' },
  heart: { r: 0.8, glow: 0xff5f7a, make(b) { for (const s of [-1, 1]) b.sph(s * 0.12, 0.08, 0, 0.16, 0xff3f5f, { mat: 'gloss', s: [1, 1, 0.7] }); b.cone(0, -0.28, 0, 0.25, 0.32, 0xff3f5f, { mat: 'gloss', rx: Math.PI, s: 1 }); }, sfx: 'heart', temp: true },
};
/** Collectibles. Coins are instanced; everything else is a small glowing prop. Ids make pickups permanent. */
export class Items {
  constructor(G) { this.G = G; this.sets = {}; this.combo = 0; this.comboT = 0; }
  region(id) { return (this.sets[id] ||= { coins: [], props: [], dyn: [] }); }
  coin(R, x, y, z) { const s = this.region(R.id), id = `${R.id}c${s.coins.length}`; const o = this.G.mirror && COINS[R.id]?.[s.coins.length]; if (o) [x, y, z] = o; s.coins.push({ id, x: x + R.ox, y: y + 0.55, z: z + R.oz, got: this.G.state.got[id] }); }
  line(R, a, b, n, arc = 0) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; this.coin(R, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * arc, a[2] + (b[2] - a[2]) * t); } }
  ring(R, x, y, z, r, n) { for (let i = 0; i < n; i++) this.coin(R, x + Math.sin(i / n * TAU) * r, y, z + Math.cos(i / n * TAU) * r); }
  prop(R, kind, id, x, y, z, o = {}) { if (this.G.mirror && STARS[id]) [x, y, z] = STARS[id]; const L = LOOK[kind], g = new THREE.Group(), b = new Builder(R, kind); L.make(b, o); b.finish(g); const sp = glowSprite(o.c || L.glow, 2.1, 0.55); g.add(sp); g.position.set(x + R.ox, y + 0.8, z + R.oz); R.add(g); const p = { kind, id, g, x: x + R.ox, y: y + 0.8, z: z + R.oz, r: L.r, L, when: o.when, off: L.temp ? 0 : 0 }; p.got = !L.temp && this.G.state.got[id]; g.visible = !p.got; this.region(R.id).props.push(p); return p; }
  build(R) { const s = this.region(R.id); if (!s.coins.length) return; coin(R); const m = new THREE.InstancedMesh(coinGeo, coinMat, s.coins.length), o = new THREE.Object3D(); s.coins.forEach((c, i) => { o.position.set(c.x, c.y, c.z); o.scale.setScalar(c.got ? 0 : 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; m.castShadow = true; R.add(m); s.mesh = m; }
  spill(x, y, z, n = 4) { for (let i = 0; i < n; i++) this.G.fx.burst({ x, y, z }, { n: 1, color: 0xffc040, kind: 1, size: 0.3, speed: 3, life: 0.7 }); this.G.addCoins(n); }
  take(c, i, s) { const G = this.G; c.got = true; G.state.got[c.id] = 1; const o = new THREE.Object3D(); o.scale.setScalar(0); o.updateMatrix(); s.mesh.setMatrixAt(i, o.matrix); s.mesh.instanceMatrix.needsUpdate = true; this.combo = this.comboT > 0 ? this.combo + 1 : 0; this.comboT = 1.2; G.audio.sfx('coin', this.combo); G.fx.burst(c, { n: 7, color: 0xffd860, kind: 1, speed: 2, size: 0.2, life: 0.45, grav: 2 }); G.addCoins(1); }
  update(dt, t) {
    const G = this.G, s = this.sets[G.region.id]; this.comboT -= dt; if (!s) return; const p = G.player.pos, px = p.x, py = p.y + 0.65, pz = p.z, mag = 0.75 + (G.boosts.magnet || 0), live = G.mode === 'play', shy = G.mode === 'photo'; if (s.mesh) s.mesh.visible = !shy; /* nothing floats in front of a portrait */
    if (live && s.mesh) for (let i = 0; i < s.coins.length; i++) { const c = s.coins[i]; if (c.got) continue; const dx = c.x - px, dz = c.z - pz; if (dx * dx + dz * dz < mag * mag && Math.abs(c.y - py) < 1.05 + mag * 0.3) this.take(c, i, s); }
    for (const q of s.props) { const vis = !q.got && (!q.when || q.when()); q.g.visible = vis && !shy; if (!vis) { if (q.L.temp && q.off > 0 && (q.off -= dt) <= 0) q.got = false; continue; } q.g.rotation.y = t * 1.7; q.g.position.y = q.y + Math.sin(t * 2.2 + q.x) * 0.12; if (!live) continue; if (Math.hypot(q.x - px, q.z - pz) < q.r && Math.abs(q.y - py) < 1.25) { if (q.kind === 'heart' && G.player.hp >= G.player.maxHp) continue; q.got = true; q.off = 40; G.audio.sfx(q.L.sfx); G.fx.burst(q.g.position, { n: 26, color: [q.L.glow, 0xffffff], kind: 1, speed: 4, size: 0.3, life: 0.9, grav: 3 }); if (!q.L.temp) G.state.got[q.id] = 1; G.bus.emit('pickup', q); } }
  }
  /** New game: everything returns to its place. */
  /** Puts everything back where the save says it is. */
  sync() { const o = new THREE.Object3D(), got = this.G.state.got; for (const r in this.sets) { const s = this.sets[r]; let any = false; s.coins.forEach((c, i) => { const g = !!got[c.id]; if (g === !!c.got) return; any = true; c.got = g; o.position.set(c.x, c.y, c.z); o.scale.setScalar(g ? 0 : 1); o.updateMatrix(); s.mesh?.setMatrixAt(i, o.matrix); }); if (any && s.mesh) s.mesh.instanceMatrix.needsUpdate = true; for (const p of s.props) if (!p.L.temp && !!p.got !== !!got[p.id]) p.got = !!got[p.id]; } }
  reset() { const o = new THREE.Object3D(); for (const r in this.sets) { const s = this.sets[r]; s.coins.forEach((c, i) => { c.got = false; o.position.set(c.x, c.y, c.z); o.updateMatrix(); s.mesh?.setMatrixAt(i, o.matrix); }); if (s.mesh) s.mesh.instanceMatrix.needsUpdate = true; for (const p of s.props) p.got = false; } }
  count(kind) { let n = 0; for (const r in this.sets) for (const p of this.sets[r].props) if (p.kind === kind && p.got && !p.L.temp) n++; return n; }
}
