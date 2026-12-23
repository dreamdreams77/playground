import * as THREE from 'three';
import { Region, MOODS } from './region.js';
import { Builder } from '../art/builder.js';
import { PAL, tower, balloons } from './props.js';
import { MirrorSet } from './mirrors.js';
import { fireflies } from '../art/fx.js';
import { TAU, rng, detail } from '../core/util.js';

export const RIM = 13, RING = 12.1;
/** The other side of the glass: a dark mirror of a floor, six standing mirrors, and the whole festival hanging upside down overhead. */
export function buildGlass(G) {
  const ox = 3000, R = new Region('glass', G, { ox, bounds: [ox - 30, -30, ox + 30, 30], mood: { ...MOODS.maze, fog: 0x06283a, fogD: 0.012, hemi: 1.0, sky: 0x9af0ff, ground: 0x2a2a70, sunI: 1.5, sun: 0xc8f4ff, sunDir: [0.4, 0.8, 0.5], rim: 0x5affe8, lm: 1.7 }, atlas: 512 });
  R.killY = -10; R.autoSafe = false; R.camDist = 2.6; R.spawn = { x: ox, y: 0.02, z: 6, r: Math.PI }; R.focus = { x: ox, z: 0 }; const b = new Builder(R, 'glass'), r = rng(55), P = G.phys; b.push(ox, 0, 0); const MS = (R.mirrors = new MirrorSet(R, G)); R.tick((dt) => MS.update(dt));
  /* the floor, and a rail of crystal that nobody can be knocked over */
  P.cyl(ox, -2, 0, RIM + 0.6, 2, { cam: false }); b.cyl(0, -0.6, 0, RIM + 0.4, 0.58, 0x1a5a78, { seg: 64, c2: 0x0a2038, mat: 'gloss' }); b.cyl(0, -0.02, 0, RIM + 0.3, 0.02, 0x123a5a, { seg: 64, mat: 'gloss' }); b.cyl(0, -6.6, 0, 1.6, 6, 0x123a58, { seg: 9, r2: RIM * 0.8, c2: 0x040e1a });
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, h = 0.55 + (i % 3) * 0.22, c = [0x6affe8, 0x8ad8ff, 0xb0a0ff][i % 3]; b.cone(Math.sin(a) * (RIM + 0.05), 0, Math.cos(a) * (RIM + 0.05), 0.26, h, c, { mat: 'glow', i: 0.75, seg: 5 }); b.cone(Math.sin(a) * (RIM * 0.92), -1.4 - r.range(0.4, 2.4), Math.cos(a) * (RIM * 0.92), r.range(0.4, 0.9), r.range(1.4, 3.2), 0x2a7a98, { rx: Math.PI, seg: 5, c2: 0x06121e }); }
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; P.box(ox + Math.sin(a) * (RIM + 0.25), -1, Math.cos(a) * (RIM + 0.25), 3.1, 9, 0.5, a, { cam: false }); }
  for (const [q, c] of [[2.6, 0x6affe8], [9.2, 0x8a9aff], [RIM - 0.3, 0x6affe8]]) b.torus(0, 0.035, 0, q, 0.045, c, { mat: 'glow', i: 1.2, rx: Math.PI / 2, seg: 72, rs: 5 }); b.star(0, -0.17, 0, 1.9, 0x9afff0, { mat: 'glow', i: 0.7, rx: -Math.PI / 2, yaw: 0, t: 0.02 });
  if (!detail.low) { const f = MS.add({ x: 0, z: 0, y: 0.004, yaw: 0, w: 2, h: 2, live: true, solid: false, bare: true, tint: '#0a3a52', tint2: '#1a6a86', tilt: -Math.PI / 2 }); f.surface.geometry = new THREE.CircleGeometry(RIM - 0.3, 64); f.surface.position.set(0, 0, 0.012); f.facing = () => 1; R.tick(() => { f.u.refl.value = Math.min(f.u.refl.value, 0.62); f.u.glow.value = 0; }); }
  /* six mirrors that he can be tricked into */
  R.six = Array.from({ length: 6 }, (_, i) => {
    const a = TAU / 12 + i * TAU / 6, x = Math.sin(a) * RING, z = Math.cos(a) * RING, m = MS.add({ x, z, yaw: a + Math.PI, y: 0.02, w: 2.7, h: 3.5, solid: false, swirl: 0.75, tint: i % 2 ? '#1a4ab0' : '#0a7a80', tint2: i % 2 ? '#9ac0ff' : '#7affe8', crest: 'star', frame: 0xcfe8ff }); m.a = a; m.broken = false;
    const c = new Builder(R, 'cracks'), g = new THREE.Group(), q = rng(90 + i); c.box(0, 0.1, 0.03, 2.7, 3.5, 0.03, 0x06141f); for (let k = 0; k < 13; k++) { const e = k / 13 * TAU, ex = Math.sin(e) * 1.2, ey = 1.85 + Math.cos(e) * 1.6; c.cone(ex, ey, 0.07, q.range(0.16, 0.3), q.range(0.5, 1.0), 0x9ae8ff, { mat: 'metal', seg: 3, rz: -e + Math.PI, s: 1 }); } c.finish(g); g.position.set(ox + x, 0.02, z); g.rotation.y = a + Math.PI; g.visible = false; R.add(g);
    m.cracks = g; m.setBroken = (on) => { m.broken = on; m.surface.visible = !on; g.visible = on; }; b.light(x * 0.86, z * 0.86, 6, i % 2 ? 0x7aa0ff : 0x5affe0, 0.8); return m;
  });
  b.light(0, 0, 15, 0x5ab8d8, 0.8); b.finish(R.group);
  /* the festival, upside down */
  const sky = new THREE.Group(), s = new Builder(R, 'upside'), lo = detail.low; sky.rotation.x = Math.PI; sky.position.set(ox, 25, 0); s.cyl(0, -0.6, 0, 26, 0.6, 0x2a6a88, { seg: 40, c2: 0x0a2438 }); for (let i = 0; i < (lo ? 6 : 10); i++) { const a = i / (lo ? 6 : 10) * TAU, d = 15 + (i % 3) * 4; tower(s, Math.sin(a) * d, Math.cos(a) * d, 1.7 + (i % 2) * 0.5, 6 + (i % 4) * 2, { y: 0, c: [0x3a8aa8, 0x5a6ac0, 0x3aa0a0][i % 3], roof: [0x1fb8b0, 0x5a6ae0][i % 2], win: 0xb8fff4, col: false }); }
  s.cyl(0, 0, 0, 5.4, 0.7, 0x1fb8b0, { mat: 'gloss', seg: 28 }); s.cyl(0, 0.7, 0, 0.7, 4, 0xcfe8ff, { mat: 'metal', seg: 14 }); s.cone(0, 4.5, 0, 6, 2.6, 0x1fb8b0, { seg: 18, c2: 0xb8fff4, mat: 'gloss' }); s.star(0, 7.6, 0, 0.8, 0x9afff0, { mat: 'glow', i: 1.3 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; s.rod([Math.sin(a) * 4.4, 0.7, Math.cos(a) * 4.4], [Math.sin(a) * 4.4, 4.5, Math.cos(a) * 4.4], 0.06, 0xcfe8ff, { mat: 'metal' }); s.bulb(Math.sin(a) * 5.8, 4.5, Math.cos(a) * 5.8, 0.16, i % 2 ? 0x7affe8 : 0x9ac0ff, (i % 6) / 6, 3); } s.finish(sky); R.add(sky); R.tick((dt) => { sky.rotation.y += dt * 0.02; });
  /* slivers of other reflections, drifting */
  const D = []; for (let i = 0; i < (lo ? 10 : 22); i++) { const c = new Builder(R, 'sliver'), w = r.range(1, 3), h = r.range(1.6, 4.4); c.box(0, 0, 0, w, h, 0.06, [0x7ae0ff, 0x7affe0, 0xb0a8ff][i % 3], { mat: 'metal', c2: 0x2a4a90 }); c.box(0, -0.06, 0, w + 0.14, 0.08, 0.1, 0xe0f8ff, { mat: 'glow', i: 0.7 }); const g = new THREE.Group(); c.finish(g); const a = r.range(0, TAU), d = r.range(22, 38); g.position.set(ox + Math.sin(a) * d, r.range(-9, 13), Math.cos(a) * d); g.rotation.set(r.range(-0.7, 0.7), r.range(0, 6), r.range(-0.7, 0.7)); R.add(g); D.push({ g, y: g.position.y, p: r.range(0, 6), v: r.range(-0.15, 0.15) }); } R.tick((dt, t) => { for (const d of D) { d.g.position.y = d.y + Math.sin(t * 0.4 + d.p); d.g.rotation.y += d.v * dt; } });
  R.add(fireflies(lo ? 80 : 160, [ox - 26, -6, -26, ox + 26, 14, 26], [0x6affe8, 0x9ac0ff, 0xffffff], 0.11, 27)); R.bake(); return R;
}
/** The path of a charge: chevrons running along the floor from him to the rim. */
export function laneMesh() { const g = new THREE.PlaneGeometry(1.7, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0.5); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, lock: { value: 0 }, len: { value: 10 }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=vec2(uv.x,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k,lock,len,t;void main(){float y=u.y*len;if(u.y>k)discard;float x=abs(u.x-.5)*2.;float c=smoothstep(.35,.5,fract((y*.62-t*2.2)+x*.55))*smoothstep(1.,.8,fract((y*.62-t*2.2)+x*.55));float e=smoothstep(.86,.96,x);vec3 a=mix(vec3(1.5,.5,1.2),vec3(2.4,.35,.3),lock);gl_FragColor=vec4(a,(.16+.5*c+.75*e)*(.75+.25*lock)*smoothstep(0.,.06,u.y));}' })); m.visible = false; m.renderOrder = 3; return m; }
