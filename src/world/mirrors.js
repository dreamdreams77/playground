import * as THREE from 'three';
import { U } from '../art/materials.js';
import { Builder } from '../art/builder.js';
import { textTexture } from '../art/fx.js';

/** True planar reflection. One shared target is given to whichever mirror matters most each frame. */
const _n = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Vector3(), _v = new THREE.Vector3(), _t = new THREE.Vector3(), _look = new THREE.Vector3(), _q = new THREE.Vector4(), _pl = new THREE.Plane(), _cp = new THREE.Vector4(), _rot = new THREE.Matrix4();
export class ReflectionPass {
  constructor(engine) { this.e = engine; this.cam = new THREE.PerspectiveCamera(); this.cam.layers.enable(1); this.tm = { value: new THREE.Matrix4() }; this.tex = { value: null }; this.dark = new THREE.DataTexture(new Uint8Array([26, 14, 52, 255]), 1, 1); this.dark.needsUpdate = true; this.size(); }
  size() { const s = this.e.q.mirror; if (this.s === s) return; this.s = s; this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(s, s, { type: THREE.HalfFloatType, samples: this.e.q.msaa ? 2 : 0 }); this.tex.value = this.rt.texture; }
  render(m, hide) {
    this.size(); const cam = this.e.cam, v = this.cam, mesh = m.surface; mesh.updateWorldMatrix(true, false); _p.setFromMatrixPosition(mesh.matrixWorld); _c.setFromMatrixPosition(cam.matrixWorld); _rot.extractRotation(mesh.matrixWorld); _n.set(0, 0, 1).applyMatrix4(_rot); _v.subVectors(_p, _c); if (_v.dot(_n) > 0) return false;
    _v.reflect(_n).negate().add(_p); _rot.extractRotation(cam.matrixWorld); _look.set(0, 0, -1).applyMatrix4(_rot).add(_c); _t.subVectors(_p, _look).reflect(_n).negate().add(_p); v.position.copy(_v); v.up.set(0, 1, 0).applyMatrix4(_rot).reflect(_n); v.lookAt(_t); v.near = cam.near; v.far = cam.far; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix);
    this.tm.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse).multiply(mesh.matrixWorld);
    _pl.setFromNormalAndCoplanarPoint(_n, _p).applyMatrix4(v.matrixWorldInverse); _cp.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant); const pm = v.projectionMatrix.elements; _q.x = (Math.sign(_cp.x) + pm[8]) / pm[0]; _q.y = (Math.sign(_cp.y) + pm[9]) / pm[5]; _q.z = -1; _q.w = (1 + pm[10]) / pm[14]; _cp.multiplyScalar(2 / _cp.dot(_q)); pm[2] = _cp.x; pm[6] = _cp.y; pm[10] = _cp.z + 1; pm[14] = _cp.w;
    const r = this.e.r, sh = r.shadowMap.autoUpdate; mesh.visible = false; const was = hide.map((o) => { const w = o.visible; o.visible = false; return w; }); r.shadowMap.autoUpdate = false; this.tex.value = this.dark; /* mirrors seen inside this mirror must not sample the target being drawn */ r.setRenderTarget(this.rt); r.clear(); r.render(this.e.scene, v); this.tex.value = this.rt.texture; r.shadowMap.autoUpdate = sh; mesh.visible = true; hide.forEach((o, i) => { o.visible = was[i]; }); return true;
  }
}
const FS = `varying vec2 vUv;varying vec4 vP;varying vec3 vN,vW;uniform float uTime,refl,swirl,mode,pic,textOn,glow,flash,open;uniform vec3 tint,tint2;uniform sampler2D tR,tPic,tTxt;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=vUv,c=u-.5;vec2 r=vP.xy/vP.w;vec2 k=vec2(.5);
 if(mode>.5&&mode<1.5)r.y=.5+(r.y-.5)*.55; else if(mode<2.5&&mode>1.5)r.x=.5+(r.x-.5)*.5; else if(mode>2.5&&mode<3.5)r+=vec2(sin(u.y*13.+uTime*1.6),cos(u.x*11.+uTime*1.3))*.022; else if(mode>3.5&&mode<4.5)r.y=1.-r.y; else if(mode>4.5&&mode<5.5){r=.5+(r-.5)*(.45+.9*dot(c,c)*2.);}
 vec3 col=vec3(.03,.02,.08);float sw=n(c*5.+vec2(uTime*.13,-uTime*.1))*.6+n(c*11.-vec2(uTime*.2,uTime*.17))*.4;vec3 sc=mix(tint*.35,tint2,smoothstep(.3,.85,sw));float a=atan(c.y,c.x),d=length(c*vec2(1.,1.3));
 col=mix(sc*.7,texture2D(tR,r).rgb*vec3(.9,.92,1.04)+.012,refl);
 if(pic>.5){vec2 q=u+vec2(sin(u.y*9.+uTime),cos(u.x*8.+uTime*1.2))*.0035;col=texture2D(tPic,q).rgb*1.1*(.82+.18*sin(uTime*.7));}
 col=mix(col,sc*1.35+tint2*pow(.5+.5*sin(a*3.+log(d+.03)*5.-uTime*1.6),3.)*.5,swirl);
 float t=texture2D(tTxt,u).a*textOn;col=mix(col,vec3(1.,.93,1.)*1.7,t);
 float sheen=pow(max(0.,sin((u.x+u.y*.6)*4.-uTime*.35)),24.);col+=sheen*tint2*.16*(1.-swirl);
 float e=smoothstep(.44,.5,max(abs(c.x),abs(c.y)));col+=tint2*e*(.25+glow);col+=tint2*glow*.25;col=mix(col,vec3(3.),flash);gl_FragColor=vec4(col,1.);}`;
export const DISTORT = { plain: 0, tall: 1, wide: 2, wobble: 3, upside: 4, bulge: 5 };

/** A framed, gilded mirror. Options decide what the glass shows. */
export class MagicMirror {
  constructor(R, G, o) {
    this.o = o; this.G = G; this.R = R; const { x, z, yaw = 0, w = 1.9, h = 3.1, y = 0.25, tint = '#5a4aff', tint2 = '#a8c8ff', crest = 'star', frame = 0xffb93a } = o; this.x = x + R.ox; this.z = z + R.oz; this.yaw = yaw; this.y = y; this.w = w; this.h = h;
    const u = (this.u = { uTime: U.uTime, refl: { value: 0 }, swirl: { value: o.swirl ?? 0 }, mode: { value: DISTORT[o.distort] || 0 }, pic: { value: 0 }, textOn: { value: o.text ? 1 : 0 }, glow: { value: 0 }, flash: { value: 0 }, open: { value: 0 }, tint: { value: new THREE.Color(tint) }, tint2: { value: new THREE.Color(tint2) }, tR: G.reflection.tex, tPic: { value: null }, tTxt: { value: null }, tm: G.reflection.tm });
    if (o.text) u.tTxt.value = textTexture((g, W, H) => { g.translate(W, 0); g.scale(-1, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; const L = o.text.split('\n'), px = Math.min(74, 860 / Math.max(...L.map((l) => l.length)) * 1.0 + 8); g.font = `${px}px "Lilita One"`; g.shadowColor = '#fff'; g.shadowBlur = 10; L.forEach((l, i) => g.fillText(l, W / 2, H * 0.3 + (i - (L.length - 1) / 2) * px * 1.15)); }, 512, Math.round(512 * h / w));
    this.surface = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'uniform mat4 tm;varying vec2 vUv;varying vec4 vP;varying vec3 vN,vW;void main(){vUv=uv;vP=tm*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FS }));
    this.g = new THREE.Group(); this.g.position.set(this.x, y, this.z); this.g.rotation.y = yaw; if (o.tilt) this.g.rotation.set(o.tilt, yaw, 0, 'YXZ'); this.surface.position.set(0, h / 2 + 0.1, 0.06); this.g.add(this.surface); R.add(this.g);
    if (!o.bare) { const b = new Builder(R, 'mframe'), hw = w / 2, F = { mat: 'metal' }; b.box(0, 0.0, -0.06, w + 0.5, h + 0.2, 0.14, 0x4a2a5a); for (const s of [-1, 1]) { b.box(s * (hw + 0.13), 0.02, 0.03, 0.26, h + 0.16, 0.26, frame, F); b.cyl(s * (hw + 0.14), 0, 0.1, 0.11, h + 0.1, frame, { ...F, seg: 10 }); for (const yy of [0.06, h * 0.5, h + 0.05]) { b.sph(s * (hw + 0.15), yy + 0.05, 0.12, 0.2, frame, F); b.sph(s * (hw + 0.15), yy + 0.05, 0.28, 0.08, tint2, { mat: 'glow', i: 1.2 }); } for (let i = 0; i < 4; i++) b.torus(s * (hw + 0.3), 0.6 + i * h * 0.2, 0.02, 0.13, 0.045, frame, { ...F, arc: Math.PI * 1.4, rz: s > 0 ? -1.9 : 1.2, seg: 12, rs: 5 }); } b.box(0, -0.02, 0.05, w + 0.6, 0.22, 0.36, frame, F); b.torus(0, h + 0.08, 0.02, hw + 0.12, 0.13, frame, { ...F, arc: Math.PI, s: [1, 0.42, 1], seg: 22 }); b.box(0, h + 0.06, 0, w + 0.3, 0.16, 0.2, frame, F); for (const s of [-1, 1]) b.torus(s * hw * 0.5, h + 0.3, 0.06, 0.18, 0.05, frame, { ...F, arc: 4.6, rz: s > 0 ? 0 : 1.7, seg: 12, rs: 5 });
      const cy = h + 0.72; if (crest === 'star') b.star(0, cy, 0.08, 0.38, 0xffe08a, { mat: 'glow', i: 1.3, t: 0.2 }); else if (crest === 'moon') { b.torus(0, cy, 0.08, 0.27, 0.1, 0xbfe0ff, { mat: 'glow', i: 1.3, arc: 4.2, rz: 1.05, seg: 20 }); } else b.sph(0, cy - 0.1, 0.08, 0.2, tint2, { mat: 'glow', i: 1.2 }); b.finish(this.g); if (o.solid !== false) R.phys.box(this.x, 0, this.z, w + 0.7, h + 1, 0.4, yaw); }
    this.wantRefl = 0;
  }
  front(d = 1.6) { return { x: this.x + Math.sin(this.yaw) * d, y: 0, z: this.z + Math.cos(this.yaw) * d, r: this.yaw }; }
  facing(p) { return (p.x - this.x) * Math.sin(this.yaw) + (p.z - this.z) * Math.cos(this.yaw); }
}
/** Chooses which mirror gets the live reflection and fades the rest to enchanted glass. */
export class MirrorSet {
  constructor(R, G) { this.R = R; this.G = G; this.list = []; this.cur = null; R.pre = () => this.pre(); }
  add(o) { const m = new MagicMirror(this.R, this.G, o); this.list.push(m); return m; }
  update(dt) {
    const c = this.G.engine.cam.position, p = this.G.player.pos; let best = null, bd = 16; for (const m of this.list) { if (!m.o.live) continue; const f = m.facing(c); if (f < 0.2) continue; const d = Math.hypot(m.x - p.x, m.z - p.z) * (m === this.cur ? 0.85 : 1); if (d < bd) { bd = d; best = m; } } this.cur = best;
    for (const m of this.list) { const t = m === best ? 1 : 0; m.u.refl.value += (t - m.u.refl.value) * Math.min(1, dt * 6); const d = Math.hypot(m.x - p.x, m.z - p.z); m.u.glow.value += ((d < 3 ? 0.35 : 0.05) + (m.pulse || 0) - m.u.glow.value) * Math.min(1, dt * 5); }
  }
  pre() { if (this.cur) { const P = this.G.player, hide = [this.G.player.shadow]; if (this.cur.o.empty) hide.push(P.actor.group); const o = this.cur.u.refl.value > 0.02; if (o) this.G.reflection.render(this.cur, hide); } }
}
