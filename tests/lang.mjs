/**
 * Checks the word lists without starting the game: every text in the source has a French and an Italian version, the values in the templates fit, nothing in the lists is left over,
 * and the translated code still says exactly the same in English. Names and noises that stay as they are sit in tools/lang/keep.txt.
 */
import fs from 'node:fs';
import { parseAst } from 'rollup/parseAst';
import { strings, compared, files, pieces, keyOf, words, CODE } from '../tools/lang/scan.mjs';
import { list, translate, LANGS } from '../tools/lang/plugin.mjs';

const W = Object.fromEntries(LANGS.map((l) => [l, list(l)])), index = new Map(W.en.map((t, i) => [t, i])), keep = new Set(fs.readFileSync(new URL('../tools/lang/keep.txt', import.meta.url), 'utf8').trim().split('\n')), bad = [], say = (...a) => bad.push(a.join(' '));
for (const l of LANGS) if (W[l].length !== W.en.length) say(l, 'has', W[l].length, 'lines, English has', W.en.length);
if (index.size !== W.en.length) say('the English list says something twice'); const nums = (t) => [...new Set(t.match(/\{\d\}/g) || [])].sort().join('');
W.en.forEach((e, i) => { for (const l of ['fr', 'it']) { const t = W[l][i]; if (!t?.trim()) say(l, i + 1, 'is empty:', e); else { for (const n of t.match(/\{\d\}/g) || []) if (!e.includes(n)) say(l, i + 1, 'has a value that English has not:', t); if (/["<>`]/.test(t) && !/["<>`]/.test(e)) say(l, i + 1, 'has a character that breaks markup:', t); if (nums(e) !== nums(t) && !/[a-z]\{\d\}|\{\d\} (?:more )?\w+\{\d\}/i.test(e)) say(l, i + 1, 'lost a value:', e, '→', t); if (l === 'fr' && / [!?:;»]|« /.test(t)) say('fr', i + 1, 'has a space that can break:', t); if (e.includes('#') !== t.includes('#')) say(l, i + 1, 'lost its #:', t); } } });
const used = new Set(), src = new URL('../src', import.meta.url).pathname; let n = 0;
for (const f of files(src)) {
  const code = fs.readFileSync(f, 'utf8'), b = f.slice(src.length + 1), out = translate(code, index, (i) => used.add(i)); if (out) try { parseAst(out); } catch (e) { say(b, 'does not parse any more:', e.message); }
  if (!/engine\.js|materials|textures|audio\.js|songbook|savecode|input\.js/.test(b)) strings(code, (s) => { if (compared(s)) return; for (const q of pieces(s.text)) { if (!q.text || !words(q.text)) continue; const t = keyOf(q.text)[0].replace(/\n/g, '\\n'); if (/^[a-z][\w-]*$/.test(t) || (/^[\w-]+$/.test(t) && /[a-z][A-Z]|\d|_/.test(t)) || CODE.test(t) || index.has(t) || keep.has(t)) continue; n++; say(b, 'is not translated:', t); } });
}
W.en.forEach((t, i) => { if (!used.has(i)) say('nobody says line', i + 1 + ':', t); });
console.log(bad.slice(0, 60).join('\n')); console.log(bad.length ? `FAIL: ${bad.length} things` : `ok: ${W.en.length} texts in ${LANGS.length} languages, all of them in use`); process.exit(bad.length ? 1 : 0);
