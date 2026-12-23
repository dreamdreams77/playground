// Helper: node tests/shot.mjs <page> <js-file> — runs snippets in the page and saves screenshots.
import { createRequire } from 'module'; import fs from 'fs'; import { spawn } from 'child_process';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
export const root = new URL('..', import.meta.url).pathname;
export async function serve(port = 5199) { const p = spawn(process.execPath, [root + 'node_modules/vite/bin/vite.js', '--port', port, '--strictPort'], { cwd: root, stdio: 'pipe' }); await new Promise((r) => { p.stdout.on('data', (d) => String(d).includes('Local') && r()); setTimeout(r, 8000); }); return p; }
export async function open(url, { w = 1280, h = 720, touch = false, dpr = 1, onlog } = {}) {
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: dpr }); const p = await c.newPage(); p.setDefaultTimeout(8000); p.errors = [];
  p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || m.type() === 'warning') { if (!/GPU stall|GL Driver/.test(t)) { p.errors.push(t); console.log('[' + m.type() + ']', t.slice(0, 900)); } } else onlog?.(t); }); p.on('pageerror', (e) => { p.errors.push(String(e)); console.log('[pageerror]', e.stack?.slice(0, 900)); }); await p.goto(url); return { b, p, c };
}
fs.mkdirSync(root + 'tests/shots', { recursive: true });
