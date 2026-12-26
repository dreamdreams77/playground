import { MEDALS, QUESTS } from './data.js';
import { I } from '../ui/icons.js';

const esc = (s) => s.replace(/</g, '&lt;');
/** Every chapter of the night in the order most people meet them. `at` is where to stand to do it again. */
const CHAPTERS = [
  { id: 'invisible', name: 'Nobody Home', pic: [-6, 66], lock: '', about: 'A hat, a mirror, and a whole festival that looks straight through you.' },
  { id: 'carnival', name: 'The Carnival Midway', pic: [-40, 40], lock: 'Say hello to somebody first.', about: 'Four booths that play themselves.', best: ['cans', 'whack', 'ducks', 'striker'], at: { x: -40, y: 0, z: 40.6, r: -Math.PI / 2 }, note: 'All four booths are around you.' },
  { id: 'arcade', name: 'The Neon Arcade', pic: [73, 40], lock: 'Say hello to somebody first.', about: 'Three machines, and a name at the top of each.', best: ['bricks', 'comet', 'echo'], at: { x: 71, y: 0.1, z: 40, r: Math.PI / 2 } },
  { id: 'mascot', name: 'The Cloudtop Isles', pic: [-61, -47], lock: 'Say hello to somebody first.', about: 'A very long way up, after a very pink rabbit.', best: ['race_isles'], region: 'isles' },
  { id: 'backstage', name: 'Access All Areas', pic: [6, -102], lock: 'Bring Bop home. He knows a way in.', about: 'Mirrors, a locked vault, and something in it, humming.', at: { x: 8, y: 0, z: -94, r: Math.PI } },
  { id: 'concert', name: 'Scream It Back', pic: [0, -72], lock: 'Find the guitar backstage.', about: 'One song, five frets, nobody on lead.', best: ['show'], at: { x: 2.9, y: 2.1, z: -69.8, r: Math.PI } },
  { id: 'chords', name: 'Three Chords', pic: [25, -65], lock: 'Play the last song.', about: 'A guitar that hums, some cushions that sleep, and a bell that nobody can reach.', at: { x: 0, y: 20.55, z: -78.2, r: 0 }, note: 'The best seat in the house. Mind the edge.' },
  { id: 'hush', name: 'The Hush', pic: [0, -118], lock: 'Play the last song.', about: 'It is very big, very quiet, and it can’t get its headphones off.', best: ['boss_hush'], fight: (h) => G().hush.fight(true, h) },
  { id: 'band', name: 'Petey’s Band', pic: [-8, -76], lock: 'Make friends with the Hush.', about: 'One board of lights, four musicians, and a tune that won’t go away.', at: { x: -10.4, y: 2.1, z: -75, r: Math.PI }, note: 'The board is right behind you.' },
  { id: 'maze', name: 'The Mirror Palace', pic: [0, -145], lock: 'Finish the concert, and find five golden tickets.', about: 'Three trick rooms, three shards, eight ways out.', region: 'maze' },
  { id: 'yetep', name: 'The Boy in the Glass', pic: [0, -150], lock: 'Open the Hall of Eight, in the Mirror Palace.', about: 'He has your face and your hat, and he is rubbish at stopping.', best: ['boss_yetep'], fight: (h) => G().yetep.fight(h) },
  { id: 'party', name: 'The Guest of Honour', pic: [46, -4], lock: 'Find the one honest mirror.', about: 'Golden hour, in the festival where everybody can see you.', w: 1, at: { x: 0, y: 0, z: 80, r: Math.PI } },
  { id: 'lake', name: 'The Night Lake', pic: [-86, 14], lock: 'Say hello to somebody first.', about: 'Four lanterns, a swan, and something large that likes the light.', best: ['boss_glub'], fight: async (h) => { await G().go('lake', null, { portal: false }); return G().glub.fight(h); } },
  { id: 'haunt', name: 'Boo Manor', pic: [-28, -10], lock: 'Say hello to somebody first.', about: 'A house full of ghosts, all of them shyer than you.', best: ['haunt'], at: { x: -29.6, y: 0, z: -2.4, r: Math.PI } },
  { id: 'works', name: 'Under the Festival', pic: [0, -91], lock: 'Make friends with the Hush.', about: 'Three mainsprings and one very punctual clock.', best: ['boss_clock'], fight: (h) => G().works.fight(h) },
  { id: 'parade', name: 'The Midnight Parade', pic: [-3.6, -89.6], lock: 'Get home, and give everybody nine more minutes.', about: 'Six floats, a thousand hands, and you at the front.', best: ['parade'], at: { x: -3.6, y: 0, z: -91.4, r: 0 } },
  { id: 'hours', name: 'Small Hours', pic: [-16, 95], lock: 'Move into the tent, with Smidge.', about: 'Petey is asleep. His hat isn’t. One small shadow goes after it.', play: () => G().hours.begin(0) },
  { id: 'track', name: 'Off the Drawing Board', pic: [69, -27], lock: 'Win all five golden tickets.', about: 'A roller coaster of your own, one piece at a time, and a mole who has never been on one.', best: ['ride'], at: { x: 68.4, y: 0, z: -24.4, r: Math.PI }, note: 'The drawing board is right in front of you.' },
  { id: 'rail', name: 'The Night Train', pic: [90, -24], lock: 'Bring Bop home.', about: 'Three small stops, ten long roofs and somebody with a whistle.', best: ['rail'], at: { x: 90.5, y: 0.4, z: -22.4, r: 2.6 }, note: 'Ottoline is on the platform.' },
  { id: 'golf', name: 'Nine Small Worlds', pic: [25.6, 53.4], lock: 'Mend the Mirror Palace.', about: 'Nine silly holes, and the gopher at the bottom of every one of them.', best: ['golf'], at: { x: 24.4, y: 0, z: 58.4, r: Math.PI }, note: 'Divot’s hill is right in front of you.' },
  { id: 'behind', name: 'Behind the Glass', pic: [-7, 86], lock: 'Go home, and wave to Yetep on the way.', about: 'The same night, from the other side of every mirror.', at: { x: -5.4, y: 0, z: 86.4, r: -2.3 } },
  { id: 'vesper', name: 'Back Tomorrow', pic: [-12, 49], lock: 'Be seen at the real festival.', about: 'Two evenings, a hundred years apart, and somebody who only meant to be a minute.', at: { x: -9.6, y: 0, z: 46.6, r: -0.9 }, note: 'Opal works beside Vesper’s stall.' },
  { id: 'last', name: 'One Last Night', pic: [-86, 14], lock: 'Light the lake, go home, and make friends with the Hush and Yetep.', about: 'Five rockets, one bandstand, everybody you know.', region: 'lake', note: 'Ring the bell by the jetty.' },
  { id: 'morning', name: 'The Morning After', pic: [5.4, 68], lock: 'March in the Midnight Parade.', about: 'Everybody has gone home. Somebody has to put the chairs away.', at: { x: 4.1, y: 0, z: 68, r: Math.PI / 2 } },
  { head: 'Between the chapters' },
  { id: 'tent', name: 'Reserved for Nobody', pic: [-16, 95], lock: 'Win at the midway. You will need somewhere to put the prizes.', about: 'One tent on a closed campsite, with the lights on.', region: 'tent' },
  { id: 'swift', name: 'Swift’s Races', pic: [-9, 10], lock: 'Say hello to somebody first.', about: 'Four races, one snail, no hurry.', best: ['race_dash', 'race_roofs', 'race_isles', 'race_glide'], at: { x: -7.4, y: 0, z: 11.4, r: -2.2 } },
  { id: 'endless', name: 'The Endless Night', pic: [31, 25], lock: 'Play the last song.', about: 'One small room after another, never the same ones twice.', best: ['endless'], at: { x: 28.2, y: 0, z: 26.6, r: 2.2 }, note: 'Lull is on the end of the bed.' },
  { id: 'bump', name: 'The Big Bump', pic: [71.6, 1.6], lock: 'Find the tent behind the food village.', about: 'Six cars, one floor, and everybody’s stars all over it.', best: ['bump'], at: { x: 64.8, y: 0, z: 2.2, r: 1.57 }, note: 'Prang is beside the cars.', st: (g) => (g.state.ach.bump ? 2 : g.state.flags.prang ? 1 : 0) },
  { id: 'pinball', name: 'The Little Festival', pic: [80, 19], lock: 'Find the big machine behind the arcade.', about: 'A pinball machine the size of a house, and Petey is the ball.', best: ['pinball'], at: { x: 80, y: 0, z: 15, r: 0 }, note: 'Step up to the coin slot.', st: (g) => (g.state.best.pinball ? 2 : g.state.flags.pinned ? 1 : 0) },
  { id: 'album', name: 'The Festival Album', pic: [12, 45], lock: 'Say hello to somebody first.', about: 'Twelve people who would like a picture of something in particular.' },
  { id: 'long', name: 'The Long Count', pic: [-9, 10], lock: 'Make friends with the Hush, Yetep, the Glub and Curfew.', about: 'All four of them, one after another, on one clock.', best: ['marathon', 'marathonHard'], st: () => (!G().marathon.open() ? 0 : G().state.best.marathon || G().state.best.marathonHard ? 2 : 1), play: async () => { const v = await G().marathon.menu(); if (v) await G().marathon.start(v === 2); } },
];
let game; const G = () => game;

/** The programme of everything that has happened so far, with a way back to each of them. */
export function buildBook(g) {
  game = g; const Q = g.quests, ui = g.ui, S = (g.book = { chapters: CHAPTERS }), st = (S.st = (c) => (c.st ? c.st(g) : Q.st(c.id))), L = () => CHAPTERS.filter((c) => c.id); S.done = () => L().filter((c) => st(c) === 2).length;
  const busy = () => (g.race?.on ? 'Finish the race first.' : g.endless?.run ? 'Finish the night first.' : g.marathon.on || g.region.fight?.on || ['glass', 'quiet'].includes(g.region.id) ? 'Finish the fight first.' : ['parade', 'train', 'behind', 'before', 'rail', 'hoursA', 'hoursB', 'hoursC', 'hoursD', 'roomA', 'roomB', 'roomC'].includes(g.region.id) ? 'Finish this chapter first.' : g.race?.building ? 'Finish building first.' : g.lake?.sail ? 'Bring the swan ashore first.' : ''); S.busy = busy;
  /** Turn the page and be there. */
  S.go = async (c) => {
    const world = async () => { if (!!g.realNow === !!c.w || (!c.w && !['carnival', 'swift', 'album'].includes(c.id) && !c.at)) return; g.state.flags.real = c.w ? 1 : 0; g.real(!!c.w); };
    if (c.play) return c.play(); if (c.fight) { const v = await ui.modal(`<h2>${c.name}</h2><p>${c.id === 'hush' || c.id === 'works' ? 'It would love to go again. How should it be?' : 'He would love to go again. How should it be?'}</p>`, [{ t: 'For fun', v: 1, gold: 1 }, { t: 'For real', v: 2 }, { t: 'Not now', v: 0, auto: 1 }]); if (v) await c.fight(v === 2); return; }
    const name = { name: c.name, sub: c.note || 'Once more, from the top', portal: false }; if (c.region) return g.go(c.region, null, name); await g.go('park', { ...c.at }, { ...name, mid: () => { if (c.w || g.realNow) world(); } });
  };
  const best = (id) => { const n = g.state.best[MEDALS[id].key || id]; return n ? `<span>${g.medals.icon(g.medals.tier(id))}${MEDALS[id].name} <b>${g.medals.fmt(id, n)}</b></span>` : ''; };
  ui.tab_book = (s) => {
    const b = busy(), all = L(); s.append(ui.node(`<div class="row bookh"><button class="btn small" id="bback">Back</button><h2>The Chapter Book</h2></div>`)); s.querySelector('#bback').onclick = () => { g.audio.sfx('back'); ui.tab = 'quests'; ui.panel(); }; s.append(ui.node(`<div class="sec">${S.done()} of ${all.length} chapters finished.${b ? ` ${b}` : ' Finished ones can be played again.'}</div>`)); let n = 0;
    for (const c of CHAPTERS) {
      if (c.head) { s.append(ui.node(`<div class="sec">${c.head}</div>`)); n = -1e3; continue; } n++; const t = st(c), q = QUESTS[c.id], again = t === 2 && (c.at || c.region || c.fight || c.play), show = t === 1, e = ui.node(`<div class="chap ${['lock', 'now', 'done'][t]}" data-ch="${c.id}"><div class="gm"><img alt="" src="${g.guide.pic({ id: `ch_${c.id}`, pic: c.pic })}">${t === 2 ? `<i>${I.check}</i>` : t === 0 ? `<i>${I.lock}</i>` : I.pin}</div><div><h3>${n > 0 ? `<em>${n}</em>` : ''}${t || c.id === 'invisible' ? esc(c.name) : '???'}</h3><p>${t ? c.about : c.lock}</p>${t === 1 && q ? `<p class="gt">${esc((Q.step(c.id)?.text) || q.desc)}</p>` : ''}${c.best && t ? `<div class="bst">${c.best.map(best).join('')}</div>` : ''}${again ? `<button class="btn small gold" ${b ? 'disabled' : ''}>Play again</button>` : show ? `<button class="btn small" ${b && c.play ? 'disabled' : ''}>${c.play ? (c.id === 'yaw' ? 'Turn it round' : 'Play') : Q.tracked() === c.id ? 'On your way' : 'Show me the way'}</button>` : ''}</div></div>`);
      const bt = e.querySelector('button'); if (bt) bt.onclick = () => { g.audio.sfx('ui'); if (again || c.play) { ui.close(); if (g.mode === 'play') S.go(c); } else { Q.track(c.id); ui.close(); } }; s.append(e);
    }
  };
  S.card = () => { const e = ui.node(`<button class="bookc">${I.book}<span><b>The Chapter Book</b>${S.done()} of ${L().length} finished. Best times, and another go.</span></button>`); e.onclick = () => { g.audio.sfx('ui'); ui.tab = 'book'; ui.panel(); }; return e; };
}
