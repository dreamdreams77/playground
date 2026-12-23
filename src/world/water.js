import * as THREE from 'three';
import { U } from '../art/materials.js';
import { skyU } from '../art/sky.js';

/** Night water: the sky of the moment on top, a colour of its own underneath, and sparks where the lights catch it. Rings are ripples at x, z with an age. */
export function waterMat({ deep = 0x0a1a4a, glow = 0x2a6ad0, spark = 0xffd8a0, scale = 1, far = 60, round = 0, foam = 0xbfe8ff, clear = 0.9, see = 1 } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { ...skyU, uTime: U.uTime, deep: { value: new THREE.Color(deep) }, glow: { value: new THREE.Color(glow) }, spark: { value: new THREE.Color(spark) }, foam: { value: new THREE.Color(foam) }, k: { value: new THREE.Vector4(scale, far, round, clear) }, see: { value: see }, rings: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -1)) } },
    vertexShader: 'varying vec3 w;varying vec2 l;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;l=position.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;varying vec2 l;uniform vec3 top,mid,low,deep,glow,spark,foam;uniform float uTime;uniform vec4 k;uniform float see;uniform vec3 rings[6];
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float ht(vec2 p){p*=k.x;float a=n(p*1.1+uTime*.32)+.5*n(p*2.3-uTime*.41)+.25*n(p*5.1+vec2(uTime*.7,-uTime*.5));for(int i=0;i<6;i++){if(rings[i].z<0.)continue;float d=length(w.xz-rings[i].xy)-rings[i].z*1.9;a+=sin(d*9.)*exp(-d*d*5.)*.8*max(0.,1.-rings[i].z/1.6);}return a;}
      void main(){vec2 p=w.xz;float e=.06,a=ht(p),dx=ht(p+vec2(e,0.))-a,dz=ht(p+vec2(0.,e))-a;vec3 N=normalize(vec3(-dx*1.5,1.,-dz*1.5)),V=normalize(cameraPosition-w);float dist=length(cameraPosition-w);N=normalize(mix(N,vec3(0.,1.,0.),smoothstep(10.,k.y,dist)*.75));
        vec3 R=reflect(-V,N);float y=abs(R.y);vec3 s=mix(low,mid,smoothstep(-.04,.24,y));s=mix(s,top,smoothstep(.16,.75,y));
        float f=.08+.92*pow(1.-max(0.,dot(N,V)),3.2);vec3 c=mix(mix(deep,glow,.25+.55*smoothstep(.5,1.4,a)),s*1.05,f*.85);
        vec2 g=floor(p*2.6);float q=h(g+floor(uTime*1.7+h(g)*9.));c+=spark*smoothstep(.985,1.,q)*smoothstep(.45,.1,length(fract(p*2.6)-.5))*1.7;
        c+=foam*smoothstep(1.17,1.24,a)*.12;if(k.z>0.){float r=length(l);c+=foam*smoothstep(k.z-.34+.12*sin(atan(l.y,l.x)*13.+uTime*2.),k.z,r)*.5;}
        gl_FragColor=vec4(c,mix(k.w,see,f));}` });
}
/**
 * `see`: how solid the water is when looking across it; below 1 whatever hangs underneath shows as its reflection.
 * Drops a ring on water made with waterMat; `t` is advanced by ripples(). */
export const ripple = (m, x, z) => { const R = m.uniforms.rings.value, r = R.reduce((a, b) => (b.z < 0 || (a.z >= 0 && b.z > a.z) ? b : a)); r.set(x, z, 0); };
export const ripples = (m, dt) => { for (const r of m.uniforms.rings.value) if (r.z >= 0 && (r.z += dt) > 1.6) r.z = -1; };
