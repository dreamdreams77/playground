import { QUESTS, ORDER, MANDATORY, WORLD } from './data.js';
/** Quest state machine: unlock chain, progress, completion and navigation targets. */
const UNLOCK = { last: ['chairs'], party: ['vesper'], invisible: ['tickets', 'carnival', 'arcade', 'mascot', 'whispers', 'gin', 'glooms', 'swift', 'lake', 'haunt'], mascot: ['backstage', 'rail'], backstage: ['concert'], tickets: ['maze', 'track'], maze: ['yetep', 'home', 'golf'], arcade: ['legend'], home: ['party', 'behind'], concert: ['hush', 'works', 'chords', 'endless'], hush: ['band'], works: ['parade'], parade: ['morning'], carnival: ['drop', 'tent'], gin: ['order'], photo: ['album'] };
export class Quests {
  constructor(G) { this.G = G; }
  get s() { return this.G.state.quests; }
  st(id) { return this.s[id]?.st || 0; }
  prog(id, step) {
    const G = this.G, g = G.state.got, f = G.state.flags; if (this.st(id) === 2) return QUESTS[id].steps.find((x) => x.id === step)?.n || 1;
    if (step === 'clue1' || step === 'clue2' || step === 'clue3' || step === 't3' || step === 't4') return g[step] ? 1 : 0; if (id === 'tickets') return f[step] ? 1 : 0;
    if (step === 'balloons') return ['bal1', 'bal2', 'bal3'].filter((k) => g[k]).length; if (step === 'shards') return ['shardA', 'shardB', 'shardC'].filter((k) => g[k]).length; if (id === 'starcoins') return G.items.count('star'); if (id === 'strings') return G.chords?.strings() || 0; if (id === 'records') return G.records?.found() || 0; if (id === 'lake' && step === 'lamps') return Object.keys(f.lanterns || {}).length; if (id === 'parade' && step === 'band') return (f.haunt ? 1 : 0) + (f.glub ? 1 : 0); if (id === 'morning' && this.st(id) === 1 && step !== 'eat') return Math.min(step === 'litter' ? 20 : 5, f.dawn?.[step === 'litter' ? 'l' : 'g']?.length || 0); if (id === 'album') return G.snaps?.count() || 0; if (id === 'small') return G.small?.count() || 0; if (id === 'lamps') return G.lampsLit || 0;
    if (id === 'carnival') return Math.min(3, Object.keys(G.state.wins).length); if (id === 'legend') return Object.keys(G.state.recs).length; return this.s[id]?.p?.[step] || 0;
  }
  /** Current step, or null when finished. Quests flagged `all` can be done in any order. */
  step(id) { const w = this.st(id) === 1 && QUESTS[id].all && this.G.guide?.step(id); if (w) return QUESTS[id].steps.find((x) => x.id === w); return this.st(id) === 1 ? QUESTS[id].steps.find((x) => this.prog(id, x.id) < (x.n || 1)) || null : null; }
  start(id, quiet) { if (this.st(id)) return; this.s[id] = { st: 1, p: {} }; const q = QUESTS[id], G = this.G; if (!quiet) { G.audio.sfx('newq'); G.ui.toast(q.main ? 'New quest' : 'New side quest', q.title, 'book'); } if (q.main && (!G.state.track || this.st(G.state.track) !== 1)) G.state.track = id; G.bus.emit('quest', id); G.ui.hud(); this.check(id); }
  /** Advance a counted step. */
  add(id, step, n = 1) { if (this.st(id) !== 1) return; const e = this.s[id], x = QUESTS[id].steps.find((k) => k.id === step), was = e.p[step] || 0; if (was >= (x.n || 1)) return; e.p[step] = was + n; this.G.audio.sfx('quest'); if (x.n > 1 && e.p[step] < x.n) this.G.ui.toast(QUESTS[id].title, `${x.text}: ${e.p[step]} of ${x.n}`, 'check'); this.check(id); this.G.ui.hud(); this.G.save(); }
  check(id) { if (this.st(id) === 1 && !this.step(id)) this.finish(id); }
  /** Saves from before a quest existed pick it up as soon as they have earned it. */
  migrate() { for (const id in UNLOCK) if (this.st(id) === 2) for (const n of UNLOCK[id]) this.start(n, n !== 'party' && n !== 'lake'); }
  checkAll() { for (const id of ORDER) this.check(id); this.G.ui.hud(); }
  finish(id) {
    const G = this.G, q = QUESTS[id], was = G.state.track === id; this.s[id].st = 2; G.audio.sfx('quest'); if (id !== 'home') G.ui.banner('Quest complete', q.title, [q.xp && `+${q.xp} presence`, q.coins && `+${q.coins} coins`].filter(Boolean).join('   ')); if (q.coins) G.addCoins(q.coins); G.addXp(q.xp); for (const n of UNLOCK[id] || []) if (n !== 'party') this.start(n, id === 'invisible'); /* nine at once would be a lot of toasts; the programme introduces them one by one */
    if (was || this.st(G.state.track) !== 1) G.state.track = this.next(); G.bus.emit('done', id); G.ui.hud(); G.save();
  }
  /** The most useful thing to point at when nothing is chosen. */
  next() { const g = this.G.guide; if (g?.on()) { const p = g.pick(); if (p && this.st(p.q) === 1) return p.q; } return ORDER.find((i) => this.st(i) === 1 && QUESTS[i].main && this.target(i)) || ORDER.find((i) => this.st(i) === 1) || null; }
  tracked() { const t = this.G.state.track; return this.st(t) === 1 ? t : this.next(); }
  track(id, auto) { if (!auto) this.G.guide?.byHand(id); this.G.state.track = id; if (this.G.daily) this.G.daily.mark = null; this.G.ui.hud(); this.G.save(); }
  /** Main quests still standing between Petey and the true mirror. */
  missing() { return MANDATORY.filter((i) => this.st(i) !== 2); }
  /** Where the marker should point for a quest's current step: {x,y,z,region}. */
  target(id) { const s = this.step(id); if (!s) return null; if (this.G.state.flags.done && WORLD[id] && (WORLD[id] === 'real') !== !!this.G.realNow) return this.G.targets.mirror; /* the other festival is one mirror away */ const t = this.G.targets?.[`${id}.${s.id}`] ?? this.G.targets?.[id]; return typeof t === 'function' ? t() : t || null; }
}
