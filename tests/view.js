// Dev-only turntable for checking character sculpts.
import * as THREE from 'three';
import { Engine } from '../src/core/engine.js';
import { Actor, PETEY, BOP } from '../src/art/characters.js';
const e = new Engine(document.getElementById('c')); e.setQuality('high'); e.autoRes = false; window.e = e;
const g = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x6a4a9a, roughness: .4 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; e.scene.add(g);
const t0 = performance.now(); window.acts = {};
window.show = (list, cam, tgt, ts = 0.5) => { for (const a of Object.values(acts)) e.scene.remove(a.group); acts = {}; list.forEach(([spec, x, z, ry, st, mood], i) => { const a = new Actor(spec); a.group.position.set(x, 0, z); a.group.rotation.y = ry; a.play(st || 'idle'); a.speed = 6; if (mood) a.setMood(mood); for (let k = 0; k < 60 * ts; k++) a.update(1 / 60); e.scene.add(a.group); acts[i] = a; }); e.cam.position.set(...cam); e.cam.lookAt(...tgt); e.focus(new THREE.Vector3(0, 0, 0)); e.render(); };
window.PETEY = PETEY; window.BOP = BOP; window.ready = true;
