import { MEDALS, OUTFITS } from './data.js';
import { I } from '../ui/icons.js';

/** The long count: all four big fights in a row, on one clock. Losing costs nothing but time. */
const LEGS = [
  { id: 'hush', name: 'The Hush', line: 'One. I looked at the stopwatch for the whole of it. It has a very nice face.' },
  { id: 'yetep', name: 'Yetep', line: 'Two. He says you started early. He says it backwards, so I may have misheard.' },
  { id: 'glub', name: 'The Glub', line: 'Three. Shake the water off. One more, and he is the loud one.' },
  { id: 'clock', name: 'Curfew', line: 'Four. That is all of them. I will tell the other snails.' },
];
export function buildMarathon(G) {
  const P = G.player, F = () => G.state.flags, ui = G.ui, S = (G.marathon = { on: false, base: 0, i: 0, splits: [], legs: LEGS }), boss = (k) => (k === 'clock' ? G.works : G[k]);
  S.open = () => !!(F().hush && F().yetep && F().glub && F().curfew); S.left = () => LEGS.filter((l) => !F()[l.id === 'clock' ? 'curfew' : l.id]).length;
  const place = { x: -7, y: 0, z: 12.4, r: -2.3 };
  const leg = async () => {
    const id = LEGS[S.i].id, h = S.hard; S.moving = true; if (G.region.id === 'lake' && id !== 'glub') G.glub.stop();
    if (id === 'hush') await G.hush.fight(true, h); else if (id === 'yetep') await G.yetep.fight(h); else if (id === 'glub') { await G.go('lake', null, { portal: false }); await G.glub.fight(h); } else { await G.works.fight(h); } S.moving = false;
  };
  S.start = async (hard) => { Object.assign(S, { on: true, hard: !!hard, base: 0, i: 0, splits: [], faints: 0 }); G.audio.sfx('bell'); await leg(); };
  /** Called by each fight when it is won. The clock is stopped while Petey catches his breath. */
  S.won = async (b) => {
    const l = LEGS[S.i], t = b.time; S.moving = true; S.splits.push(t); S.base += t; b.time = 0; S.faints += b.losses || 0;
    await G.scene(async () => { for (let i = 0; i < 60 && !P.body.grounded; i++) await G.clock.wait(0.05); G.audio.music('main', null, 0.5); const { x, y, z } = P.pos, w = innerWidth > innerHeight ? 1 : 1.3; G.camera.to([x + 2.1 * w, y + 1.5, z + 3.1 * w], [x, y + 1.0, z], 0.5); P.setEmote('cheer', 'happy'); G.audio.sfx('cheer'); for (const q of [-1.6, 1.6]) G.fx.burst({ x: x + q, y: y + 1.4, z }, { n: 40, color: [0xffd860, 0xff5fae, 0x5ad8ff], kind: 1, speed: 5, up: 4, size: 0.34, life: 1.3 }); ui.banner(`${l.name}: ${G.race.fmt(t)}`, S.i < 3 ? `${S.i + 1} of 4. Next: ${LEGS[S.i + 1].name}` : `All four in ${G.race.fmt(S.base)}`); P.hp = P.maxHp; ui.hud(); await G.clock.wait(2.1); });
    G.opening.voice('Swift', l.line); if (++S.i < 4) return leg(); return finish();
  };
  const tidy = () => { S.on = S.moving = false; S.base = 0; G.hush.apply(); G.yetep.apply(); G.glub.stop(); G.works.show(); };
  const finish = async () => {
    const id = S.hard ? 'marathonHard' : 'marathon', secs = S.base, sp = S.splits, h = S.hard, it = OUTFITS.find((o) => o.id === (h ? 'topChamp' : 'headband')), first = !G.state.up[it.id]; await G.go('park', place, { name: 'Star Plaza', sub: 'The finish line', portal: false }); tidy(); G.state.up[it.id] = 1; const med = G.medals.note(id, Math.floor(secs * 100)); G.addCoins(20); G.ach('marathon'); if (h) G.ach('longest'); G.save(); G.setMode('minigame');
    const again = await ui.modal(`<h2>${MEDALS[id].name}</h2><div class="big">${G.race.fmt(secs)}</div><p class="splits">${sp.map((t, i) => `<span>${LEGS[i].name} <b>${G.race.fmt(t)}</b></span>`).join('')}</p>${first ? `<p class="gift">${I.star}A prize: ${it.name}. It is in your bag, under Outfits.</p>` : ''}${med}`, [{ t: 'Done', v: 0, gold: 1, auto: 1 }, { t: 'Once more', v: 1 }]); G.setMode('play'); if (again) return S.start(h);
  };
  S.menu = async () => {
    const was = G.mode; if (was === 'play') G.setMode('minigame'); const b = (k) => (G.state.best[k] ? `Your best: ${G.race.fmt(G.state.best[k] / 100)}` : 'Not finished yet'), v = await ui.modal(`<h2>The Long Count</h2><p>The Hush, Yetep, the Glub and Curfew, one after another, on one clock. It stops while you catch your breath, and fainting costs nothing but time.</p><p class="splits"><span>For fun <b>${b('marathon')}</b></span><span>For real <b>${b('marathonHard')}</b></span></p>`, [{ t: 'For fun', v: 1, gold: 1 }, { t: 'For real', v: 2 }, { t: 'Not now', v: 0, auto: 1 }]); if (was === 'play') G.setMode('play'); return v;
  };
  /** Walking out of a fight ends the run. */
  G.tickers.push(() => { if (!S.on || S.moving || G.mode !== 'play' || G.traveling || boss(LEGS[S.i].id).on) return; tidy(); ui.toast('The long count', 'Clock stopped. Swift will start it again whenever you like.', 'medal'); });
}
