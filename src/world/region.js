import * as THREE from 'three';
import { SignAtlas } from '../art/builder.js';
import { bakeLights } from '../art/textures.js';
import { U } from '../art/materials.js';
import { skyU } from '../art/sky.js';

/** One self-contained world: its own geometry, baked light map, mood and music. Only the active one is drawn. */
export class Region {
  constructor(id, G, { ox = 0, oz = 0, bounds, mood, atlas = 2048 } = {}) {
    this.id = id; this.G = G; this.phys = G.phys; this.ox = ox; this.oz = oz; this.group = new THREE.Group(); this.group.visible = false; G.engine.scene.add(this.group);
    this.lights = []; this.atlas = new SignAtlas(atlas); this.signMat = new THREE.MeshBasicMaterial({ map: this.atlas.tex, transparent: true, alphaTest: 0.3 }); this.signMat.color.setScalar(0.82);
    this.bounds = bounds; this.mood = mood; this.updaters = []; this.killY = -14; this.items = []; this.spawn = { x: ox, y: 0, z: oz, r: Math.PI };
  }
  add(o) { this.group.add(o); return o; }
  tick(fn) { this.updaters.push(fn); return fn; }
  /** The light map is painted when somebody arrives and thrown away when they leave: it takes a few milliseconds, and thirty of them take up a lot of a phone. */
  bake() { this.lm = null; } lamps() { return bakeLights(this.lights, this.bounds); }
  get lm() { return (this._lm ||= this.lamps()); } set lm(t) { if (this._lm && this._lm !== t && !this.keep) this._lm.dispose(); this._lm = t; }
  enter() {
    const e = this.G.engine, m = this.mood, [a, b, c, d] = this.bounds; this.group.visible = true; U.uLM.value = this.lm; U.uLMB.value.set(a, b, 1 / (c - a), 1 / (d - b)); U.uLMI.value = m.lm ?? 1.6;
    e.fog.color.set(m.fog); e.fog.density = m.fogD; e.hemi.color.set(m.sky); e.hemi.groundColor.set(m.ground); e.hemi.intensity = m.hemi; e.sun.color.set(m.sun); e.sun.intensity = m.sunI; e.sunDir.set(...m.sunDir).normalize(); U.uRim.value.set(m.rim);
    skyU.top.value.set(m.top); skyU.mid.value.set(m.mid); skyU.low.value.set(m.low); skyU.stars.value = m.stars ?? 1; skyU.cloud.value = m.cloud ?? 1; e.sky.visible = !m.noSky; e.scene.background = m.noSky ? new THREE.Color(m.fog) : null; for (const v of U.uDL.value) v.y = -999;
  }
  exit() { this.group.visible = false; if (!this.keep && this.id !== 'park') this.lm = null; }
  update(dt, t) { for (const f of this.updaters) f(dt, t); }
}
export const MOODS = {
  dusk: { fog: 0x5a3596, fogD: 0.0052, sky: 0xb9a8ff, ground: 0x8a4a70, hemi: 0.95, sun: 0xffc9a4, sunI: 1.35, sunDir: [-0.5, 0.75, 0.6], rim: 0x8a6bff, top: 0x0c1450, mid: 0x4a2ea8, low: 0xe0609a, lm: 1.9 },
  isles: { fog: 0x6b4fc0, fogD: 0.0058, sky: 0xc9d4ff, ground: 0x9a5aa0, hemi: 1.35, sun: 0xffdcb0, sunI: 2.0, sunDir: [-0.4, 0.8, 0.45], rim: 0x9fb0ff, top: 0x1b2a88, mid: 0x5a56d8, low: 0xf79ac0, lm: 1.6 },
  maze: { fog: 0x1a0c3c, fogD: 0.017, sky: 0x9a7cff, ground: 0x4a2050, hemi: 0.7, sun: 0xd8b8ff, sunI: 0.7, sunDir: [0.3, 0.9, 0.3], rim: 0xb58cff, top: 0x0a0626, mid: 0x1c0f4c, low: 0x3a1a70, lm: 2.1, noSky: true },
  real: { fog: 0xf0a070, fogD: 0.0042, sky: 0xffe4c8, ground: 0xb07060, hemi: 1.5, sun: 0xffc27a, sunI: 2.9, sunDir: [-0.75, 0.42, 0.55], rim: 0xffd9a0, top: 0x3a6ad0, mid: 0xf08a6a, low: 0xffd07a, stars: 0.0, lm: 1.1 },
};
