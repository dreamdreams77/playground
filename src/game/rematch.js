import { MEDALS, OUTFITS } from './data.js';
import { I } from '../ui/icons.js';

/** Bosses who want another go, and mean it this time: one clock, one medal and one prize each. */
export const clockText = (G, t) => G.race.fmt(t + (G.marathon?.base || 0)).replace(/\d$/, '');
/** The screen after a won rematch. Resolves to true when Petey wants to go again. */
export async function verdict(G, id, secs, prize) {
  const it = OUTFITS.find((o) => o.id === prize), first = !G.state.up[it.id]; G.state.up[it.id] = 1; const med = G.medals.note(id, Math.floor(secs * 100)); G.ach('encores'); if (['boss_hush', 'boss_yetep', 'boss_glub', 'boss_clock'].every((k) => G.state.best[k])) G.ach('undisputed'); G.audio.sfx('cheer'); G.save();
  const again = await G.ui.modal(`<h2>${MEDALS[id].name}</h2><div class="big">${G.race.fmt(secs)}</div>${first ? `<p class="gift">${I.star}A prize: ${it.name}. It is in your bag, under Outfits.</p>` : ''}${med}`, [{ t: 'Done', v: 0, gold: 1, auto: 1 }, { t: 'Once more', v: 1 }]); return !!again;
}
