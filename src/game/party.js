import * as THREE from 'three';
import { Actor, PETEY } from '../art/characters.js';
import { M } from '../art/materials.js';
import { Builder } from '../art/builder.js';
import { PAL } from '../world/props.js';
import { TUNES } from '../games/dance.js';
import { HOLES } from '../core/putt.js';
import { PLOT9, STARTS, blank } from '../core/green.js';
import { mendHole } from './holecode.js';
import { COURSES } from './races.js';
import { Wardrobe } from './wardrobe.js';
import { clean } from './racecode.js';
import { I } from '../ui/icons.js';

/* Four Peteys, and what each of them puts on. */
export const LOOKS = [{ c: '#ff5f6a', kit: {} }, { c: '#5fa8ff', kit: { hat: 'capBlue', top: 'topBlue', pack: 'packSky' } }, { c: '#4fd07a', kit: { hat: 'capGreen', top: 'topMint', pack: 'shell' } }, { c: '#ffc83d', kit: { hat: 'capGold', top: 'topBee', pack: 'packPink' } }];
const AT = { x: 0, y: 2.06, z: -66.4 }, NTH = ['', 'First', 'Second', 'Third', 'Fourth'], NONE = null, STEP = [0, 1.25, 0.85, 0.5, 0.2], pick = (L) => L[Math.floor(Math.random() * L.length)];
/** Who did best? One point for turning up, and one for everybody left behind. Nobody who walked out gets any. */
export const share = (S, low) => S.map((v) => (v === NONE ? 0 : 1 + S.filter((q) => q === NONE || (low ? q > v : q < v)).length));
/** The same score is the same place. */
export const places = (P) => P.map((v) => 1 + P.filter((q) => q > v).length);

/** Puts a save back the way it was without swapping any of its parts, because half the game holds on to them. */
export const back = (now, was) => { for (const k of Object.keys(now)) if (!(k in was)) delete now[k]; for (const k in was) { const a = now[k], b = was[k]; if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) { if (Array.isArray(b)) a.length = b.length; back(a, b); } else now[k] = b; } };
/** One telephone, two to four players, and a podium. Nothing that happens here goes into anybody's adventure. */
export function buildParty(G) {
  const ui = G.ui, A = G.audio, P = G.player, st = () => G.state, S = (G.together = { on: false }), wide = () => innerWidth > innerHeight, esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  /* while there is a party on, nothing counts: no saving, no coins, no awards, no quests, no daily tasks */ const mute = (o, k) => { const f = o[k]; if (typeof f === 'function') o[k] = function (...a) { return S.on ? undefined : f.apply(this, a); }; }; for (const k of ['save', 'ach', 'addCoins', 'addXp']) mute(G, k); mute(ui, 'toast'); for (const k of ['add', 'start', 'check', 'checkAll', 'finish', 'migrate']) mute(G.quests, k); for (const k of ['count', 'score']) mute(G.daily, k);

  /* ---- what there is to play ---- */
  const park = (mini, o) => ({ at: 'park', mini, score: (r) => r.score, fmt: (v) => v.toLocaleString('en'), ...o }), golf = (o) => ({ at: 'golf', song: 'golf', mini: () => G.golf.mini, low: 1, score: (r) => (r.gave ? 9 : r.total), fmt: (v) => (v > 8 ? 'Not this time' : v === 1 ? 'Hole in one!' : `${v} strokes`), kind: 'golf', ...o });
  const GAMES = (S.games = {
    golf: golf({ name: 'Crazy golf', how: 'One hole, as few strokes as you can.', once: (t) => { t.n = Math.floor(Math.random() * HOLES.length); t.sub = HOLES[t.n].name; }, prep: (t) => G.golf.mini.deal([t.n], [], {}) }),
    own: golf({ name: 'The tenth hole', how: 'A home-made hole, as few strokes as you can.', once: (t) => { const q = mendHole(st().hole), e = blank(); t.q = st().hole && q.g.join() !== e.g.join() && (q.b || q.s) ? q : pick(STARTS); t.sub = t.q.n; }, prep: (t) => { G.regions.golf.refs.own.set(t.q); G.golf.mini.deal([PLOT9], [], {}); } }),
    cans: park(() => G.booths.cans, { name: 'Can Smash', how: 'Knock down as many cans as you can.', kind: 'midway' }), whack: park(() => G.booths.whack, { name: 'Whack-a-Gloom', how: 'Tap them before they duck.', kind: 'midway' }), ducks: park(() => G.booths.ducks, { name: 'Duck Gallery', how: 'Shoot as many ducks as you can.', kind: 'midway' }),
    striker: park(() => G.booths.striker, { name: 'Mighty Bonk', how: 'Five swings. Ring the bell.', kind: 'midway', fmt: (v) => (v === 1 ? '1 bell' : `${v} bells`) }), echo: park(() => G.cabs.echo, { name: 'Echo Lights', how: 'Watch the lights, then play them back.', kind: 'midway', fmt: (v) => (v === 1 ? '1 round' : `${v} rounds`) }),
    drop: park(() => G.skydrop, { name: 'Sky Drop', how: 'Catch stars on the way down, and land on the target.', kind: 'midway', song: 'drop' }), coaster: park(() => G.coaster, { name: 'Comet Coaster', how: 'Change lanes for the stars. Jump over red barriers.', kind: 'midway', song: 'coaster' }), dance: park(() => G.dance, { name: 'Star Step', how: 'Move right on the beat.', kind: 'midway', score: (r) => r.pts, prep: () => { G.dance.tune = TUNES[0]; } }), fish: park(() => G.fishing, { name: 'Gone Fishing', how: 'Wait until the float goes right under.', kind: 'midway', song: 'garden' }),
    cook: park(() => G.kitchen, { name: 'Cosmic Burger', how: 'Build each order from the bottom up.', kind: 'midway', song: 'kitchen' }),
    haunt: { at: 'train', name: 'Ghost Train', how: 'Shine the lamp on every ghost you see.', kind: 'midway', song: 'spook', mini: () => G.ghosttrain, score: (r) => r.score, fmt: (v) => String(v), prep: () => { Object.assign(G.ghosttrain, { canBoo: false, mumble: null, barks: false }); } },
    bump: { at: 'bump', name: 'The Big Bump', how: 'Bump people for their stars. Hold on to yours.', kind: 'midway', song: 'bump', mini: () => G.bump.mini, score: (r) => r.score, fmt: (v) => (v === 1 ? '1 star' : `${v} stars`), prep: () => { Object.assign(G.bump.mini, { floor: 0, hard: 0.3, secs: 45 }); } },
    pinball: { at: 'pinball', name: 'The Little Festival', how: 'One ball. Keep it off the floor.', kind: 'midway', song: 'pinball', mini: () => G.pinball.mini, score: (r) => r.score, fmt: (v) => v.toLocaleString('en'), prep: () => { G.pinball.mini.balls = 1; } },
    dash: { race: 'dash', kind: 'race' }, roofs: { race: 'roofs', kind: 'race', need: () => S.brave() }, glide: { race: 'glide', kind: 'race', need: () => S.brave() },
  }); for (const g of Object.values(GAMES)) if (g.race) Object.assign(g, { name: COURSES[g.race].name, how: 'Through every hoop, as fast as you can.', low: 1, fmt: (v) => `${G.race.fmt(v / 100)} s` });
  S.brave = () => !!st().flags.balloon; /* the hard races need a balloon, and somebody who knows how to hold on to it */
  const MIX = [['A bit of everything', null], ['Golf', 'golf'], ['Midway', 'midway'], ['Races', 'race']], ROUNDS = [3, 5, 7];
  /** The programme: no game twice until all of them have been on, and never two of a kind in a row if it can be helped. */
  S.plan = (kind, n) => { const all = Object.keys(GAMES).filter((k) => (!kind || GAMES[k].kind === kind) && (!GAMES[k].need || GAMES[k].need())), out = []; let bag = []; while (out.length < n) { if (!bag.length) bag = all.slice(); const last = out[out.length - 1], L = bag.filter((k) => k !== last && (kind || !last || GAMES[k].kind !== GAMES[last].kind)), c = L.length ? L : bag.filter((k) => k !== last); const kinds = [...new Set((c.length ? c : bag).map((k) => GAMES[k].kind))], want = pick(kinds), id = pick((c.length ? c : bag).filter((k) => GAMES[k].kind === want)); bag.splice(bag.indexOf(id), 1); out.push(id); } return out; };

  /* ---- the stage ---- */
  let crew = null, blocks = null; const cast = (n) => {
    if (!blocks) { blocks = new THREE.Group(); G.park.add(blocks); blocks.b = LOOKS.map((q) => { const g = new THREE.Group(), b = new Builder({ phys: null, noCol: 1, lights: [], atlas: null }, 'podium'); b.box(0, 0, 0, 1.24, 1, 1.24, new THREE.Color(q.c).getHex(), { mat: 'gloss' }); b.finish(g); const t = new THREE.Group(), e = new Builder({ phys: null, noCol: 1, lights: [], atlas: null }, 'podtop'); e.box(0, -0.04, 0, 1.4, 0.1, 1.4, PAL.gold, { mat: 'metal', bevel: 0.04 }); e.star(0, -0.36, 0.64, 0.2, 0xffffff, { mat: 'gloss', t: 0.2 }); e.finish(t); const o = { g, t }; blocks.add(g, t); return o; }); }
    crew ||= []; while (crew.length < n) { const a = new Actor(PETEY), w = new Wardrobe(G, a, M.skin); w.wear({ hat: null, top: null, pack: null, ...LOOKS[crew.length].kit }); a.group.visible = false; G.park.add(a.group); crew.push({ a, w }); } return crew;
  };
  const spots = (n) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 1.42), hide = () => { crew?.forEach((c) => { c.a.group.visible = false; }); if (blocks) blocks.visible = false; };
  /** Everybody on stage. rank: whether there are steps to stand on. */
  const pose = (n, rank) => { cast(n); const order = rank ? [...rank.keys()].sort((a, b) => rank[a] - rank[b]) : [...Array(n).keys()], line = rank ? [order[1], order[0], order[2], order[3]].filter((v) => v !== undefined) : order, X = spots(n); blocks.visible = !!rank; line.forEach((i, k) => { const c = crew[i], h = rank ? STEP[rank[i]] : 0, b = blocks.b[i]; c.up = h; c.a.group.position.set(AT.x + X[k], AT.y + h, AT.z); c.a.group.rotation.y = 0; c.a.group.visible = true; c.a.setMood('happy'); c.a.play(rank && rank[i] === 1 ? 'cheer' : 'idle'); b.g.position.set(AT.x + X[k], AT.y, AT.z); b.g.scale.y = Math.max(0.01, h); b.t.position.set(AT.x + X[k], AT.y + h, AT.z); b.g.visible = b.t.visible = !!rank && h > 0; }); crew.slice(n).forEach((c) => { c.a.group.visible = false; }); blocks.b.forEach((b, i) => { if (i >= n) b.g.visible = b.t.visible = false; }); };
  G.tickers.push((dt) => { if (S.on && crew) for (const c of crew) if (c.a.group.visible) c.a.update(dt); });
  /** On a wide screen the words are on the right, so the camera looks past everybody's shoulder. */
  const side = (d) => (wide() ? d * 0.27 * Math.min(2.2, innerWidth / innerHeight) : 0);
  const look = (n, near = 1, up = 0) => { const w = wide(), d = (w ? 4 + n * 0.8 : 6 + n * 2) * near, x = side(d), y = w ? 0 : d * 0.32; ui.bars(false); G.camera.to((t) => [AT.x + x + Math.sin(t * 0.3) * 0.5, AT.y + 1.7 + up - y * 0.3, AT.z + d], [AT.x + x, AT.y + (w ? 0.9 : 1.1) + up - y, AT.z], 0); };
  const close = (n) => { const w = wide(), d = w ? 5.2 + n * 0.7 : 5.6 + n * 1.6; G.camera.to((t) => [AT.x + Math.sin(t * 0.4) * 1.2, AT.y + 1.6, AT.z + d], [AT.x, AT.y + (w ? 1.6 : 1.5), AT.z], 0.8); };
  /** Back to the stage, behind a curtain. */
  const stage = async (n, rank) => { G.setMode('cutscene'); await G.fade(1, 0.2); if (G.region.id !== 'park') G.enter('park'); G.musicOverride = null; G._mv = -1; G.music(); P.place({ x: AT.x, y: AT.y, z: AT.z - 3.4, r: 0 }); P.hidden = true; P.ctrl = false; ui.$('#area')?.replaceChildren(); pose(n, rank); look(n); await G.fade(0, 0.25); };

  /* ---- the screens ---- */
  const chip = (p, extra = '') => `<i class="pch" style="background:${LOOKS[p.look].c}"></i><b data-w="${p.i}"></b>${extra}`, names = (m, L) => m?.querySelectorAll('[data-w]').forEach((e) => { e.textContent = L[+e.dataset.w].name; });
  const show = (html, btns, L) => { const p = ui.modal(html, btns); if (L) names(ui.mod, L); return p; };
  const setup = async () => {
    const s = (st().party ||= {}), names0 = Array.isArray(s.n) ? s.n.map((q) => clean(q)) : [], v = { n: [2, 3, 4].includes(s.k) ? s.k : 2, r: ROUNDS.includes(s.r) ? s.r : 3, m: MIX[s.m] ? s.m : 0, names: [0, 1, 2, 3].map((i) => names0[i] || '') };
    const ask = ui.modal('<h2>Pass it on</h2><p class="pint">One phone, two to four players, and a podium at the end. It leaves your adventure exactly as it was.</p><div class="pset"></div>', [{ t: 'Start', v: 1, gold: 1, auto: 1 }, { t: 'Not now', v: 0 }]), m = ui.mod;
    if (m) { const box = m.querySelector('.pset'), seg = (name, L, on, fn) => { const r = ui.node(`<div class="row"><span>${name}</span><span class="seg">${L.map((t, i) => `<button data-v="${i}" class="${i === on ? 'on' : ''}">${t}</button>`).join('')}</span></div>`); r.querySelectorAll('button').forEach((b) => (b.onclick = () => { A.sfx('ui'); r.querySelectorAll('button').forEach((q) => q.classList.toggle('on', q === b)); fn(+b.dataset.v); })); return r; }, who = ui.node('<div class="pwho"></div>'), fill = () => { who.replaceChildren(...v.names.slice(0, v.n).map((q, i) => { const e = ui.node(`<label><i class="pch" style="background:${LOOKS[i].c}"></i><input type="text" maxlength="12" autocomplete="off" spellcheck="false"></label>`), t = e.querySelector('input'); t.placeholder = `Player ${i + 1}`; t.setAttribute('aria-label', `Name of player ${i + 1}`); t.value = q; t.onkeydown = (k) => k.stopPropagation(); t.oninput = () => { v.names[i] = clean(t.value); }; return e; })); }; fill();
      box.append(seg('Players', [2, 3, 4], v.n - 2, (k) => { v.n = k + 2; fill(); }), who, seg('Rounds', ROUNDS, ROUNDS.indexOf(v.r), (k) => { v.r = ROUNDS[k]; }), seg('Playing', MIX.map((q) => q[0]), v.m, (k) => { v.m = k; })); }
    if (!(await ask)) return null; st().party = { n: v.names, k: v.n, r: v.r, m: v.m }; return { list: S.plan(MIX[v.m][1], v.r), who: v.names.slice(0, v.n).map((q, i) => ({ i, look: i, name: q || `Player ${i + 1}`, pts: 0 })) };
  };
  /** Same frame for every game, but the result comes back to us instead of going into a save. */
  const go = async (g, t, p, best) => {
    crew[p.i].a.group.visible = false; G.wardrobe.wear({ hat: null, top: null, pack: null, ...LOOKS[p.look].kit }); if (g.race) { P.hidden = false; hide(); ui.show(true); const r = await G.race.start(g.race, best?.run || null, p); ui.show(false); P.ctrl = true; if (!r) return null; if (r.sent) { const d = G.race.pals.decode(r.sent); if (d) t.run = { ...G.race.pals.ready(d), wear: { hat: null, top: null, pack: null, ...LOOKS[p.look].kit }, shown: p.name }; } return Math.floor(r.t * 100); }
    await G.fade(1, 0.2); hide(); if (G.region.id !== g.at) G.enter(g.at); P.hidden = false; g.prep?.(t); const m = g.mini(); if (g.song) { G.musicOverride = g.song; G.audio.music('stage', null, 0.5); } G._mv = -1; G.music(); G.camera.shot = null; m.live = false; m.open(); await m.setup?.(); m.reset?.(); m.live = true; await G.fade(0, 0.25); const r = await m.attempt(); if (!r.quit) { A.sfx('quest'); await G.clock.wait(0.5); } G.setMode('cutscene'); await G.fade(1, 0.2); m.teardown?.(); m.close(); G.setMode('cutscene'); G.musicOverride = null; P.quat = null; ui.caption(''); return r.quit ? null : g.score(r);
  };
  const table = (L, by, extra) => `<div class="ptab">${[...L].sort(by).map((p) => `<div>${chip(p)}${extra(p)}</div>`).join('')}</div>`, pts = (n) => (n === 1 ? '1 point' : `${n} points`);
  const round = async (g, k, of, L, first) => {
    const t = { got: L.map(() => null) }; g.once?.(t); await stage(L.length); A.sfx('bell'); if (!(await show(`<div class="sec">Round ${k + 1} of ${of}</div><h2>${g.name}</h2>${t.sub ? `<p class="psub"></p>` : ''}<p>${g.how}</p>${k ? table(L, (a, b) => b.pts - a.pts, (p) => `<span>${pts(p.pts)}</span>`) : ''}`, [{ t: 'Let’s go', v: 1, gold: 1, auto: 1 }, { t: 'Stop the party', v: 0 }], L))) return false;
    let best = null; for (let j = 0; j < L.length; j++) {
      const p = L[(first + j) % L.length], c = crew[p.i]; if (j) await stage(L.length); c.a.play('wave'); { const w = wide(), X = c.a.group.position.x + side(3.9); G.camera.to([X, AT.y + (w ? 1.3 : 1.0), AT.z + (w ? 3.9 : 5)], [X, AT.y + (w ? 0.9 : -0.55), AT.z], 0.6); }
      const v = await show(`<div class="phand" style="--c:${LOOKS[p.look].c}"><small>Pass it to</small><h2 data-w="${p.i}"></h2></div><p>${g.how}</p>${best ? `<p class="pbest">Best so far: <b data-w="${best.p.i}"></b> <span>${g.fmt(best.v)}</span></p>` : ''}`, [{ t: 'I’m ready', v: 1, gold: 1, auto: 1 }, { t: 'Skip my turn', v: 0 }, { t: 'Stop the party', v: -1 }], L); if (v < 0) return false; const s = v ? await go(g, t, p, best) : null; t.got[p.i] = s; if (s !== null && (!best || (g.low ? s < best.v : s > best.v))) best = { p, v: s, run: t.run }; t.run = null;
    }
    const won = share(t.got, g.low); L.forEach((p, i) => { p.pts += won[i]; }); await stage(L.length); L.forEach((p, i) => { const top = won[i] === Math.max(...won) && won[i]; crew[i].a.play(top ? 'cheer' : 'idle'); }); A.sfx('cheer'); S.last = { got: t.got, won };
    return !!(await show(`<h2>${g.name}</h2>${table(L, (a, b) => won[b.i] - won[a.i], (p) => `<span>${t.got[p.i] === null ? '–' : g.fmt(t.got[p.i])}</span><em>+${won[p.i]}</em>`)}`, [{ t: k + 1 < of ? 'Next round' : 'To the podium', v: 1, gold: 1, auto: 1 }], L));
  };
  const podium = async (L) => {
    const rank = places(L.map((p) => p.pts)), top = L.filter((p, i) => rank[i] === 1); await stage(L.length, rank); close(L.length); A.sfx('ticket'); await G.clock.wait(0.5); A.sfx('cheer'); for (let k = 0; k < 6; k++) { G.fx.burst({ x: AT.x + (k % 2 ? 1 : -1) * (1 + k * 0.5), y: AT.y + 3 + (k % 3) * 0.6, z: AT.z - 0.8 }, { n: 44, color: [[0xff6fb0, 0xffe08a], [0x6fd8ff, 0xffffff], [0xb08aff, 0xffb0e0]][k % 3], kind: 1, speed: 6, size: 0.36, life: 1.5 }); A.sfx('pop'); await G.clock.wait(0.35); }
    { const e = ui.node('<div class="pwin"><small></small><b></b></div>'); e.firstChild.textContent = top.length === 1 ? 'We have a winner!' : 'It’s a draw!'; e.lastChild.textContent = top.map((p) => p.name).join(' & '); ui.el.append(e); await G.clock.wait(3.2); e.remove(); }
    look(L.length, 1, 0.3); return show(`<h2>${top.length === 1 ? 'We have a winner!' : 'It’s a draw!'}</h2>${table(L, (a, b) => b.pts - a.pts, (p) => `<span>${NTH[rank[p.i]]}</span><em>${pts(p.pts)}</em>`)}`, [{ t: 'Play again', v: 1, gold: 1 }, { t: 'Done', v: 0, auto: 1 }], L);
  };

  /** Do something that leaves the adventure exactly as it was: nothing counts, nothing is saved, and Petey ends up where he started. */
  S.apart = async (title, run) => {
    const firm = P.body.grounded && !P.body.ground?.moving && !P.body.ground?.unsafe, home = { id: G.region.id, ...(firm ? { x: P.pos.x, y: P.pos.y, z: P.pos.z, r: P.yaw } : P.safe) }, /* never back to thin air */ quietly = G.noSave, lock = P.lockEmote, wear = { hat: st().hat, top: st().top, pack: st().pack }; G.events?.end?.(); G.setMode('cutscene');
    if (!title) G.save(); const kept = JSON.stringify(st()); S.on = true; G.noSave = true; const real = G.started; G.started = true; P.lockEmote = false; P.setEmote(null); document.body.classList.add('together'); let bad = null;
    try { await G.fade(1, 0.3); G.camera.shot = null; ui.show(false); await run(); }
    catch (e) { bad = e; } /* whatever went wrong, the lights come back on */
    finally { G.setMode('cutscene'); await G.fade(1, 0.3); hide(); back(st(), JSON.parse(kept)); G.items.sync(); G.story.apply(); G.refresh(); S.on = false; G.started = real; G.noSave = quietly; document.body.classList.remove('together'); G.musicOverride = null; G._mv = -1; G.wardrobe.wear(wear); P.hidden = false; P.ctrl = true; P.lockEmote = lock; G.camera.shot = null; ui.show(!title); }
    if (title) await G.toTitle(); else { G.enter(home.id, home); G.music(); G.camera.release(0); await G.fade(0, 0.3); G.setMode('play'); } if (bad) throw bad;
  };
  /** The whole evening. */
  S.open = async () => {
    if (S.on || (G.mode !== 'play' && G.mode !== 'title')) return; const title = G.mode === 'title'; if (!title) G.save(); G.events?.end?.(); G.setMode('cutscene'); const set = await setup(); if (!set) { G.setMode(title ? 'title' : 'play'); return false; }
    let full = false; /* somebody has stood on the podium tonight */
    await S.apart(title, async () => { cast(set.who.length); for (;;) { let k = 0; for (; k < set.list.length; k++) if (!(await round(GAMES[set.list[k]], k, set.list.length, set.who, k % set.who.length))) break; if (k < set.list.length) break; full = true; S.rounds = k; if (!(await podium(set.who))) break; set.who.forEach((p) => { p.pts = 0; }); set.list = S.plan(MIX[st().party.m][1], set.list.length); } }); if (!title && full) { G.ach('podium'); G.save(); } return true;
  };
  S.busy = () => G.book.busy() || (G.region.id !== 'park' && !G.regions[G.region.id].back && !['isles', 'lake', 'maze', 'golf', 'yard', 'tent'].includes(G.region.id) ? 'Come back to the festival first.' : '');
  S.card = () => { const e = ui.node(`<button class="bookc partyc">${I.cup}<span><b>Pass it on</b>A party for two to four players, on one phone.</span></button>`); e.onclick = () => { const b = S.busy(); if (b) { A.sfx('no'); e.querySelector('span').lastChild.textContent = b; return; } A.sfx('ui'); ui.close(); if (G.mode === 'play') S.open(); }; return e; };
}
