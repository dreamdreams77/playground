import { Coder, check, clean, pack, unpack } from './racecode.js';
import { PIECES, PAINTS, FEW, MAX, NAME, fits } from '../core/track.js';
/** A roller coaster as a short text: PETEYRIDE1, then letters and digits only. */
export const TAG = 'PETEYRIDE1';
const BAD = 'bad code', num = (v, m) => (Number.isInteger(v) && v >= 0 && v < m ? v : 0), text = (c, s, n, bits) => { const b = s === null ? [] : [...new TextEncoder().encode(s)], m = c.raw(bits, b.length); for (let i = 0; i < m; i++) b[i] = c.raw(8, b[i]); return s === null ? clean(new TextDecoder().decode(new Uint8Array(b)), n) : s; };
const pass = (c, t) => { const w = !!t, o = { l: [], p: 0, n: '', by: '', s: 0 }; o.p = c.raw(3, t?.p); if (o.p >= PAINTS.length) throw new Error(BAD); const n = c.raw(6, t?.l.length); if (n < FEW || n > MAX) throw new Error(BAD); for (let i = 0; i < n; i++) { o.l[i] = c.raw(4, t?.l[i]); if (!PIECES[o.l[i]]) throw new Error(BAD); } o.s = c.raw(7, t?.s); if (o.s > 100) throw new Error(BAD); o.n = text(c, w ? clean(t.n, NAME) : null, NAME, 7); o.by = text(c, w ? clean(t.by) : null, 12, 6); if (!w && !fits(o.l)) throw new Error(BAD); return o; };
export const encodeRide = (t) => { const c = new Coder(); pass(c, t); const b = c.end(); return TAG + pack([...check(b), ...b]); };
/** Finds a ride in whatever was pasted. Returns it, or null. */
export function decodeRide(s) {
  s = String(s).slice(0, 2e4); for (let i = s.indexOf(TAG); i >= 0; i = s.indexOf(TAG, i + 1)) { let c = ''; for (const w of s.slice(i + TAG.length).split(/[\s\u200b-\u200d\u2060\ufeff]+/)) { const a = /^[0-9A-Za-z]*/.exec(w)[0]; c += a; if (c.length > 8) { const b = unpack(c); if (b && b.length > 6) { const [x, y, ...d] = b, k = check(d); if (k[0] === x && k[1] === y) try { return pass(new Coder(d), null); } catch { /* not a ride after all */ } } } if (a !== w || c.length > 400) break; } } return null;
}
export const blankRide = () => ({ l: [], p: 0, n: '', by: '', s: 0 });
/** Whatever is in a save, made safe to ride. */
export const mendRide = (t) => { const o = blankRide(); if (!t || typeof t !== 'object') return o; o.p = num(t.p, PAINTS.length); o.n = clean(t.n || '', NAME); o.by = clean(t.by || ''); o.s = num(t.s, 101); if (Array.isArray(t.l) && t.l.length <= MAX) o.l = fits(t.l) || []; if (Number.isInteger(t.b) && t.b >= 0 && t.b <= 100) o.b = t.b; return o; };
