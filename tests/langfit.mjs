/**
 * Looks for text that does not fit, on a phone held both ways, in the language of SPEAK (en, fr or it): node tests/langfit.mjs [pictures]
 * It opens every page of the menu, long dialogues with choices, toasts and each touch button, and lists what sticks out of its box or the screen.
 */
import fs from 'node:fs';
import { drive } from './drive.mjs';
import { list } from '../tools/lang/plugin.mjs';
const L = process.env.SPEAK || 'en', T = list(L), EN = list('en'), tr = (s) => T[EN.indexOf(s)] ?? s, pics = process.argv.includes('pictures'); let bad = 0;
const long = T.filter((t, i) => !/[{<#]|\\n/.test(t) && !/^[A-Z ]+$/.test(EN[i])).sort((a, b) => b.length - a.length);
await Promise.all([[360, 740], [740, 360]].map(([w, h], n) => drive(async (p, shot) => {
  await p.evaluate(fs.readFileSync(new URL('./bot.js', import.meta.url), 'utf8')); await p.evaluate(() => { G.auto = false; B.grant(B.order.slice(0, -4)); Object.assign(G.state.flags, { pet: 1, tent: 1 }); G.state.coins = 999; G.ui.hud(); });
  const look = async (name) => {
    await p.evaluate('sim(.4)'); const r = await p.evaluate(() => {
      const out = [], see = (e) => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && e.getClientRects().length; };
      for (const e of G.ui.el.querySelectorAll('*')) { const own = [...e.childNodes].filter((c) => c.nodeType === 3 && c.textContent.trim()); if (!own.length || !see(e) || e.closest('.toast,.bark')) continue; const g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(), x = e.closest('.x') ? null : e.closest('button,.card,.tb,.toast,.btn,.board,#obj,#dlg') || document.body, b = (x || e).getBoundingClientRect(), sc = e.closest('.scr'); if (!t.width) continue;
        const why = t.left < b.left - 1 || t.right > b.right + 1 ? 'wider than its box' : t.right > innerWidth + 1 || t.left < -1 ? 'off the screen' : !sc && (t.bottom > innerHeight + 1 || t.top < -1) ? 'above or below the screen' : e.closest('button,.tb,.btn') && (t.bottom > b.bottom + 1 || t.top < b.top - 1) ? 'higher than its button' : ''; if (why) out.push(`${why}: “${e.textContent.trim().slice(0, 60)}” ${Math.round(t.width)}×${Math.round(t.height)} in ${Math.round(b.width)}×${Math.round(b.height)}`); }
      return out; }); for (const q of r) { bad++; console.log(`${L} ${w}×${h} ${name}: ${q}`); } if (pics) await shot(`fit_${L}_${n}_${name.replace(/\W/g, '')}`); };
  await look('play'); for (const t of ['quests', 'map', 'bag', 'ach', 'settings', 'shop', 'wear', 'book']) { await p.evaluate((t) => { G.setMode('play'); if (t === 'wear') G.ui.wardrobe('bag'); else G.ui.open(t); }, t).catch((e) => { console.log(t, e.message.slice(0, 100)); bad++; }); await look(t); await p.evaluate(() => { G.ui.close(); G.setMode('play'); }); }
  for (const [i, t] of long.slice(0, 3).entries()) { await p.evaluate(([t, c]) => { G.ui.say('vesper', t, { name: 'Vesper', choices: c }); }, [t, [tr('Send them to a friend'), long[60].slice(0, 70)]]); await p.evaluate('sim(6)'); await look('dialogue' + i); await p.evaluate(async () => { for (let k = 0; k < 6; k++) { G.ui.adv?.(0); await sim(0.2); } }); }
  for (const k of ['JUMP', 'USE', 'ROLL', 'DIVE', 'DANCE', 'SLAM', 'DROP', 'SQUISH', 'HOOP']) { await p.evaluate(([t, hoop]) => { for (const b of document.querySelectorAll('.tb')) { b.textContent = t; b.classList.remove('off', 'no'); } if (hoop) { G.ui._p = 0; G.ui.prompt('x', t); } }, [tr(k), k === 'HOOP']); const r = await p.evaluate(() => [...document.querySelectorAll('.tb')].map((b) => { const g = document.createRange(); g.selectNodeContents(b); return [g.getBoundingClientRect().width, b.getBoundingClientRect().width].map(Math.round); })); if ((k === 'HOOP' ? [r[1]] : ['DROP', 'SQUISH', 'ROLL', 'DIVE'].includes(k) ? [r[2]] : k === 'JUMP' ? [r[0]] : k === 'DANCE' ? [r[3]] : [r[1]]).some(([a, b]) => a > b - 6)) { bad++; console.log(L, w, 'button', tr(k), JSON.stringify(r)); } }
}, { w, h, touch: true, quality: 'low', port: 5400 + n * 150 + (process.pid % 140) })));
console.log(bad ? `${bad} places to look at` : `ok: everything fits in ${L}`); process.exit(0);
