import { RECORDS } from './data.js';
import { I } from '../ui/icons.js';

/** Vinyl hidden around both worlds, and the jukebox in Petey's bag that plays it. */
export function buildRecords(G) {
  const owned = (r) => !!G.state.got[r.id] || !!r.own?.(G.state), hidden = RECORDS.filter((r) => !r.own), S = (G.records = { esc: (s) => String(s).replace(/[&<>"]/g, ''), owned, hidden, found: () => hidden.filter(owned).length });
  const { park, isles, maze } = G.regions, add = (R, id, x, y, z, crate, col) => G.items.prop(R, 'record', id, x, y, z, { c: col, ...(crate ? { when: () => !!G.state.got[`cr_${crate}`] } : {}) });
  S.place = () => { for (const r of hidden) if (r.at) add({ park, isles, maze }[r.at[0]], r.id, ...[1, 2, 3, 4].map((i) => r.at[i]), parseInt(r.c.slice(1), 16)); };
  G.bus.on('pickup', (p) => { if (p.kind !== 'record') return; const r = RECORDS.find((q) => q.id === p.id), n = S.found(); if (!G.quests.st('records')) G.quests.start('records'); G.ui.toast(`Record: ${r.title}`, `${n} of ${hidden.length}. Play it from the jukebox in your bag.`, 'disc', 6000); G.addXp(4); G.quests.checkAll(); if (n === hidden.length) G.ach('vinyl'); G.save(); });
  const real = (s) => (s === 'mine' ? G.band.songs().band : s); S.play = (song) => { song = song && real(song); G.juke = G.juke === song ? null : song; G._mv = -1; if (G.juke) G.audio.music('stage', null, 0.5); G.music(); };
  /** The jukebox panel. */
  S.panel = (h, again) => {
    const n = RECORDS.filter(owned).length, box = h(`<div><div class="sec">Jukebox: ${n} of ${RECORDS.length} records${G.juke ? '' : '. Tap one to play it anywhere in the park.'}</div><div class="grid juke"></div></div>`), g = box.lastChild;
    if (G.juke) { const b = h(`<button class="card on">${I.note2}<b>Back to the festival’s own music</b></button>`); b.onclick = () => { G.audio.sfx('ui'); S.play(null); again(); }; g.append(b); }
    for (const r of RECORDS) { const o = owned(r), b = h(`<button class="card ${o ? '' : 'off'} ${o && G.juke === real(r.song) ? 'on' : ''}" ${o ? '' : 'disabled'} style="--c:${r.c}">${I.disc}<b>${o ? (r.song === 'mine' && G.band.cur().n ? S.esc(G.band.cur().n) : r.title) : 'Missing record'}</b>${o ? r.by : r.hint}</button>`); b.onclick = () => { G.audio.sfx('ui'); S.play(r.song); again(); }; g.append(b); } return box;
  };
  return S;
}
