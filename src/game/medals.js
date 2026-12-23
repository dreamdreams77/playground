import { MEDALS } from './data.js';
import { I } from '../ui/icons.js';

const NAMES = ['', 'Bronze', 'Silver', 'Gold'], PAY = [0, 3, 6, 12];
/** One scoreboard for every game in the park. Best scores live in the save; the medal follows from them. */
export class Medals {
  constructor(G) { this.G = G; }
  tier(id, score = this.G.state.best[MEDALS[id].key || id] || 0) { return MEDALS[id].at.filter((n) => score >= n).length; }
  count(t) { return Object.keys(MEDALS).filter((id) => this.tier(id) >= t).length; }
  /** Record an attempt. Returns the line shown under the score. */
  note(id, score = 0) {
    const G = this.G, m = MEDALS[id], k = m.key || id, was = G.state.best[k] || 0, a = this.tier(id, was), b = this.tier(id, score); if (score > was) G.state.best[k] = score; let pay = 0; for (let t = a + 1; t <= b; t++) pay += PAY[t]; if (pay) { G.addCoins(pay); G.audio.sfx('ach'); if (b === 3) G.ach('gold'); if (this.count(3) === Object.keys(MEDALS).length) G.ach('midas'); }
    const next = m.at[b], line = b ? `${this.icon(b)}<b>${NAMES[b]} medal${pay ? `, +${pay} coins` : ''}</b>` : ''; return `<p class="medal">${line}${next !== undefined ? `<span>${NAMES[b + 1]} at ${this.fmt(id, next)}</span>` : ''}${was && was >= score ? `<span>Your best: ${this.fmt(id, was)}</span>` : was ? '<span>New personal best!</span>' : ''}</p>`;
  }
  fmt(id, n) { return n.toLocaleString('en') + (MEDALS[id].unit || ''); }
  icon(t) { return `<i class="md m${t}">${I.medal}</i>`; }
  /** The table in the Awards tab. */
  board() { const s = this.G.state; return `<div class="grid board2">${Object.entries(MEDALS).map(([id, m]) => { const v = s.best[m.key || id] || 0, t = this.tier(id), n = m.at[t]; return `<div class="card ${v ? '' : 'off'}">${this.icon(t)}<b>${m.name}</b>${v ? this.fmt(id, v) : 'Not played yet'}${n !== undefined ? `<small>${NAMES[t + 1]} at ${this.fmt(id, n)}</small>` : '<small>Top of the table</small>'}</div>`; }).join('')}</div>`; }
}
