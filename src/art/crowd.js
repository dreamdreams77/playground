import * as THREE from 'three';
import { humanGeometry } from './characters.js';
import { festivalize } from './materials.js';
import { rng, TAU, detail } from '../core/util.js';

const SKIN = ['#ffd6b5', '#f0b48c', '#d9976a', '#a86b45', '#7a4a30', '#ffe0c8'], HAIR = ['#2a1a1a', '#5b3320', '#c98a3a', '#8a2f2f', '#e8d28a', '#d8509a', '#3fa0c8', '#1c1c2e'], TOP = ['#e0503a', '#3a8fe0', '#f0b43a', '#8a4fe0', '#3ac090', '#e05a9a', '#f2f0e8', '#33304a', '#ff8a4a'], PANT = ['#2d3a66', '#4a3a5a', '#6a4a3a', '#222233', '#556a8a'];
const GEO = {};
function geo(kind, cell = 0.092) {
  const key = kind + cell; if (GEO[key]) return GEO[key]; const spec = { short: { hair: 'short', sleeve: 0.3 }, bob: { hair: 'bob', sleeve: 0.9 }, bun: { hair: 'pony', sleeve: 0.3, skirt: 1 }, cap: { hair: 'short', cap: '#ffffff', capTint: 1, sleeve: 0.9, hood: true } }[kind];
  const { sc, J } = humanGeometry({ ...spec, cell, crowdEyes: true, leg: 1.18, torso: 1.08, wide: 1.02 }), g = sc.work().build(), n = sc.p.length / 3, limb = new Float32Array(n * 4);
  sc.keep = true; for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) { const b = sc.si[i * 4 + q], w = sc.sw[i * 4 + q]; if (b === 3 || b === 4) limb[i * 4] += w; else if (b === 5 || b === 6) limb[i * 4 + 1] += w; else if (b >= 7 && b <= 9) limb[i * 4 + 2] += w; else if (b >= 10 && b <= 12) limb[i * 4 + 3] += w; }
  g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.setAttribute('aLimb', new THREE.BufferAttribute(limb, 4)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(sc.tint, 1)); g.userData = { sy: J.sy, hy: J.hy, sx: J.armL[0] }; return (GEO[key] = g);
}
let mat; export const crowdU = { ghost: { value: 1 } };
function material() {
  if (mat) return mat; mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.userData.uniforms = crowdU; mat.userData.fragHead = 'uniform float ghost;';
  const { sy, hy, sx } = geo('short').userData;
  return festivalize(mat, { rim: 0.9, paint: 0, key: 'crowd', snow: 0, vertHead: `attribute vec4 aLimb;attribute float aTint;attribute vec3 iTop,iHair,iPant,iSkin;attribute vec4 iA;varying vec3 vT;
      vec3 rx(vec3 p,float py,float a){float c=cos(a),s=sin(a);p.y-=py;p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);p.y+=py;return p;}
      vec3 rz(vec3 p,float px,float py,float a){float c=cos(a),s=sin(a);p.x-=px;p.y-=py;p=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);p.x+=px;p.y+=py;return p;}`,
    vert: `{float ph=iA.y,t=uTime*iA.z+ph;vec3 p=transformed;float SY=${sy.toFixed(3)},HY=${hy.toFixed(3)},SX=${sx.toFixed(3)};
      if(iA.x<.5){float s=sin(uTime*1.3+ph);p.x+=s*.02*p.y;p=mix(p,rx(p,SY,-.9-.3*sin(uTime*.9+ph*2.)),aLimb.y*step(3.,ph));p=mix(p,rz(p,SX,SY,-.25),aLimb.x);p=mix(p,rz(p,-SX,SY,.25),aLimb.y);}
      else if(iA.x<1.5){float s=sin(t);p=mix(p,rx(p,HY,-s*.62),aLimb.z);p=mix(p,rx(p,HY,s*.62),aLimb.w);p=mix(p,rx(rz(p,SX,SY,-.25),SY,s*.55),aLimb.x);p=mix(p,rx(rz(p,-SX,SY,.25),SY,-s*.55),aLimb.y);p.y+=abs(cos(t))*.04;}
      else if(iA.x>3.5){float k=smoothstep(0.,.3,uTime-iA.w);p.x+=sin(uTime*2.)*.03*p.y*k;p=mix(p,rz(p,SX,SY,-.25),aLimb.x);p=mix(p,rz(p,-SX,SY,.25-(2.75+.38*sin(uTime*9.))*k),aLimb.y);}
      else if(iA.x>2.5){float k=smoothstep(0.,.45,uTime-iA.w),q=uTime*6.6+floor(ph)*3.1416,s=sin(q),c=abs(cos(q)),st=mod(floor(ph),3.);float la=st<.5?1.5+s*.9:st<1.5?2.5+.3*s:.7+.5*s,ra=st<.5?1.5-s*.9:st<1.5?.6-.4*s:.7-.5*s;p=mix(p,rx(p,HY,-max(s,0.)*.75*k),aLimb.z);p=mix(p,rx(p,HY,-max(-s,0.)*.75*k),aLimb.w);p=mix(p,rx(rz(p,SX,SY,la*k-.25*(1.-k)),SY,s*.35*k),aLimb.x);p=mix(p,rx(rz(p,-SX,SY,-ra*k+.25*(1.-k)),SY,-s*.35*k),aLimb.y);p.x+=s*.09*p.y*k;p.y+=c*.1*k;}
      else{float s=sin(t),up=step(2.,mod(ph,6.));float a=2.45+.25*s;p=mix(p,rz(p,SX,SY,a*step(3.,mod(ph,6.))+.2),aLimb.x);p=mix(p,rz(p,-SX,SY,-a*up-.2),aLimb.y);p.y+=abs(s)*.14*(.4+.6*up);p.x+=sin(t*.5)*.05*p.y;}
      transformed=p;}
      vT=aTint<.5?color:aTint<1.5?iTop:aTint<2.5?iPant:aTint<3.5?iHair*(.6+.8*color.r):iSkin*(.35+.65*color.b/.74);`,
    frag: `float gr=dot(totalEmissiveRadiance,vec3(.33));totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(gr)*vec3(.75,.72,1.15)+uRim*rf*.55,ghost*.28);` });
}
const wrapFrag = (m) => { if (m._w) return m; m._w = 1; const o = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { o(s, r); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vT;'); }; return m; };

/** Instanced festival-goers. mode: 0 idle, 1 walking, 2 cheering, 3 dancing, 4 waving. */
const FR = new THREE.Frustum(), PM = new THREE.Matrix4(), SP = new THREE.Sphere(new THREE.Vector3(), 1.5);
export class Crowd {
  static all = [];
  constructor(list, seed = 1, cell) {
    this.group = new THREE.Group(); this.meshes = []; const r = rng(seed), kinds = ['short', 'bob', 'bun', 'cap']; const by = {}; list.forEach((p) => { p.k ||= r.pick(kinds); (by[p.k] ||= []).push(p); }); const m = wrapFrag(material()), c = new THREE.Color();
    for (const k in by) {
      const L = by[k], g = geo(k, cell).clone(); const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(L.length * s), s); g.setAttribute(n, a); return a; }; const T = at('iTop', 3), H = at('iHair', 3), P = at('iPant', 3), S = at('iSkin', 3), A = at('iA', 4);
      L.forEach((p, i) => { c.set(p.top || r.pick(TOP)); T.setXYZ(i, c.r, c.g, c.b); c.set(r.pick(HAIR)); H.setXYZ(i, c.r, c.g, c.b); c.set(r.pick(PANT)); P.setXYZ(i, c.r, c.g, c.b); c.set(r.pick(SKIN)); S.setXYZ(i, c.r, c.g, c.b); A.setXYZW(i, p.mode || 0, p.ph ?? r() * 6.28, p.sp ?? 7, 0); p.s ||= r.range(0.98, 1.2); p.mesh = null; });
      const me = new THREE.InstancedMesh(g, m, L.length); me.castShadow = false; me.receiveShadow = false; me.userData = { L, A }; L.forEach((p, i) => { p.mesh = me; p.i = i; this.place(p); }); me.frustumCulled = false; this.meshes.push(me); this.group.add(me);
    }
    Crowd.pace ??= 1; Crowd.all.push(this); this.o = null; this.list = list; this.walk = list.filter((p) => p.path);
  }
  place(p) { const o = (Crowd.o ||= new THREE.Object3D()); o.position.set(p.x, p.y || 0, p.z); o.rotation.y = p.r || 0; const near = (k) => k && (p.x - k.x) ** 2 + (p.z - k.z) ** 2 < k.r * k.r; o.scale.setScalar(near(this.keep) || near(this.hole) ? 0 : p.s); o.updateMatrix(); p.mesh.setMatrixAt(p.i, o.matrix); }
  /** Keep a spot free of people while a scene is being filmed there (null puts everyone back). */
  clearing(x, z, r) { this.keep = r ? { x, z, r } : null; this.list.forEach((p) => this.place(p)); for (const m of this.meshes) m.instanceMatrix.needsUpdate = true; }
  /** Draw only the people in view and near enough to see: visible ones are swapped to the front of each batch. */
  static cull(cam) {
    cam.updateMatrixWorld(); FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const c = cam.position, d = (detail.low ? 52 : 90) ** 2;
    const seen = (p) => { const y = (p.y || 0) + 0.9; SP.center.set(p.x, y, p.z); return (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < d && FR.intersectsSphere(SP); };
    for (const crowd of Crowd.all) { if (!crowd.group.parent?.visible) continue; for (const m of crowd.meshes) { const L = m.userData.L; let lo = 0, hi = L.length - 1; while (lo <= hi) { if (seen(L[lo])) lo++; else if (!seen(L[hi])) hi--; else crowd.swap(m, lo++, hi--); } m.count = lo; m.visible = lo > 0; } }
  }
  swap(m, i, j) {
    const L = m.userData.L, g = m.geometry.attributes; for (const a of [m.instanceMatrix, g.iTop, g.iHair, g.iPant, g.iSkin, g.iA]) { const s = a.itemSize, A = a.array; for (let k = 0; k < s; k++) { const t = A[i * s + k]; A[i * s + k] = A[j * s + k]; A[j * s + k] = t; } a.needsUpdate = true; }
    const p = L[i]; L[i] = L[j]; L[j] = p; L[i].i = i; p.i = j;
  }
  setMode(p, m, t = 0) { p.mesh.userData.A.setX(p.i, m); p.mesh.userData.A.setW(p.i, t); p.mesh.userData.A.needsUpdate = true; }
  update(dt) {
    if (!this.walk.length) return; for (const p of this.walk) { if (p.hold) continue; const n = p.path[p.w], dx = n[0] + (p.ox || 0) - p.x, dz = n[1] + (p.oz || 0) - p.z, d = Math.hypot(dx, dz); if (d < 0.6) { p.w = (p.w + 1) % p.path.length; continue; } const v = p.v * dt * Crowd.pace; p.x += dx / d * v; p.z += dz / d * v; const a = Math.atan2(dx, dz); let q = a - p.r; while (q > Math.PI) q -= TAU; while (q < -Math.PI) q += TAU; p.r += q * Math.min(1, dt * 5); this.place(p); } for (const m of this.meshes) m.instanceMatrix.needsUpdate = true;
  }
}
export function walkers(routes, n, seed = 9) { const r = rng(seed), out = []; for (let i = 0; i < n; i++) { const p = r.pick(routes), w = r.int(0, p.length - 1), nx = (w + 1) % p.length, t = r(), v = r.range(1, 1.7), rev = r() < 0.5, path = rev ? [...p].reverse() : p, a = path[w], b = path[nx]; out.push({ path, w: nx, x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, ox: r.range(-1.6, 1.6), oz: r.range(-1.6, 1.6), r: 0, v, mode: 1, sp: v * 5.2 }); } return out; }
