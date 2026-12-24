/**
 * Petey's own tunes: four bars of eight steps, one note at a time out of eight, and a band that works out everything else.
 * A tune is plain data ({ n, by, m, s, b, p, l }) and every version of it (band, fairground organ, marching parade) is written from that data here.
 */
export const STEPS = 32, ROWS = 8;
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, midi = (n) => { const m = /^([A-G])(#?)(\d)$/.exec(n); return N[m[1]] + (m[2] ? 1 : 0) + (+m[3] + 1) * 12; }; export const hzOf = (m) => 440 * 2 ** ((m - 69) / 12);
/** Eight notes that go together, and the chords the band may pick from. The first chord is home. */
export const MOODS = [
  { id: 'sunny', name: 'Sunny', rows: 'G4 A4 C5 D5 E5 G5 A5 C6', chords: ['C2 C E G', 'F2 F A C', 'G2 G B D', 'A2 A C E', 'D2 D F A', 'E2 E G B'], end: 2 },
  { id: 'moonlit', name: 'Moonlit', rows: 'A4 C5 D5 E5 G5 A5 C6 D6', chords: ['A2 A C E', 'F2 F A C', 'C2 C E G', 'G2 G B D', 'D2 D F A', 'E2 E G B'], end: 3 },
  { id: 'spooky', name: 'Spooky', rows: 'A4 B4 C5 D5 E5 F5 G#5 A5', chords: ['A2 A C E', 'D2 D F A', 'E2 E G# B', 'F2 F A C'], end: 2 },
  { id: 'funky', name: 'Funky', rows: 'A4 C5 D5 D#5 E5 G5 A5 C6', chords: ['A2 A C# G', 'D2 D F# C', 'E2 E G# D', 'G2 G B F'], end: 2 },
].map((m) => ({ ...m, rows: m.rows.split(' ').map(midi), chords: m.chords.map((c) => { const [b, ...t] = c.split(' '); return { bass: midi(b), pc: t.map((x) => midi(x + '4') % 12) }; }) }));
export const SOUNDS = ['Guitar', 'Organ', 'Bells', 'Robot', 'Choir', 'Plinky'], BEATS = ['Rocking', 'Marching', 'Bouncy', 'Sleepy'], SPEEDS = ['Slow', 'Middling', 'Fast'], BPM = [92, 118, 142];
export const blank = () => ({ n: '', by: '', m: 0, s: 0, b: 0, p: 1, l: Array(STEPS).fill(0) });
export const count = (t) => t.l.filter(Boolean).length;
/** Which chord suits a bar: the notes on the beat count double, home is preferred at the start, and the last bar likes to lean back towards it. */
export function chords(t) {
  const M = MOODS[t.m], out = []; for (let b = 0; b < 4; b++) { let best = 0, bs = -1e9; M.chords.forEach((c, i) => { let s = i === 0 ? 0.6 : 0.3 - i * 0.08; if (b === 0 && i === 0) s += 1.4; if (b === 3 && i === M.end) s += 1.1; if (b && out[b - 1] === i) s -= 1.2; for (let k = 0; k < 8; k++) { const r = t.l[b * 8 + k]; if (r) s += (c.pc.includes(M.rows[r - 1] % 12) ? 1 : -0.5) * (k % 4 === 0 ? 2 : k % 2 ? 0.6 : 1); } if (s > bs) { bs = s; best = i; } }); out.push(best); } return out.map((i) => M.chords[i]);
}
/** The tune as notes: a note rings until the next one, but never for more than a bar's half. */
export function notes(t) { const M = MOODS[t.m], o = []; t.l.forEach((r, i) => { if (!r) return; let d = 1; while (d < 4 && i + d < STEPS && !t.l[i + d]) d++; o.push({ t: i / 2, d: d / 2, m: M.rows[r - 1], r }); }); return o; }
/** One note in one of the six voices. `v` is 0 to 1. */
const voice = (I, s, t, m, d, v = 1) => { const f = hzOf(m); [() => I.lead(t, f, d, 0.17 * v), () => I.organ(t, f, d, 0.17 * v), () => I.bell(t, f, d, 0.2 * v), () => I.chip(t, f, d, 0.12 * v), () => { I.vox(t, f, d, 0.075 * v); I.organ(t, f, d, 0.04 * v); }, () => { I.pluck(t, f, d, 0.24 * v); I.bell(t, f, d, 0.05 * v); }][s](); };
const near = (pc, from) => { let m = from - (from % 12) + pc; if (m < from) m += 12; return m; }, triad = (c, from) => c.pc.map((p) => near(p, from));
/** A second voice underneath: the nearest note of the chord below the tune. */
const under = (m, c) => { for (let k = 3; k < 10; k++) if (c.pc.includes((m - k) % 12)) return m - k; return m - 12; };
const DRUMS = [{ k: 'X..xX...', s: '..X...X.', h: 'xxxxxxxx' }, { k: 'X...X...', s: '..xx..xx', h: 'x.x.x.x.' }, { k: 'X...X...', s: '..x...x.', h: '..x...x.' }, { k: 'X.....x.', h: 'x..xx..x' }];

/** The band's version: alone with the bass, everybody in, a quiet middle with two voices, and the loud one with the crowd. */
export const bandSong = (t, loops = 1) => ({ bpm: BPM[t.p], beats: 64 * loops, gain: 0.66, loop: loops === 1, make({ I, T, drums }) {
  const L = notes(t), C = chords(t); for (let q = 0; q < 4 * loops; q++) { const part = q % 4, at = q * 16;
    for (let b = 0; b < 4; b++) { const c = C[b], s = at + b * 4, f = hzOf(c.bass - (c.bass > 45 ? 12 : 0)), hi = triad(c, 55);
      if (t.b === 0) for (let i = 0; i < 8; i++) I.bass(T(s + i / 2), f * (i === 7 ? 1.5 : 1), T(0.42), part === 2 ? 0.16 : 0.27); else if (t.b === 3) { I.bass(T(s), f, T(2.6), 0.24, 'sine'); I.bass(T(s + 3), f * 1.5, T(0.9), 0.16, 'sine'); } else for (const [o, k] of [[0, 1], [2, 1.5]]) I.bass(T(s + o), f * k, T(t.b === 1 ? 0.8 : 0.5), 0.3, 'triangle');
      if (part) { if (t.b === 0 && part !== 2) { I.power(T(s), f * 2, T(1.7), 0.1); for (const o of [2, 2.5, 3, 3.5]) I.power(T(s + o), f * 2, T(0.4), 0.08, true); } else if (t.b === 3 || part === 2) for (const n of hi) I.pad(T(s), hzOf(n), T(4), 0.04); else for (const o of t.b === 1 ? [1, 3] : [0.5, 1.5, 2.5, 3.5]) for (const n of hi) I.organ(T(s + o), hzOf(n), T(0.3), 0.05); }
      if (part === 2) [0, 1, 2, 1, 0, 2, 1, 2].forEach((k, i) => I.pluck(T(s + i / 2), hzOf(hi[k] + 12), T(0.5), 0.05)); if (part === 3) for (const n of hi) I.vox(T(s), hzOf(n + 12), T(3.6), 0.016, [500, 900, 2500]); }
    for (const e of L) { const c = C[Math.floor(e.t / 4)]; if (part === 2) { voice(I, t.s === 2 ? 5 : 2, T(at + e.t), e.m + (e.m < 76 ? 12 : 0), T(e.d), 0.8); I.vox(T(at + e.t), hzOf(under(e.m, c)), T(e.d), 0.028, [420, 900, 2500]); } else voice(I, t.s, T(at + e.t), e.m, T(e.d)); if (part === 1 || part === 3) voice(I, t.s, T(at + e.t), under(e.m, c), T(e.d), 0.4); if (part === 3) { I.bell(T(at + e.t), hzOf(e.m + 12), T(e.d), 0.05); I.vox(T(at + e.t), hzOf(e.m), T(e.d), 0.04); } }
    if (part !== 2 || t.b !== 3) drums(part === 0 ? { k: DRUMS[t.b].k, h: DRUMS[t.b].h } : part === 2 ? { h: 'x.x.x.x.' } : DRUMS[t.b], 4, at, [0.5, 0.75, 0.6, 0.9][part]); if (part === 1 || part === 3) I.nz(T(at), 0.22, 1.1, 5400, 0.4, 'highpass'); }
} });
/** The carousel's version, for pipes, bells and a very small drum. */
export const organSong = (t) => ({ bpm: Math.round(BPM[t.p] * 0.3 + 78), beats: 32, gain: 0.72, make({ I, T, drums }) {
  const L = notes(t), C = chords(t); for (let q = 0; q < 2; q++) { const at = q * 16; C.forEach((c, b) => { const s = at + b * 4, f = hzOf(c.bass); I.bass(T(s), f, T(0.7), 0.3, 'triangle'); I.bass(T(s + 2), f * 0.75, T(0.7), 0.28, 'triangle'); for (const o of [1, 3]) for (const n of triad(c, 57)) I.organ(T(s + o), hzOf(n), T(0.36), 0.055); }); for (const e of L) { I.organ(T(at + e.t), hzOf(e.m), T(e.d), 0.14); I.organ(T(at + e.t), hzOf(under(e.m, C[Math.floor(e.t / 4)])), T(e.d), 0.05); I.bell(T(at + e.t), hzOf(e.m + 12), T(e.d), q ? 0.09 : 0.04); if (q && e.d >= 1) I.bell(T(at + e.t + 0.5), hzOf(e.m + 12), T(0.5), 0.05); } }
  drums({ k: 'X...X...', s: '..x...x.', h: 'x.xxx.xx' }, 8, 0, 0.42);
} });
/** The parade's version in six parts, one for each float, at the parade's own speed. */
export const marchSong = (t, part) => ({ bpm: 132, beats: 32, gain: 0.5, make({ I, T, drums }) {
  const L = notes(t), C = chords(t); for (let q = 0; q < 2; q++) { const at = q * 16;
    C.forEach((c, b) => { const s = at + b * 4, f = hzOf(c.bass), hi = triad(c, 60); if (part === 0) for (const [o, k] of [[0, 1], [1, 0.75], [2, 1], [3, 0.75]]) { I.bass(T(s + o), f * k, T(0.62), 0.3, 'triangle'); I.organ(T(s + o), f * k, T(0.55), 0.09); } if (part === 1) [0, 1, 2, 1, 2, 1, 0, 1].forEach((k, i) => I.bell(T(s + i / 2), hzOf(hi[k] + 12), T(0.5), i % 2 ? 0.05 : 0.09)); if (part === 3) { [0, 1, 2, 1, 0, 2, 1, 2].forEach((k, i) => I.pluck(T(s + i / 2), hzOf(hi[k]), T(0.42), 0.12)); for (const o of [1, 3]) for (const n of hi) I.pluck(T(s + o), hzOf(n), T(0.3), 0.07, 'square'); } if (part === 5) for (const n of hi) I.vox(T(s), hzOf(n), T(3.7), 0.026, [500, 900, 2500]); });
    if (part === 4) for (const e of L) { I.lead(T(at + e.t), hzOf(e.m), T(e.d * 0.86), 0.2); I.lead(T(at + e.t), hzOf(e.m - 12), T(e.d * 0.86), 0.1); } if (part === 5) for (const e of L) { I.vox(T(at + e.t), hzOf(e.m), T(e.d), 0.055); I.organ(T(at + e.t), hzOf(e.m), T(e.d), 0.05); I.bell(T(at + e.t), hzOf(e.m + 12), T(e.d), 0.03); } }
  if (part === 0) { drums({ k: 'X...X...', s: '..x...x.' }, 8, 0, 0.42); for (let b = 0; b < 8; b++) for (const o of [1, 1.25, 1.5, 3, 3.25, 3.5, 3.75]) I.nz(T(b * 4 + o), 0.1, 0.07, 2400, 0.8); } if (part === 2) { drums({ k: 'X..xX..x', s: '..X...X.', h: 'xxxxxxxx' }, 7, 0, 0.95); drums({ k: 'X..xX.x.', s: '..X.XxXX', h: 'x.x.x.x.' }, 1, 28, 1); for (const b of [0, 16]) I.nz(T(b), 0.45, 1.2, 5200, 0.5, 'highpass'); }
} });
/** Something to start from: mostly small steps, a shape that comes back, and an ending that sounds like one. */
export function surprise(old) {
  const R = (n) => Math.floor(Math.random() * n), t = { ...blank(), n: old?.n || '', by: old?.by || '', m: R(4), s: R(6), b: R(4), p: R(3) }, shapes = ['x.x.x...', 'x..x..x.', 'x.xxx.x.', 'xx.xx.x.', 'x...x.x.', 'x.x.xxx.'], A = shapes[R(6)], B = shapes[R(6)]; let r = 2 + R(4);
  const bar = (b, sh) => { for (let k = 0; k < 8; k++) if (sh[k] === 'x') { t.l[b * 8 + k] = r; const s = [-2, -1, -1, 1, 1, 2, 0][R(7)]; r = r + s < 1 || r + s > 8 ? r - s : r + s; r = Math.min(8, Math.max(1, r)); } }; bar(0, A); bar(1, B); for (let k = 0; k < 8; k++) t.l[16 + k] = t.l[k]; bar(3, 'x.x.x...'); const home = MOODS[t.m].rows.map((m, i) => [m % 12, i + 1]).filter(([p]) => p === MOODS[t.m].chords[0].pc[0]).map(([, i]) => i); t.l[28] = home.sort((a, b) => Math.abs(a - r) - Math.abs(b - r))[0]; return t;
}
