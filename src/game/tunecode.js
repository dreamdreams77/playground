import { Coder, check, clean, pack, unpack } from './racecode.js';
import { STEPS, ROWS, MOODS, SOUNDS, BEATS, SPEEDS, blank, count } from '../core/tunes.js';
/** A tune as a short text: PETEYTUNE1, then letters and digits only. About a line long, however good the tune is. */
export const TAG = 'PETEYTUNE1', FEW = 6, NAME = 20;
const BAD = 'bad code', text = (c, s, n, bits) => { const b = s === null ? [] : [...new TextEncoder().encode(s)], m = c.raw(bits, b.length); for (let i = 0; i < m; i++) b[i] = c.raw(8, b[i]); return s === null ? clean(new TextDecoder().decode(new Uint8Array(b)), n) : s; }, pick = (c, n, v) => { const r = c.raw(3, v); if (r >= n) throw new Error(BAD); return r; };
const pass = (c, t) => { const w = !!t, o = blank(); o.m = pick(c, MOODS.length, t?.m); o.s = pick(c, SOUNDS.length, t?.s); o.b = pick(c, BEATS.length, t?.b); o.p = pick(c, SPEEDS.length, t?.p); for (let i = 0; i < STEPS; i++) { o.l[i] = c.raw(4, t?.l[i]); if (o.l[i] > ROWS) throw new Error(BAD); } o.n = text(c, w ? clean(t.n, NAME) : null, NAME, 7); o.by = text(c, w ? clean(t.by) : null, 12, 6); if (count(o) < FEW) throw new Error(BAD); return o; };
export const encodeTune = (t) => { const c = new Coder(); pass(c, t); const b = c.end(); return TAG + pack([...check(b), ...b]); };
/** Finds a tune in whatever was pasted. Returns it, or null. */
export function decodeTune(s) {
  s = String(s).slice(0, 2e4); for (let i = s.indexOf(TAG); i >= 0; i = s.indexOf(TAG, i + 1)) { let c = ''; for (const w of s.slice(i + TAG.length).split(/[\s\u200b-\u200d\u2060\ufeff]+/)) { const a = /^[0-9A-Za-z]*/.exec(w)[0]; c += a; if (c.length > 24) { const b = unpack(c); if (b && b.length > 16) { const [x, y, ...d] = b, k = check(d); if (k[0] === x && k[1] === y) try { return pass(new Coder(d), null); } catch { /* not a tune after all */ } } } if (a !== w || c.length > 400) break; } } return null;
}
/** Whatever is in a save, made safe to play. */
export const mend = (t) => { const o = blank(), n = (v, m) => (Number.isInteger(v) && v >= 0 && v < m ? v : 0); if (!t || typeof t !== 'object') return o; o.n = clean(t.n || '', NAME); o.by = clean(t.by || ''); o.m = n(t.m, MOODS.length); o.s = n(t.s, SOUNDS.length); o.b = n(t.b, BEATS.length); o.p = Number.isInteger(t.p) ? n(t.p, SPEEDS.length) : 1; if (Array.isArray(t.l)) o.l = o.l.map((_, i) => n(t.l[i], ROWS + 1)); return o; };
