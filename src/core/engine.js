import * as THREE from 'three';
import { U, initMaterials } from '../art/materials.js';
import { makeSky, makeEnv } from '../art/sky.js';

const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

export const QUALITY = {
  low: { dpr: 1, msaa: 0, shadow: 0, mips: 3, mirror: 256, crowd: 0.45 },
  medium: { dpr: 1.35, msaa: 2, shadow: 1024, mips: 4, mirror: 512, crowd: 0.75 },
  high: { dpr: 2, msaa: 4, shadow: 2048, mips: 5, mirror: 1024, crowd: 1 },
};

/** Renderer, sky, sun/moon light, bloom chain and final grade. */
export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }));
    r.info.autoReset = false; r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(55, 1, 0.12, 620);
    this.sky = makeSky(); this.scene.add(this.sky);
    this.fog = new THREE.FogExp2(0x3b2370, 0.0062); this.scene.fog = this.fog;
    this.env = makeEnv(r); initMaterials(this.env);
    this.hemi = new THREE.HemisphereLight(0xb3a6ff, 0x8a4a70, 1.5); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffd2ac, 1.9); this.sun.position.set(-30, 46, 34);
    this.sun.castShadow = true; Object.assign(this.sun.shadow.camera, { near: 5, far: 130, left: -26, right: 26, top: 26, bottom: -26 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04; this.sun.shadow.intensity = 0.75;
    this.scene.add(this.sun, this.sun.target); this.sunDir = this.sun.position.clone().normalize();
    this.fx = { fade: 0, flash: 0, warp: 0, sat: 1, fadeCol: new THREE.Color(0x0b0620), chroma: 0, warm: 0 };
    this.scale = 1; this.ft = []; this.autoRes = true; this.mats();
    this.setQuality('medium');
    addEventListener('resize', () => this.resize());
  }
  mats() {
    const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.mDown = mk(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;
      vec3 s(vec2 o){vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(12.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.72,1.5,l);}return c;}
      void main(){vec3 c=s(vec2(0))*4.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));gl_FragColor=vec4(c/8.,1.);}`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.mUp = mk(`varying vec2 vUv;uniform sampler2D t,b;uniform vec2 px;uniform float k;
      vec3 s(vec2 o){return texture2D(t,vUv+o*px).rgb;}
      void main(){vec3 c=(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2))+2.*(s(vec2(-1,1))+s(vec2(1,1))+s(vec2(1,-1))+s(vec2(-1,-1))))/12.;
      gl_FragColor=vec4(texture2D(b,vUv).rgb+c*k,1.);}`,
      { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0.9 } });
    this.mOut = mk(`varying vec2 vUv;uniform sampler2D t,b;uniform float bloom,fade,flash,warp,sat,time,chroma,warm,asp,filt,mir;uniform vec3 fadeCol;
      vec3 lens(vec3 c,vec2 u){float l=dot(c,vec3(.3,.59,.11)),e=length(u-.5);
        if(filt<1.5)return mix(c,c*vec3(1.16,1.01,.76)+vec3(.075,.03,.0),.95);
        if(filt<2.5)return mix(vec3(l)*vec3(.42,.62,1.22),c,.3)*(1.08-e*.6);
        if(filt<3.5)return clamp(mix(vec3(l),1.-(1.-c)*(1.-vec3(.17,.05,.15)),1.3),0.,1.);
        if(filt<4.5)return vec3(smoothstep(.05,.92,l)*(1.12-e*.75)+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2))+time)*43758.5)-.5)*.07);
        if(filt<5.5){vec2 g=gl_FragCoord.xy*.7071/3.2;g=vec2(g.x-g.y,g.x+g.y);float d=length(fract(g)-.5);vec3 p=floor(clamp(mix(vec3(l),c,1.45),0.,1.)*5.+.5)/5.;return mix(p,p*.62,step(d,(1.-l)*.52));}
        if(filt<6.5){float s=.93+.07*sin(gl_FragCoord.y*1.6);return mix(vec3(l),c,.8)*s*vec3(1.04,.98,1.08)+vec3(.05,.02,.06);}
        return mix(1.-(1.-c)*(1.-clamp(texture2D(b,u).rgb,0.,1.)*.75),vec3(1.,.94,.98),smoothstep(.3,.85,e)*.7);}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 u=vec2(mix(vUv.x,1.-vUv.x,mir),vUv.y);vec2 c=(u-.5)*vec2(asp,1.);float r=length(c);
        if(warp>0.){float a=warp*2.2*exp(-r*2.5);float s=sin(a),k=cos(a);c=mat2(k,-s,s,k)*c;c*=1.-warp*.35*exp(-r*3.)+.012*warp*sin(r*40.-time*9.);u=c/vec2(asp,1.)+.5;}
        vec3 col;float ch=chroma*.012+.0009;vec2 d=(u-.5)*ch;
        col.r=texture2D(t,u+d).r;col.g=texture2D(t,u).g;col.b=texture2D(t,u-d).b;
        col+=texture2D(b,u).rgb*bloom;
        col*=1.-.42*smoothstep(.45,1.15,r);
        col=mix(col,col*vec3(1.18,1.02,.78)+vec3(.02,.01,0.),warm);
        col=aces(col*1.12);
        float l=dot(col,vec3(.3,.59,.11));col=mix(vec3(l),col,1.04*sat);
        col=pow(max(col,0.),vec3(1./2.2));
        col=mix(col,smoothstep(0.,1.,col),.18);
        col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/255.;
        if(filt>.5)col=lens(col,vUv);col=mix(col,vec3(1.,.97,.92),flash);col=mix(col,fadeCol,fade);gl_FragColor=vec4(col,1.);}`,
      { t: { value: null }, b: { value: null }, bloom: { value: 0.55 }, fade: { value: 0 }, flash: { value: 0 }, warp: { value: 0 }, sat: { value: 1 }, time: U.uTime, chroma: { value: 0 }, warm: { value: 0 }, asp: { value: 1 }, filt: { value: 0 }, mir: { value: 0 }, fadeCol: { value: new THREE.Color() } });
  }
  setQuality(q) {
    this.q = QUALITY[q]; this.qName = q; this.scale = 1;
    const s = this.q.shadow; this.sun.castShadow = !!s;
    if (s) { this.sun.shadow.mapSize.set(s, s); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, this.q.dpr) * this.scale;
    this.r.setPixelRatio(1); this.r.setSize(Math.max(2, Math.round(w * d)), Math.max(2, Math.round(h * d)), false);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    this.cam.aspect = w / h; this.baseFov = w < h ? 68 : 55; this.cam.fov = this.baseFov; this.cam.updateProjectionMatrix();
    const W = this.canvas.width, H = this.canvas.height;
    this.rt?.dispose(); this.mip?.forEach((m) => m.forEach((x) => x.dispose()));
    const type = this.r.extensions.has('EXT_color_buffer_float') || this.r.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.rt = new THREE.WebGLRenderTarget(W, H, { type, samples: this.q.msaa });
    this.mip = []; let a = W, b = H;
    for (let i = 0; i < this.q.mips; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); const o = { type, depthBuffer: false }; this.mip.push([new THREE.WebGLRenderTarget(a, b, o), new THREE.WebGLRenderTarget(a, b, o)]); }
    this.mOut.uniforms.asp.value = W / H;
  }
  pass(m, target) { quad.material = m; this.r.setRenderTarget(target); this.r.render(qs, qc); }
  /** Drops internal resolution if the device can't keep up, and restores it when it can. */
  adapt(dt) {
    if (!this.autoRes) return;
    this.ft.push(dt); if (this.ft.length < 90) return;
    this.ft.sort((a, b) => a - b); const med = this.ft[45]; this.ft.length = 0;
    if (med > 1 / 40 && this.scale > 0.55) { this.scale = Math.max(0.55, this.scale - 0.12); this.resize(); }
    else if (med < 1 / 57 && this.scale < 1 && (this._up = (this._up || 0) + 1) > 6) { this._up = 0; this.scale = Math.min(1, this.scale + 0.08); this.resize(); }
  }
  /** Where a point in the world is on the screen, -1 to 1. The backwards festival is shown in a mirror, so left is right. */
  toScreen(v) { v.project(this.cam); if (this.mirror) v.x = -v.x; return v; }
  focus(p) { // keep the shadow frustum on the player, snapped to texels to avoid shimmer
    const g = 52 / (this.q.shadow || 1024) * 4, x = Math.round(p.x / g) * g, z = Math.round(p.z / g) * g, y = Math.round(p.y / g) * g;
    this.sun.target.position.set(x, y, z); this.sun.position.set(x, y, z).addScaledVector(this.sunDir, 62);
  }
  render() {
    const r = this.r; r.info.reset();
    this.sky.position.copy(this.cam.position);
    r.setRenderTarget(this.rt); r.render(this.scene, this.cam);
    this.post(this.rt.texture, null);
  }
  post(tex, target) {
    let src = tex, w = this.canvas.width, h = this.canvas.height; const n = this.mip.length;
    for (let i = 0; i < n; i++) { const u = this.mDown.uniforms; u.t.value = src; u.px.value.set(1 / w, 1 / h); u.first.value = i ? 0 : 1; this.pass(this.mDown, this.mip[i][0]); src = this.mip[i][0].texture; w = this.mip[i][0].width; h = this.mip[i][0].height; }
    for (let i = n - 2; i >= 0; i--) { const u = this.mUp.uniforms, lo = this.mip[i + 1][i === n - 2 ? 0 : 1]; u.t.value = lo.texture; u.b.value = this.mip[i][0].texture; u.px.value.set(1 / lo.width, 1 / lo.height); this.pass(this.mUp, this.mip[i][1]); }
    const o = this.mOut.uniforms, f = this.fx; o.t.value = tex; o.b.value = this.mip[0][1].texture;
    o.fade.value = f.fade; o.flash.value = f.flash; o.warp.value = f.warp; o.sat.value = f.sat; o.filt.value = f.filter || 0; o.mir.value = this.mirror ? 1 : 0; o.chroma.value = f.filter === 6 ? 1.1 : f.chroma; o.warm.value = f.warm; o.fadeCol.value.copy(f.fadeCol);
    this.pass(this.mOut, target);
  }
  /** Small JPEG of the current view (used by the photo-bomb quest). */
  snapshot(w = 240, h = 150) {
    this.render(); const c = document.createElement('canvas'); c.width = w; c.height = h;
    const s = this.canvas, a = Math.min(s.width / w, s.height / h); c.getContext('2d').drawImage(s, (s.width - w * a) / 2, (s.height - h * a) / 2, w * a, h * a, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.7);
  }
}
