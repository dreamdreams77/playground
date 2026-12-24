/**
 * The language the game speaks. The words sit in en.txt, fr.txt and it.txt, line for line; tools/lang/plugin.mjs turns the strings of the source into lookups here.
 * It has to be known before anything else loads, because many files keep their texts in constants. Changing it therefore starts the page again.
 */
import WORDS from 'virtual:words';

export const LANGS = { en: 'English', fr: 'Français', it: 'Italiano' };
const KEY = 'petey-festival-lang-v1';
/** A frame without storage still keeps its name when the page starts again. */
const kept = () => { try { const v = localStorage.getItem(KEY); if (v) return v; } catch { /* sandboxed */ } return /^petey:(\w\w)$/.exec(window.name)?.[1]; };
const asked = () => { try { return new URLSearchParams(location.search).get('lang'); } catch { return null; } };
export const $lang = [kept(), asked(), ...(navigator.languages || [navigator.language || 'en']).slice(0, 1).map((l) => l.slice(0, 2).toLowerCase())].find((l) => l && LANGS[l]) || 'en';
export function setLang(l) { if (!LANGS[l]) return; try { localStorage.setItem(KEY, l); } catch { window.name = 'petey:' + l; } location.reload(); }

const lines = (l) => WORDS[l].split('\n').map((s) => s.replaceAll('\\n', '\n')), W = lines($lang); document.documentElement.lang = $lang;
/** Small words that melt into the next one: de + Ottoline, à + le nounours, a + il palco. */
const MELT = {
  fr: [[/(^|[\s’(«])([Dd]e|[Qq]ue) $/, /^[aeiouyâàéèêëîïôûœh]/i, (a, b) => [a.slice(0, -2) + '’', b]], [/(^|[\s(«])([Dd])e $/, /^le /, (a, b) => [a.slice(0, -2) + 'u ', b.slice(3)]], [/(^|[\s(«])([Dd])e $/, /^les /, (a, b) => [a + 's ', b.slice(4)]], [/(^|[\s(«])([àÀ]) $/, /^les? /, (a, b) => [a.slice(0, -2) + (/À $/.test(a) ? 'Au' : 'au') + (b[2] === 's' ? 'x ' : ' '), b.slice(b[2] === 's' ? 4 : 3)]]],
  it: [[/(^|[\s(«])([Dd]i|[Dd]a|[Aa]|[Ss]u|[Ii]n) $/, /^(il |lo |la |i |gli |le |l’)/, (a, b) => { const m = /(\S+) $/.exec(a)[1], c = /^(il |lo |la |i |gli |le |l’)/.exec(b)[0], s = { di: 'de', in: 'ne' }[m.toLowerCase()] || m, e = { 'il ': 'l ', 'lo ': 'llo ', 'la ': 'lla ', 'i ': 'i ', 'gli ': 'gli ', 'le ': 'lle ', 'l’': 'll’' }[c]; return [a.slice(0, -m.length - 1) + (m[0] === s[0] ? s : m[0] + s.slice(1)) + e, b.slice(c.length)]; }]],
}[$lang];
const joined = (a, b) => { if (MELT) for (const [x, y, f] of MELT) if (x.test(a) && y.test(b)) { const [p, q] = f(a, b); return p + q; } return a + b; };
let note = null;
export const $L = (n) => (note ? note(n, W[n]) : W[n]);
export function $T(n, ...v) { const p = W[n].split(/\{(\d)\}/); let s = p[0]; for (let i = 1; i < p.length; i += 2) s = joined(s, String(v[p[i]])) + p[i + 1]; return note ? note(n, s, v) : s; }
/** The English for a text that was looked up, for signs that keep the size of the first one. */
let back = null; const fill = () => { const e = lines('en'); back = new Map(W.map((s, i) => [s, e[i]])); return e; };
export const english = (t) => { if ($lang === 'en') return t; if (!back) fill(); return back.get(t) ?? t; };
/** For the tests, which know the game by its English labels: from now on english() also understands texts with values in them. */
export const listen = () => { if ($lang === 'en') return; const e = fill(); note = (n, s, v) => { back.set(s, v ? e[n].replace(/\{(\d)\}/g, (_, i) => english(String(v[i]))) : e[n]); return s; }; const all = new Map(); W.forEach((s, i) => all.set(s, all.has(s) ? all.get(s) + ' / ' + e[i] : e[i])); return { back, all }; };
