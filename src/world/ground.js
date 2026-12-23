import * as THREE from 'three';
import { festivalize } from '../art/materials.js';
import { makePaving, canvas } from '../art/textures.js';
import { TAU } from '../core/util.js';
/** One plane whose surfaces are painted on a zone map: rgb = stone tint, alpha = paved vs meadow. */
export function makeGround(region, paint, { grass = 0x3a8a58, N = 1024 } = {}) {
  const [x0, z0, x1, z1] = region.bounds, W = x1 - x0, D = z1 - z0, c = canvas(N), g = c.getContext('2d'); g.setTransform(N / W, 0, 0, N / D, -x0 * N / W, -z0 * N / D); g.lineJoin = g.lineCap = 'round';
  paint({ circle: (x, z, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, z, r, 0, TAU); g.fill(); }, rect: (a, b, e, f, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(a, b, e - a, f - b, 2); g.fill(); }, path: (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); }, ring: (x, z, r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, z, r, 0, TAU); g.stroke(); }, star: (x, z, r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q); } g.fill(); }, g });
  const zone = new THREE.CanvasTexture(c); zone.flipY = false; zone.colorSpace = THREE.SRGBColorSpace; zone.premultiplyAlpha = false; const p = makePaving(); const m = new THREE.MeshStandardMaterial({ map: p.map, normalMap: p.normalMap, roughnessMap: p.roughnessMap, roughness: 1, normalScale: new THREE.Vector2(0.8, 0.8), envMap: region.G.engine.env, envMapIntensity: 0.9 });
  m.userData.uniforms = { uZone: { value: zone }, uZB: { value: new THREE.Vector4(x0, z0, 1 / W, 1 / D) }, uGrass: { value: new THREE.Color(grass) } }; m.userData.fragHead = 'uniform sampler2D uZone;uniform vec4 uZB;uniform vec3 uGrass;float gMask;';
  festivalize(m, { rim: 0, paint: 0, key: 'ground', lm: 1.0,
    cfrag: `{vec4 z=texture2D(uZone,(vWP.xz+(vn(vWP*1.3)-.5)*.9-uZB.xy)*uZB.zw);gMask=smoothstep(.35,.6,z.a);vec3 st=diffuseColor.rgb*z.rgb/max(z.a,.01)*(.82+.4*vn(vWP*.23));float gn=vn(vWP*2.3)*.5+vn(vWP*9.)*.5;vec3 gr=uGrass*(.35+.8*gn)*(.7+.6*vn(vWP*.17));diffuseColor.rgb=mix(gr,st,gMask);}`,
    sfrag: 'up=smoothstep(sh-.75,sh-.3,vWP.y)*uSn.x*mix(1.,smoothstep(.62,.7,fl*.8+a*.22),uSn.y);up*=mix(1.,mix(smoothstep(.42,.62,a*.6+b*.25+vn(vWP*.35)*.35),.7,uSn.y),gMask);',
    rfrag: 'roughnessFactor=mix(.96,roughnessFactor,gMask);', nfrag: 'normal=normalize(mix(nonPerturbedNormal,normal,gMask));' });
  const geo = new THREE.PlaneGeometry(W, D); geo.rotateX(-Math.PI / 2); geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); const uv = geo.attributes.uv, po = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / 6.2, po.getZ(i) / 6.2);
  const me = new THREE.Mesh(geo, m); me.receiveShadow = true; region.add(me); region.phys.floor(x0, z0, x1, z1, 0); return c;
}
