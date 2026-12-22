import * as THREE from 'three';
import { U } from './materials.js';
export const skyU = { top: { value: new THREE.Color(0x0c1450) }, mid: { value: new THREE.Color(0x4a2ea8) }, low: { value: new THREE.Color(0xe0609a) }, stars: { value: 1 }, cloud: { value: 1 } };
export function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { ...skyU, uTime: U.uTime },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 top,mid,low;uniform float stars,cloud,uTime;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float y=v.y;
        vec3 c=mix(low,mid,smoothstep(-.04,.24,y));c=mix(c,top,smoothstep(.16,.75,y));
        vec2 q=v.xz/(max(y,0.)+.28);
        float cl=smoothstep(.46,.82,fb(q*1.5+vec2(uTime*.006,0.)));
        float ed=smoothstep(.46,.82,fb(q*1.5+vec2(uTime*.006+.07,.05)));
        vec3 cc=mix(mix(mid,low,.35)*.75,low*1.05+.12,clamp((cl-ed)*2.4+.35,0.,1.));
        c=mix(c,cc,cl*.6*cloud*smoothstep(-.02,.12,y)*(1.-smoothstep(.55,.95,y)*.6));
        vec3 g=floor(v*130.);float s=h(g.xy+g.z*17.);vec3 f=fract(v*130.)-.5;
        c+=vec3(.95,.93,1.)*smoothstep(.988,1.,s)*smoothstep(.32,.0,length(f))*(1.-cl)*smoothstep(.05,.4,y)*stars*(1.2+sin(uTime*2.+s*900.))*1.1;
        vec3 md=normalize(vec3(.42,.4,-.81));float m=dot(v,md);
        c+=vec3(1.,.9,.95)*smoothstep(0.9986,.999,m)*0.78*(0.82+.18*n(v.xy*60.))*stars;c+=vec3(.55,.4,.9)*pow(max(m,0.),90.)*.35*stars;
        gl_FragColor=vec4(c,1.);}`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
/** A purpose-built night-carnival environment for reflections on gold, glass and wet stone. */
export function makeEnv(r) {
  const s = new THREE.Scene(); const g = new THREE.SphereGeometry(50, 32, 16); const sky = makeSky(); sky.scale.setScalar(0.12); s.add(sky);
  const box = new THREE.BoxGeometry(1, 1, 1); const cols = [0xffb347, 0xff4fc3, 0x54d8ff, 0xffd76a, 0x9b5cff, 0xff6b4a];
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % 6]).multiplyScalar(3 + (i % 4) * 2) })); m.position.set(Math.cos(a) * 14, 0.5 + (i * 7 % 5) * 1.1, Math.sin(a) * 14); m.scale.set(1.6, 0.6 + (i % 3) * 0.8, 1.6); s.add(m); }
  const fl = new THREE.Mesh(new THREE.CircleGeometry(40, 24), new THREE.MeshBasicMaterial({ color: 0x24123f })); fl.rotation.x = -Math.PI / 2; fl.position.y = -2; s.add(fl);
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, 0.02, 0.1, 100).texture; g.dispose(); return t;
}
