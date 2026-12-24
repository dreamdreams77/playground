import * as THREE from 'three';

/**
 * Shared shading model. Every lit material gets the same injected block:
 *  - a baked top-down light map (hundreds of lamps for the cost of one texture read)
 *  - four analytic "show" lights that gameplay can animate
 *  - a coloured rim light and soft painterly variation, which gives the storybook look
 */
export const U = {
  uTime: { value: 0 },
  uLM: { value: null }, uLMB: { value: new THREE.Vector4(0, 0, 1, 1) }, uLMI: { value: 1.6 },
  uDL: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 1)) },
  uDC: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) },
  uRim: { value: new THREE.Color(0x8a6bff) },
  uWind: { value: 1 },
  uGlow: { value: 1 }, // 1: bulbs are lit; 0: only coloured glass
  /* whatever the season lets fall: amount, how patchy (0 even .. 1 flecks), colours, and a top-down map of roofs so it stays dry underneath */
  uSn: { value: new THREE.Vector4(0, 0, 0, 0) }, uSnA: { value: new THREE.Color(1, 1, 1) }, uSnB: { value: new THREE.Color(1, 1, 1) }, uLeaf: { value: new THREE.Vector4(1, 1, 1, 0) }, uSky: { value: null }, uSkB: { value: new THREE.Vector4(0, 0, 1, 1) },
};

const HEAD = `
varying vec3 vWP;
uniform float uTime; uniform sampler2D uLM; uniform vec4 uLMB; uniform float uLMI;
uniform vec4 uDL[4]; uniform vec3 uDC[4]; uniform vec3 uRim;
uniform vec4 uSn; uniform vec3 uSnA,uSnB; uniform vec4 uLeaf; uniform sampler2D uSky; uniform vec4 uSkB;
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;

/** Settled snow, petals or leaves on everything that faces up and has open sky above it. */
const settle = (k, extra) => `if(uSn.x>0.){vec3 sN=inverseTransformDirection(normal,viewMatrix);float sh=texture2D(uSky,(vWP.xz-uSkB.xy)*uSkB.zw).r;
  float a=vn(vWP*1.7),b=vn(vWP*7.3);float up=smoothstep(.42,.78,sN.y+((a-.5)*.45+(b-.5)*.2)*(1.-uSn.y))*smoothstep(sh-.75,sh-.3,vWP.y)*uSn.x*${k};
  float fl=vn(vec3(vWP.x,vWP.y*.4,vWP.z)*15.);up*=mix(1.,smoothstep(.62,.7,fl*.8+a*.22),uSn.y);${extra}
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(uSnA,uSnB,uSn.y>.5?step(.5,vn(vWP*4.3+9.)):b*.7),up*(1.-step(abs(vWP.x),19.)*step(-86.,vWP.z)*step(vWP.z,-63.8)*step(1.9,vWP.y)*step(vWP.y,3.4)));}`; /* somebody sweeps the main stage */

export function festivalize(m, { rim = 0.5, paint = 0.16, ao = false, lm = 1, vert = '', vertHead = '', frag = '', wrap = 0.35, key = '', cfrag = '', rfrag = '', nfrag = '', snow = 1, sfrag = '' } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, m.userData.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;uniform float uTime;\n${vertHead}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp4=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp4=instanceMatrix*wp4;
        #endif
        vWP=(modelMatrix*wp4).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}\n${m.userData.fragHead || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${paint ? `diffuseColor.rgb*=${(1 - paint * 0.6).toFixed(3)}+${paint.toFixed(3)}*(vn(vWP*.9)+.5*vn(vWP*3.7));` : ''}
        ${ao ? 'diffuseColor.rgb*=mix(.62,1.,smoothstep(-.1,1.5,vWP.y));' : ''}
        ${cfrag}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rfrag}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${nfrag}\n${snow ? settle(snow.toFixed(2), sfrag) : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec3 wN=inverseTransformDirection(normal,viewMatrix);
          vec3 L=vec3(0.);
          vec2 luv=(vWP.xz+wN.xz*1.6-uLMB.xy)*uLMB.zw;
          if(luv.x>0.&&luv.y>0.&&luv.x<1.&&luv.y<1.){
            vec3 lm=texture2D(uLM,luv).rgb; lm*=lm*.6+.5;
            L+=lm*uLMI*${lm.toFixed(2)}*exp(-max(vWP.y,0.)*.13)*(.75+.25*wN.y);
          }
          for(int i=0;i<4;i++){vec3 d=uDL[i].xyz-vWP;float r=length(d);float a=clamp(1.-r/uDL[i].w,0.,1.);
            L+=uDC[i]*a*a*(${wrap.toFixed(2)}+${(1 - wrap).toFixed(2)}*max(dot(wN,d/max(r,.01)),0.));}
          totalEmissiveRadiance+=diffuseColor.rgb*L;
          float rf=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          totalEmissiveRadiance+=uRim*rf*${rim.toFixed(2)}*(.35+.65*clamp(wN.y+.4,0.,1.))*(diffuseColor.rgb*.7+.3);
          ${frag}
        }`);
  };
  m.customProgramCacheKey = () => ['fest', rim, paint, ao, lm, wrap, key, snow].join('|');
  return m;
}

const std = (o, f) => festivalize(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), f);

/** Emissive bulbs and neon. Vertex colours are HDR; the aPhase attribute drives chase patterns. */
function glowMat() {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } }, vertexColors: true, fog: true,
    vertexShader: `attribute float aPhase;varying vec3 vC;varying float vF;uniform float uTime,uGlow;
      void main(){vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;
      #endif
      float b=aPhase<0.?1.:(.5+.75*smoothstep(-.2,.9,sin(uTime*5.-aPhase*6.2831)));
      vC=mix(min(color,vec3(1.))*.8,color*b,uGlow);
      #ifdef USE_INSTANCING_COLOR
      vC*=instanceColor;
      #endif
      vec4 mv=modelViewMatrix*p;vF=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vC;varying float vF;uniform vec3 fogColor;uniform float fogDensity;
      void main(){float f=1.-exp(-fogDensity*fogDensity*vF*vF);gl_FragColor=vec4(mix(vC,fogColor,f*.7),1.);}`,
  });
  return m;
}

export const M = {};
export function initMaterials(env) {
  const e = { envMap: env, envMapIntensity: 0.55 };
  M.matte = std({ roughness: 0.82, metalness: 0, ...e, envMapIntensity: 0.4 }, { ao: true });
  M.gloss = std({ roughness: 0.28, metalness: 0, ...e, envMapIntensity: 0.7 }, { rim: 0.6, paint: 0.06, ao: true });
  M.metal = std({ roughness: 0.3, metalness: 0.85, ...e, envMapIntensity: 1.25 }, { rim: 0.8, paint: 0.05 });
  M.skin = std({ roughness: 0.62, metalness: 0, ...e, envMapIntensity: 0.5 }, { rim: 0.75, paint: 0, wrap: 0.55, snow: 0 });
  M.glow = glowMat();
  M.sign = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
  M.sign.color.setScalar(1.35);
  M.glass = festivalize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.35, ...e, envMapIntensity: 1.5, depthWrite: false }), { rim: 1.2, paint: 0, key: 'glass', snow: 0 });
  M.leaf = festivalize(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), {
    rim: 0.35, paint: 0.3, key: 'leaf', cfrag: 'float nq=length(vViewPosition);if(nq<3.4&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(1.4,3.4,nq))discard;diffuseColor.rgb=mix(diffuseColor.rgb*1.25,uLeaf.rgb*(.25+2.6*dot(diffuseColor.rgb,vec3(.3,.45,.25)))*(.8+.4*vn(vWP*.8)),uLeaf.a*smoothstep(.9,1.6,vWP.y));', frag: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.34,.26,.5);', vertHead: 'attribute float aSway;',
    vert: `{vec3 ip=vec3(0.);
      #ifdef USE_INSTANCING
      ip=instanceMatrix[3].xyz;
      #endif
      transformed.x+=sin(uTime*1.3+ip.x+position.y*1.7)*.09*aSway;transformed.z+=cos(uTime*1.1+ip.z+position.x*1.9)*.08*aSway;}`,
  });
  return M;
}
