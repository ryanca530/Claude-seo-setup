// The simulation core: time, needs, movement and plans. Other systems are mixed in from their own files.
import { RNG, clamp } from './rng.js';
import { World, W, H, T } from './world.js';
import * as D from './data.js';
import { createSurvivors, age, full } from './people.js';
import { Tasks, ACT } from './tasks.js';
import { Social } from './social.js';
import { Society } from './society.js';
import { Build } from './build.js';
import { Events } from './events.js';
import { Fast } from './fast.js';
import { History } from './history.js';
import { Houses } from './houses.js';
import { Arcs } from './arcs.js';
import { Outside } from './outside.js';
import { Director } from './director.js';
import { God } from './god.js';

export const SAVE_VERSION = 1;
export const SPEED = .19; // tiles per simulated minute on open ground

export class Sim {
  constructor(seed = 1, n = 80, blank = false) {
    this.seed = seed >>> 0; this.world = new World(this.seed); this.rng = new RNG(this.seed ^ 0x9E3779B9);
    this.t = 6.5 * 60; this.coarse = false; this.fx = []; this.drama = []; this.byId = new Map(); this.bById = new Map();
    this.s = { nextId: 1, nextB: 1, usedNames: {}, flags: {}, deaths: 0, births: 0, killed: {} };
    this.people = []; this.living = []; this.buildings = []; this.setts = []; this.factions = []; this.creeds = []; this.customs = []; this.families = {};
    this.history = []; this.register = []; this.animals = []; this.graves = []; this.visitor = null;
    this.weather = { k: 'clear', until: 1440, rain: 0, wind: .2, cloud: .15, drought: 0, flood: 0, temp: .6 };
    if (!blank) this.begin(n);
  }

  begin(n) {
    const { world: w } = this;
    w.reveal(w.camp.x, w.camp.y, 11); w.reveal(w.wreck.lx, w.wreck.ly, 9);
    this.newSettlement('Landfall', w.camp.x, w.camp.y, null);
    const S = this.setts[0];
    Object.assign(S.stock, { fruit: 130, fish: 60, water: 150, wood: 26, fiber: 8, tools: 16, cloth: 4, herbs: 6 });
    const pile = this.place('pile', S, { near: w.camp, done: true }); S.pile = pile.id;
    this.place('fire', S, { near: w.camp, done: true });
    for (const p of createSurvivors(this, n)) this.addPerson(p);
    for (const p of this.living) { const k = p.fam; this.family(k); }
    this.spawnAnimals();
    this.log('wreck', `The passenger ship Meridian breaks up off ${w.names.bay}. ${n} people crawl out of the surf.`, [], w.wreck.x, w.wreck.y, 5);
    for (const p of this.living) this.remember(p, 'wreck', null, -4, 'The night the Meridian went down.');
    this.daily();
  }

  // --- registry --------------------------------------------------------------
  addPerson(p) { this.people.push(p); this.living.push(p); this.byId.set(p.id, p); p.px = p.x; p.py = p.y; }
  get(id) { return this.byId.get(id); }
  b(id) { return this.bById.get(id); }
  family(name) { return this.families[name] ||= { name, color: D.FACTION_COLORS[Object.keys(this.families).length * 3 % 10], hue: (Object.keys(this.families).length * 137) % 360, rep: 0, since: Math.floor(this.t / D.DAY) }; }
  S(p) { return this.setts[p.sett]; }
  members(S) { return S._m && S._mt === this.t ? S._m : (S._mt = this.t, S._m = this.living.filter(p => p.sett === S.id && !p.dead)); }
  get day() { return Math.floor(this.t / D.DAY); }
  get tod() { return (this.t % D.DAY) / 60; }
  get season() { return Math.floor((this.day % D.YEAR) / D.SEASON); }
  get year() { return Math.floor(this.day / D.YEAR) + 1; }
  dateText(t = this.t) { const d = Math.floor(t / D.DAY); return `${D.SEASONS[Math.floor((d % D.YEAR) / D.SEASON)]}, day ${d % D.SEASON + 1}, Year ${Math.floor(d / D.YEAR) + 1}`; }

  noteDrama(x, y, w, txt, ids) { if (this.coarse) return; this.drama.push({ t: this.t, x, y, w, txt, ids }); if (this.drama.length > 60) this.drama.shift(); }
  say(p, txt, icon = null, w = 0, q = null) { if (this.coarse) return; this.fx.push({ k: 'say', id: p.id, txt, icon }); if (w) this.noteDrama(p.x, p.y, w, txt, q ? [p.id, q.id] : [p.id]); }
  puff(k, x, y, n = 1) { if (!this.coarse) this.fx.push({ k, x, y, n }); }

  // --- the clock ---------------------------------------------------------------
  step(dt = 2) {
    const t0 = this.t; this.t += dt; this.dt = dt;
    if (!this.coarse) { for (const p of this.living) { p.px = p.x; p.py = p.y; } for (const a of this.animals) { a.px = a.x; a.py = a.y; } }
    const L = this.living;
    for (let i = 0; i < L.length; i++) if (!L[i].dead) this.updatePerson(L[i], dt);
    this.stepAnimals(dt);
    const ten = Math.floor(this.t / 10) !== Math.floor(t0 / 10), hr = Math.floor(this.t / 60) !== Math.floor(t0 / 60);
    if (ten) { this.encounters(); this.runGatherings(); }
    if (hr) { this.hourly(); if (Math.floor(this.tod) === 4) this.daily(); }
    if (this._died) { this.living = this.living.filter(p => !p.dead); this._died = false; }
  }
  // Skip ahead with the same rules, but without walking every step of every path.
  // 'fast' settles whole days at a time and is meant for years and decades.
  runDays(days, coarse = true) {
    if (coarse === 'fast') return this.runFast(days);
    const was = this.coarse; this.coarse = coarse; const end = this.t + days * D.DAY, dt = coarse ? 10 : 2;
    while (this.t < end) this.step(dt);
    this.coarse = was; if (coarse) this.settle();
  }
  settle() { for (const p of this.living) { p.px = p.x; p.py = p.y; } for (const a of this.animals) { a.px = a.x; a.py = a.y; } this.fx.length = 0; this.drama.length = 0; }

  // --- one person, one tick -----------------------------------------------------
  updatePerson(p, dt) {
    if (p.babe) { // the very youngest are carried
      const m = this.get(p.babe); if (m && !m.dead && m.sett === p.sett && age(this, p) < 1.6) { p.x = m.x; p.y = m.y; p.inside = m.inside; p.act = 'carried'; return; }
      p.babe = null; p.act = 'idle'; if (!this.world.walkable(p.x, p.y)) { const q = this.world.nearestReach(p.x, p.y); p.x = q.x; p.y = q.y; }
    }
    const n = p.needs, asleep = p.act === 'sleep', d = dt / D.DAY;
    n.hunger = Math.max(0, n.hunger - (asleep ? 36 : 76) * d); n.thirst = Math.max(0, n.thirst - (asleep ? 40 : 95) * d);
    if (asleep) n.energy = Math.min(100, n.energy + 300 * d); else n.energy = Math.max(0, n.energy - 120 * d);
    n.social = Math.max(0, n.social - (14 + p.tr.social * 20) * d);
    if (p.talk) { if (this.t < p.talk.until) return; p.talk = null; }
    if (!p.plan) {
      if (this.t < p.cd) return;
      p.plan = this.decide(p); p.path = null; p.pi = 0; p.eta = 0;
      if (!p.plan) { p.act = 'idle'; p.cd = this.t + 20; return; }
      p.plan.t0 = this.t;
    }
    this.runPlan(p, dt);
  }

  runPlan(p, dt) {
    const plan = p.plan, s = plan.steps[plan.i];
    if (!s) { this.endPlan(p); return; }
    let done = false;
    if (s.k === 'go' || s.k === 'meet' || s.k === 'chase' || s.k === 'sail') {
      if (p.inside) { const b = this.b(p.inside); if (b && !this.coarse) { const q = this.door(b); p.x = p.px = q.x; p.y = p.py = q.y; } p.inside = null; }
      if (s.from && !s.st) { s.st = 1; const b = this.b(s.from); if (!b || b.ruin) return this.endPlan(p, true); p.x = b.wx; p.y = b.wy; }
      let tx = s.x, ty = s.y, near = 0;
      if (s.k === 'meet') {
        const q = this.get(s.id); if (!q || q.dead || q.sett !== p.sett && !s.far || q.plan?.away) return this.endPlan(p, true);
        if (q.inside) { const b = this.b(q.inside), e = b ? this.door(b) : q; tx = e.x; ty = e.y; } else { tx = q.x; ty = q.y; }
        near = 1.25; if (p.path && p.eta0 && Math.hypot(tx - p.eta0.x, ty - p.eta0.y) > 2.5) p.path = null;
      } else if (s.k === 'chase') {
        const a = this.animals.find(a => a.id === s.an); if (!a) return this.endPlan(p, true);
        tx = a.x; ty = a.y; near = 2.2; if (p.path && p.eta0 && Math.hypot(tx - p.eta0.x, ty - p.eta0.y) > 2.5) p.path = null;
      }
      const r = this.move(p, tx, ty, near, dt, s); if (r < 0) return this.endPlan(p, true); done = r === 1;
      if (done && s.land) { p.x = s.land.x; p.y = s.land.y; }
      if (done && s.k === 'meet') p.near = s.id;
      p.boat = s.k === 'sail' && !(done && s.land) ? 1 : 0;
    } else {
      if (!s.e) { s.e = 0; p.act = s.a; if (s.in) p.inside = s.in; if (s.fx != null) { p.face = s.fx; if (s.fx) p.dir = s.fx > 0 ? 1 : -1; } ACT[s.a]?.start?.(this, p, s); if (p.plan !== plan) return; }
      s.e += dt; ACT[s.a]?.tick?.(this, p, s, dt); if (p.plan !== plan) return;
      done = s.e >= s.d;
      if (done) { const r = ACT[s.a]?.end?.(this, p, s); if (p.plan !== plan) return; if (r === false) return this.endPlan(p, true); }
    }
    if (done) { plan.i++; p.path = null; p.pi = 0; p.eta = 0; if (plan.i >= plan.steps.length || (plan.type === 'work' && !p.boat && (p.needs.thirst < 14 || p.needs.hunger < 9) && plan.steps[plan.i].k !== 'do' && !p.carry?.b)) this.endPlan(p); }
    else if (this.t - plan.t0 > 1500) this.endPlan(p, true);
  }
  endPlan(p, failed = false) {
    if (failed) { p.stuck++; p.cd = this.t + 10; if (p.boat) { const q = this.world.nearestReach(p.x, p.y); p.x = q.x; p.y = q.y; } } else p.stuck = 0;
    const atHome = p.inside; p.plan = null; p.path = null; p.pi = 0; p.eta = 0; p.boat = 0; p.near = null; p.act = 'idle'; if (!atHome) p.inside = null;
    if (!this.world.walkable(p.x, p.y)) { const q = this.world.nearestReach(p.x, p.y); p.x = q.x; p.y = q.y; }
  }

  speedOf(p) { const a = age(this, p); return SPEED * (a < 4 ? .55 : a < 12 ? .85 : a > 70 ? .6 : a > 58 ? .8 : 1) * (p.limp ? .68 : 1) * (p.carry ? .88 : 1) * (p.hp < 35 ? .7 : 1); }
  // returns 1 on arrival, 0 while on the way, -1 when there is no way
  move(p, tx, ty, near, dt, s) {
    const w = this.world, water = s.k === 'sail'; p.act = 'walk';
    const d = Math.hypot(tx - p.x, ty - p.y); if (d <= Math.max(near, .06)) return 1;
    let budget = this.speedOf(p) * (water ? 1.25 : 1) * dt;
    if (this.coarse) {
      if (!p.eta) { p.eta = Math.max(1, d * 1.3 / this.speedOf(p)); if (!water && (p.job === 'explorer' || this.rng.next() < .05)) { const path = w.path(p.x, p.y, tx, ty); if (!path) return -1; const ex = p.job === 'explorer'; for (let i = 0; i < path.length; i++) { const o = path[i]; w.tread(o, ex ? 1 : 20); if (i % 3 === 0) { w.reveal(o % W, o / W | 0, ex ? 4.2 : 2.5); if (ex) this.lookAround(p, o % W, o / W | 0); } } } }
      p.eta -= dt; if (p.eta > 0) return 0; p.x = tx; p.y = ty; return 1;
    }
    if (!p.path) { p.path = w.path(p.x, p.y, tx, ty, water); p.pi = 1; p.eta0 = { x: tx, y: ty }; if (!p.path) return -1; }
    while (budget > 0) {
      const last = p.pi >= p.path.length - 1, o = p.path[Math.min(p.pi, p.path.length - 1)];
      const ex = last ? p.eta0.x : o % W + .5 + p.off, ey = last ? p.eta0.y : (o / W | 0) + .5 + p.off * .8;
      const dx = ex - p.x, dy = ey - p.y, L = Math.hypot(dx, dy), c = water ? 1 : w.cost[(p.y | 0) * W + (p.x | 0)] || 1, sp = clamp(1 / c, .45, 1.45), go = budget * sp;
      if (Math.abs(dx) > .02) p.dir = dx > 0 ? 1 : -1; p.face = Math.abs(dy) > Math.abs(dx) * 1.3 ? (dy > 0 ? 2 : -2) : p.dir;
      if (L <= go) {
        p.x = ex; p.y = ey; budget -= L / sp; if (last) return 1; p.pi++;
        if (!water) { w.tread(o); const X = o % W, Y = o / W | 0; if (!w.explored[o] || p.pi % 4 === 0) { w.reveal(X, Y, p.job === 'explorer' ? 4.2 : 2.5); if (p.job === 'explorer') this.lookAround(p, X, Y); } }
      } else { p.x += dx / L * go; p.y += dy / L * go; budget = 0; }
      if (near && Math.hypot(tx - p.x, ty - p.y) <= near) return 1;
    }
    return 0;
  }

  // --- saving --------------------------------------------------------------------
  save() {
    const keep = ['t', 's', 'people', 'buildings', 'factions', 'creeds', 'customs', 'families', 'history', 'register', 'animals', 'graves', 'weather', 'visitor'];
    const o = { v: SAVE_VERSION, seed: this.seed, rng: this.rng.s, world: this.world.save(), setts: this.setts.map(S => { const c = { ...S }; for (const k in c) if (k[0] === '_') delete c[k]; return c; }) };
    for (const k of keep) o[k] = this[k];
    return JSON.stringify(o);
  }
  static load(str) {
    const o = typeof str === 'string' ? JSON.parse(str) : str;
    if (!o || o.v !== SAVE_VERSION || !Array.isArray(o.people)) throw new Error('This is not a saved island.');
    const sim = new Sim(o.seed, 0, true);
    for (const k of ['t', 's', 'people', 'buildings', 'factions', 'creeds', 'customs', 'families', 'history', 'register', 'animals', 'graves', 'weather', 'visitor', 'setts']) if (o[k] !== undefined) sim[k] = o[k];
    sim.rng.s = o.rng; sim.world.load(o.world);
    for (const p of sim.people) { sim.byId.set(p.id, p); if (!p.dead) { sim.living.push(p); p.px = p.x; p.py = p.y; } }
    for (const b of sim.buildings) sim.bById.set(b.id, b);
    for (const a of sim.animals) { a.px = a.x; a.py = a.y; }
    if (!sim.s.h) sim.adoptOldSave();
    return sim;
  }
}
for (const M of [Tasks, Social, Society, Build, Events, Fast, History, Houses, Arcs, Outside, Director, God]) Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(M));
export { D, age, full, W, H, T };
