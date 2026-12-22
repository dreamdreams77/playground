/** Static reachability audit: floods every walkable surface using conservative jump limits and lists collectibles nobody could reach. */
import { drive } from './drive.mjs';
const regions = process.argv.slice(2).length ? process.argv.slice(2) : ['park', 'isles'];
await drive(async (p) => {
  for (const id of regions) console.log(await p.evaluate(async (id) => {
    const G = window.G, ph = G.phys; G.enter(id); await sim(0.2); const S = 0.5, R = G.region, ox = R.ox || 0, oz = R.oz || 0, B = { park: [-112, -168, 112, 108], isles: [-60, -110, 90, 30] }[id] || [-60, -80, 60, 40];
    const nodes = new Map(), o = { d: 0, nx: 0, nz: 0, top: 0 }, k = (i, j) => i * 4096 + j, list = []; let N = 0; const groups = new Map();
    const statics = (x, z) => { const l = ph.grid.get((Math.floor(x / 8) * 73856093) ^ (Math.floor(z / 8) * 19349663)) || []; return l.filter((c) => c.enabled); };
    const addNode = (i, j, y, g) => { const q = k(i, j); let a = nodes.get(q); if (!a) nodes.set(q, (a = [])); for (const e of a) if (Math.abs(e.y - y) < 0.12 && e.g === g) return; const e = { i, j, y, g, on: false }; a.push(e); N++; if (g) { if (!groups.has(g)) groups.set(g, []); groups.get(g).push(e); } };
    const clear = (x, z, y, l, self) => { for (const c of l) { if (c === self || c.oneWay) continue; c.near(x, z, o); if (o.d < 0.22 && o.top > y + 0.42 && c.y0 < y + 1.15) return false; } return true; };
    const x0 = Math.floor((B[0] + ox) / S), x1 = Math.ceil((B[2] + ox) / S), z0 = Math.floor((B[1] + oz) / S), z1 = Math.ceil((B[3] + oz) / S);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const x = i * S, z = j * S, l = statics(x, z), f = ph.floorAt(x, z); if (f > -50 && clear(x, z, f, l)) addNode(i, j, f); for (const c of l) { c.near(x, z, o); const top = o.top; if (o.d < 0.1 && clear(x, z, top, l, c)) addNode(i, j, top); } }
    for (let t = 0; t < 60; t++) { for (const c of ph.dyn) { if (!c.enabled) continue; const b = c.bound, i0 = Math.floor((c.x - b) / S), i1 = Math.ceil((c.x + b) / S), j0 = Math.floor((c.z - b) / S), j1 = Math.ceil((c.z + b) / S); if (i1 < x0 || i0 > x1) continue; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { c.near(i * S, j * S, o); if (o.d < 0.05) addNode(i, j, o.top, c); } } await sim(0.75); }
    const pads = (R.pads || []).concat(R.springs || []); const st = []; const visit = (e) => { if (!e.on) { e.on = true; st.push(e); if (e.g) for (const q of groups.get(e.g)) if (!q.on) { q.on = true; st.push(q); } } };
    const sp = R.spawn || { x: 0, y: 0, z: 93 }; const s0 = nodes.get(k(Math.round((sp.x + (id === 'park' ? 0 : 0)) / S), Math.round(sp.z / S))) || []; const pp = G.player.pos; for (const e of [...(nodes.get(k(Math.round(pp.x / S), Math.round(pp.z / S))) || []), ...s0]) visit(e);
    const wall = (a, b, top) => { const n = Math.max(1, Math.round(Math.hypot(a.i - b.i, a.j - b.j))); for (let q = 1; q < n; q++) { const x = (a.i + (b.i - a.i) * q / n) * S, z = (a.j + (b.j - a.j) * q / n) * S; for (const c of statics(x, z)) { if (c.oneWay) continue; c.near(x, z, o); if (o.d < 0.1 && o.top > top + 0.1 && c.y0 < top + 0.9) return true; } } return false; };
    while (st.length) { const e = st.pop(), rad = 7; for (let di = -rad; di <= rad; di++) for (let dj = -rad; dj <= rad; dj++) { const d = Math.hypot(di, dj) * S; if (d > 3.6 || !d) continue; const a = nodes.get(k(e.i + di, e.j + dj)); if (!a) continue; for (const n of a) { if (n.on) continue; const up = n.y - e.y; if (up > 1.5 || (up > 0.9 && d > 2.2) || (up > 0.2 && d > 3)) continue; if (d < 0.8 && Math.abs(up) < 0.4) { visit(n); continue; } if (wall(e, n, Math.max(e.y + (up > 0 ? up : 1.45 - 0.0), n.y))) continue; visit(n); } } }
    window.__nodes = nodes; const it = G.items.sets[id], miss = [], near = (x, y, z, r) => { const c = Math.ceil(r / S); let best = 99; for (let di = -c; di <= c; di++) for (let dj = -c; dj <= c; dj++) { const a = nodes.get(k(Math.round(x / S) + di, Math.round(z / S) + dj)); if (a) for (const e of a) if (e.on && Math.hypot(di, dj) * S <= r) { const dy = y - e.y; if (dy > -0.8 && dy < best) best = dy; } } return best; };
    let ok = 0; for (const c of it.coins) { const b = near(c.x, c.y, c.z, 1); if (b < 2.6) ok++; else miss.push(`${c.id} (${(c.x - ox).toFixed(1)},${c.y.toFixed(1)},${(c.z - oz).toFixed(1)}) gap ${b.toFixed(1)}`); }
    for (const q of it.props) { const b = near(q.x, q.y, q.z, 1.2); if (b < 2.7) ok++; else miss.push(`** ${q.kind} ${q.id} (${(q.x - ox).toFixed(1)},${q.y.toFixed(1)},${(q.z - oz).toFixed(1)}) gap ${b.toFixed(1)}`); }
    return `${id}: ${N} surfaces, ${ok} reachable, ${miss.length} need a closer look\n  ` + miss.join('\n  ');
  }, id));
});
process.exit(0);
