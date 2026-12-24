/**
 * Puts the game's words behind a lookup, so that the same code can speak several languages. The source keeps its plain English strings: while Vite reads a file,
 * each string found in src/lang/en.txt becomes $L(line), and each template $T(line, …values). The three word lists have one entry per line, in the same order.
 * A single lowercase word looks like a name in the program and is only translated where the source says so with a t in a comment right before it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { strings, compared, pieces, keyOf } from './scan.mjs';

export const LANGS = ['en', 'fr', 'it'], DIR = path.resolve(import.meta.dirname, '../../src/lang');
export const list = (l) => fs.readFileSync(path.join(DIR, l + '.txt'), 'utf8').replace(/\n$/, '').split('\n');
export const isName = (t) => /^[a-z][\w-]*$/.test(t);
const raw = (s) => s.replace(/[\\`]|\$\{/g, '\\$&');
/** The code with its words looked up, or null when there is nothing to do. seen(line) hears about every word that is used. */
export function translate(code, index, seen) {
  const all = []; strings(code, (s) => all.push(s)); all.sort((a, b) => a.start - b.start || b.end - a.end); let hits = 0;
  const plan = (s) => {
    if (s.key === 'arguments' && s.parent.callee.property?.name === 'toLocaleString') return s.text === 'en' && '$lang';
    if (compared(s) && s.parent.type !== 'BinaryExpression') return null; if (isName(s.text) && !/\/\*t\*\/\s*$/.test(code.slice(Math.max(0, s.start - 8), s.start))) return null;
    let any = 0; const ex = (n) => { const e = s.exprs[n]; return emit(e.start, e.end); };
    const P = pieces(s.text).map((q) => { if (!q.text) return q; const [k, v] = keyOf(q.text), n = index.get(k.replace(/\n/g, '\\n')); if (n === undefined) return { raw: q.text }; any++; seen?.(n); return { say: v.length ? `$T(${n}, ${v.map((i) => `(${ex(i)})`).join(', ')})` : `$L(${n})` }; });
    if (!any) return null; if (P.length === 1) return P[0].say; return '`' + P.map((q) => (q.say ? `\${${q.say}}` : raw(q.raw).replace(/\{(\d+)\}/g, (m, n) => (s.exprs?.[n] ? `\${${ex(n)}}` : m)))).join('') + '`';
  };
  const emit = (a, b) => { let out = '', i = a; for (const s of all) { if (s.start < i || s.end > b) continue; const r = plan(s); if (!r) continue; hits++; out += code.slice(i, s.start) + (/[\w$]/.test(code[s.start - 1] || '') ? ' ' : '') + r; i = s.end; } return out + code.slice(i, b); };
  const out = emit(0, code.length); return hits ? out : null;
}
export function lang() {
  const ID = 'virtual:words'; let index;
  const load = () => { index = new Map(list('en').map((t, i) => [t, i])); }; load();
  return {
    name: 'petey-lang', enforce: 'pre',
    resolveId: (id) => (id === ID ? '\0' + ID : null),
    load(id) { if (id !== '\0' + ID) return null; for (const l of LANGS) this.addWatchFile(path.join(DIR, l + '.txt')); return `export default ${JSON.stringify(Object.fromEntries(LANGS.map((l) => [l, list(l).join('\n')])))}`; },
    transform(code, id) { const f = id.split('?')[0]; if (!/\/src\/.*\.js$/.test(f) || /\/src\/lang\//.test(f)) return null; const out = translate(code, index); return out && { code: `import { $L, $T, $lang } from '/src/lang/index.js';${out}`, map: null }; },
    handleHotUpdate({ file, server }) { if (file.startsWith(DIR)) { load(); server.moduleGraph.invalidateAll(); server.ws.send({ type: 'full-reload' }); return []; } },
  };
}
