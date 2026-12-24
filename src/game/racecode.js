import { OUTFITS } from './data.js';
/**
 * A race run as a short text anybody can paste into a message: PETEY1 followed by letters and digits only, so no app turns part of it into a link or italics.
 * A home-made race ('own') carries its own hoops in front of the path.
 * Inside: which race, the time, a time at every hoop, who ran it in what clothes, and the path five times a second, squeezed by an adaptive arithmetic coder.
 */
export const HZ = 5, TAG = 'PETEY1', RACES = ['dash', 'roofs', 'isles', 'glide', 'own'], LIMIT = 900; /* samples: three minutes */
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', BITS = Math.log2(62), BAD = 'bad code';

/** Both directions share one description of the format: `bit` either writes the bit it is given or reads one. */
export class Coder {
  constructor(bytes) { this.in = bytes; this.out = []; this.a = 0; this.b = 0xffffffff; this.ctx = new Map(); this.i = 0; this.x = 0; if (bytes) for (let k = 0; k < 4; k++) this.x = (this.x * 256 + this.next()) >>> 0; }
  next() { if (this.i > this.in.length + 8) throw new Error(BAD); return this.in[this.i++] || 0; }
  bit(k, v) {
    let c = this.ctx.get(k); if (!c) this.ctx.set(k, (c = [0.5, 0])); const m = this.a + Math.floor((this.b - this.a) * c[0]), y = this.in ? this.x <= m : !!v; if (y) this.b = m; else this.a = m + 1; c[0] += ((y ? 1 : 0) - c[0]) / Math.min(c[1] + 1.6, 28); c[0] = Math.min(0.998, Math.max(0.002, c[0])); c[1]++;
    while (this.a >>> 24 === this.b >>> 24) { if (!this.in) this.out.push(this.b >>> 24); this.a = (this.a << 8) >>> 0; this.b = ((this.b << 8) | 255) >>> 0; if (this.in) this.x = ((this.x << 8) | this.next()) >>> 0; } return y;
  }
  /** A plain number of a fixed size. */
  raw(n, v) { let r = 0; for (let i = n - 1; i >= 0; i--) r = r * 2 + (this.bit('raw' + i + '/' + n + '/' + (this.salt = (this.salt || 0) + 1), Math.floor(v / 2 ** i) & 1) ? 1 : 0); return r; }
  /** A whole number that is usually small. */
  int(k, v = 0) { if (!this.bit(k + 'z', v !== 0)) return 0; const neg = this.bit(k + 's', v < 0), m = Math.abs(v); let e = 0; while (this.bit(k + 'e' + e, m >= 2 ** (e + 1))) if (++e > 20) throw new Error(BAD); let r = 1; for (let i = e - 1; i >= 0; i--) r = r * 2 + (this.bit(`${k}m${e}.${i}.${i === e - 1 ? 0 : i === e - 2 ? r & 1 : 2}`, Math.floor(m / 2 ** i) & 1) ? 1 : 0); return neg ? -r : r; }
  end() { this.out.push(this.b >>> 24); return this.out; }
}
const slots = ['hat', 'top', 'pack'].map((s) => [s, OUTFITS.filter((o) => o.slot === s).map((o) => o.id)]);
/** A home-made race: its name, where it starts and which way Petey faces, and its hoops in tenths of a metre. */
const course = (c, r, o) => {
  const w = !c.in, k = w ? r.course : { at: [], hoops: [] }, nm = w ? [...new TextEncoder().encode(k.name)] : [], n = c.raw(7, nm.length); for (let i = 0; i < n; i++) nm[i] = c.raw(8, nm[i]); if (!w) k.name = clean(new TextDecoder().decode(new Uint8Array(nm)), 20) || 'A race'; const q = [0, 0, 0], ten = (v) => Math.round(v * 10), p = (key, s) => { const d = [0, 1, 2].map((a) => c.int(key + a, w ? ten(s[a]) - q[a] : 0)); return d.map((v, a) => (q[a] += v) / 10); };
  const at = p('A', k.at), h = c.raw(8, w ? Math.round((k.at[3] / (2 * Math.PI)) * 256) % 256 : 0), m = c.raw(5, k.hoops.length); if (m < 3 || m > 24) throw new Error(BAD); const H = []; for (let i = 0; i < m; i++) H.push(p('H', w ? k.hoops[i] : null)); if ([at, ...H].some(([x, y, z]) => Math.abs(x) > 112 || z < -90 || z > 108 || y < -3 || y > 90)) throw new Error(BAD); if (!w) { k.at = [...at, (h / 256) * 2 * Math.PI]; k.hoops = H; } o.course = k;
};
/** run: { id, t (hundredths, with penalties), pen (misses), c (hundredths at each hoop), p ([x, y, z] in twentieths), m (moves), wear, kit, name } */
const pass = (c, r) => {
  const w = !c.in, o = w ? r : { c: [], p: [], m: [], wear: {} }; o.id = RACES[c.raw(3, w ? RACES.indexOf(r.id) : 0)]; if (!o.id) throw new Error(BAD); o.t = c.raw(17, r?.t); o.pen = c.raw(4, r?.pen); o.kit = c.raw(2, r?.kit); for (const [s, ids] of slots) { const i = c.raw(6, w ? ids.indexOf(r.wear[s]) + 1 : 0); if (!w) o.wear[s] = ids[i - 1] || null; }
  const nm = w ? [...new TextEncoder().encode(r.name || '')] : [], nn = c.raw(6, nm.length); for (let i = 0; i < nn; i++) nm[i] = c.raw(8, nm[i]); if (!w) o.name = clean(new TextDecoder().decode(new Uint8Array(nm)));
  if (o.id === 'own') course(c, r, o); const h = c.raw(5, r?.c.length); let last = 0; for (let i = 0; i < h; i++) last = o.c[i] = last + c.int('c', w ? r.c[i] - last : 0);
  const n = c.raw(10, r?.p.length); if (n < 2 || n > LIMIT) throw new Error(BAD); let q = [0, 0, 0], v = [0, 0, 0], mv = 0; const near = (a) => (a > 6 ? 3 : a > 2 ? 2 : a ? 1 : 0), e = [0, 0, 0];
  for (let i = 0; i < n; i++) { if (c.bit('k' + mv, w && r.m[i] !== mv)) mv = c.raw(3, r?.m[i]); o.m[i] = mv; const p = [0, 0, 0]; for (let a = 0; a < 3; a++) { const k = i < 2 ? 'o' : a + '' + near(e[a]) + (a === 1 ? 'm' + mv : ''), d = c.int(k, w ? r.p[i][a] - q[a] - v[a] : 0); p[a] = q[a] + v[a] + d; e[a] = i < 2 ? 0 : Math.abs(d); v[a] = i ? p[a] - q[a] : 0; if (Math.abs(p[a]) > 2e4) throw new Error(BAD); } q = p; o.p[i] = p; }
  return o;
};
/** Names are shown to other people: short, on one line and without control or direction characters. */
export const clean = (s, n = 12) => [...String(s).replace(/[\p{C}\p{Zl}\p{Zp}\ufffd<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, n).join('').trim();
export const check = (b) => { let h = 0x811c9dc5; for (const x of b) h = Math.imul(h ^ x, 0x01000193) >>> 0; h ^= h >>> 15; return [(h >>> 8) & 255, h & 255]; };
export const pack = (b) => { let s = ''; for (let i = 0; i < b.length; i += 32) { const q = b.slice(i, i + 32); let v = 0n, t = ''; for (const x of q) v = v * 256n + BigInt(x); for (let k = Math.ceil((q.length * 8) / BITS); k > 0; k--) { t = ABC[Number(v % 62n)] + t; v /= 62n; } s += t; } return s; };
export const unpack = (s) => { const b = []; for (let i = 0; i < s.length; i += 43) { const q = s.slice(i, i + 43), n = Math.floor((q.length * BITS) / 8), t = []; let v = 0n; for (const c of q) v = v * 62n + BigInt(ABC.indexOf(c)); for (let k = 0; k < n; k++) { t.unshift(Number(v & 255n)); v >>= 8n; } if (v) return null; b.push(...t); } return b; };

export const encode = (run) => { const c = new Coder(); pass(c, run); const b = c.end(); return TAG + pack([...check(b), ...b]); };
const read = (s) => { const b = unpack(s); if (!b || b.length < 12) return null; const [x, y, ...d] = b, k = check(d); if (k[0] !== x || k[1] !== y) return null; try { return pass(new Coder(d)); } catch { return null; } };
/** Finds a run in whatever was pasted: a whole message, or a code an app has broken over several lines. Returns the run, or null. */
export function decode(text) {
  const s = String(text).slice(0, 2e4); for (let i = s.indexOf(TAG); i >= 0; i = s.indexOf(TAG, i + 1)) { let c = ''; for (const w of s.slice(i + TAG.length).split(/[\s\u200b-\u200d\u2060\ufeff]+/)) { const a = /^[0-9A-Za-z]*/.exec(w)[0]; c += a; const r = c.length > 16 && read(c); if (r) return { ...r, code: TAG + c }; if (a !== w || c.length > 6000) break; } } return null;
}
