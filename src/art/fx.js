import * as THREE from 'three';
import { TAU, rng, detail } from '../core/util.js';
import { U, M } from './materials.js';
import { glowDot, canvas } from './textures.js';

/** Pooled additive particles: bursts, trails, sparkles. */
export class Particles {
  constructor(scene, n = 900) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.s = new Float32Array(n); this.l = new Float32Array(n); this.m = new Float32Array(n).fill(1); this.g = new Float32Array(n); this.b = new Float32Array(n); this.k = new Float32Array(n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.s, 1)); g.setAttribute('kind', new THREE.BufferAttribute(this.k, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 700 } }, vertexShader: 'attribute float size,kind;attribute vec3 color;varying vec3 vC;varying float vK;uniform float h;void main(){vC=color;vK=kind;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=size*h/max(.1,-m.z);}',
      fragmentShader: `varying vec3 vC;varying float vK;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;float a;
        if(vK>.5){float an=atan(p.y,p.x);float k=.55+.45*cos(an*5.+1.57);a=smoothstep(.1,0.,r-k*.95);a=max(a,.35*exp(-r*4.));}else a=exp(-r*r*5.)*(1.-smoothstep(.8,1.,r));
        if(a<.01)discard;gl_FragColor=vec4(vC*a,a);}` });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 6; scene.add(this.pts); this.geo = g; this.col = new THREE.Color();
  }
  one(x, y, z, vx, vy, vz, color, size, life, grav = 0, drag = 0, kind = 0, i = 2) {
    const k = this.i; this.i = (k + 1) % this.n; this.p.set([x, y, z], k * 3); this.v.set([vx, vy, vz], k * 3); this.col.set(color).multiplyScalar(i); this.c0 ||= new Float32Array(this.n * 3); this.c0.set([this.col.r, this.col.g, this.col.b], k * 3); this.b[k] = size; this.l[k] = life; this.m[k] = life; this.g[k] = grav; this.d ||= new Float32Array(this.n); this.d[k] = drag; this.k[k] = kind;
  }
  burst(p, { n = 16, color = 0xffd76a, speed = 3, size = 0.16, life = 0.7, grav = 6, up = 1.5, drag = 1.5, kind = 0, r = 0, i = 2 } = {}) {
    const cs = Array.isArray(color) ? color : [color]; for (let q = 0; q < n; q++) { const a = Math.random() * TAU, e = Math.random() * 2 - 1, s = Math.sqrt(1 - e * e), v = speed * (0.4 + Math.random() * 0.8); this.one(p.x + Math.cos(a) * s * r, p.y + e * r, p.z + Math.sin(a) * s * r, Math.cos(a) * s * v, e * v + up, Math.sin(a) * s * v, cs[q % cs.length], size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.7), grav, drag, kind, i); }
  }
  ring(p, { n = 24, color = 0xffffff, speed = 4, size = 0.14, life = 0.4 } = {}) { for (let q = 0; q < n; q++) { const a = q / n * TAU; this.one(p.x, p.y + 0.08, p.z, Math.cos(a) * speed, 0.3, Math.sin(a) * speed, color, size, life, 0, 4, 0, 0.8); } }
  update(dt) {
    if (!this.c0) return; for (let k = 0; k < this.n; k++) { if (this.l[k] <= 0) { this.s[k] = 0; continue; } this.l[k] -= dt; const j = k * 3, u = Math.max(0, this.l[k] / this.m[k]), dr = Math.exp(-this.d[k] * dt); this.v[j + 1] -= this.g[k] * dt; for (let q = 0; q < 3; q++) { this.v[j + q] *= dr; this.p[j + q] += this.v[j + q] * dt; this.c[j + q] = this.c0[j + q] * Math.min(1, u * 1.8); } this.s[k] = this.b[k] * (0.4 + 0.6 * u); }
    for (const a of ['position', 'color', 'size', 'kind']) this.geo.attributes[a].needsUpdate = true;
  }
}
/** Drifting lights: cheap, animated entirely in the vertex shader. */
export function fireflies(n, box, colors, size = 0.09, seed = 3) {
  const r = rng(seed), P = [], C = [], K = [], c = new THREE.Color(); for (let i = 0; i < n; i++) { P.push(r.range(box[0], box[3]), r.range(box[1], box[4]), r.range(box[2], box[5])); c.set(r.pick(colors)); C.push(c.r * 1.7, c.g * 1.7, c.b * 1.7); K.push(r() * 100); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, sz: { value: size }, h: { value: 700 } }, vertexShader: 'attribute float k;attribute vec3 color;varying vec3 vC;uniform float uTime,sz,h;void main(){vec3 p=position;p.x+=sin(uTime*.3+k)*1.6;p.y+=sin(uTime*.5+k*1.7)*.7;p.z+=cos(uTime*.27+k*1.3)*1.6;float b=.35+.65*pow(.5+.5*sin(uTime*1.4+k*3.),2.);vC=color*b;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(sz*h/max(.1,-m.z),0.,26.);}', fragmentShader: 'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*4.)*(1.-smoothstep(.7,1.,r));gl_FragColor=vec4(vC*a,a);}' });
  const o = new THREE.Points(g, m); o.renderOrder = 5; return o;
}
/** Glowing water: falling sheets and rippling pools. */
export function waterMat({ fall = false, color = 0x49b6ff, color2 = 0xc8f4ff, op = 0.75, i = 1.2 } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, a: { value: new THREE.Color(color) }, b: { value: new THREE.Color(color2) }, op: { value: op }, I: { value: i }, on: { value: 1 } }, vertexShader: 'varying vec2 vUv;varying vec3 w;void main(){vUv=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec2 vUv;varying vec3 w;uniform float uTime,op,I,on;uniform vec3 a,b;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){${fall ? 'float s=n(vec2(vUv.x*60.,vUv.y*2.5+uTime*3.2))*.6+n(vec2(vUv.x*24.,vUv.y*1.4+uTime*2.2))*.5;float k=smoothstep(.35,.95,s);float al=(.25+k*.9)*op;' : 'float s=n(w.xz*2.6+vec2(uTime*.5,uTime*.3))+n(w.xz*5.1-vec2(uTime*.4,uTime*.7));float k=pow(1.-abs(s-1.),5.);float al=op;'}gl_FragColor=vec4(mix(a,b,k)*I*(.55+k),al*on);}` });
}
/** Volumetric-looking light cones for stage and search lights. */
export function beamMesh(color, len = 18, r = 1.6, i = 0.5) {
  const g = new THREE.CylinderGeometry(0.12, r, len, 20, 1, true); g.translate(0, -len / 2, 0); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, i: { value: i } }, vertexShader: 'varying float y;varying vec3 n,v;void main(){y=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float y;varying vec3 n,v;uniform vec3 c;uniform float i;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.2);float a=f*pow(y,1.7)*i;gl_FragColor=vec4(c*a,a);}' });
  const o = new THREE.Mesh(g, m); o.renderOrder = 4; return o;
}
export function glowSprite(color, size, i = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: new THREE.Color(color).multiplyScalar(i), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); s.renderOrder = 5; return s; }
/** Swirling portal surface; `open` 0..1 drives the reveal. */
export function portalMat(c1 = 0x7b3cff, c2 = 0x6fe3ff, c3 = 0xffffff) {
  return new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, a: { value: new THREE.Color(c1) }, b: { value: new THREE.Color(c2) }, c: { value: new THREE.Color(c3) }, open: { value: 1 }, I: { value: 1.3 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float uTime,open,I;uniform vec3 a,b,c;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float r=length(u*vec2(1.,.95));float an=atan(u.y,u.x);float s=an*3./6.2831+log(r+.03)*1.15-uTime*.28;float w=n(vec2(s*6.,r*5.-uTime*.9))*.6+n(vec2(s*12.+3.,r*9.-uTime*1.4))*.4;float arm=.5+.5*sin((an+log(r+.03)*3.6-uTime*1.7)*3.);float k=w*.65+arm*.45;
        vec3 col=mix(a*.6,b,smoothstep(.25,.85,k));col+=c*exp(-r*5.5)*2.2;col+=c*pow(k,7.)*.9;gl_FragColor=vec4(col*I*(.35+.65*open),smoothstep(0.,.12,open));}` });
}

/** Leafy tree instancing; three silhouettes, two draw calls each. */
export function forest(list, { leaf = 0x6fc872, leaf2 = 0x2a6a68, seed = 1 } = {}) {
  const g = new THREE.Group(), r = rng(seed), P = [], N = [], C = [], S = [], I = [], c = new THREE.Color(), a = new THREE.Color(leaf), b = new THREE.Color(leaf2); const blobs = [[0, 3.6, 0, 1.35], [0.95, 3.05, 0.3, 0.95], [-0.85, 3.15, 0.45, 1.0], [0.15, 3.1, -0.95, 1.0], [0.2, 4.55, 0.1, 0.85]];
  const ic = new THREE.IcosahedronGeometry(1, 1); for (const [x, y, z, R] of blobs) { const q = ic.attributes.position, base = P.length / 3; for (let i = 0; i < q.count; i++) { P.push(x + q.getX(i) * R * 0.86, y + q.getY(i) * R * 0.8, z + q.getZ(i) * R * 0.86); N.push(q.getX(i), q.getY(i), q.getZ(i)); c.copy(b).multiplyScalar(0.85); C.push(c.r, c.g, c.b); S.push(0.4); I.push(base + i); }
    const n = Math.round((detail.low ? 44 : 84) * R); for (let i = 0; i < n; i++) { const e = r.range(-0.65, 1), t = r() * TAU, s = Math.sqrt(1 - e * e), nx = s * Math.cos(t), nz = s * Math.sin(t), v = new THREE.Vector3(nx, e, nz), o = new THREE.Vector3(x, y, z).addScaledVector(v, R * r.range(0.82, 1.06)); const u = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(v).normalize(), w = v.clone().cross(u).addScaledVector(v, 0.5).normalize(), L = r.range(0.17, 0.31) * (detail.low ? 1.34 : 1), bb = P.length / 3; const pts = [o.clone().addScaledVector(u, -L), o.clone().addScaledVector(w, L * 0.55), o.clone().addScaledVector(u, L), o.clone().addScaledVector(w, -L * 0.55)]; c.copy(b).lerp(a, Math.min(1, 0.25 + 0.6 * (e * 0.5 + 0.5) + r.range(-0.1, 0.25))); for (const p of pts) { P.push(p.x, p.y, p.z); N.push(nx, e, nz); C.push(c.r, c.g, c.b); S.push(1); } I.push(bb, bb + 1, bb + 2, bb, bb + 2, bb + 3); } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); lg.setAttribute('aSway', new THREE.Float32BufferAttribute(S, 1)); lg.setIndex(I);
  const tg = new THREE.CylinderGeometry(0.16, 0.34, 3.2, 8, 3); tg.translate(0, 1.6, 0); const tc = []; for (let i = 0; i < tg.attributes.position.count; i++) { const y = tg.attributes.position.getY(i); c.set(0x5a3a3a).multiplyScalar(0.7 + y * 0.12); tc.push(c.r, c.g, c.b); tg.attributes.position.setX(i, tg.attributes.position.getX(i) + Math.sin(y * 1.4) * 0.12); } tg.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3));
  const L = new THREE.InstancedMesh(lg, M.leaf, list.length), T = new THREE.InstancedMesh(tg, M.matte, list.length), o = new THREE.Object3D(); list.forEach((t, i) => { o.position.set(t.x, t.y || 0, t.z); o.rotation.y = t.r ?? r() * TAU; const s = t.s || 1; o.scale.set(s, s * r.range(0.9, 1.2), s); o.updateMatrix(); L.setMatrixAt(i, o.matrix); T.setMatrixAt(i, o.matrix); L.setColorAt(i, c.setHSL(0, 0, r.range(0.75, 1)).multiply(t.c ? new THREE.Color(t.c) : new THREE.Color(1, 1, 1))); }); L.castShadow = T.castShadow = true; L.computeBoundingSphere(); T.computeBoundingSphere(); g.add(L, T); return g;
}
/** Grass and flower tufts. */
export function meadow(spots, colors = [0x3f9a55, 0x2f7d5a], flowers = [0xff7ab8, 0xffd34d, 0xa98bff, 0xffffff], seed = 5) {
  const P = [], N = [], C = [], S = [], I = [], r = rng(seed), c = new THREE.Color(); for (const [x, y, z, fl] of spots) { const n = 5; for (let i = 0; i < n; i++) { const a = r() * TAU, d = r() * 0.22, h = r.range(0.16, 0.42), w = 0.045, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, tx = bx + r.range(-0.12, 0.12), tz = bz + r.range(-0.12, 0.12), b = P.length / 3, ca = Math.cos(a + 1.5), sa = Math.sin(a + 1.5); P.push(bx - ca * w, y, bz - sa * w, bx + ca * w, y, bz + sa * w, tx, y + h, tz); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); c.set(r.pick(colors)); C.push(c.r * 0.45, c.g * 0.45, c.b * 0.45, c.r * 0.45, c.g * 0.45, c.b * 0.45, c.r * 1.25, c.g * 1.25, c.b * 1.1); S.push(0, 0, 1.2); I.push(b, b + 1, b + 2);
      if (fl && i === 0) { c.set(r.pick(flowers)); const q = P.length / 3, s = 0.075; for (let k = 0; k < 5; k++) { const t = k / 5 * TAU; P.push(tx + Math.cos(t) * s, y + h + 0.03 + 0.03 * Math.sin(t), tz + Math.sin(t) * s); N.push(0, 1, 0); C.push(c.r, c.g, c.b); S.push(1.2); } P.push(tx, y + h + 0.045, tz); N.push(0, 1, 0); C.push(1, 0.8, 0.3); S.push(1.2); for (let k = 0; k < 5; k++) I.push(q + 5, q + k, q + ((k + 1) % 5)); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); return new THREE.Mesh(g, M.leaf);
}
export function textTexture(draw, w = 512, h = 512) { const c = canvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
