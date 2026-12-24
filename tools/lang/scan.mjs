/**
 * Finds the words in the game. Every string and template in the source is looked at once; the ones that somebody can read become entries in the dictionary.
 * A template is written with {0}, {1}… where its values go, so that a translation can put them in another order.
 */
import { parseAst } from 'rollup/parseAst';
import fs from 'node:fs';
import path from 'node:path';

const SKIP = new Set(['ImportDeclaration', 'ExportAllDeclaration']);
/** Calls each string in a file: fn({ start, end, text, parts, exprs, node, parent }). */
export function strings(code, fn) {
  const walk = (n, p, key) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { for (const q of n) walk(q, p, key); return; } if (typeof n.type !== 'string' || SKIP.has(n.type)) return;
    if (n.type === 'Literal' && typeof n.value === 'string') { if (!(p?.type === 'Property' && key === 'key' && !p.computed) && !(p?.type === 'MemberExpression' && key === 'property')) fn({ start: n.start, end: n.end, text: n.value, node: n, parent: p, key }); return; }
    if (n.type === 'TemplateLiteral' && p?.type !== 'TaggedTemplateExpression') { const q = n.quasis.map((x) => x.value.cooked); fn({ start: n.start, end: n.end, text: q.reduce((a, s, i) => a + (i ? `{${i - 1}}` : '') + s, ''), parts: q, exprs: n.expressions, node: n, parent: p, key }); }
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k], n, k);
  }; walk(parseAst(code), null);
}
/** A string that is compared with something is a name in the program, not something to read. */
export const compared = (s) => { const p = s.parent; return (p?.type === 'BinaryExpression' && ['===', '!==', '==', '!=', 'in'].includes(p.operator)) || p?.type === 'SwitchCase' || (p?.type === 'CallExpression' && s.key === 'arguments' && ['includes', 'indexOf', 'startsWith', 'endsWith', 'split', 'querySelector', 'querySelectorAll', 'getItem', 'setItem', 'addEventListener', 'getContext', 'createElement', 'closest', '$'].includes(p.callee.property?.name || p.callee.name)); };
export const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : /\.js$/.test(e.name) ? [path.join(dir, e.name)] : [])).filter((f) => !/src\/lang\//.test(f));
/** Does this look like something to read? */
export const words = (t) => { const s = t.replace(/\{\d+\}/g, ' ').replace(/&\w+;/g, ' '); return /\p{L}{2}/u.test(s) || (/\p{L}/u.test(s) && /[!?…]/.test(s)); };
/** Cut a string into markup and the pieces of text between it, which are what gets translated. Values keep their numbers from the whole string. */
export function pieces(text) {
  const out = [], add = (t, k) => { if (!t) return; if (k) { out.push({ raw: t }); return; } const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(t); if (m[1]) out.push({ raw: m[1] }); if (m[2]) out.push({ text: m[2] }); if (m[3]) out.push({ raw: m[3] }); };
  if (!/<\/?[a-z][^<]*>/i.test(text)) { add(text); return out; }
  let i = 0; const tag = /<\/?[a-z!][^<>]*>/gi; for (let m; (m = tag.exec(text)); ) { add(text.slice(i, m.index)); let j = 0; const at = /((?:aria-label|placeholder|alt|title)=")([^"]*)(")/g; for (let a; (a = at.exec(m[0])); ) { add(m[0].slice(j, a.index) + a[1], 1); add(a[2]); j = a.index + a[0].length - 1; } add(m[0].slice(j), 1); i = m.index + m[0].length; } add(text.slice(i)); return out;
}
/** The key of a piece: its values are numbered from 0. Returns [key, numbers in the whole string]. */
export const keyOf = (t) => { const v = []; return [t.replace(/\{(\d+)\}/g, (_, n) => { let i = v.indexOf(+n); if (i < 0) i = v.push(+n) - 1; return `{${i}}`; }), v]; };
export const CODE = /gl_|smoothstep\(|mat2\(|mix\(|varying |diffuseColor|void main|vec[234]\(|uniform |^#[\w-]+|^\.[\w-]|^[A-G][#b]?\d[ :]|^[\w./-]+\.(js|css|png|json|jpg)$|^(translate|rotate|scale|rgba?|linear-gradient|repeating)|px |^data:|^\d+[a-z]*$|^\w+:\w|=>|^image\/|"Lilita One"|'Baloo 2'|^M ?-?\d/;
if (process.argv[1]?.endsWith('scan.mjs')) {
  const seen = new Map(), one = new Map(); for (const f of files('src')) { if (/engine\.js|materials|textures|audio\.js|songbook|savecode|input\.js/.test(f)) continue; const code = fs.readFileSync(f, 'utf8'), b = path.basename(f); strings(code, (s) => { if (compared(s)) return; for (const q of pieces(s.text)) { if (!q.text || !words(q.text)) continue; const [t] = keyOf(q.text), M = /^[a-z][\w-]*$/.test(t) || (/^[\w-]+$/.test(t) && /[a-z][A-Z]|\d|_/.test(t)) ? one : seen; if (CODE.test(t)) continue; if (!M.has(t)) M.set(t, new Set()); M.get(t).add(b); } }); }
  const L = [...seen]; fs.writeFileSync(process.argv[2], L.map(([t, f]) => `${[...f].join(',')}\t${t.replace(/\n/g, '\\n')}`).join('\n')); fs.writeFileSync(process.argv[2] + '.one', [...one].map(([t, f]) => `${t}\t${[...f].join(',')}`).join('\n')); console.log(L.length, 'pieces', L.reduce((a, [t]) => a + t.length, 0), 'characters', one.size, 'single words');
}
