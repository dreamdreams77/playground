import { rng } from '../core/util.js';
import { OUTFITS } from './data.js';
import { SWIFT } from '../world/courses.js';
import { I } from '../ui/icons.js';

const PAY = 6, ALL = 20, CARD = 7, FULL = 50;
/**
 * Everything a day can ask for. The date alone chooses, so everybody gets the same three; only what somebody cannot do yet is skipped.
 * score: a result in one of the games (or races, in hundredths, where less is better); of: smallest amount, largest, step. count: things that add up over the day.
 */
const POOL = [
  { id: 'cans', of: [14, 17, 1], text: 'Knock down # cans in one go of Can Smash' }, { id: 'whack', of: [20, 28, 2], text: 'Score # at Whack-a-Gloom' }, { id: 'ducks', of: [22, 32, 2], text: 'Score # in the Duck Gallery' }, { id: 'striker', of: [2, 3, 1], text: 'Ring the bell # times in one go of Mighty Bonk' },
  { id: 'bricks', of: [1300, 2400, 100], text: 'Score # at Brick Nation' }, { id: 'comet', of: [1500, 2500, 100], text: 'Score # at Comet Caper' }, { id: 'echo', of: [7, 9, 1], text: 'Reach round # in Echo Lights' }, { id: 'fish', of: [14, 22, 2], text: 'Score # at Gone Fishing' }, { id: 'golf', of: [24, 34, 2], low: 1, text: 'Get round the crazy golf in # strokes or fewer' },
].map((q) => ({ ...q, slot: 0 })).concat([
  { id: 'coaster', of: [28, 44, 4], text: 'Catch # stars on the Comet Coaster' }, { id: 'drop', of: [30, 40, 2], text: 'Catch # stars in one Sky Drop' }, { id: 'cook', of: [8, 11, 1], text: 'Serve # customers at Cosmic Burger' }, { id: 'show', of: [60, 75, 5], text: 'Score #% playing Mirror Mirror' },
  { id: 'dance', of: [60, 80, 5], text: 'Score # at Star Step' }, { id: 'haunt', of: [70, 110, 10], text: 'Score # on the Ghost Train' }, { id: 'ride', of: [50, 75, 5], text: 'Build and ride a coaster worth # screams' },
  { id: 'race_dash', of: [4700, 5600, 100], text: 'Finish Festival Dash in # seconds or less' }, { id: 'race_roofs', of: [3500, 4400, 100], text: 'Finish Rooftop Run in # seconds or less' }, { id: 'race_isles', of: [5000, 6200, 100], text: 'Finish Cloudtop Dash in # seconds or less' }, { id: 'race_glide', of: [4200, 4900, 100], text: 'Finish Moonlight Glide in # seconds or less' },
].map((q) => ({ ...q, slot: 1 })), [
  { id: 'stomp', of: [4, 8, 1], text: 'Bounce on # glooms' }, { id: 'coins', of: [15, 30, 5], text: 'Collect # coins' }, { id: 'walljump', of: [5, 10, 1], text: 'Kick off a wall # times' }, { id: 'dive', of: [8, 14, 2], text: 'Dive # times' }, { id: 'pound', of: [6, 12, 2], text: 'Slam the ground # times' },
  { id: 'glide', of: [20, 40, 5], text: 'Float under the balloon for # seconds' }, { id: 'run', of: [600, 1200, 100], text: 'Run # metres' }, { id: 'photo', of: [1, 3, 1], text: 'Take # pictures in photo mode' },
].map((q) => ({ ...q, slot: 2 })));
const BY = Object.fromEntries(POOL.map((q) => [q.id, q]));

export function buildDaily(G) {
  const Q = G.quests, T = G.targets, F = () => G.state.flags, S = (G.daily = { now: () => new Date(), pool: POOL, mark: null, due: [] });
  const can = {
    coaster: () => true, cook: () => true, golf: () => F().divot, ride: () => F().winMet, drop: () => G.state.got.t3 || F().drop, show: () => F().rocked, race_dash: () => F().balloon, race_roofs: () => F().balloon, race_isles: () => F().balloon && Q.st('mascot') === 2, race_glide: () => F().balloon && G.state.ach.sky, glide: () => F().balloon, walljump: () => F().moves || F().kicked, dive: () => F().moves, stomp: () => Q.st('glooms') || F().done,
  };
  const at = (o) => ({ x: o.x, y: 0, z: o.z, region: 'park' }), thing = (id) => { const o = G.things.find((q) => q.game === id); return o && at(o); }, get = (k) => (typeof T[k] === 'function' ? T[k]() : T[k]);
  /** Where a task is done, for the marker. The things to count can be done anywhere. */
  const where = (id) => (BY[id].slot === 2 ? null : id.startsWith('race_') ? get('swift') : id === 'coaster' ? get('daredevil') : id === 'cook' ? get('order.serve') : id === 'drop' ? get('drop.fly') : id === 'show' ? get('concert') : id === 'haunt' ? get('haunt.ride') : id === 'golf' ? get('golf.nine') : id === 'ride' ? get('track.build') : thing(id));
  const dayOf = (d) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), hash = (n, s) => { let h = 2166136261 ^ n; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h ^ (h >>> 13); };
  /** The pool is dealt like a pack of cards: everything comes up once before anything comes up again, and never twice running. After the day's own task come the others, for anyone who cannot do it yet. */
  const deal = (round, slot) => { const r = rng(hash(round, 'slot' + slot)), L = POOL.filter((q) => q.slot === slot); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const order = (day, slot) => { const n = POOL.filter((q) => q.slot === slot).length, c = Math.floor(day / n), L = deal(c, slot), last = deal(c - 1, slot)[n - 1]; if (L[0] === last) L.splice(0, 2, L[1], L[0]); const k = day - c * n; return [...L.slice(k), ...L.slice(0, k)]; };
  const amount = (day, q) => { const [a, b, s] = q.of; return a + s * Math.floor(rng(hash(day, q.id))() * ((b - a) / s + 1)); };
  S.pick = (day, all) => [0, 1, 2].map((s) => { const q = order(day, s).find((x) => all || !can[x.id] || can[x.id]()); return { id: q.id, n: amount(day, q), p: 0 }; });
  S.open = () => Q.st('invisible') === 2 && (!!G.state.daily || Object.keys(G.state.wins).length > 1 || F().done) && (!!G.state.daily || !G.guide.on() || G.guide.seen() > 1); /* a newcomer has enough on their plate */ S.today = () => { const D = G.state.daily; return S.open() && D?.day === dayOf(S.now()) ? D : null; };
  S.text = (t) => BY[t.id].text.replace('#', (t.id.startsWith('race_') ? t.n / 100 : t.n).toLocaleString('en')).replace(/\b1 (pictures|times|photos|volte)\b/, (_, w) => `1 ${{ volte: 'volta' }[w] || w.slice(0, -1)}`);
  const gifts = OUTFITS.filter((o) => o.gift), ready = (t) => S.due.push(t);

  /** Look at the calendar. A new day brings three new tasks; stamps stay. */
  S.check = () => {
    if (!S.open()) return; const day = dayOf(S.now()), D = (G.state.daily ||= { day: -1, t: [], stamps: 0 }); if (D.day === day) return; const first = D.day < 0; Object.assign(D, { day, t: S.pick(day), all: 0 }); S.mark = null; G.audio.sfx('newq'); G.ui.toast(first ? 'A daily challenge' : 'Today’s challenge', first ? 'Three small tasks, new every day. They are at the top of your quests.' : D.t.map(S.text).join('. ') + '.', 'sun', 7500); G.save();
  };
  const give = (t) => {
    const D = G.state.daily; t.d = 1; t.p = t.n; S.paying = true; G.addCoins(PAY); S.paying = false; if (S.mark === t.id) { S.mark = null; } ready({ t }); if (D.t.every((q) => q.d) && !D.all) {
      D.all = 1; D.stamps++; S.paying = true; const g = gifts.find((o) => o.gift === D.stamps), full = D.stamps % CARD === 0; G.addCoins(ALL + (full ? FULL : 0)); S.paying = false; if (g) G.state.up[g.id] = 1; ready({ all: 1, g, full, n: D.stamps });
    } G.ui.hud(); G.save();
  };
  /** A result from one of the games. Returns a line for the result screen, or nothing. */
  S.score = (id, v) => { const t = S.today()?.t.find((q) => q.id === id); if (!t || t.d) return ''; const low = !!BY[id].low || id.startsWith('race_'), ok = low ? v <= t.n : v >= t.n; if (ok) give(t); else t.p = low ? 0 : Math.max(t.p, v); return `<span class="dl">${I.sun}${ok ? `Daily task done, +${PAY} coins` : `Daily: ${S.text(t)}`}</span>`; };
  S.count = (id, n = 1) => { const t = S.today()?.t.find((q) => q.id === id); if (!t || t.d) return; const a = Math.floor(t.p); t.p += n; if (t.p >= t.n - 1e-6) give(t); else if (Math.floor(t.p) !== a && S.mark === id) G.ui.hud(); };
  for (const e of ['stomp', 'walljump', 'dive', 'pound', 'photo']) G.bus.on(e, () => S.count(e)); { const f = G.addCoins.bind(G); G.addCoins = (n) => { f(n); if (n > 0 && !S.paying) S.count('coins', n); }; }

  /* prizes wait until nothing else is on the screen */
  let sec = 0; G.tickers.push((dt) => {
    if (G.mode !== 'play' || !G.started || G.race?.on) return; const P = G.player; if (P.glide) S.count('glide', dt); else if (P.body.grounded && P.sp > 1) S.count('run', P.sp * dt); if ((sec -= dt) > 0) return; sec = 1; S.check(); const e = S.due.shift(); if (!e) return;
    if (e.t) { G.audio.sfx('quest'); G.ui.toast('Daily task done', `${S.text(e.t)}. +${PAY} coins`, 'sun', 5000); return; } G.audio.sfx('cheer'); G.fx.burst({ x: P.pos.x, y: P.pos.y + 1.2, z: P.pos.z }, { n: 60, color: [0xffd860, 0xff8ad0, 0x8ad8ff], kind: 1, size: 0.34, speed: 5, life: 1.2 }); G.ach('daily'); if (e.full) G.ach('stamps');
    G.ui.banner('Challenge complete', e.full ? 'A full stamp card' : `Stamp ${((e.n - 1) % CARD) + 1} of ${CARD}`, `+${ALL + (e.full ? FULL : 0)} coins`); if (e.g) setTimeout(() => G.ui.toast(`A present: ${e.g.name}`, 'Put it on from your Bag, under Outfits.', 'hat', 8000), G.auto ? 0 : 1500);
  });

  /* where the marker and the note in the corner point while a task is chosen */
  S.chosen = () => { const t = S.mark && S.today()?.t.find((q) => q.id === S.mark && !q.d); return t || null; }; S.target = () => { const t = S.chosen(); return t ? where(t.id) || null : undefined; };
  S.progress = (t) => (BY[t.id].slot === 2 ? `${Math.floor(t.p).toLocaleString('en')}/${t.n.toLocaleString('en')}` : t.p ? `Best today: ${t.p.toLocaleString('en')}` : '');
  /** The card at the top of the quests. */
  S.card = (h, again) => {
    const D = S.today(); if (!D) return null; const now = S.now(), left = (new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 36e5, n = D.stamps ? ((D.stamps - 1) % CARD) + 1 : 0, filled = D.all || n < CARD ? n : 0, base = D.stamps - filled;
    const e = h(`<div class="daily"><div class="dh">${I.sun}<b>Today’s challenge</b><span>${D.all ? 'Done! ' : ''}New in ${left >= 1 ? `${Math.floor(left)} h` : `${Math.max(1, Math.ceil(left * 60))} min`}</span></div>${D.t.map((t) => `<button class="dt ${t.d ? 'ok' : ''} ${S.mark === t.id ? 'on' : ''}" data-d="${t.id}" ${t.d ? 'disabled' : ''}><i>${t.d ? I.check : ''}</i><span>${S.text(t)}</span><small>${t.d ? 'Done' : S.progress(t)}</small></button>`).join('')}<div class="ds">${Array.from({ length: CARD }, (_, i) => { const g = gifts.find((o) => o.gift === base + i + 1); return `<i class="${i < filled ? 'on' : ''} ${g || i === CARD - 1 ? 'g' : ''}" title="${g ? g.name : ''}">${i < filled ? I.sun : g ? I[{ hat: 'hat', top: 'top', pack: 'bag' }[g.slot]] : i === CARD - 1 ? I.coin : ''}</i>`; }).join('')}</div><p>Finish all three for a stamp. ${(() => { const g = gifts.find((o) => o.gift > D.stamps); return g ? `Next present: ${g.name}, in ${g.gift - D.stamps} stamp${g.gift - D.stamps > 1 ? 's' : ''}.` : `A full card pays ${FULL} coins.`; })()}</p></div>`);
    e.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { G.audio.sfx('ui'); S.mark = S.mark === b.dataset.d ? null : b.dataset.d; G.ui.hud(); again(); })); return e;
  };
  return S;
}
