import { Save } from '../core/save.js';
import { KEEP } from '../world/keepsakes.js';
import { MEDALS, OUTFITS, QUESTS } from './data.js';
import { I } from '../ui/icons.js';
import { $lang as LANG } from '../lang/index.js';

const PAIR = { left: 'right', right: 'left', west: 'east', east: 'west', LEFT: 'RIGHT', RIGHT: 'LEFT', West: 'East', East: 'West' };
/** In a mirror the midway is east of the carousel. Only directions change: "all right" stays all right. */
const SWAP = {
  en: (t) => t.replace(/\b(south-|north-)?(west|east|West|East)\b/g, (_, p, w) => (p || '') + PAIR[w]).replace(/\b(to|on|To|On) (the) (left|right)\b(?! way| side of)/g, (_, a, b, w) => `${a} ${b} ${PAIR[w]}`).replace(/\b(LEFT|RIGHT)-hand\b/g, (_, w) => `${PAIR[w]}-hand`),
  fr: (t) => t.replace(/(l’|L’|sud-|nord-)(ouest|est)(?![\wÀ-ÿ-])/g, (_, a, w) => a + (w === 'est' ? 'ouest' : 'est')).replace(/(gauche (?:est )?)?(^|[\s«])(à|À|de) (gauche|droite|GAUCHE|DROITE)(?= d|[.,;:!?]| a |$)/g, (m, x, a, b, w) => (x ? m : `${a}${b} ${{ gauche: 'droite', droite: 'gauche', GAUCHE: 'DROITE', DROITE: 'GAUCHE' }[w]}`)),
  it: (t) => t.replace(/\b(ovest|est|Ovest|Est)\b(?!’)/g, (w) => ({ ovest: 'est', est: 'ovest', Ovest: 'Est', Est: 'Ovest' })[w]).replace(/(sinistra (?:è )?)?(^|[\s«])([aA]) (sinistra|destra|SINISTRA|DESTRA)(?= d|[.,;:!?]| ha |$)/g, (m, x, a, b, w) => (x ? m : `${a}${b} ${{ sinistra: 'destra', destra: 'sinistra', SINISTRA: 'DESTRA', DESTRA: 'SINISTRA' }[w]}`)),
};
export const swapSides = SWAP[LANG];

/** What a new adventure takes along from the other one, and what the other one gets back. */
export function carry(from, to) {
  to.up = { ...to.up, ...from.up }; to.ach = { ...to.ach, ...from.ach }; to.best = { ...to.best }; for (const k in from.best) { const m = MEDALS[k], a = to.best[k], b = from.best[k]; to.best[k] = !a ? b : m?.low ? Math.min(a, b) : Math.max(a, b); }
  for (const k of ['hat', 'top', 'pack', 'daily', 'tent', 'friends']) if (from[k] !== undefined) to[k] = from[k]; to.album = from.album || to.album || []; to.kept = [...new Set([...(to.kept || []), ...(from.kept || []), ...KEEP.filter((k) => (k.q ? from.quests[k.q]?.st === 2 : k.own(from))).map((k) => k.id)])]; if (from.flags.yawemoh) to.flags.yawemoh = 1; return to;
}
/**
 * The whole festival again, seen in a mirror: left is right, coins and medallions are somewhere else, and the big four do not hold back.
 * Both adventures are kept side by side; only one of them is awake at a time.
 */
export function buildBackwards(G) {
  const ui = G.ui, Q = G.quests, F = () => G.state.flags, S = (G.backwards = {}), say = (t) => G.opening.voice('Yetep', t); S.other = () => !!Save.other(); S.open = () => !!(F().done || G.mirror || S.other());
  const strip = (s) => ({ ...s, album: [] }), blank = (mirror) => ({ v: 1, seed: (Math.random() * 1e9) | 0, got: {}, coins: 0, xp: 0, flags: {}, up: {}, hat: null, top: null, pack: null, photos: {}, ach: {}, quests: {}, wins: {}, recs: {}, best: {}, stats: { time: 0, falls: 0, jumps: 0, coins: 0, wrong: 0 }, track: null, greeted: [], bands: {}, album: [], ...(mirror ? { mirror: 1 } : {}) });
  /** Put this one to sleep and wake the other one. Nothing is thrown away: if there is no room for both, nothing changes. */
  S.swap = async () => {
    const sorry = (t) => ui.modal(`<h2>Not on this page</h2><p>${t}</p>`, [{ t: 'OK', v: 0, auto: 1 }]); if (!Save.lasting()) return sorry('This browser does not let the game keep anything here, so there is no room for a second adventure.');
    if (G.started) G.save(); const here = Save.load() || { state: G.state, pos: { region: 'park' } }, there = Save.other(), next = { state: carry(here.state, there?.state || blank(!G.mirror)), pos: there?.pos || { region: 'park', x: 0, y: 0, z: 93, r: Math.PI } }; G.noSave = true;
    if (!Save.keepOther({ ...here, state: strip(here.state) })) { if (there) Save.keepOther(there); else Save.keepOther(null); G.noSave = false; return sorry('There is not enough room here for a second adventure. Nothing has changed.'); }
    if (!Save.store(next)) { Save.store(here); if (there) Save.keepOther(there); else Save.keepOther(null); G.noSave = false; return sorry('There is not enough room here for a second adventure. Nothing has changed.'); }
    G.setMode('cutscene'); G.audio.sfx('portal'); await G.fade(1, 0.6, 0x0a2a3a); G.move.reload(); return true;
  };
  S.ask = async () => {
    const o = S.other(), v = await ui.modal(G.mirror ? '<h2>The right way round?</h2><p>' + (o ? 'Your first adventure is exactly where you left it.' : 'There is no first adventure on this device yet, so it starts at the gates.') + ' This one waits here, backwards, until you come back.</p>' : o ? '<h2>.niaga olleH</h2><p>The backwards festival is where you left it. Everything here waits for you.</p>' : '<h2>The Backwards Festival</h2><p>The whole night again, from the other side of the mirror. Left is right, the coins and medallions have moved, and the big four are not holding back.</p><p>Outfits, awards, best times and everything in your tent come with you. <b>This adventure is kept safe</b>, and you can change between the two whenever you like.</p>', [{ t: G.mirror ? 'Go back' : o ? 'Step through' : 'Turn it round', v: 1, gold: 1 }, { t: 'Not now', v: 0, auto: 1 }]); if (v) return S.swap();
  };
  G.book.chapters.push({ id: 'yaw', name: G.mirror ? 'The Festival, the Right Way Round' : 'The Backwards Festival', pic: [0, 28], lock: 'Go home first.', about: G.mirror ? 'Your first adventure, exactly where you left it.' : 'The whole night again, with left on the right.', st: () => (!S.open() ? 0 : F().yawemoh ? 2 : 1), play: S.ask });
  if (!G.mirror) { G.bus.on('done', (id) => { if (id === 'party' && !S.other()) { say(['Hey. Other me. You’ve seen the whole night from your side.', 'Want to try it from mine? Everything’s the wrong way round. It’s in your chapter book.']); } }); return; }

  /* ---------------- on this side ---------------- */
  document.body.classList.add('mirror'); const walk = (o) => { for (const k in o) { if (typeof o[k] === 'string') { if (k !== 'id' && k !== 'icon') o[k] = swapSides(o[k]); } else if (o[k] && typeof o[k] === 'object') walk(o[k]); } }; walk(QUESTS); walk(G.guide.plan); for (const q of G.snaps.list) q.cap = swapSides(q.cap);
  const LINES = {
    invisible: ['Told you. Everything here is where you left it. I just put it on the other side.', 'I moved the coins, too. And the moons. I had a lot of time.'], carnival: ['You throw left-handed now. It suits you.'], mascot: ['He said “tah”. He always says “tah” to me.'], concert: ['I play that song too, you know. Every night. Starting with the last note.', 'That big quiet thing heard you. It’s in a mood. I may have told it you were coming back.'], hush: ['It really wasn’t holding back. You do know you could have just stayed home?'], works: ['Five past twelve, backwards. He hated that.'], tickets: ['That’s five tickets. The palace is behind the stage. Still. I couldn’t lift it.'], maze: ['Nearly at my place. When you see me, act surprised. I’ve been practising my big speech.'], yetep: ['Good speech, wasn’t it? I cried a bit. Backwards. They go up.'], lake: ['The Glub says hello. The Glub says it upside down as well.'],
  };
  G.bus.on('done', (id) => { if (LINES[id]) say(LINES[id]); }); const intro = G.story.intro; G.story.intro = async (...a) => { const r = await intro(...a); say(['My way round this time. Left is right. Mind the trees.', 'I’ll be about. Somebody has to laugh at you.']); return r; };
  G.bus.on('done', async (id) => {
    if (id !== 'home') return; const first = !F().yawemoh; F().yawemoh = 1; const it = OUTFITS.find((o) => o.id === 'topBack'), mine = G.state.up.topBack; G.state.up.topBack = 1; G.ach('yawemoh'); G.save(); if (!first && mine) return;
    const wait = setInterval(() => { if (G.mode !== 'play') return; clearInterval(wait); ui.toast(it.name, 'Yetep left it on the other side of the mirror. It is in your bag now.', 'star', 8000); say(['.emoh emocleW', 'You did it twice. Nobody does it twice. Come and wave.']); }, 500);
  });
  S.card = I.star;
}
