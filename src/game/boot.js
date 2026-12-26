import * as THREE from 'three';
import { Game } from './game.js';
import { SOLIDS } from '../world/solids.js';
import { Wardrobe, picture, sitting } from './wardrobe.js';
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
import { buildBand } from './band.js';
import { buildConcert } from '../games/concert.js';
import { buildDance } from '../games/dance.js';
import { buildFishing } from '../games/fishing.js';
import { LOGO, langs, onLang } from '../ui/ui.js';
import { I } from '../ui/icons.js';
import { Medals } from './medals.js';
import { buildRecords } from './records.js';
import { buildCrates } from './crates.js';
import { buildEvents } from './events.js';
import { buildRaces } from './races.js';
import { buildGuide } from './guide.js';
import { buildDaily } from './daily.js';
import { buildFestival } from './festival.js';
import { buildCompany } from './company.js';
import { buildLake } from '../world/lake.js';
import { buildLakeStory } from './lake.js';
import { buildSmallA, buildSmallB, buildSmallC } from '../world/small.js';
import { buildSmall } from './small.js';
import { buildLast } from './last.js';
import { buildSnaps } from './snaps.js';
import { buildPet } from './pet.js';
import { buildManor, buildTrain } from '../world/haunt.js';
import { buildHaunt } from './haunt.js';
import { buildBehind as behindWorld } from '../world/behind.js';
import { buildBehind } from './behind.js';
import { buildWorks, buildFace } from '../world/works.js';
import { buildUnder } from './works.js';
import { buildParade } from '../world/parade.js';
import { buildMidnight } from './parade.js';
import { buildMorning } from '../world/morning.js';
import { buildDawn } from './morning.js';
import { buildHalt, buildDrizzle, buildLost, buildRail } from '../world/rail.js';
import { buildRailway } from './rail.js';
import { buildYard } from '../world/yard.js';
import { buildYardLife } from './yard.js';
import { buildGolf } from '../world/golf.js';
import { buildBump } from '../world/bump.js';
import { buildBumpLife } from './bump.js';
import { buildPinball } from '../world/pinball.js';
import { buildPinballLife } from './pinball.js';
import { buildGolfLife } from './golf.js';
import { buildBefore } from '../world/before.js';
import { buildBeforeLife } from './before.js';
import { buildHoursA, buildHoursB, buildHoursC, buildHoursD } from '../world/hours.js';
import { buildHours } from './hours.js';
import { buildMove } from './move.js';
import { buildOpening } from './opening.js';
import { buildTent } from '../world/tent.js';
import { buildTentLife } from './tent.js';
import { buildMarathon } from './marathon.js';
import { buildBook } from './book.js';
import { buildBackwards } from './backwards.js';
import { buildParty } from './party.js';
import { buildLinks } from './links.js';
import { buildAround } from './around.js';
import { buildChords } from './chords.js';
import { buildNight } from '../world/endless.js';
import { buildEndless } from './endless.js';
import { buildChairs } from './chairs.js';
import { Save } from '../core/save.js';

export async function boot(canvas, progress) {
  const G = new Game(canvas); const reg = (R) => { G.regions[R.id] = R; R.group.visible = false; return R; };
  await progress(0.12, 'Waking up Petey'); G.makePlayer();
  await progress(0.25, 'Winding the carousel'); G.park = reg(buildPark(G));
  await progress(0.55, 'Inflating the Cloudtop Isles'); reg(buildIsles(G));
  await progress(0.66, 'Polishing the mirrors'); reg(buildMaze(G)); await progress(0.74, 'Hiding the shards'); reg(buildRoomA(G)); reg(buildRoomB(G)); reg(buildRoomC(G)); await progress(0.78, 'Asking the Hush to wait'); reg(buildQuiet(G)); reg(buildGlass(G)); reg(buildLake(G)); await progress(0.8, 'Shrinking a pantry'); reg(buildSmallA(G)); reg(buildSmallB(G)); reg(buildSmallC(G));
  await progress(0.81, 'Dusting the ghosts'); reg(buildManor(G)); reg(buildTrain(G)); reg(behindWorld(G)); await progress(0.815, 'Oiling the clockwork'); reg(buildWorks(G)); reg(buildFace(G)); reg(buildParade(G)); reg(buildMorning(G)); reg(buildTent(G)); await progress(0.818, 'Laying the rails'); reg(buildHalt(G)); reg(buildDrizzle(G)); reg(buildLost(G)); reg(buildRail(G)); reg(buildYard(G)); reg(buildGolf(G)); reg(buildBump(G)); reg(buildPinball(G)); reg(buildNight(G)); reg(buildBefore(G)); await progress(0.819, 'Looking under the bed'); reg(buildHoursA(G)); reg(buildHoursB(G)); reg(buildHoursC(G)); reg(buildHoursD(G));
  await progress(0.82, 'Tuning the guitars'); buildStory(G); await progress(0.9, 'Oiling the coaster'); buildMazeStory(G); buildGolden(G); buildHush(G); buildYetep(G); buildPhoto(G); G.medals = new Medals(G); buildCrates(G); buildRecords(G).place(); buildLakeStory(G); buildPet(G); buildSmall(G); buildEvents(G); buildRaces(G); buildCarnival(G); buildArcade(G); buildCoaster(G); buildSkyDrop(G); buildKitchen(G); buildBackstage(G); buildConcert(G); buildBand(G); buildDance(G); buildFishing(G); buildHaunt(G); buildDaily(G); buildGuide(G); G.wardrobe = new Wardrobe(G); { const FEEL = { hurt: [70, 40, 70], boom: 60, stomp: 25, bounce: 18, crack: 35, bonk: 45, ticket: [30, 40, 60], quest: [25, 40, 25], ach: 30, glass: 40 }; G.audio.onSfx = (n, near = 1) => { const f = FEEL[n]; if (!f || !G.started || near < 0.25) return; G.buzz(f); G.input.rumble(near * (n === 'hurt' ? 0.8 : n === 'boom' ? 0.7 : 0.32), Array.isArray(f) ? 220 : 60 + f * 2); }; } G.items.build(G.regions.maze); G.items.build(G.regions.lake); for (const k of ['smallA', 'smallB', 'smallC', 'haunt', 'works', 'halt', 'drizzle', 'lost', 'rail']) G.items.build(G.regions[k]);
  for (const id in SOLIDS) for (const [x, z, w, d, y0, y1] of SOLIDS[id]) G.phys.box(x + G.regions[id].ox, y0, z, w, y1 - y0, d, 0, { cam: false, baked: true });
  buildFestival(G); buildCompany(G); buildSnaps(G); buildLast(G); buildBehind(G); buildUnder(G); buildMidnight(G); buildDawn(G); buildRailway(G); buildYardLife(G); buildGolfLife(G); buildBumpLife(G); buildPinballLife(G); buildBeforeLife(G); buildChairs(G); buildHours(G); buildMove(G); buildOpening(G); buildTentLife(G); buildMarathon(G); buildBook(G); buildBackwards(G); buildParty(G); buildLinks(G); buildAround(G); buildChords(G); buildEndless(G); G.story.apply(); G.refresh(); G.player.hp = G.player.maxHp; G.applySettings(); await progress(0.95, 'Taking portraits'); G.region = G.park; portraits(G); G.region = null; G.festival.begin();
  G.enter('park'); G.audio.want = {}; G.engine.adapt = ((f) => (dt) => G.mode !== 'title' && f.call(G.engine, dt))(G.engine.adapt); title(G); G.engine.fx.fade = 0; G.step(); G.view(0); await progress(1);
  const loop = (ms) => { requestAnimationFrame(loop); /* asked for first, so one bad frame can never freeze the game */ if (!G.halt) G.frame(ms); }; requestAnimationFrame(loop); return G;
}
/** Portraits for the interface are photographed from the real models. */
function portraits(G) {
  const shot = (key, obj, y, z, bg, yaw = 0.25) => { const f = sitting(G, obj, { y, z, bg, yaw }), now = key === 'petey' || key === 'gus'; G.ui.portrait(key, now ? f() : f, obj); };
  const N = G.story.npcs; G.player.actor.update(0.016); shot('petey', G.player.actor.group, G.player.actor.height * 0.72, 2.3, 0x5a2ab0); shot('gus', N.gus.group, N.gus.height * 0.78, 2.5, 0x1f6a4a); shot('bop', N.bop.group, 0.95, 3.3, 0xc0508a); const V = G.park.refs.vesper.parent; shot('vesper', V, 1.9, 3.2, 0x2a1a6a); const B = G.park.refs.stage.band; ['riot', 'fuzz', 'low', 'crash'].forEach((k, i) => shot(k, B[i].group, B[i].height * 0.8, 2.7, [0x8a1f6a, 0x1f6a7a, 0x8a5a1a, 0x5a2a8a][i])); G.yetep.npc.update(0.016); shot('yetep', G.yetep.npc.group, G.yetep.npc.height * 0.72, 2.3, 0xd8a02a, -0.25); { const m = G.glub.model; m.jaw.rotation.x = 0.35; const q = G.glub.g.rotation.clone(); shot('glub', G.glub.g, 1.0, 13, 0x1a3a7a, 0.3); G.glub.g.rotation.copy(q); } shot('wick', G.lake.wick.group, G.lake.wick.height * 0.78, 2.5, 0x1f4a7a); shot('divot', G.golf.divot.g, 0.92, 3.4, 0x1f6a4a); shot('lull', G.endless.lull.g, 0.98, 4.1, 0x1c1c6a); G.before.park.update(0.016); shot('opal', G.before.park.group, G.before.park.height * 0.72, 2.4, 0x3a5a8a); shot('winnie', G.yard.win.g, 0.95, 3.6, 0x1f4a9a); shot('mumble', G.haunt.mumble.g, 0.85, 3.9, 0x3a4ab0, 0.15); G.haunt.place(); G.ui.portrait('smidge', () => G.pet.portrait()); shot('swift', G.race.world.swift, 1.52, 3.9, 0x1f5aa0, 0.15); G.regions.works.refs.crew.forEach((w, i) => { const k = w.k, t = w.t; w.t = 1; w.k = w.kT = 1; w.update(0.3); shot('w' + i, w.g, 0.66 * w.s, 2.5 * w.s, [0x3a2a8a, 0x1f6a7a, 0xc0508a, 0xd8902a][i], 0.2); w.k = w.kT = k; w.t = t; }); { const A = G.rail, H = (id) => G.regions[id].refs; for (const [o, y, z, bg] of [[A.ott, 0.95, 3.5, 0x2a6a8a], [A.nick, 0.8, 3.4, 0x8a5ad0], [H('halt').nod, 1.05, 4.0, 0x6a4ab0], [H('drizzle').plink, 0.75, 3.6, 0x1f5a8a], [H('lost').left, 0.6, 2.9, 0x2a7a6a], [H('lost').right, 0.6, 2.9, 0xc08a2a]]) { { const t = o.t; o.t = 1; o.update(0.016); o.t = t; } shot(o.id, o.g, y, z, bg, 0.2); } } { const C = G.regions.hoursC, q = C.queen, m = C.mote, f = G.regions.hoursB.flick; f.userData.halo.visible = false; shot('queen', q, 1.7, 8.6, 0x5a3a8a, 0.2); shot('mote', m, 0.42, 2.5, 0x8a5aa8, 0.2); shot('flick', f, 1.05, 4.6, 0x2a3a7a, 0.2); f.userData.halo.visible = true; } shot('curfew', G.works.alarm.g, 3.3, 12.5, 0x3a2a7a, 0.2); G.works.show();
}
/** Title screen over the living park. */
function title(G) {
  const show = () => {
    G.setMode('title'); G.ui.show(false); G.player.hidden = false; G.region.id !== 'park' && G.enter('park'); G.player.place({ x: 2.4, y: 0, z: 66.5, r: 0.35 }); G.park.refs.crowd.clearing(2.2, 68.4, 3.4); G.player.setEmote('wave', 'happy'); G.player.lockEmote = true; G.player.inv = 0;
    const portrait = innerWidth < innerHeight; G.camera.to((t) => (portrait ? [2.0 + Math.sin(t * 0.12) * 0.4, 1.9, 71.6] : [1.1 + Math.sin(t * 0.12) * 0.7, 1.75 + Math.sin(t * 0.09) * 0.15, 71.6]), () => (portrait ? [2.35, 1.0, 62] : [0.5, 2.0, 60]), 0);
    const cont = !!Object.keys(G.state.quests).length, el = document.createElement('div'); el.id = 'title'; el.innerHTML = `<div><div class="logo">${LOGO}</div><br><div class="tag">Find a way home. Eventually.</div></div><div class="menu">${cont ? '<button class="btn gold" data-a="go">Continue</button><button class="btn" data-a="new">New game</button>' : '<button class="btn gold" data-a="new">Play</button>'}${G.backwards.other() ? `<button class="btn" data-a="swap">${G.mirror ? 'The right way round' : 'Backwards festival'}</button>` : ''}<button class="btn" data-a="party">Party for 2 to 4</button><button class="btn" data-a="set">Settings</button></div><div class="foot">${langs()}<div>Best with sound. Keyboard and mouse, touch or gamepad.</div></div>`; G.ui.el.append(el);
    const act = async (a) => { G.audio.init(); G.audio.sfx('ui'); G.audio.music('main', G.realNow ? 'golden' : 'festival', 1, 0.8); if (a === 'swap') { G.backwards.ask(); return; } if (a === 'party') { el.style.display = 'none'; if (await G.together.open()) el.remove(); else el.style.display = ''; return; } if (a === 'set') { el.style.display = 'none'; G.ui.tab = 'settings'; G.setMode('menu'); G.ui.panel(); G.ui.pn.querySelector('.tabs')?.remove(); G.ui.onClose = () => { el.style.display = ''; G.setMode('title'); }; return; } if (a === 'new' && cont) { const ok = await G.ui.modal('<h2>Start again?</h2><p>This replaces the saved adventure.</p>', [{ t: 'Keep my save', v: 0 }, { t: 'New game', v: 1, gold: 1 }]); if (!ok) return; } el.remove(); G.begin(a === 'go'); };
    onLang(el); el.querySelectorAll('button[data-a]').forEach((b) => (b.onclick = () => act(b.dataset.a)));
  };
  G.watch();
  G.begin = async (cont) => {
    if (G.stale) { G.move.reload(); return; } /* somebody played on in another window: read it again */
    G.park.refs.crowd.clearing();
    G.player.lockEmote = false; G.player.setEmote(null); G.started = true; if (!cont) { G.wipe(); G.started = true; G.links.unwrap(); G.story.apply(); G.setMode('cutscene'); await G.fade(1, 0.4); G.camera.shot = null; G.enter('park'); G.ui.show(true); await G.story.intro(); }
    else { G.setMode('cutscene'); await G.fade(1, 0.4); G.camera.shot = null; G.camera.back = null; const p = G.saved?.pos || { region: 'park', ...G.park.spawn }; G.links.unwrap(); G.story.apply(); G.enter(p.region, p.x !== undefined ? p : null); G.ui.show(true); await G.fade(0, 0.5); G.setMode('play'); G.quests.checkAll(); G.quests.migrate(); }
  };
  G.toTitle = async () => { G.saved = Save.load() || { state: G.state, pos: { region: 'park', ...G.park.spawn } }; G.started = false; G.musicOverride = null; G.setMode('cutscene'); await G.fade(1, 0.4); G.enter('park'); G.audio.music('stage', null); show(); await G.fade(0, 0.5); };
  show();
}
