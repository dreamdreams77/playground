/** Loads one trailer (TRAILER=lake for shots-lake.mjs, nothing for shots.mjs) and works out where each shot starts. */
import { BAR } from './time.mjs'; const name = process.env.TRAILER, m = await import(name ? `./shots-${name}.mjs` : './shots.mjs');
export const { SHOTS, CUT, WORDS, SONG } = m; let bar = 0;
for (const [id, n] of CUT) { const a = Math.round(bar * BAR * 30), b = Math.round((bar += n) * BAR * 30); Object.assign(SHOTS[id], { from: a, frames: b - a, secs: (b - a) / 30 }); }
export const FRAMES = Math.round(bar * BAR * 30);
