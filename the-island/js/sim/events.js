// Weather, seasons, wildlife, fire, sickness, discovery, strangers and the way off the island.
import { clamp } from './rng.js';
import { W, H, T } from './world.js';
import * as D from './data.js';
import { age, full, makePerson, pickDrives } from './people.js';

const HOMEY = ['hut', 'house', 'workshop', 'sawmill', 'hall', 'granary', 'market', 'lean', 'cottage', 'tavern', 'warehouse']; // what burns
const ILLS = ['island fever', 'the flux', 'the coughing sickness', 'red-spot fever'];
const KINDS = { deer: ['f', 'g'], boar: ['j'], goat: ['r', 'f'], fowl: ['j', 'g'], turtle: ['s'], crab: ['s'], gull: ['s'], panther: ['d'] };

export const Events = {
  spawnAnimals() {
    this.nextA = 1; const put = (k, n) => { for (let i = 0; i < n; i++) this.addAnimal(k); }; put('deer', 15); put('boar', 10); put('goat', 9); put('fowl', 16); put('turtle', 5); put('crab', 14); put('gull', 16); put('panther', 3);
  },
  addAnimal(k) {
    const w = this.world, r = this.rng; let x, y; for (let t = 0; t < 90; t++) {
      if (k === 'panther') { const d = w.pois.find(p => p.k === 'den'); const q = w.nearestReach(d.x + r.range(-4, 4), d.y + r.range(-4, 4)); x = q.x; y = q.y; break; } x = r.range(4, W - 4); y = r.range(4, H - 4); const o = (y | 0) * W + (x | 0), c = w.tile[o]; if (!w.reach[o] || !w.cost[o]) continue; const z = { [T.FOREST]: 'f', [T.GRASS]: 'g', [T.JUNGLE]: 'j', [T.ROCK]: 'r', [T.SAND]: 's' }[c]; if (KINDS[k].includes(z) && Math.hypot(x - w.camp.x, y - w.camp.y) > (k === 'crab' || k === 'gull' ? 2 : 13)) break; }
    const id = this.s.nextAn = (this.s.nextAn || 0) + 1; this.animals.push({ id, k, x, y, px: x, py: y, hx: x, hy: y, tx: x, ty: y, w: 0, dir: 1, flee: 0, v: r.int(0, 2) });
  },
  stepAnimals(dt) {
    const r = this.rng, w = this.world, c = this.coarse;
    if (c) { if (Math.floor(this.t / 60) !== Math.floor((this.t - dt) / 60)) for (const a of this.animals) { const x = a.hx + r.range(-6, 6), y = a.hy + r.range(-5, 5); if (w.walkable(x, y)) { a.x = x; a.y = y; a.tx = x; a.ty = y; } } return; }
    for (const a of this.animals) {
      const d = Math.hypot(a.tx - a.x, a.ty - a.y), sp = (a.flee > this.t ? .3 : { deer: .09, boar: .07, goat: .06, fowl: .06, turtle: .012, crab: .05, gull: .2, panther: .12 }[a.k]) * dt;
      if (d < .1) { if (this.t < a.w && a.flee < this.t) continue; const R = { gull: 14, panther: 9, deer: 7, crab: 2.5, turtle: 3 }[a.k] || 5, x = a.hx + r.range(-R, R), y = a.hy + r.range(-R, R) * .8; a.w = this.t + r.range(10, 110); if (a.k === 'gull' ? x > 2 && y > 2 && x < W - 2 && y < H - 2 : w.walkable(x, y) && w.walkable((x + a.x) / 2, (y + a.y) / 2)) { a.tx = x; a.ty = y; } continue; }
      const go = Math.min(d, sp), nx = a.x + (a.tx - a.x) / d * go, ny = a.y + (a.ty - a.y) / d * go; if (Math.abs(a.tx - a.x) > .05) a.dir = a.tx > a.x ? 1 : -1; if (a.k === 'gull' || w.walkable(nx, ny)) { a.x = nx; a.y = ny; } else { a.tx = a.x; a.ty = a.y; }
    }
  },

  hourly() { this.weatherHour(); this.fireHour(); this.healthHour(); this.beastHour(); },
  weatherHour() {
    const r = this.rng, W0 = this.weather, h = Math.floor(this.tod);
    if (this.t >= W0.until) this.turnWeather();
    const tgt = { clear: [0, .12, .2], cloud: [0, .6, .35], rain: [.6, .8, .45], storm: [1, 1, 1], fog: [0, .45, .05], dry: [0, .03, .15] }[W0.k]; W0.rain += (tgt[0] - W0.rain) * .5; W0.cloud += (tgt[1] - W0.cloud) * .4; W0.wind += (tgt[2] - W0.wind) * .4;
    if (W0.rain > .3) for (const S of this.setts) if (!S.gone) S.stock.water = Math.min(260 + S.has.cistern * 300, S.stock.water + W0.rain * 6 * (1 + S.has.cistern));
    if (W0.k === 'storm') this.stormHour();
  },
  get anyFire() { return this._fireDay || this.buildings.some(b => b.fire > 0); },
  fireHour() {
    const r = this.rng, W0 = this.weather, h = Math.floor(this.tod); for (const S of this.setts) S.burning = null; if (!this.anyFire) return;
    for (const b of this.buildings) if (b.fire > 0) { const S = this.setts[b.sett]; b.fire = Math.min(110, b.fire + 9 - W0.rain * 45); b.hp -= b.fire * .11; if (b.fire <= 0) { this.fireOut(b, null); continue; } S.burning = b.id; this.puff('smoke', b.x + b.w / 2, b.y); if (r.chance(b.fire * (S.laws.firecode ? .0006 : .0018))) { const n = this.buildings.find(o => o !== b && !o.fire && o.done && !o.ruin && !o.tiles && HOMEY.includes(o.type) && Math.abs(o.x - b.x) < 5 && Math.abs(o.y - b.y) < 4); if (n) { n.fire = 22; this.log('fire', `The fire jumps to a ${D.BUILD[n.type].n.toLowerCase()}.`, [], n.x, n.y, 3, S.id); } }
      if (b.type === 'granary') for (const k of ['grain', 'meal', 'fruit', 'fish', 'meat']) S.stock[k] *= .97; if (b.hp <= 0) { b.fire = 0; this.log('fire', `A ${D.BUILD[b.type].n.toLowerCase()} in ${S.name} burns to the ground.`, b.residents.slice(0, 4), b.x, b.y, 4, S.id); for (const i of b.residents) { const p = this.get(i); this.remember(p, 'fire', null, -8, 'We lost the house and everything in it.'); p.wealth *= .4; } this.ruin(b); if (S.burning === b.id) S.burning = null; } else if (h < 5 || h > 22) for (const p of this.living) if (!p.dead && p.inside === b.id) { if (r.chance(.05)) this.hurt(p, 'burns', r.range(25, 65), 'in a house fire'); p.inside = null; p.plan = null; const d = this.door(b); p.x = d.x; p.y = d.y; this.say(p, 'Fire! Fire!', 'flame', 60); } }
  },
  healthHour() {
    const r = this.rng;
    // sickness passes between people who share a roof or a fire
    const ill = this.living.filter(p => !p.dead && p.ill); for (const p of ill) { const near = p.inside ? this.b(p.inside)?.residents || [] : []; for (const i of near) { const q = this.get(i); if (q && q !== p && !q.dead && !q.ill && r.chance(.012)) this.sicken(q, p.ill.k, r.range(25, 75), p); } if (r.chance(.03)) { const q = this.living.find(q => q !== p && !q.dead && !q.ill && !q.inside && Math.hypot(q.x - p.x, q.y - p.y) < 2.5); if (q) this.sicken(q, p.ill.k, r.range(20, 70), p); } }
    for (const p of this.living) { if (p.dead) continue; const n = p.needs; if (n.hunger <= 0) { p.hp -= 1.1; if (p.hp <= 0) { this.die(p, 'of hunger'); continue; } } if (n.thirst <= 0) { p.hp -= 2.4; if (p.hp <= 0) { this.die(p, 'of thirst'); continue; } } }
  },
  beastHour() {
    const r = this.rng, tame = this.h.beast !== 'wild'; if (this.h.beast === 'gone') return;
    // panthers
    for (const a of this.animals) { if (a.k !== 'panther') continue; if (r.chance(tame ? .001 : .012) && this.day > 4) { const S = this.setts.filter(s => !s.gone)[0]; if (S) { const q = this.world.nearestReach(S.x + r.range(-16, 16), S.y - r.range(8, 16)); a.hx = (a.hx * 2 + q.x) / 3; a.hy = (a.hy * 2 + q.y) / 3; } } else if (r.chance(.04)) { const d = this.world.pois.find(p => p.k === 'den'); a.hx = d.x; a.hy = d.y; }
      const v = this.living.find(p => !p.dead && !p.inside && !p.boat && Math.hypot(p.x - a.x, p.y - a.y) < 6); if (v && a.flee < this.t && (this.s.flags.lastAttack || -999) < this.day - (this.day < 72 ? 12 : 200) && r.chance(.25)) { const S = this.S(v), crowd = this.living.filter(p => Math.hypot(p.x - v.x, p.y - v.y) < 5).length; if (crowd > 4) { a.flee = this.t + 90; continue; } a.x = v.x + .8; a.y = v.y; a.flee = this.t + 120; this.mauling(v, this.living.find(p => p !== v && !p.dead && Math.hypot(p.x - v.x, p.y - v.y) < 7 && p.tr.brave > .5)); } }
  },
  beastDay() { // the same animals, for days that are not walked through
    const h = this.h, r = this.rng, f = this.s.flags; if (h.beast === 'gone' || this.day < 5 || !this.animals.some(a => a.k === 'panther') || (f.lastAttack || -999) > this.day - (this.day < 72 ? 12 : 200) || !r.chance(h.beast === 'wild' ? .012 : .0018)) return; const S = r.pick(this.towns()), m = S && this.members(S).filter(p => age(this, p) > 12 && ['forager', 'woodcutter', 'hunter', 'explorer', 'miner', 'farmer', 'child'].includes(p.job)), v = m?.length && r.pick(m); if (v) this.mauling(v, r.chance(.4) ? this.around(v, 7, 4).find(p => p.tr.brave > .5) : null);
  },
  mauling(v, bud) {
    const S = this.S(v), r = this.rng; this.s.flags.lastAttack = this.day; this.s.flags.attacks = (this.s.flags.attacks || 0) + 1; this.say(v, 'Get away! Get away!', 'claw', 80); this.log('attack', `A panther attacks ${full(v)}.`, [v.id], v.x, v.y, 4, S.id); this.remember(v, 'attack', null, -7, 'The thing in the trees had me by the shoulder.'); if (bud) { this.feel(v, bud, { aff: 35, trust: 40, loy: 25 }); this.remember(v, 'saved', bud, 9, `${bud.name} drove the panther off me.`); bud.rep += 8; this.deed(bud, 'saved a life'); } this.hurt(v, 'a panther mauling', r.range(20, bud ? 50 : 78), 'killed by a panther');
    const h = this.h; if (this.day > 20 && (h.cool.beast || 0) <= this.day && (h.used.beast || 0) < 3 && !S.outcast && S.pop > 14 && !this.arcOn('beast')) this.startArc('beast', S, { v: v.id });
  },
  healthDay() { // a day of coughs, for days that are not walked through
    const r = this.rng; for (const p of this.living) { if (p.dead || !p.ill) continue; const R = p.home ? this.b(p.home)?.residents || [] : []; for (const i of R) { const q = this.get(i); if (q && q !== p && !q.dead && !q.ill && r.chance(.11)) this.sicken(q, p.ill.k, r.range(25, 75), p); } if (r.chance(.22)) { const q = this.around(p, 3, 1)[0]; if (q && !q.ill) this.sicken(q, p.ill.k, r.range(20, 65), p); } }
  },
  turnWeather() {
    const r = this.rng, s = this.season, w = this.weather, was = w.k, o = [{ clear: 4, cloud: 3, rain: 3, storm: .6, fog: 1 }, { clear: 5, cloud: 1.5, rain: .8, storm: .7, dry: 2.6 }, { clear: 3, cloud: 3, rain: 2.4, storm: 1.5, fog: 1.2 }, { clear: 2, cloud: 3.5, rain: 3, storm: 1.4, fog: 1.6 }][s]; if (this.day < 1) o.storm = 0; if (was === 'dry') o.dry = 5; let sum = 0; for (const k in o) sum += o[k]; let x = r.next() * sum; for (const k in o) { x -= o[k]; if (x <= 0) { w.k = k; break; } } w.until = this.t + r.range(...({ storm: [300, 900], rain: [240, 1100], fog: [240, 600], dry: [2000, 4600] }[w.k] || [600, 2400]));
    if (w.k === 'storm' && was !== 'storm') { this.s.flags.storms = (this.s.flags.storms || 0) + 1; this.s.flags.omen = this.day; this.log('storm', r.pick(['A storm comes in off the sea.', 'The sky goes green, and the wind arrives all at once.', 'Black weather rolls over the island.']), [], this.setts[0].x, this.setts[0].y, 3); for (const p of this.living) { p.needs.safety = Math.max(0, p.needs.safety - (p.fear === 'storm' ? 35 : 14)); if (p.plan?.type === 'rest' || p.plan?.type === 'social') { if (!p.inside) { p.plan = null; p.path = null; p.act = 'idle'; } } } }
  },
  stormHour() {
    const r = this.rng; for (const b of this.buildings) { if (b.ruin || !b.done || !r.chance(.16) || b.tiles || ['well', 'cemetery', 'farm'].includes(b.type)) continue; const low = !this.setts[b.sett]?.diked && this.world.at('sd', b.x, b.y) < 3 || this.world.at('rd', b.x, b.y) < 2; b.hp -= { lean: 7, hut: 5, pile: 2, row: .6, brick: .6, stonehouse: .8, manor: .6, cottage: 2.6, lighthouse: .2, fort: .2 }[b.type] ?? 2.4; if (low) b.hp -= 4; if (b.hp <= 0) { this.log('storm', `The storm takes a ${D.BUILD[b.type].n.toLowerCase()}.`, b.residents.slice(0, 3), b.x, b.y, 3, b.sett); this.ruin(b); } }
    if (r.chance(.05)) { const S = r.pick(this.setts.filter(s => !s.gone)); for (const b of this.buildings) if (b.type === 'farm' && b.sett === S.id && b.crop.st && r.chance(.6)) b.crop.g *= .4; for (const k of ['grain', 'fruit', 'meal']) S.stock[k] *= .82; this.log('flood', `Floodwater runs through the fields and stores of ${S.name}.`, [], S.x, S.y, 3, S.id); S.tension = Math.min(1, S.tension + .1); }
    if (r.chance(.008)) { const b = r.pick(this.buildings); if (b && b.done && !b.ruin && !b.tiles && !b.fire && HOMEY.includes(b.type)) { this.puff('bolt', b.x + b.w / 2, b.y); this.ignite(b, 'Lightning strikes'); } }
    for (const p of this.living) if (!p.dead && p.boat && r.chance(.03)) this.die(p, 'when their boat went over in the storm');
  },
  ignite(b, why) { b.fire = 26; this._fireDay = 1; const S = this.setts[b.sett]; S.burning = b.id; this.log('fire', `${why} and a ${D.BUILD[b.type].n.toLowerCase()} in ${S.name} catches fire.`, b.residents.slice(0, 3), b.x + b.w / 2, b.y + b.h, 4, S.id); for (const p of this.members(S)) { p.needs.safety = Math.max(0, p.needs.safety - 15); if (p.act !== 'sleep' && p.plan && !p.carry && !p.boat && Math.hypot(p.x - b.x, p.y - b.y) < 16 && age(this, p) > 13) { p.plan = null; p.path = null; p.act = 'idle'; p.cd = 0; } } },
  fireOut(b, p) { b.fire = 0; const S = this.setts[b.sett]; S.burning = null; this.log('fire', p ? `The fire is out. ${full(p)} throws the last bucket.` : 'Rain puts out the fire.', [p?.id], b.x, b.y, 2, S.id); const near = this.members(S).filter(q => Math.hypot(q.x - b.x, q.y - b.y) < 6); for (const q of near) for (const o of near) if (o !== q) this.feel(q, o, { aff: 3, trust: 3, resp: 2 }); for (const i of b.residents) { const o = this.get(i); for (const q of near) this.feel(o, q, { aff: 6, trust: 6 }); } },

  dailyWorld() {
    const r = this.rng, w = this.world, f = this.s.flags, day = this.day, wt = this.weather, s = this.season, grow = [1.2, 1, .8, .25][s] * (wt.drought > 20 ? .5 : 1);
    if (wt.rain > .25) wt.drought = Math.max(0, wt.drought - 9); else if (wt.k === 'dry') wt.drought += 4.5; else wt.drought = Math.max(0, wt.drought - .4); if (wt.drought > 20 && !f.dry) { f.dry = 1; this.log('drought', 'Drought. The streams shrink between their stones and the fields crack.', [], null, null, 4); } if (f.dry && wt.drought < 5) { f.dry = 0; this.log('drought', 'The drought breaks. People stand in the rain with their mouths open.', [], null, null, 3); }
    const T1 = this.h.tech, deep = .04 + ['forge', 'masonry', 'brickwork'].filter(k => T1[k]).length * .012 + ['harbor', 'shipbuilding', 'lighthouse', 'press'].filter(k => T1[k]).length * .06; // pits follow the seam down as people learn, and ships bring the rest
    for (const n of w.nodes) { if (n.gone) { if (n.gone < 1e8 && day - n.gone > 50 && !w.block[(n.y | 0) * W + (n.x | 0)] && r.chance(.03)) { n.gone = 0; n.wood = n.maxWood; n.food = 0; } continue; } if (n.food < n.maxFood) n.food = Math.min(n.maxFood, n.food + n.maxFood * .085 * grow); if (n.wood < n.maxWood && n.maxWood) n.wood = Math.min(n.maxWood, n.wood + .1); if (n.res < n.maxRes) n.res = Math.min(n.maxRes, n.res + (n.k === 'reed' || n.k === 'herb' ? n.maxRes * .08 : deep)); }
    for (const q of w.fish) q.n = Math.min(q.max, q.n + q.max * .16 * (q.sea || wt.drought < 20 ? 1 : .2));
    for (const b of this.buildings) if (b.crop && b.done && !b.ruin) { const c = b.crop; if (c.st === 1) { const X = this.setts[b.sett], ir = X.tech?.irrigation; c.g += (.085 + Math.min(c.work, 220) * .00022) * (ir ? 1.25 : 1) * [1.1, 1.15, .9, .12][s] * (wt.drought > 20 ? (ir ? .9 : X.wells.length ? .6 : .25) : 1); c.work *= .4; if (c.g >= 1) { c.st = 2; c.y = Math.round(100 * r.range(.75, 1.2) * this.yieldOf(X, 'farm')); } } else if (c.st === 2 && s === 3) c.y *= .93; }
    const cnt = {}; for (const a of this.animals) cnt[a.k] = (cnt[a.k] || 0) + 1; for (const [k, cap, p] of [['deer', 18, .28], ['boar', 13, .22], ['goat', 11, .18], ['fowl', 22, .5], ['turtle', 7, .12], ['crab', 14, .4], ['gull', 16, .5], ['panther', 3, .012]]) if ((cnt[k] || 0) < cap && r.chance(p)) this.addAnimal(k);
    this._fireDay = 0; this.decay();
    // fire, sickness
    const dry = wt.rain < .1 ? 1 : .1, town = this.buildings.filter(b => b.done && !b.ruin && HOMEY.includes(b.type) && !(this.setts[b.sett].laws.firecode && b.id % 4)); if (town.length > 3 && r.chance((day < 1.5 * D.YEAR ? .009 : .0016 + Math.min(.0035, town.length * .00003)) * dry * (1 + wt.drought * .04))) this.ignite(r.pick(town), r.pick(['A cooking fire gets loose', 'A lamp is knocked over', 'Sparks land in the thatch']));
    if (day > 3 && !f.plague && r.chance(day < 2 * D.YEAR ? .014 + (s === 3 ? .012 : 0) : .004)) { const k = r.pick(ILLS), p = r.pick(this.living); if (!p.dead) { this.sicken(p, k, r.range(40, 75)); for (let i = 0; i < 2; i++) { const q = r.pick(this.living); if (!q.dead && q.sett === p.sett) this.sicken(q, k, r.range(30, 65)); } f.plague = day; f.plagueN = this.s.deaths; f.plagueK = k; this.log('sick', `${full(p)} wakes shaking. It is ${k}, and it is not only them.`, [p.id], p.x, p.y, 3, p.sett); } }
    let sick = 0; for (const p of this.living.slice()) { if (p.dead || !p.ill) continue; sick++; const a = age(this, p); p.ill.sev0 = Math.max(p.ill.sev0 || 0, p.ill.sev); p.ill.sev += r.range(-20, 9) + (a > 60 ? 4 : a < 4 ? 2 : 0) - (p.needs.hunger > 40 ? 2 : -3) - (p.home ? 2 : 0); p.hp -= p.ill.sev * (a > 60 ? .17 : .11); if (p.hp <= 0) this.die(p, `of ${p.ill.k}`); else if (p.ill.sev <= 0) this.cure(p); }
    if (f.plague && !sick && day - f.plague > 4) { const d = this.s.deaths - f.plagueN; this.log('sick', d > 2 ? `The sickness passes. It took ${d} lives with it.` : 'The sickness passes.', [], null, null, d > 2 ? 4 : 2); f.plague = 0; }
    const S0 = this.setts.find(q => !q.gone && !q.outcast); if (!S0) return;
    for (const S of this.setts) { if (S.gone || !S.pop) continue; const fd = this.foodOf(S) / (S.pop * 1.8); if (fd < .5 && !S.famine && day > 2) { S.famine = day; this.log('hunger', `The stores of ${S.name} are all but empty.`, [S.leader], S.x, S.y, 4, S.id); } else if (fd > 3 && S.famine) { if (day - S.famine > 3) this.log('hunger', `${S.name} is eating properly again.`, [], S.x, S.y, 2, S.id); S.famine = 0; } }
    // strangers from the sea
    if (this.visitor && this.t > this.visitor.until) this.visitor = null;
    if (!this.visitor && day > 26 && r.chance(day < 8 * D.YEAR ? .0075 : .0011) && this.living.length < this.capacity() * .8 && this.h.stance !== 'hidden') { const n = r.int(1, 4), fam = r.pick(D.SURNAMES), q = w.wreck, N = []; for (let i = 0; i < n; i++) N.push(this.newcomer(r.chance(.5) ? fam : r.pick(D.SURNAMES), q.lx, q.ly, S0)); this.visitor = { k: 'boat', x: q.x + 5, y: q.y - .5, until: this.t + 6 * D.DAY }; this.log('arrival', n > 1 ? `A half-sunk boat drifts into ${w.names.bay} with ${n} people in it, ${full(N[0])} among them.` : `${full(N[0])} washes up in ${w.names.bay}, alone, tied to a hatch cover.`, N.map(p => p.id), q.x, q.y, 4, S0.id); }
    this.escape(S0);
  },
  newcomer(fam, x, y, S) { const r = this.rng, q = this.world.nearestReach(x + r.range(-2, 2), y - r.range(0, 1.5)), t = r.pick(D.TRADES), p = makePerson(this, { fam, born: this.day - r.range(19, 45) * D.YEAR, x: q.x, y: q.y, sett: S.id }); p.trade = t[0]; for (const k in t[1]) p.sk[k] = t[1][k]; p.hp = r.range(40, 75); p.grown = 1; pickDrives(this, p); this.family(fam); this.addPerson(p); this.remember(p, 'arrival', null, 2, 'There were people on the beach. I thought I had died.'); return p; },

  // --- the way home -----------------------------------------------------------------------------
  leaveIsland(p, how) { const S = this.S(p); this.moveOut(p); const sp = p.spouse && this.get(p.spouse); if (sp && !sp.dead) { sp.spouse = null; sp.exes.push(p.id); this.remember(sp, 'left me', p, -8, `${p.name} sailed without me.`); this.feel(sp, p, { res: 25 }); } if (S.leader === p.id) { S.leader = null; S.noLeader = this.day; } for (const f of this.factions) { f.members = f.members.filter(i => i !== p.id); if (f.leader === p.id) f.leader = null; } for (const q of this.living) { if (q.love === p.id) q.love = null; if (q.engaged === p.id) q.engaged = null; } p.dead = true; p.left = 1; p.died = this.t / D.DAY; p.ageAt = Math.floor(age(this, p)); p.cause = how; if (S.leader == null) this.endReign(S, 'left'); p.plan = null; p.path = null; p.act = 'gone'; p.inside = null; p.preg = null; this._died = true; for (const s of this.setts) s._m = null; for (const k of p.kids) { const c = this.get(k); if (!c.dead && age(this, c) < 16 && !this.living.some(q => !q.dead && (q.id === c.mother || q.id === c.father))) this.adopt(c); } },
  escape(S) {
    const f = this.s.flags, r = this.rng, w = this.world, day = this.day;
    if (f.shipReady && this.weather.k !== 'storm' && day > f.shipReady + 1) {
      const b = this.buildings.find(b => b.type === 'ship' && b.done && !b.ruin); f.shipReady = 0; if (b) { const M = this.living.filter(p => !p.dead && age(this, p) >= 18 && p.hp > 50 && p.sett === b.sett && !p.preg); let go = M.filter(p => p.bel.home < -.3 || p.amb === 'home').sort((a, c) => a.bel.home - c.bel.home).slice(0, 11); for (const p of go.slice()) for (const k of p.kids) { const c = this.get(k); if (!c.dead && age(this, c) < 16 && go.length < 15 && !go.includes(c)) go.push(c); }
        if (go.length > 2) { const cap = go[0]; f.sailed = day; f.fate = { day: day + r.int(24, 60), ok: r.chance(.5 + Math.min(.3, cap.sk.explore * .2 + cap.sk.fish * .2)), cap: cap.id, n: go.length }; for (const p of go) this.leaveIsland(p, 'sailed for home'); this.visitor = { k: 'leaving', x: b.wx, y: b.wy, until: this.t + D.DAY, t0: this.t }; this.log('escape', `${full(cap)} and ${go.length - 1} others put to sea. The whole of ${this.setts[b.sett].name} watches from the sand until the sail is gone.`, go.map(p => p.id), b.dx, b.dy, 5, b.sett); this.demolish(b); this.refresh(this.setts[b.sett]); for (const p of this.living) if (!p.dead) p.bel.home = clamp(p.bel.home + .12, -1, 1); } } }
    if (f.fate && day >= f.fate.day) { const c = this.get(f.fate.cap), x = f.fate; f.fate = null; if (x.ok) this.contact(S, `${full(c)} lived. Somebody listened.`); else { this.log('escape', `A spar washes up in ${w.names.bay}, carved with ${full(c)}'s initials. Nobody speaks of it for days.`, [c.id], w.wreck.x, w.wreck.y, 5, S.id); for (const p of this.living) if (!p.dead) { p.bel.home = clamp(p.bel.home + .25, -1, 1); const r = p.rel[c.id]; if (r && r.aff > 30) this.remember(p, 'loss', c, -8, `${c.name} never reached land.`); } } }
    else if (S.has.pyre && day > 90 && !f.contact && day < 18 * D.YEAR && r.chance(.0012)) this.contact(S, 'They saw the smoke from the signal pyre.');
  },
  contact(S, why) {
    const f = this.s.flags, w = this.world, r = this.rng, n = (f.contacts || 0) + 1; f.contacts = n; f.contact = this.day; this.visitor = { k: 'ship', x: w.wreck.x + (w.flip ? -9 : 9), y: Math.min(112, w.wreck.y + 5), until: this.t + 5 * D.DAY }; const g = S.stock; g.tools += 30; g.cloth += 24; g.iron += 20; g.meal += 120; g.herbs += 20; const N = []; for (let i = 0; i < r.int(2, 5); i++) N.push(this.newcomer(r.pick(D.SURNAMES), w.wreck.lx, w.wreck.ly, S));
    const out = this.living.length > 55 ? this.living.filter(p => !p.dead && age(this, p) > 17 && p.bel.home < -.55 && !p.kids.some(k => !this.get(k).dead && age(this, this.get(k)) < 16)).slice(0, 9) : []; for (const p of out) this.leaveIsland(p, 'left on the ship'); this.log('contact', `${n > 1 ? 'Another' : 'A'} ship stands off ${w.names.bay}. ${why} It leaves tools, cloth and ${N.length} new people${out.length ? `, and takes ${out.length} away` : '. Nobody asks to leave'}.`, [...N, ...out].map(p => p.id).slice(0, 8), w.wreck.x, w.wreck.y, 5, S.id); for (const p of this.living) if (!p.dead) { p.needs.safety = Math.min(100, p.needs.safety + 20); this.say(p, null, p.id % 3 ? 'cheer' : 'star'); }
  },

  // --- discovery -------------------------------------------------------------------------------
  lookAround(p, x, y) { for (const q of this.world.pois) if (!q.found && Math.hypot(q.x - x, q.y - y) < 4.6) this.discover(q, p); },
  discover(q, p) {
    q.found = this.day + 1; const S = this.S(p), st = S.stock, f = this.s.flags, r = this.rng, n = q.name, P = full(p); this.world.reveal(q.x, q.y, 7); p.rep += 5; this.deed(p, 'discoveries'); p.needs.purpose = 100; this.remember(p, 'found', null, 7, `I was the first to see ${n}.`);
    const art = o => { if (p.items.length < 8) p.items.push({ n: o, from: null, age: 0 }); };
    const tx = {
      ruins: () => { f.omen = this.day; art('a green stone mask'); for (const q of this.members(S)) q.bel.faith = clamp(q.bel.faith + r.range(-.05, .18), -1, 1); return `${P} pushes through the vines and finds ${n}: walls, steps, a floor of fitted stone. Someone lived here long before the Meridian.`; },
      cave: () => { st.tools += 8; if (r.chance(.3)) this.hurt(p, 'a fall in the dark', r.range(10, 35), 'after a fall in the caves'); return `${P} finds ${n}. There is black glass in the walls that takes an edge like steel.`; },
      spring: () => { f.spring = 1; return `${P} finds ${n}, clear and cold. It does not taste as if it has ever run dry.`; },
      den: () => { for (const a of this.animals) if (a.k === 'panther') { a.hx = q.x; a.hy = q.y; } this.hurt(p, 'a panther mauling', r.range(8, 45), 'taken by a panther'); for (const q of this.members(S)) q.needs.safety = Math.max(0, q.needs.safety - (q.fear === 'beasts' ? 30 : 12)); return `${P} comes ${p.dead ? 'no further than' : 'back bleeding from'} ${n}. There are panthers there.`; },
      camp: () => { st.tools += 6; st.cloth += 5; st.meal += 10; art('a stranger\'s journal'); for (const q of this.members(S)) q.bel.home = clamp(q.bel.home + r.range(-.05, .15), -1, 1); return `${P} finds ${n}: a cold hearth, a rusted pot, and a journal whose last page says only "nobody is coming."`; },
      carvings: () => { f.omen = this.day; p.bel.faith = clamp(p.bel.faith + .3, -1, 1); art('a rubbing of the spiral stones'); return `${P} finds ${n}. The same spiral, cut a hundred times, all facing the sea.`; },
      harbor: () => { f.harbor = 1; for (const q of this.members(S)) if (q.bel.home < 0) { q.needs.purpose = Math.min(100, q.needs.purpose + 20); q.bel.home -= .05; } return `${P} finds ${n}: deep, sheltered water and a gap in the reef. A ship could leave from here.`; },
      iron: () => { f.iron = 1; st.iron += 4; return `${P} finds red ore at ${n}. With a forge it could be tools.`; },
      grove: () => { st.fruit += 25; return `${P} finds ${n}, heavy with fruit nobody has ever picked.`; },
      lookout: () => `${P} climbs ${n} and sees the whole sea. It is empty.`,
      falls: () => { for (const q of this.members(S)) q.needs.comfort = Math.min(100, q.needs.comfort + 4); return `${P} follows the noise upriver to ${n}.`; },
    }[q.k](); this.log('discovery', tx, [p.id], q.x, q.y, q.k === 'falls' || q.k === 'lookout' ? 3 : 4, S.id); this.say(p, r.pick(['Look at this!', 'Oh...', 'They won\'t believe me.']), 'star', 75);
    for (const o of this.members(S)) if (o !== p) this.feel(o, p, { resp: 3 });
  },
};
