import { Coder, check, clean, pack, unpack } from './racecode.js';
import { BITS, H, LOOKS, NAME, W, blank, make, mend, pair, turn, type } from '../core/green.js';
/** A golf hole as a short text: PETEYGOLF1, then letters and digits only. */
export const TAG = 'PETEYGOLF1';
const BAD = 'bad code', N = W * H, text = (c, s, n, bits) => { const b = s === null ? [] : [...new TextEncoder().encode(s)], m = c.raw(bits, b.length); for (let i = 0; i < m; i++) b[i] = c.raw(8, b[i]); return s === null ? clean(new TextDecoder().decode(new Uint8Array(b)), n) : s; };
/* Most squares are the same as the one before, so each says first whether it is. */
const pass = (c, t) => {
  const w = !!t, o = { g: [], t: 0, o: 0, p: 0, n: '', by: '', s: 0 }; o.p = c.raw(3, t?.p); if (o.p >= LOOKS.length) throw new Error(BAD); let was = 0;
  for (let k = 0; k < N; k++) { const v = t?.g[k]; if (c.raw(1, v === was ? 1 : 0)) { o.g[k] = was; continue; } const y = c.raw(4, w ? type(v) : 0), b = BITS[y]; if (!b) throw new Error(BAD); const r = b.turns ? c.raw(b.turns > 2 ? 2 : 1, w ? turn(v) : 0) : 0, p = b.id === 'tunnel' ? c.raw(2, w ? pair(v) : 0) : 0; if (p > 2) throw new Error(BAD); was = o.g[k] = make(y, r, p); }
  o.t = c.raw(7, t?.t); o.o = c.raw(7, t?.o); o.s = c.raw(4, t?.s); if (o.s > 8) throw new Error(BAD); o.n = text(c, w ? clean(t.n, NAME) : null, NAME, 7); o.by = text(c, w ? clean(t.by) : null, 12, 6); const m = mend(o); if (!m) throw new Error(BAD); return { ...o, ...m };
};
export const encodeHole = (t) => { const c = new Coder(); pass(c, t); const b = c.end(); return TAG + pack([...check(b), ...b]); };
/** Finds a hole in whatever was pasted. Returns it, or null. */
export function decodeHole(s) {
  s = String(s).slice(0, 2e4); for (let i = s.indexOf(TAG); i >= 0; i = s.indexOf(TAG, i + 1)) { let c = ''; for (const w of s.slice(i + TAG.length).split(/[\s\u200b-\u200d\u2060\ufeff]+/)) { const a = /^[0-9A-Za-z]*/.exec(w)[0]; c += a; if (c.length > 8) { const b = unpack(c); if (b && b.length > 6) { const [x, y, ...d] = b, k = check(d); if (k[0] === x && k[1] === y) try { return pass(new Coder(d), null); } catch { /* not a hole after all */ } } } if (a !== w || c.length > 400) break; } } return null;
}
/** Whatever is in a save, made safe to play. */
export const mendHole = (t) => { const m = mend(t); if (!m) return blank(); const num = (v, a, z) => (Number.isInteger(v) && v >= a && v <= z ? v : 0), o = { ...m, p: num(t.p, 0, LOOKS.length - 1), n: clean(t.n || '', NAME), by: clean(t.by || ''), s: num(t.s, 0, 8) }; if (num(t.b, 1, 8)) o.b = t.b; return o; };
