import { pack, unpack } from '../game/racecode.js';
/**
 * A whole saved adventure as text that survives being pasted into any message: PETEYSAVE1, then letters and digits only.
 * The save is squeezed bit by bit against what usually follows in such a save, so it stays around two thousand characters. Pictures are far too big for that and stay behind.
 * Every sum below uses only + - * and /, which give the same answer on every device.
 */
export const TAG = 'PETEYSAVE1'; const LIMIT = 12000, BAD = 'bad code';
/* What a save tends to look like, learned before the first letter. Codes already out there depend on every character of this: never change it, make a PETEYSAVE2 instead. */
const PRIMER = '{"state":{"v":1,"seed":1234567,"got":{"parkc12":1,"parkc13":1,"parkc101":1,"islesc10":1,"lakec10":1,"mazec10":1,"clue1":1,"clue2":1,"t3":1,"t4":1,"bal1":1,"shardA":1,"shardB":1,"star1":1,"rec1":1,"cr_plaza1":1},"coins":100,"xp":400,"flags":{"slam":1,"t1":1,"t2":1,"t5":1,"garden":1,"drank":1,"cooked":1,"swan":1,"lanterns":{"lily":1,"tall":1,"bell":1,"nest":1},"glub":1,"pet":1,"done":1,"hush":1,"yetep":1,"tiny":1,"tinyIn":1},"up":{"spring":1,"turbo":1,"magnet":1,"heart1":1,"heart2":1,"party":1,"topMint":1,"packSky":1,"crown":1},"hat":null,"top":null,"pack":null,"photos":{"0":"data:,","1":"data:,","2":"data:,","3":"data:,"},"ach":{"ghost":1,"gold":1,"champ":1,"record":1,"legend":1,"crown":1,"sky":1},"quests":{"invisible":{"st":2,"p":{"hello":3,"vesper":1}},"tickets":{"st":2,"p":{}},"carnival":{"st":2,"p":{}},"arcade":{"st":2,"p":{"record":1}},"mascot":{"st":1,"p":{}},"whispers":{"st":2,"p":{}},"gin":{"st":2,"p":{"order":3,"fountain":1}},"glooms":{"st":1,"p":{"n":4}},"swift":{"st":1,"p":{"meet":1}},"lake":{"st":2,"p":{"look":1,"wick":1,"glub":1}}},"wins":{"cans":1,"whack":1,"ducks":1,"striker":1},"recs":{"echo":1,"comet":1,"bricks":1},"best":{"cans":18,"whack":45,"ducks":131,"coaster":83,"race_dash":3508,"race_roofs":1968},"stats":{"time":1665,"falls":1,"jumps":147,"coins":1888,"wrong":1},"track":"starcoins","greeted":["steward",25,26],"bands":{"steward":1,"vesper":1},"album":[],"pet":{"hat":"cap","own":{"cap":1,"bow":1},"finds":2,"love":5},"kind":{"f0":1,"f1":1,"f2":1},"daily":{"day":20810,"t":[{"id":"ducks","n":28,"p":0},{"id":"show","n":70,"p":0,"d":1}],"stamps":7,"all":0},"races":{"dash":2,"roofs":1},"runs":{"dash":{"t":3508,"code":"PETEY1"}},"snaps":{"ask":{"wheel":1,"crowd":1},"pics":{"wheel":"data:,","crowd":"data:,"}},"small":{"smallA":15.2,"smallB":16.6},"nick":"","friends":[],"fish":{"neon":0.1,"mirror":3.8}},"pos":{"region":"park","x":1.5,"y":0,"z":30.25,"r":3.14}}';

/** One coder for both directions: `byte` writes the byte it is given, or reads one. */
class Coder {
  constructor(bytes) { this.in = bytes; this.out = []; this.a = 0; this.b = 0xffffffff; this.i = 0; this.x = 0; this.h = [0, 0, 0, 0, 0]; this.m = [new Map(), new Map(), new Map(), new Map()]; this.dry = true; for (const c of new TextEncoder().encode(PRIMER)) this.byte(c); this.dry = false; if (bytes) for (let k = 0; k < 4; k++) this.x = (this.x * 256 + this.next()) >>> 0; }
  next() { if (this.i > this.in.length + 8) throw new Error(BAD); return this.in[this.i++] || 0; }
  /** How likely is a 1 here? Longer matches with what came before count for more. */
  bit(keys, v) {
    let s = 0.5 * 0.02, w = 0.02; const L = []; for (let k = 0; k < 4; k++) { let c = this.m[k].get(keys[k]); if (!c) this.m[k].set(keys[k], (c = [0.5, 0])); L.push(c); if (c[1]) { const sure = c[0] < 0.5 ? 1 - c[0] : c[0], q = (c[1] / (c[1] + 0.35)) * [1, 5, 26, 130][k] * sure * sure * sure * sure; s += c[0] * q; w += q; } }
    let p = s / w, y = !!v; if (p < 0.0015) p = 0.0015; if (p > 0.9985) p = 0.9985; if (!this.dry) { const m = this.a + Math.floor((this.b - this.a) * p); y = this.in ? this.x <= m : y; if (y) this.b = m; else this.a = m + 1; }
    for (const c of L) { c[0] += ((y ? 1 : 0) - c[0]) / (c[1] + 1.4); if (c[1] < 24) c[1]++; }
    if (!this.dry) while (this.a >>> 24 === this.b >>> 24) { if (!this.in) this.out.push(this.b >>> 24); this.a = (this.a << 8) >>> 0; this.b = ((this.b << 8) | 255) >>> 0; if (this.in) this.x = ((this.x << 8) | this.next()) >>> 0; } return y;
  }
  byte(v) { const h = this.h, k = ['', `${h[0]}`, `${h[0]},${h[1]},${h[2]}`, h.join()]; let r = 1; for (let i = 7; i >= 0; i--) r = r * 2 + (this.bit(k.map((q) => q + ':' + r), (v >> i) & 1) ? 1 : 0); r &= 255; h.unshift(r); h.pop(); return r; }
  end() { this.out.push(this.b >>> 24); return this.out; }
}
const sum = (b) => { let h = 0x811c9dc5; for (const x of b) h = Math.imul(h ^ x, 0x01000193) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; return [h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255, h & 255]; };

/** Everything but the pictures. Where the game only asks whether a picture was taken, an empty one takes its place. */
const NONE = 'data:,', empty = (o) => Object.fromEntries(Object.keys(o || {}).map((k) => [k, NONE]));
export const slim = ({ state, pos }) => {
  const s = { ...state, album: [], photos: empty(state.photos) }; delete s.lastPic; if (s.snaps) s.snaps = { ...s.snaps, pics: empty(s.snaps.pics) }; if (s.stats) s.stats = { ...s.stats, time: Math.round(s.stats.time || 0) }; const q = {}; for (const k in pos || {}) q[k] = typeof pos[k] === 'number' ? Math.round(pos[k] * 100) / 100 : pos[k]; return { state: s, pos: q };
};
export const encodeSave = (save) => {
  const d = slim(save); let b = new TextEncoder().encode(JSON.stringify(d)); if (b.length > LIMIT && d.state.friends) { d.state.friends = []; b = new TextEncoder().encode(JSON.stringify(d)); } if (b.length > 65535) return null;
  const c = new Coder(); for (const v of [b.length >> 8, b.length & 255, ...b]) c.byte(v); const o = c.end(); return TAG + pack([...sum(o), ...o]);
};

/** Text from a stranger: only plain values under plain names, nothing that could become part of a page. */
const tidy = (v, deep = 0) => {
  if (v === null || typeof v === 'boolean') return v; if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (typeof v === 'string') return v.replace(/[<>"`&\p{Cc}]/gu, '').slice(0, 7000); if (deep > 7) return null; if (Array.isArray(v)) return v.slice(0, 4000).map((q) => tidy(q, deep + 1));
  const o = {}; for (const k of Object.keys(v)) if (/^[\w.:-]{1,48}$/.test(k) && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') o[k] = tidy(v[k], deep + 1); return o;
};
const read = (s) => {
  const b = unpack(s); if (!b || b.length < 24) return null; const [w, x, y, z, ...d] = b, k = sum(d); if (k[0] !== w || k[1] !== x || k[2] !== y || k[3] !== z) return null;
  try { const c = new Coder(d), n = c.byte() * 256 + c.byte(), o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = c.byte(); const r = tidy(JSON.parse(new TextDecoder().decode(o))); return r?.state && typeof r.state === 'object' && r.state.quests ? { state: r.state, pos: r.pos } : null; } catch { return null; }
};
/** Finds a save in whatever was pasted: a whole message, or a code an app has broken over several lines. */
export function decodeSave(text) {
  const s = String(text).slice(0, 9e4); for (let i = s.indexOf(TAG); i >= 0; i = s.indexOf(TAG, i + 1)) { let c = ''; for (const w of s.slice(i + TAG.length).split(/[\s\u200b-\u200d\u2060\ufeff]+/)) { const a = /^[0-9A-Za-z]*/.exec(w)[0]; c += a; const r = c.length > 60 && read(c); if (r) return r; if (a !== w || c.length > 4e4) break; } } return null;
}
