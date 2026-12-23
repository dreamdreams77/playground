import * as THREE from 'three';
import { Game } from './game.js';
import { SOLIDS } from '../world/solids.js';
import { buildStory } from './story.js';
import { buildMazeStory } from './mazestory.js';
import { buildGolden } from './golden.js';
import { buildHush } from './hush.js';
import { buildYetep } from './yetep.js';
import { buildGlass } from '../world/glass.js';
import { buildPhoto } from './photo.js';
import { buildQuiet } from '../world/quiet.js';
import { buildPark } from '../world/park.js';
import { buildIsles } from '../world/isles.js';
import { buildMaze, buildRoomA, buildRoomB, buildRoomC } from '../world/maze.js';
import { buildCarnival } from '../games/carnival.js';
import { buildArcade } from '../games/arcade.js';
import { buildCoaster } from '../games/coaster.js';
import { buildSkyDrop } from '../games/skydrop.js';
import { buildKitchen } from '../games/kitchen.js';
import { buildBackstage } from '../games/backstage.js';
import { buildConcert } from '../games/concert.js';
import { LOGO } from '../ui/ui.js';
import { I } from '../ui/icons.js';
import { Medals } from './medals.js';
import { buildRecords } from './records.js';
import { buildCrates } from './crates.js';
import { buildEvents } from './events.js';
import { buildRaces } from './races.js';
import { Save } from '../core/save.js';

export async function boot(canvas, progress) {
  const G = new Game(canvas); const reg = (R) => { G.regions[R.id] = R; R.group.visible = false; return R; };
  await progress(0.12, 'Waking up Petey'); G.makePlayer();
  await progress(0.25, 'Winding the carousel'); G.park = reg(buildPark(G));
  await progress(0.55, 'Inflating the Cloudtop Isles'); reg(buildIsles(G));
  await progress(0.66, 'Polishing the mirrors'); reg(buildMaze(G)); await progress(0.74, 'Hiding the shards'); reg(buildRoomA(G)); reg(buildRoomB(G)); reg(buildRoomC(G)); await progress(0.78, 'Asking the Hush to wait'); reg(buildQuiet(G)); reg(buildGlass(G));
  await progress(0.82, 'Tuning the guitars'); buildStory(G); await progress(0.9, 'Oiling the coaster'); buildMazeStory(G); buildGolden(G); buildHush(G); buildYetep(G); buildPhoto(G); G.medals = new Medals(G); buildCrates(G); buildRecords(G).place(); buildEvents(G); buildRaces(G); buildCarnival(G); buildArcade(G); buildCoaster(G); buildSkyDrop(G); buildKitchen(G); buildBackstage(G); buildConcert(G); hats(G); G.items.build(G.regions.maze);
  for (const id in SOLIDS) for (const [x, z, w, d, y0, y1] of SOLIDS[id]) G.phys.box(x + G.regions[id].ox, y0, z, w, y1 - y0, d, 0, { cam: false, baked: true });
  G.story.apply(); G.refresh(); G.player.hp = G.player.maxHp; G.applySettings(); await progress(0.95, 'Taking portraits'); G.region = G.park; portraits(G); G.region = null;
  G.enter('park'); G.audio.want = {}; G.engine.adapt = ((f) => (dt) => G.mode !== 'title' && f.call(G.engine, dt))(G.engine.adapt); title(G); G.engine.fx.fade = 0; G.step(); G.view(0); await progress(1);
  const loop = (ms) => { requestAnimationFrame(loop); /* asked for first, so one bad frame can never freeze the game */ if (!G.halt) G.frame(ms); }; requestAnimationFrame(loop); return G;
}
/** Portraits for the interface are photographed from the real models. */
function portraits(G) {
  const e = G.engine, rt = new THREE.WebGLRenderTarget(192, 192), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20), sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff0ff, 0x8a5a9a, 2.0)); const s = new THREE.DirectionalLight(0xffe0c0, 2.6); s.position.set(2, 3, 4); sc.add(s); sc.background = new THREE.Color(0x4a22a0);
  const shot = (key, obj, y, z, bg, yaw = 0.25) => { const p = obj.parent, pos = obj.position.clone(), rot = obj.rotation.clone(), vis = obj.visible; sc.add(obj); obj.position.set(0, 0, 0); obj.rotation.set(0, yaw, 0); obj.visible = true; sc.background.set(bg); cam.position.set(0, y, z); cam.lookAt(0, y, 0); e.r.setRenderTarget(e.rt); e.post; e.r.setRenderTarget(rt); e.r.render(sc, cam); const px = new Uint8Array(192 * 192 * 4); e.r.readRenderTargetPixels(rt, 0, 0, 192, 192, px); const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'), d = g.createImageData(192, 192); for (let i = 0; i < 192; i++) for (let j = 0; j < 192; j++) { const a = (i * 192 + j) * 4, b = ((191 - i) * 192 + j) * 4; for (let k = 0; k < 3; k++) { const v = px[a + k] / 255; d.data[b + k] = 255 * Math.pow(v, 1 / 2.2); } d.data[b + 3] = 255; } g.putImageData(d, 0, 0); G.ui.portrait(key, c.toDataURL()); (p || sc).add(obj); if (!p) sc.remove(obj); obj.position.copy(pos); obj.rotation.copy(rot); obj.visible = vis; };
  const N = G.story.npcs; G.player.actor.update(0.016); shot('petey', G.player.actor.group, G.player.actor.height * 0.72, 2.3, 0x5a2ab0); shot('gus', N.gus.group, N.gus.height * 0.78, 2.5, 0x1f6a4a); shot('bop', N.bop.group, 0.95, 3.3, 0xc0508a); const V = G.park.refs.vesper.parent; shot('vesper', V, 1.9, 3.2, 0x2a1a6a); const B = G.park.refs.stage.band; ['riot', 'fuzz', 'low', 'crash'].forEach((k, i) => shot(k, B[i].group, B[i].height * 0.8, 2.7, [0x8a1f6a, 0x1f6a7a, 0x8a5a1a, 0x5a2a8a][i])); G.yetep.npc.update(0.016); shot('yetep', G.yetep.npc.group, G.yetep.npc.height * 0.72, 2.3, 0xd8a02a, -0.25); shot('swift', G.race.world.swift, 1.52, 3.9, 0x1f5aa0, 0.15); rt.dispose();
}
/** Shop caps: recolour the cap by swapping its vertex colours. */
function hats(G) { const m = G.player.actor.mesh, a = m.geometry.attributes.color, base = a.array.slice(), red = new THREE.Color('#db2a30'), c = new THREE.Color(), q = G.player.actor.J.head[1], p = m.geometry.attributes.position; const idx = []; for (let i = 0; i < a.count; i++) { if (p.getY(i) < q) continue; const r = base[i * 3], g = base[i * 3 + 1], b = base[i * 3 + 2]; if (r > 0.12 && g / r < 0.16 && b / r < 0.2) idx.push(i); } G.onHat = (id) => { const h = { capBlue: '#2f62e0', capGreen: '#1fa055', capGold: '#e89a12' }[id]; for (const i of idx) { if (!h) { a.setXYZ(i, base[i * 3], base[i * 3 + 1], base[i * 3 + 2]); continue; } const k = base[i * 3] / red.r; c.set(h).multiplyScalar(k); a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true; }; }

/** Title screen over the living park. */
function title(G) {
  const show = () => {
    G.setMode('title'); G.ui.show(false); G.player.hidden = false; G.region.id !== 'park' && G.enter('park'); G.player.place({ x: 2.4, y: 0, z: 66.5, r: 0.35 }); G.park.refs.crowd.clearing(2.2, 68.4, 3.4); G.player.setEmote('wave', 'happy'); G.player.lockEmote = true; G.player.inv = 0;
    const portrait = innerWidth < innerHeight; G.camera.to((t) => (portrait ? [2.0 + Math.sin(t * 0.12) * 0.4, 1.9, 71.6] : [1.1 + Math.sin(t * 0.12) * 0.7, 1.75 + Math.sin(t * 0.09) * 0.15, 71.6]), () => (portrait ? [2.35, 1.0, 62] : [0.5, 2.0, 60]), 0);
    const cont = !!Object.keys(G.state.quests).length, el = document.createElement('div'); el.id = 'title'; el.innerHTML = `<div><div class="logo">${LOGO}</div><br><div class="tag">Find a way home. Eventually.</div></div><div class="menu">${cont ? '<button class="btn gold" data-a="go">Continue</button><button class="btn" data-a="new">New game</button>' : '<button class="btn gold" data-a="new">Play</button>'}<button class="btn" data-a="set">Settings</button></div><div class="foot">Best with sound. Keyboard and mouse, touch or gamepad.</div>`; G.ui.el.append(el);
    const act = async (a) => { G.audio.init(); G.audio.sfx('ui'); G.audio.music('main', G.realNow ? 'golden' : 'festival', 1, 0.8); if (a === 'set') { el.style.display = 'none'; G.ui.tab = 'settings'; G.setMode('menu'); G.ui.panel(); G.ui.pn.querySelector('.tabs')?.remove(); G.ui.onClose = () => { el.style.display = ''; G.setMode('title'); }; return; } if (a === 'new' && cont) { const ok = await G.ui.modal('<h2>Start again?</h2><p>This replaces the saved adventure.</p>', [{ t: 'Keep my save', v: 0 }, { t: 'New game', v: 1, gold: 1 }]); if (!ok) return; } el.remove(); G.begin(a === 'go'); };
    el.querySelectorAll('button').forEach((b) => (b.onclick = () => act(b.dataset.a)));
  };
  G.begin = async (cont) => {
    G.park.refs.crowd.clearing();
    G.player.lockEmote = false; G.player.setEmote(null); G.started = true; if (!cont) { G.wipe(); G.started = true; G.story.apply(); G.setMode('cutscene'); await G.fade(1, 0.4); G.camera.shot = null; G.enter('park'); G.ui.show(true); await G.story.intro(); }
    else { G.setMode('cutscene'); await G.fade(1, 0.4); G.camera.shot = null; G.camera.back = null; const p = G.saved?.pos || { region: 'park', ...G.park.spawn }; G.story.apply(); G.enter(p.region, p.x !== undefined ? p : null); G.ui.show(true); await G.fade(0, 0.5); G.setMode('play'); G.quests.checkAll(); G.quests.migrate(); }
  };
  G.toTitle = async () => { G.saved = Save.load() || { state: G.state, pos: { region: 'park', ...G.park.spawn } }; G.started = false; G.musicOverride = null; G.setMode('cutscene'); await G.fade(1, 0.4); G.enter('park'); G.audio.music('stage', null); show(); await G.fade(0, 0.5); };
  show();
}
