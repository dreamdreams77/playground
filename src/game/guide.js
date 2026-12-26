import { QUESTS, WORLD } from './data.js';
import { I } from '../ui/icons.js';

/**
 * Madame Vesper's festival programme: one good thing to do next, in an order that eases a new visitor in.
 * q: the quest it belongs to; step: only this part of it; pic: the spot on the map; begin: the programme may start the quest itself.
 */
const PLAN = [
  { id: 'midway', q: 'carnival', pic: [-40, 43], size: 0, title: 'Win something', why: 'The booths west of the carousel run themselves tonight. Any three wins will do.', tip: 'Can Smash and the Duck Gallery are the friendliest two.' },
  { id: 'tent', q: 'tent', pic: [-16, 95], size: 0, title: 'Move in', why: 'There is a tent on the closed campsite, reserved for nobody. That is you, for now.', tip: 'Everything you win and everybody you help leaves you something to put on a shelf.' },
  { id: 'gin', q: 'gin', pic: [52, -10], size: 0, title: 'Try to order a drink', why: 'Petey is thirty-four and has ID. What could go wrong?', tip: 'The Thirsty Moon is in the food village.' },
  { id: 'arcade', q: 'arcade', pic: [73, 38], size: 0, title: 'Beat a machine', why: 'Three cabinets at the back of the Neon Arcade keep score. One of them needs a new name at the top.', tip: 'Echo Lights only asks for a good memory.' },
  { id: 'crown', q: 'tickets', step: 't4', pic: [0, 30], size: 0, title: 'Climb the carousel', why: 'There is a golden ticket on its crown, and the best view of the plaza.', tip: 'Start on the red platforms beside the popcorn stall.' },
  { id: 'swift', q: 'swift', step: 'meet', pic: [-9, 10], size: 0, title: 'Meet a snail with a stopwatch', why: 'Swift knows four moves that make the whole festival easier to get around, and has a present for you.', tip: 'He is on a red box just off the plaza, on the way to the stage.' },
  { id: 'wheel', q: 'tickets', step: 't3', pic: [-58, -4], size: 0, title: 'Ride the Ferris wheel', why: 'Step off at the very top. There is a platform up there that nobody talks about.', tip: 'Something up there whispers. Listen to it.' },
  { id: 'haunt', q: 'haunt', pic: [-28, -10], size: 1, title: 'Ride the Ghost Train', why: 'Boo Manor is full of ghosts, and every one of them is shyer than you are.', tip: 'Point the lamp at them. They can’t bear it.' },
  { id: 'burger', q: 'order', pic: [42, -13], size: 0, title: 'Run a burger stall', why: 'The cook at Cosmic Burger has vanished and the line is getting hungry.', tip: 'Stack each order from the bottom up.' },
  { id: 'coaster', q: 'tickets', step: 't5', pic: [58, -36], size: 0, title: 'Ride the Comet', why: 'Lean from side to side, catch the stars, keep your hat on.', tip: 'Twenty-five stars in one ride earns a ticket.' },
  { id: 'photo', q: 'photo', begin: 1, pic: [10, 20], size: 0, title: 'Ruin four photographs', why: 'Cameras cannot see Petey. They can see something, though.', tip: 'Stand behind the people who are posing.' },
  { id: 'isles', q: 'mascot', pic: [-61, -47], size: 1, title: 'Find the lost mascot', why: 'Bop went through a mirror and came out in the clouds. It is all jumping from here.', tip: 'If you fall, you land back on the last island.' },
  { id: 'backstage', q: 'backstage', pic: [22, -84], size: 0, title: 'Sneak backstage', why: 'Bop’s pass opens the gate beside the main stage. Something in there is humming.', tip: 'Turn the mirrors until the light goes where you want it.' },
  { id: 'concert', q: 'concert', pic: [0, -72], size: 0, title: 'Play the last song', why: 'Screaming Nation has lost a guitarist. You have found a guitar.', tip: 'Walk straight on. Nobody will stop you.' },
  { id: 'hush', q: 'hush', pic: [0, -118], size: 1, title: 'See what you woke up', why: 'That song was loud enough to reach something. It is behind the stage, and it is listening.', tip: 'Jump when the ring gets to you. The settings have gentle bosses.' },
  { id: 'band', q: 'band', pic: [0, -72], size: 0, title: 'Write a song', why: 'There is a board of lights on the main stage, and a band that will play whatever is on it.', tip: 'Any note goes with any other. If you’re stuck, press “Surprise me”.' },
  { id: 'works', q: 'works', pic: [0, -91], size: 1, title: 'Look under the festival', why: 'There is a trapdoor behind the main stage, and it is ticking. It has been five to twelve for a very long time.', tip: 'Three mainsprings, in any order. Somebody down there needs winding up first.' },
  { id: 'parade', q: 'parade', pic: [-3.6, -89.6], size: 1, title: 'March in the Midnight Parade', why: 'Nine more minutes is exactly long enough for a parade. Everybody you have met has a float in it.', tip: 'Nobody gets hurt. If you fall off a float, the crowd passes you back.' },
  { id: 'morning', q: 'morning', pic: [5.4, 68], size: 1, title: 'Stay until the morning after', why: 'The park at sunrise: no crowds, no glooms, no hurry. Just you, a rubbish bag and a few people who left things behind.', tip: 'The more you tidy, the higher the sun gets. Your morning waits for you if you leave.' },
  { id: 'hours', q: 'hours', pic: [-16, 95], size: 1, title: 'Have a nap, and leave Smidge in charge', why: 'Your tent has a bed in it. What happens while you’re asleep is somebody else’s story.', tip: 'You play as Smidge here. He can squish, sniff and carry.' },
  { id: 'rail', q: 'rail', pic: [90, -24], size: 1, title: 'Catch the Night Train', why: 'There is a platform behind the food village and a train that is running very late. Three small stops, three red signals.', tip: 'You can get off after any stop. It waits for you.' },
  { id: 'company', q: 'company', begin: 1, pic: [0, 80], size: 1, title: 'Be good company', why: 'Twelve people have a speech bubble over their heads and a small problem.', tip: 'Do a few now and a few later. They can wait.' },
  { id: 'lamps', q: 'lamps', begin: 1, pic: [-76, -30], size: 0, title: 'Light the hidden path', why: 'Five star lamps go out as fast as you light them. Behind them is a garden.', tip: 'Roll between them, and take the shortest way round.' },
  { id: 'drop', q: 'drop', pic: [-58, -4], size: 0, title: 'Jump off the Ferris wheel', why: 'Somebody left star balloons on the Sky Perch. It is a very long way down.', tip: 'Follow the line of stars, and aim for the rings.' },
  { id: 'whispers', q: 'whispers', pic: [-58, 0], size: 1, title: 'Hear three whispers', why: 'They describe the one honest mirror. You will want all three before the end.', tip: 'High up, above the clouds, and inside a song.' },
  { id: 'maze', q: 'maze', pic: [0, -145], size: 2, title: 'Enter the Mirror Palace', why: 'Three trick rooms, three silver shards, and a hall with eight ways out.', tip: 'It needs all five golden tickets.' },
  { id: 'yetep', q: 'yetep', pic: [0, -145], size: 1, title: 'Talk to the boy in the glass', why: 'He has your face and your hat, and he has been waiting.', tip: 'Let him run at the mirrors, not at you.' },
  { id: 'home', q: 'home', pic: [0, -145], size: 0, title: 'Go home', why: 'Eight mirrors. You know which one.', tip: 'Your whispers are in the bag, in case you need them.' },
  { id: 'party', q: 'party', pic: [46, -4], size: 1, title: 'Be seen', why: 'It is golden hour in the real festival, and Petey is the guest of honour.', tip: 'Start with that gin and tonic.' },
  { id: 'behind', q: 'behind', pic: [-7, 86], size: 1, title: 'See the other side', why: 'There is a small silver mirror by the gate, and somebody in it who has never been asked how his night was.', tip: 'He can walk into one mirror and out of another.' },
  { id: 'vesper', q: 'vesper', pic: [-12, 49], size: 2, title: 'Ask Vesper the other question', why: 'Who made the mirrors? And why could nobody see you? She has been waiting for you to ask.', tip: 'Blink in the middle of a jump. Gold rings are then, violet rings are now.' },
  { id: 'lake', q: 'lake', pic: [-86, 14], size: 2, title: 'Row out on the Night Lake', why: 'One of the park’s mirrors is dripping. Behind it are four lanterns, a swan and something large.', tip: 'It is west of the fishing pool.' },
  { id: 'album', q: 'album', pic: [12, 45], size: 1, title: 'Fill the Festival Album', why: 'Twelve visitors want a picture of something in particular, and yours is the only camera that sees everything.', tip: 'Look for a camera in a speech bubble. The viewfinder ticks things off as you line them up.' },
  { id: 'track', q: 'track', pic: [69, -27], size: 1, title: 'Build a roller coaster', why: 'There is a drawing board beside the Comet, and a mole who will build whatever you put on it.', tip: 'Six pieces make a ride. Climb first, then drop, then loop.' },
  { id: 'golf', q: 'golf', pic: [25.6, 53.4], size: 1, title: 'Play nine holes', why: 'Somebody lives under the nine chimneys behind the popcorn stall.', tip: 'Pull back and let go. The dots show where the ball starts, not where it ends up.' },
  { id: 'chords', q: 'chords', pic: [24, -68], size: 1, title: 'Learn three chords', why: 'The concert is over, and the guitar is still humming. One chord dazes glooms, one wakes the cushions and one pulls you to the stars.', tip: 'It is leaning on an amp to the right of the main stage.' },
  { id: 'endless', q: 'endless', pic: [30, 25], size: 1, title: 'Tidy somebody’s dreams', why: 'There is a bed standing up beside the plaza, and a small moon who cannot sleep. The rooms inside are never the same twice.', tip: 'Take a charm after every room. They add up.' },
  { id: 'bump', q: 'sideshow', step: 'bump', begin: 1, pic: [71, 1], size: 0, title: 'Drive a bumper car', why: 'Six cars, one floor, and everybody starts with three stars. They fall off if you bump hard enough.', tip: 'Charge at somebody who has just charged.' },
  { id: 'pin', q: 'sideshow', step: 'pin', begin: 1, pic: [80, 19], size: 0, title: 'Be the ball', why: 'There is a pinball machine behind the arcade with the whole festival inside it. It is one ball short.', tip: 'Hold the ball still on a raised flipper before you aim.' },
  { id: 'small', q: 'small', begin: 1, pic: [41, -16], size: 1, title: 'Open a very small door', why: 'There are three of them, about as tall as your knee. You know somebody who would fit.', tip: 'You need Smidge for this. The Night Lake is where people meet him.' },
  { id: 'last', q: 'last', pic: [-86, 14], size: 2, title: 'One last night', why: 'Wick has five rockets and an empty bandstand. You have friends in two worlds and a lake.', tip: 'Six invitations. Some of them can only be handed over on the real side of the mirror.' },
  { id: 'chairs', q: 'chairs', pic: [69, -27], size: 1, title: 'Put out three more chairs', why: 'Winnie, Divot and Opal have never seen the lake. They would each look very good in a photograph.', tip: 'When all three have said yes, ring the bell on the pier.' },
];
const SIZE = ['A quick one', 'Take your time', 'A big adventure'];

export function buildGuide(G) {
  const Q = G.quests, F = () => G.state.flags, S = (G.guide = { plan: PLAN }), st = () => G.state.guide || {};
  S.done = (p) => (p.step ? Q.st(p.q) === 2 || Q.prog(p.q, p.step) >= (QUESTS[p.q].steps.find((x) => x.id === p.step).n || 1) : Q.st(p.q) === 2);
  const can = (p) => !S.done(p) && (Q.st(p.q) === 1 || (p.begin && Q.st('invisible') === 2)), here = (p) => !F().done || !WORLD[p.q] || (WORLD[p.q] === 'real') === !!G.realNow;
  S.seen = () => PLAN.filter(S.done).length; S.on = () => !!st().on;
  /** The suggestion of the moment. Things on the other side of the mirror wait until everything on this side has been seen. */
  S.pick = () => { const L = PLAN.filter(can); if (!L.length) return null; const skip = st().skip || [], fresh = L.filter((p) => !skip.includes(p.id)), M = fresh.length ? fresh : L; return M.find(here) || M[0]; };
  /** Quests whose parts can be done in any order point at the part the programme is talking about. */
  S.step = (id) => { const p = S.on() && S.pick(); return p && p.q === id && p.step && Q.prog(id, p.step) < 1 ? p.step : null; };
  const aim = (p) => { G.state.guide.k = p.id; if (!Q.st(p.q)) Q.start(p.q, true); Q.track(p.q, true); };
  S.follow = (on = true) => { const g = (G.state.guide ||= {}); g.on = on ? 1 : 0; const p = on && S.pick(); if (p) aim(p); G.ui.hud(); G.save(); };
  S.other = () => { const g = (G.state.guide ||= {}), p = S.pick(); if (!p) return; g.skip ||= []; if (PLAN.filter(can).every((q) => q === p || g.skip.includes(q.id))) g.skip = []; g.skip.push(p.id); const n = S.pick(); if (g.on && n) aim(n); G.save(); };
  /** Choosing a quest by hand puts the programme away; it never argues. */
  S.byHand = (id) => { if (S.on() && S.pick()?.q !== id) { G.state.guide.on = 0; G.ui.toast('Your own way, then', 'The programme is at the top of your quests if you want it back.', 'map', 5000); } };

  /* ---- a little piece of the map with a pin in it ---- */
  const pics = {}; S.pic = (p) => (pics[p.id] ||= (() => { const m = G.park.map, [x0, z0, x1, z1] = G.park.bounds, W = 208, r = 52, c = document.createElement('canvas'), g = c.getContext('2d'), [x, z] = p.pic, k = m.width / (x1 - x0), kz = m.height / (z1 - z0); c.width = c.height = W; g.fillStyle = '#2a6a50'; g.fillRect(0, 0, W, W); g.drawImage(m, (x - r - x0) * k, (z - r - z0) * kz, 2 * r * k, 2 * r * kz, 0, 0, W, W); return c.toDataURL('image/jpeg', 0.8); })());
  const face = (p) => `<div class="gp"><div class="gm"><img alt="" src="${S.pic(p)}">${I.pin}</div><div><h3>${p.title}</h3><p>${p.why}</p><p class="gt">${p.tip}</p></div></div>`;
  S.card = (h, again) => {
    if (Q.st('invisible') !== 2) return null; const p = S.pick(), n = S.seen(); if (!p) return n === PLAN.length ? h(`<div class="guide"><div class="gh"><b>Festival programme</b><span>${n} of ${PLAN.length} seen</span></div><p class="ge">That is everything on the bill, and you were there for all of it.</p></div>`) : null;
    const on = S.on(), e = h(`<div class="guide"><div class="gh"><b>Festival programme</b><span>${n} of ${PLAN.length} seen</span></div>${face(p)}<div class="gb"><button class="btn small ${on ? '' : 'gold'}" data-g="on">${on ? 'On your way' : 'Show me the way'}</button><button class="btn small" data-g="next">Something else</button><i>${SIZE[p.size]}</i></div></div>`);
    e.querySelector('[data-g=on]').onclick = () => { G.audio.sfx('ui'); if (on) G.ui.close(); else { S.follow(); again(); } }; e.querySelector('[data-g=next]').onclick = () => { G.audio.sfx('ui'); S.other(); again(); }; return e;
  };
  /** Vesper hands it over at the end of the first conversation. */
  S.give = async () => { G.audio.sfx('magic'); const on = await G.ui.modal(`<div class="guide big"><div class="gh"><b>Festival programme</b><span>Tonight, and only tonight</span></div>${face(PLAN[0])}</div><p>One good thing at a time. It lives at the top of your quests, and it will not mind if you ignore it.</p>`, [{ t: 'Show me the way', v: 1, gold: 1 }, { t: 'I’ll wander', v: 0 }]); G.state.guide = { on, skip: [], k: PLAN[0].id }; };

  let t = 0; G.tickers.push((dt) => {
    if (G.mode !== 'play' || Q.st('invisible') !== 2 || (t -= dt) > 0) return; t = 1; if (S.seen() === PLAN.length) G.ach('seen'); if (!S.on()) return; const p = S.pick(); if (!p) { G.state.guide.on = 0; return; }
    if (p.id === G.state.guide.k) return; aim(p); G.audio.sfx('newq'); G.ui.toast(`Next: ${p.title}`, p.why, 'map', 7500);
  });
}
