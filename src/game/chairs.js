import { DECK } from '../world/lake.js';

/** Room for Three More: the friends Petey made after the party get chairs of their own on the bandstand. */
export function buildChairs(G) {
  const N = G.night, Q = G.quests, P = G.player, ui = G.ui, R = G.regions.lake, park = G.park, F = () => G.state.flags, asked = () => (G.state.last ||= {}), W = G.yard.win, D = G.golf.divot, O = G.before.park, S = (G.chairs = {});
  const petey = (t, m = 'talk') => { P.actor.setMood(m); return ui.say('petey', t, { name: 'Petey' }); };
  const NEW = (S.list = [
    { id: 'winnie', name: 'Winnie', quest: 'track', step: 'meet', met: () => Q.st('track') === 2, f: W, p: () => W.pos, at: [-4.7, 3.1], pic: [-3.05, 1.15], who: ['winnie', 'Winnie', ['A stage that floats! Who signed THAT off? …It’s very good. I’ve checked it twice.', 'Is anybody going to use that lake for a splashdown? Asking as a professional.']],
      ask: async () => { await petey('Winnie! There’s a party on the lake. There’s a chair with your name on it.', 'happy'); await tell('What’s its weight limit?'); await petey('…It’s a chair.', 'smirk'); await tell('Everything’s got a weight limit, love. I’ll bring a spanner. And a cake. The cake’s also got a weight limit.', 'happy'); }, line: 'Is my helmet in the way? Good. It’s a lovely helmet.' },
    { id: 'divot', name: 'Divot', quest: 'golf', step: 'meet', met: () => !!F().knocked, f: D, p: () => D.pos, at: [4.5, 3.2], pic: [3.3, 1.1], who: ['divot', 'Divot', ['I counted thirteen people. THIRTEEN. And not one of them has thrown anything at me.', 'Somebody said “nice to see you”. To ME. I’ve written down the time.']],
      ask: async () => { await petey('Divot, would you like to come to a party?', 'happy'); await tell('Oh! What do I have to catch?', 'oh'); await petey('Nothing. You only have to turn up.', 'smile'); await tell('…Just turn up. And people will be… pleased?', 'sad'); await petey('Very.', 'happy'); await tell('I’ll put the clean jumper on.', 'happy'); }, line: 'Is this the bit where I hold still? I’m VERY good at holding still.' },
    { id: 'opal', name: 'Opal', quest: 'vesper', step: 'meet', met: () => !!F().opal, a: O, p: () => O.group.position, at: [5.4, -6.0], pic: [2.72, 0.12], s: 'dance', ps: 'wave', who: ['opal', 'Opal', ['When I left, this was a duck pond. ONE duck. We called him The Management.', 'I said good evening to the fish. I do believe it blushed.']],
      ask: async () => { await petey('Opal! We’re taking a picture on the lake. Everybody’s in it.', 'happy'); await tell('A photograph! In my day you had to hold still for eleven seconds.', 'smile'); await petey('It’s quicker now. Mo still blinks.', 'smirk'); await tell('And will Vesper be there?', 'smile'); await petey('She got there yesterday.', 'smirk'); await tell('Of course she did. I shall fetch my good coat.', 'happy'); }, line: 'Good evening, everybody! Oh, I’ve wanted to say that to a CROWD.' },
  ]); let now = null;
  const tell = async (t, m = 'smile') => { const g = now, o = g.f || g.a; o.setMood(m); o.talking = true; try { return await ui.say(g.id, t, { name: g.name }); } finally { o.talking = false; } };
  for (const g of NEW) {
    g.on = () => !!asked()[g.id]; N.seat(g); N.guests.push(g); N.lines[g.id] = g.who; N.chat(g);
    G.things.push({ R: park, r: 2.6, pri: 2.7, pos: () => g.p(), label: () => (Q.st('chairs') === 1 && g.met() && !asked()[g.id] ? `Invite ${g.name}` : null), act: () => G.talk(async () => { now = g; P.setEmote('wave', 'happy'); await g.ask(); }, g.p()).then(() => {
      asked()[g.id] = 1; const p = g.p(); G.audio.sfx('star'); G.fx.burst({ x: p.x, y: (p.y || 0) + 1.5, z: p.z }, { n: 24, color: [0xffe08a, 0xff8ad0], kind: 1, speed: 3, size: 0.26 }); Q.add('chairs', 'ask'); if (Q.prog('chairs', 'ask') >= 3) ui.toast('Three more chairs', 'Ring the bell on Wick’s pier. Then everybody back in the picture.', 'heart', 8000); G.save();
    }) });
  }
  /* what they say when the camera comes out: once each, the first time they are in it */
  const here = () => NEW.filter((g) => g.was);
  N.squeeze = async () => { for (const g of here()) if (!asked()[g.id + 'P']) { now = g; asked()[g.id + 'P'] = 1; await tell(g.line, 'happy'); } };
  N.pictured = () => { if (here().length < 3 || Q.st('chairs') !== 1) return false; Q.add('chairs', 'photo'); G.ach('squeeze'); return true; };
  const JOB = { winnie: 'chairs, checked twice', divot: 'who only had to turn up', opal: 'a hundred years late, and right on time' }; N.extras = () => here().map((g) => [g.name, JOB[g.id]]);
  const T = G.targets; T['chairs.ask'] = () => { const L = NEW.filter((g) => !asked()[g.id]), d = (g) => Math.hypot(g.p().x - P.pos.x, g.p().z - P.pos.z), A = L.filter((g) => g.met()).sort((a, b) => d(a) - d(b)); if (A.length) { const p = A[0].p(); return { x: p.x, y: 0, z: p.z, region: 'park' }; } return L.length ? Q.target(L[0].quest) || (typeof T[`${L[0].quest}.meet`] === 'function' ? T[`${L[0].quest}.meet`]() : T[`${L[0].quest}.meet`]) : null; };
  T['chairs.photo'] = () => (N.on ? T['last.photo'] : { x: R.ox + 4.7, y: DECK + 1, z: 57.2, region: 'lake' });
  return S;
}
