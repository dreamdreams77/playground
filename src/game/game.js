import * as THREE from 'three';
import { carry } from './backwards.js';
import { Engine } from '../core/engine.js';
import { Physics } from '../core/physics.js';
import { Input } from '../core/input.js';
import { Audio } from '../core/audio.js';
import { Save } from '../core/save.js';
import { Bus, Clock, clamp, damp, rng, detail } from '../core/util.js';
import { U } from '../art/materials.js';
import { Particles } from '../art/fx.js';
import { Actor } from '../art/characters.js';
import { Crowd } from '../art/crowd.js';
import { UI } from '../ui/ui.js';
import { Items } from './items.js';
import { Enemies } from './enemies.js';
import { Player } from './player.js';
import { CameraRig } from './camera.js';
import { Quests } from './quests.js';
import { ReflectionPass } from '../world/mirrors.js';
import { LEVELS, ACH } from './data.js';
import { Ahead } from '../art/later.js';

export const STEP = 1 / 60;
/** Music zones in the park: song, then x0, z0, x1, z1. Everywhere else hears the calliope. */
const ZONES = [['midway', -90, 30, -18, 50], ['arcade', 50, 26, 84, 54], ['food', 24, -18, 72, 18], ['wheel', -84, -13, -34, 24], ['manor', -41, -23, -17, -3], ['garden', -100, -114, -56, -17], ['backstage', -34, -166, 34, -87]];
const fresh = () => ({ v: 1, seed: (Math.random() * 1e9) | 0, got: {}, coins: 0, xp: 0, flags: {}, up: {}, hat: null, top: null, pack: null, photos: {}, ach: {}, quests: {}, wins: {}, recs: {}, best: {}, stats: { time: 0, falls: 0, jumps: 0, coins: 0, wrong: 0 }, track: null, greeted: [], bands: {}, album: [] });
const AT = new THREE.Vector3();
const isPhone = () => matchMedia?.('(pointer: coarse)').matches;

/** The game object every system shares. Owns state, modes, the fixed-step loop and travel between worlds. */
export class Game {
  constructor(canvas) {
    this.engine = new Engine(canvas); this.phys = new Physics(); this.input = new Input(canvas); this.audio = new Audio(); this.bus = new Bus(); this.clock = new Clock(); this.fx = new Particles(this.engine.scene);
    this.mode = 'title'; this.settings = { music: 0.7, sfx: 0.9, sens: 1, invertY: false, quality: 'auto', season: 'auto', gentle: false, big: false, buzz: false, rumble: true, mono: false, ...(Save.loadSettings() || {}) }; this.saved = Save.load(); this.state = { ...fresh(), ...(this.saved?.state || {}) }; this.mirror = !!this.state.mirror; this.engine.mirror = this.mirror; this.input.flip = this.mirror ? -1 : 1;
    this.boosts = { speed: 1, double: false, magnet: 0 }; this.regions = {}; this.things = []; this.targets = {}; this.t = 0; this.acc = 0; this.started = false; this.auto = false; this.log = []; this.mini = null; this.speed = 1; this.tickers = []; this.ahead = new Ahead();
    const force = new URLSearchParams(location.search).get('quality'); if (['low', 'medium', 'high'].includes(force)) this.settings.quality = force;
    this.quality(); detail.low = this.engine.qName === 'low'; this.ui = new UI(this); this.input.onPad = (i) => this.ui.pad(i); this.quests = new Quests(this); this.items = new Items(this); this.enemies = new Enemies(this); this.reflection = new ReflectionPass(this.engine);
    this.input.onLockLost = () => { if (this.mode === 'play' && this.started) { if (this.race?.on) this.race.menu(); else this.ui.open('settings'); } };
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.save(); this.audio.ctx?.suspend?.(); } else this.audio.ctx?.resume?.(); });
  }
  quality() { const s = this.settings.quality; let q = s; if (s === 'auto') q = isPhone() || (navigator.hardwareConcurrency || 8) <= 4 ? 'low' : 'medium'; if (s === 'auto' && isPhone() && (navigator.deviceMemory || 4) >= 6) q = 'medium'; if (this.engine.qName !== q) this.engine.setQuality(q); this.engine.autoRes = s === 'auto' || s === 'medium'; }
  applySettings() { const s = this.settings; this.audio.vol.music = s.music; this.audio.vol.sfx = s.sfx; this.audio.setVol(); this.audio.mono = !!s.mono; this.input.shaky = s.rumble !== false; this.input.sens = s.sens; this.input.invertY = s.invertY; document.body.classList.toggle('bigt', !!s.big); if (s.buzz && !this.buzzed && this.ui) this.buzz(40); this.buzzed = s.buzz; this.quality(); Save.storeSettings(s); }
  makePlayer() { this.camera = new CameraRig(this); this.player = new Player(this); this.refresh(); }

  /* ---------- progression ---------- */
  level() { let n = 0; LEVELS.forEach((l, i) => { if (this.state.xp >= l.xp) n = i; }); return n; }
  addXp(n) { const a = this.level(); this.state.xp += n; const b = this.level(); if (b > a) { this.refresh(); this.player.hp = this.player.maxHp; this.audio.sfx('level'); this.ui.banner('Presence grows', LEVELS[b].name, LEVELS[b].perk || ''); if (b === LEVELS.length - 1) this.ach('solid'); this.fx.burst({ x: this.player.pos.x, y: this.player.pos.y + 0.8, z: this.player.pos.z }, { n: 50, color: [0xffd860, 0xff8ad0, 0x8ad8ff], kind: 1, size: 0.34, speed: 5, life: 1.2 }); } this.ui.hud(); }
  /** Vibration, for phones that can and people who want it. */
  buzz(ms) { if (!this.settings.buzz) return; try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } }
  addCoins(n) { this.state.coins += n; if (n > 0) this.state.stats.coins += n; this.ui.hud(); }
  ach(id) { if (this.state.ach[id]) return; this.state.ach[id] = 1; this.audio.sfx('ach'); this.ui.toast('Award: ' + ACH[id][0], ACH[id][1], 'cup'); this.save(); }
  buy(it) {
    const s = this.state; if ((it.gift || it.prize) && !s.up[it.id]) return false; if (s.up[it.id]) { if (it.slot) { s[it.slot] = s[it.slot] === it.id ? null : it.id; this.audio.sfx('ui'); this.refresh(); this.save(); return true; } return false; }
    if (s.coins < it.cost) { this.audio.sfx('no'); this.ui.toast('Not enough coins', `${it.name} costs ${it.cost}. Coins respawn in nobody’s pockets, so go and find some.`, 'coin'); return false; } s.up[it.id] = 1; if (it.slot) s[it.slot] = it.id; this.addCoins(-it.cost); this.audio.sfx('gate'); this.refresh(); if (it.id.startsWith('heart')) this.player.hp = this.player.maxHp; this.ach('shop'); this.ui.hud(); this.save(); return true;
  }
  /** Recompute everything derived from upgrades. */
  refresh() { const s = this.state, l = this.level(), p = this.player; this.boosts.speed = (s.up.turbo ? 1.16 : 1) * (l >= 2 ? 1.06 : 1); this.boosts.double = !!s.up.spring; this.boosts.magnet = (s.up.magnet ? 2.2 : 0) + (l >= 3 ? 0.8 : 0); if (p) { p.maxHp = 3 + (l >= 1) + (l >= 4) + (s.flags.drank ? 1 : 0) + (s.up.heart1 ? 1 : 0) + (s.up.heart2 ? 1 : 0); p.hp = Math.min(p.hp, p.maxHp); this.wardrobe?.wear(s); } }
  /** The true mirror is chosen by the save's seed; the three whispers describe it exactly. */
  truth() { const r = rng(this.state.seed); r(); return { star: r() < 0.5, shows: r() < 0.5, sings: r() < 0.5 }; }
  clues() { const t = this.truth(); return [`“The true mirror wears a ${t.star ? 'STAR' : 'MOON'} for a crown.”`, t.shows ? '“The true mirror SHOWS you your reflection.”' : '“The true mirror does NOT show your reflection. You are not really here.”', t.sings ? '“The true mirror SINGS. Stand close and listen.”' : '“The true mirror is SILENT. The singing ones are lying.”']; }

  /* ---------- modes ---------- */
  setMode(m) { const was = this.mode; this.mode = m; this.input.mode = m; this.input.flush(); document.body.dataset.mode = m; this.ui.$('#hud').classList.toggle('play', m === 'play'); this.ui.$('#hud').classList.toggle('dim', m === 'cutscene' || m === 'minigame' || m === 'title'); if (m !== 'play') { document.exitPointerLock?.(); this.input.stick.x = this.input.stick.y = 0; this.ui.prompt(null); this.ui.marker(null); } this.ui.bars(m === 'cutscene'); return was; }
  /** Run a scripted conversation; control always comes back afterwards. */
  async talk(fn, face) { if (this.mode !== 'play') return; this.setMode('dialogue'); this.player.faceTo = face || null; try { await fn(); } finally { this.player.faceTo = null; if (this.mode === 'dialogue') this.setMode('play'); this.player.setEmote(null); } }
  async scene(fn) { this.setMode('cutscene'); const p = this.player; p.ctrl = false; try { return await fn(); } finally { p.ctrl = true; p.faceTo = null; p.lockEmote = false; p.setEmote(null); this.camera.roll = 0; this.camera.release(0.8); if (this.mode === 'cutscene') this.setMode('play'); } }
  async fade(to, dur = 0.45, col = 0x0b0620) { const f = this.engine.fx, a = f.fade; f.fadeCol.set(col); await this.clock.tween(dur, (k) => { f.fade = a + (to - a) * k; }); }

  /* ---------- travel ---------- */
  enter(id, at) { const R = this.regions[id]; if (this.region !== R) { this.region?.exit(); this.region = R; R.enter(); } const p = at || R.spawn; this.player.form = R.form || null; this.player.place(p); this.player.invertX = this.player.invertY = 1; this.player.invertX = R.backwards ? -1 : 1; this.player.invertY = R.backwards ? -1 : 1; this.engine.focus(p); this.music(); R.onEnter?.(); this.ui.hud(); }
  async go(id, at, { portal = true, name, sub, mid } = {}) {
    if (this.traveling) return; this.traveling = true; const f = this.engine.fx; this.setMode('cutscene'); this.audio.sfx(portal ? 'portal' : 'whoosh'); if (portal) this.fx.burst({ x: this.player.pos.x, y: this.player.pos.y + 0.8, z: this.player.pos.z }, { n: 40, color: [0x8ad8ff, 0xb07aff], speed: 5, size: 0.25, kind: 1 });
    f.fadeCol.set(0x1a0a3c); await this.clock.tween(portal ? 0.75 : 0.35, (k) => { if (portal) { f.warp = k * 1.6; f.chroma = k * 2; } f.fade = k; }); mid?.(); this.enter(id, at); await this.clock.wait(0.15); await this.clock.tween(portal ? 0.7 : 0.35, (k) => { if (portal) { f.warp = (1 - k) * 1.2; f.chroma = (1 - k) * 2; } f.fade = 1 - k; }); f.warp = f.chroma = f.fade = 0;
    this.traveling = false; this.setMode('play'); if (name) this.ui.area(name, sub || ''); this.save();
  }
  music() { const id = this.region.id, m = this.musicOverride || (id !== 'quiet' && id !== 'glass' && id !== 'clock' && id !== 'parade' && id !== 'dawn' && !this.glub?.on && this.juke) || (id === 'park' ? (this.zone = this.where()) || (this.realNow ? 'golden' : 'festival') : id === 'isles' ? 'isles' : id === 'parade' || id === 'dawn' ? null : id === 'quiet' ? (this.hush.on ? 'boss' : null) : id === 'glass' ? (this.yetep.on ? 'glass' : null) : id === 'lake' ? (this.glub?.on ? 'glub' : 'lake') : this.region.song ? this.region.song : id === 'smallC' ? 'chip' : this.region.form ? 'small' : 'maze'); this.audio.music('main', m, 1.4, 0.8); if (id !== 'park') this.audio.music('stage', null, 0.6); }
  /** Which corner of the park Petey is in. Leaving takes a few steps more than arriving, so the tune does not flicker. */
  where() { const p = this.player.pos, own = this.band?.song('organ'); if (own && Math.hypot(p.x, p.z - 35) < (this.zone === own ? 23 : 17)) return own; let best = null, bd = 1e9; for (const [z, x0, z0, x1, z1] of ZONES) { const d = Math.max(x0 - p.x, p.x - x1, z0 - p.z, p.z - z1), k = d - (z === this.zone ? 5 : 0); if (k < 0 && d < bd) { bd = d; best = z; } } return best; }
  areaMusic(dt) { if (this.region.id !== 'park' || this.musicOverride || this.juke || !this.started || this.mode !== 'play' || (this._wt = (this._wt || 0) - dt) > 0) return; this._wt = 0.5; const w = this.where(); if (w !== this.zone) { this.zone = w; const m = this.audio.want.main; this.audio.music('main', w || (this.realNow ? 'golden' : 'festival'), 2, m?.vol ?? 0.8); } }
  async respawn() { const p = this.player, s = p.safe; this.state.stats.falls++; const m = this.mode; this.setMode('cutscene'); this.ui.bars(false); await this.fade(1, 0.3); this.region.onRespawn?.(); p.place({ ...s }); p.inv = 1.5; p.actor.setMood('smile'); await this.clock.wait(0.1); await this.fade(0, 0.3); this.setMode(m === 'cutscene' ? 'play' : m); }
  async faint() { if (this.fainting) return; if (this.region.onFaint) return this.region.onFaint(); this.fainting = true; const p = this.player; this.setMode('cutscene'); p.emote = 'sad'; p.lockEmote = true; p.actor.setMood('sad'); await this.clock.wait(0.9); await this.fade(1, 0.6); p.hp = p.maxHp; p.lockEmote = false; p.setEmote(null); this.region.onRespawn?.(); p.place({ ...(p.safe || this.region.spawn) }); p.inv = 3; this.ui.hud(); await this.clock.wait(0.2); await this.fade(0, 0.5); this.setMode('play'); this.fainting = false; this.ui.toast('Deep breath', 'Nothing is lost. Petey dusts himself off.', 'heart'); }
  /** Boss rooms only make sense during the fight, so being stuck in one leads back to its door. */
  unstick() { if (this.region.stuck) return this.region.stuck(); const o = { quiet: ['park', { x: 3, y: 0, z: -114, r: 0 }], glass: ['maze', { x: 1200, y: 0, z: -46, r: Math.PI }], clock: ['works', { x: 6300, y: 0.35, z: -13.1, r: 0 }] }[this.region.id]; if (o) this.go(...o, { portal: false }); else this.go(this.region.id, null, { portal: false }); }

  /* ---------- saving ---------- */
  save() { if (!this.started || this.noSave || this.stale) return false; const p = this.race?.on ? this.race.spot() : this.player.safe, id = this.region.id, R = this.regions; let pos = { region: id, ...p }; if (id === 'quiet') pos = { region: 'park', x: 3, y: 0, z: -114, r: 0 }; if (id === 'glass') pos = { region: 'maze', x: 1200, y: 0, z: -46, r: Math.PI }; if (R[id].back) pos = { region: 'park', ...R[id].back }; if (R[id].form && !R[id].back) pos = { region: 'park', ...this.small.front(id), r: 0 }; if (id.startsWith('room')) pos = { region: 'maze', ...R.maze.spawn }; const ok = Save.store({ state: this.state, pos }); if (!ok && !this.full && Save.lasting()) { this.full = true; this.ui.toast('No room left', 'This browser has run out of space, so the game can’t be saved any more. Make a save code in the Menu.', 'book', 12000); } return ok; }
  /** Another window is playing the same adventure. The last one to be played keeps it; this one stops writing over it. */
  watch() {
    Save.watch(() => { this.stale = true; }); document.addEventListener('visibilitychange', () => { if (!document.hidden && this.stale && this.mode === 'title' && !this.links.on && !this.together.on) this.move.reload(); });
    this.tickers.push(() => { if (!this.stale || this.staleTold || this.mode !== 'play' || this.together.on || this.ui.mod) return; this.staleTold = true; this.ui.modal('<h2>Open somewhere else</h2><p>This adventure is being played in another window now, so nothing is saved in this one any more.</p>', [{ t: 'Carry on here', v: 1, gold: 1 }, { t: 'Just look around', v: 0, auto: 1 }]).then((v) => { if (v) this.move.reload(); }); });
  }
  wipe() { for (const b of [this.hush, this.yetep, this.glub, this.works]) if (b) b.met = 0; Save.clear(); this.state = this.mirror ? carry(this.state, { ...fresh(), mirror: 1 }) : fresh(); if (this.mirror) this.state.flags = {}; this.items.reset(); this.band?.refresh(); this.player.hp = 3; this.refresh(); this.player.hp = this.player.maxHp; }

  /* ---------- loop ---------- */
  /** One fixed simulation step. Everything gameplay-related runs in here, so tests can fast-forward it. */
  step(dt = STEP) {
    this.t += dt; U.uTime.value = this.t; const live = this.mode !== 'menu'; this.input.poll(dt);
    if (this.mode === 'dialogue' || this.ui.adv) this.dialogueKeys(); if (this.mode === 'menu') { this.menuKeys(); return; } if (this.ui.mod) { this.input.edge = {}; if (this.mode === 'minigame') return; }
    this.phys.begin(); this.clock.update(dt); this.region.update(dt, this.t); if (this.mini && this.mini.live !== false) this.mini.update(dt); /* not before its first reset */ this.player.update(dt); this.items.update(dt, this.t); this.enemies.update(dt); for (const f of this.tickers) f(dt, this.t); this.fx.update(dt); this.ui.tickBarks(dt);
    if (this.mode === 'play') { this.interact(); { const p = this.player, g = p.body.grounded, o = this.region.btn?.(); if (o) this.ui.moveBtn(o[0], o[1]); else this.ui.moveBtn(g ? 'ROLL' : 'DIVE', g ? p.rollCd > 0 : p.canDive === false || !!p.slam); } this.hotkeys(); this.state.stats.time += dt; if ((this._sv = (this._sv || 0) + dt) > 20) { this._sv = 0; this.save(); } } else if (this.mode !== 'minigame') this.input.edge = {}; if (live) this.input.raw.length = 0; if (this.mode === 'play' || this.mode === 'cutscene') this.input.taps.length = 0;
  }
  dialogueKeys() { const i = this.input; if (i.hit('use') || i.hit('jump')) this.ui.adv?.(); for (const c of i.raw) if (/^Digit[1-9]$/.test(c)) this.ui.adv?.(+c[5] - 1); }
  menuKeys() { const i = this.input; if (!this.ui.mod && (i.hit('pause') || i.hit('journal') || i.hit('map') || i.hit('bag'))) this.ui.close(); i.edge = {}; i.raw.length = 0; }
  hotkeys() { const i = this.input; if (this.race?.on) { if (i.hit('pause')) this.race.menu(); return; } if (i.hit('journal')) this.ui.open('quests'); else if (i.hit('map')) this.ui.open('map'); else if (i.hit('bag')) this.ui.open('bag'); else if (i.hit('photo')) this.photo.open(); else if (i.hit('pause')) this.ui.open('settings'); }
  /** Finds the closest thing Petey can use, shows its prompt and runs it on request. */
  interact() {
    if (this.race?.building) { this.near = null; this.ui.prompt(null, 'HOOP'); return; }
    const p = this.player.pos; let best = null, bd = 1e9, label; for (const o of this.race?.on ? [] : this.things) { if (o.R !== this.region || (o.w && (o.w === 'real') !== !!this.realNow)) continue; const q = o.pos ? o.pos() : o; if (!q) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > (o.r || 2.2) || Math.abs((q.y || 0) - p.y) > (o.h || 1.8)) continue; const s = d - (o.pri || 0); if (s >= bd) continue; const l = typeof o.label === 'function' ? o.label() : o.label; if (!l) continue; best = o; bd = s; label = l; }
    this.near = best; const slam = !best && this.player.canSlam(); this.ui.prompt(best ? label : null, slam); if (slam && this.input.hit('use')) this.player.startSlam(); if (this.input.hit('use') && best) { this.audio.sfx('ui'); Promise.resolve(best.act(best)).catch((e) => { console.error(e); if (this.mode !== 'play') this.setMode('play'); }); }
  }
  slamHint() { return this.input.touch ? 'Jump, then tap SLAM in the air to come down hard.' : 'Jump, then press E in the air to come down hard.'; }
  /** Called once per displayed frame. */
  /** Every drawn frame advances the world by its own share of time, so motion is even at 60, 90 or 120 Hz and when frames run long. */
  frame(ms) {
    const raw = clamp((ms - (this.last ?? ms)) / 1000, 0, 0.1), dt = this.even(raw); this.last = ms; if (!this.paused && dt > 0) { const all = dt * this.speed, n = Math.ceil(all / (STEP * 1.05)); for (let i = 0; i < n; i++) this.step(all / n); } this.camera.update(this.paused ? 0 : dt * this.speed); this.around.update(raw); this.view(raw); this.getAhead();
  }
  /** People and things further off in this place are made a little at a time while there is nothing better to do, so that nobody stutters into view. */
  getAhead() {
    const R = this.region; if (!R || this.mini && this.mode !== 'title') return; if (this.ahead.work(R.group, this.mode === 'title' ? 6 : 2)) return; if (this.mode !== 'play' || this.t - (this.tookAt || 0) < 1.5) return; this.tookAt = this.t;
    const q = this.ui.later.find(([, o]) => { if (!o) return false; for (let p = o; p; p = p.parent) if (p === R.group) return o.getWorldPosition(AT).distanceToSquared(this.player.pos) < 200; return false; }); if (q) void this.ui.port[q[0]];
  }
  /** Browser timestamps wobble by a millisecond or three although the screen itself is regular: use the typical gap and pay back the difference slowly. */
  even(raw) {
    const a = (this.gap ||= raw || STEP); if (raw > a * 1.5 || raw < a * 0.5) { this.debt = 0; if ((this.odd = (this.odd || 0) + 1) > 3) { this.gap = raw || STEP; this.odd = 0; } return raw; } this.odd = 0; this.gap += (raw - a) * 0.06; this.debt = (this.debt || 0) + raw - this.gap; const back = clamp(this.debt * 0.08, -a * 0.06, a * 0.06); this.debt -= back; return this.gap + back;
  }
  view(dt) {
    if (this.race?.on) this.ui.marker(this.mode === 'play' ? this.race.target() : null); else if (this.mode === 'play' && this.quests) { const c = this.daily?.target(), t = this.quests.tracked(), g = c !== undefined ? c : t && this.quests.target(t); this.ui.marker(g && (!g.region || g.region === this.region.id) ? g : this.exitTarget(g)); } this.areaMusic(dt); this.stageMix(dt); this.engine.focus(this.mode === 'cutscene' && this.focusAt ? this.focusAt : this.player.pos); this.fx.mat.uniforms.h.value = this.engine.canvas.height; Actor.cull(this.engine.cam.position); Crowd.cull(this.engine.cam); this.region.pre?.(); this.engine.render(); this.engine.adapt(dt);
  }
  /** Quest is in another world: point at the way there. */
  exitTarget(g) { return g ? this.wayTo?.(g.region || 'park') || null : null; }
  /** Walking towards the arena brings the band up and the carousel tune down. */
  stageMix(dt) { if (this.region.id !== 'park' || this.musicOverride || this.juke || !this.started) return; const p = this.player.pos, d = Math.hypot(p.x, (p.z + 62) * 0.8), k = clamp(1.25 - d / 58); if (k > 0.3 && this.audio.ready && !this._song) { this._song = true; setTimeout(() => this.audio.render('concert'), 4000); /* so the show can start at once */ } this._mx = damp(this._mx || 0, k, 2, dt); const v = Math.round(this._mx * 20) / 20; if (v === this._mv) return; this._mv = v; if (v > 0.02) this.audio.music('stage', this.band?.song('band') || 'stage', 1, v * 0.9); else this.audio.level('stage', 0); this.audio.level('main', 0.8 * (1 - v * 0.95)); }
}
