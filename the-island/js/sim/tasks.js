// What people do with their day. decide() picks a plan; ACT holds what each action changes in the world.
import { clamp, hash2 } from './rng.js';
import { W, T } from './world.js';
import * as D from './data.js';
import { age, full } from './people.js';

export const FOODS = ['meal', 'fish', 'meat', 'fruit', 'grain'];
const go = (x, y) => ({ k: 'go', x, y }), act = (a, d, o) => ({ k: 'do', a, d, ...o });
const plan = (type, label, steps, o) => ({ type, label, steps, i: 0, ...o });
const learn = (p, k, v) => { p.sk[k] = Math.min(1, p.sk[k] + v * (1.05 - p.sk[k])); };

export const ACT = {
  eat: { end(sim, p, s) {
    const S = sim.S(p), h = p.home && sim.b(p.home), n = p.needs; let ate = 0;
    if (s.home && h && h.food >= 1) { h.food -= 1; ate = 1; }
    else if (s.wild) { const q = sim.world.nodes[s.wild]; if (q.food >= 1) { q.food -= 1; ate = .8; } }
    else ate = sim.takeFood(S, S.laws.ration ? .7 : 1);
    if (!ate) { p.stuckFood = (p.stuckFood || 0) + 1; return false; }
    p.stuckFood = 0; n.hunger = Math.min(100, n.hunger + 64 * ate); n.comfort = Math.min(100, n.comfort + 2);
  } },
  fed: { end(sim, p) { const S = sim.S(p); if (p.needs.hunger < 75) p.needs.hunger = Math.min(100, p.needs.hunger + 60 * sim.takeFood(S, .6) / .6); if (S.stock.water >= 1) S.stock.water -= 1; p.needs.thirst = 100; } },
  drink: { end(sim, p, s) { const S = sim.S(p); if (s.store) { if (S.stock.water < 1) return false; S.stock.water -= 1; } p.needs.thirst = Math.min(100, p.needs.thirst + 82); } },
  sleep: { start(sim, p) { if (!sim.coarse) sim.say(p, null, 'zzz'); }, tick(sim, p, s) { if (p.needs.energy >= 99 && sim.tod > 5 && sim.tod < 20) s.e = s.d; }, end(sim, p) { const h = p.home && sim.b(p.home), n = p.needs; n.comfort = clamp(n.comfort + (h ? D.BUILD[h.type].q * 3.5 || 3 : -6), 0, 100); } },
  gather: { end(sim, p, s) {
    const n = sim.world.nodes[s.n], sk = p.sk.forage; learn(p, 'forage', .012);
    if (s.r === 'food') { const g = Math.min(Math.floor(n.food), Math.round(5 + sk * 6)); if (g < 1) return; n.food -= g; sim.pick(p, 'fruit', g); }
    else { const g = Math.min(n.res, Math.round(3 + sk * 4)); n.res -= g; if (g) sim.pick(p, n.k === 'herb' ? 'herbs' : 'fiber', g); }
  } },
  fish: { end(sim, p, s) { const f = s.f != null ? sim.world.fish[s.f] : null, rough = sim.weather.k === 'storm' ? .3 : 1, dry = f && !f.sea && sim.weather.drought > 20 ? .4 : 1; let g = (4.5 + p.sk.fish * 9) * (f ? .35 + .65 * f.n / f.max : 1.45) * rough * dry * sim.rng.range(.6, 1.3) * sim.toolBonus(sim.S(p)); g = Math.round((f ? Math.min(g, f.n) : g) * sim.yieldOf(sim.S(p), 'fish')); if (f) f.n = Math.max(0, f.n - g); learn(p, 'fish', .014); if (g > 0) { sim.pick(p, 'fish', g); if (!sim.coarse) sim.say(p, null, 'fish'); } } },
  hunt: { end(sim, p, s) {
    const a = sim.animals.find(a => a.id === s.an); if (!a) return; learn(p, 'hunt', .02); const rng = sim.rng;
    if (rng.chance(.35 + p.sk.hunt * .5)) { sim.animals.splice(sim.animals.indexOf(a), 1); sim.puff('feathers', a.x, a.y); sim.pick(p, 'meat', { deer: 18, boar: 20, goat: 13, fowl: 5, turtle: 9, panther: 8 }[a.k] || 5);
      if (a.k === 'panther') { p.rep += 14; sim.deed(p, 'slew a panther'); sim.log('hunt', `${full(p)} kills one of the panthers of ${sim.world.names.den}.`, [p.id], p.x, p.y, 4); for (const q of sim.members(sim.S(p))) { q.needs.safety = Math.min(100, q.needs.safety + 15); const r = sim.rel(q, p); r.resp += 10; } } }
    else { a.flee = sim.t + 60; if ((a.k === 'boar' && rng.chance(.2)) || (a.k === 'panther' && rng.chance(.5))) sim.hurt(p, a.k === 'boar' ? 'a boar gore' : 'a panther mauling', rng.range(18, a.k === 'boar' ? 45 : 70), a.k === 'boar' ? 'killed by a wild boar' : 'taken by a panther'); }
  } },
  chop: { end(sim, p, s) { const n = sim.world.nodes[s.n], g = Math.min(n.wood, Math.round((3.5 + p.sk.wood * 4) * sim.toolBonus(sim.S(p)))); n.wood -= g; learn(p, 'wood', .012); if (n.wood < .5) { n.gone = sim.day + 1; n.wood = 0; n.food = 0; sim.puff('treefall', n.x, n.y); } if (g) sim.pick(p, 'wood', Math.round(g * sim.yieldOf(sim.S(p), 'wood'))); if (sim.rng.chance(.0025)) sim.hurt(p, 'a crushed foot', sim.rng.range(20, 50), 'killed by a falling tree'); } },
  mine: { end(sim, p, s) { const n = sim.world.nodes[s.n], g = Math.min(n.res, Math.round((3 + p.sk.mine * 4) * sim.toolBonus(sim.S(p)))); n.res -= g; learn(p, 'mine', .012); if (g) sim.pick(p, n.k, Math.round(g * sim.yieldOf(sim.S(p), 'mine'))); } },
  fill: { end(sim, p) { sim.pick(p, 'water', 24); } },
  salvage: { end(sim, p) { const f = sim.s.flags, r = sim.rng, left = f.salvage ?? 46; if (left <= 0) return; f.salvage = left - 1; const k = r.pick(['wood', 'wood', 'wood', 'tools', 'cloth', 'fiber', 'meal', 'herbs']); sim.pick(p, k, { wood: 7, tools: 2, cloth: 2, fiber: 4, meal: 8, herbs: 3 }[k]); if (left === 1) sim.log('wreck', 'The last useful plank is stripped from the Meridian. Only ribs stand out of the water now.', [p.id], sim.world.wreck.x, sim.world.wreck.y, 3); if (r.chance(.05) && p.items.length < 6) p.items.push({ n: r.pick(D.HEIRLOOMS), from: null, age: 0 }); } },
  drop: { end(sim, p) { sim.deposit(p); } },
  take: { end(sim, p, s) { const S = sim.S(p), b = sim.b(s.b); if (!b || b.done || !b.need[s.m]) return false; const need = b.need[s.m] - (b.got[s.m] || 0), g = Math.min(need, 7, Math.floor(S.stock[s.m])); if (g < 1) return false; S.stock[s.m] -= g; p.carry = { k: s.m, n: g, b: b.id }; } },
  deliver: { end(sim, p) { const c = p.carry, b = c && sim.b(c.b); if (b && !b.done) b.got[c.k] = (b.got[c.k] || 0) + c.n; else if (c) sim.S(p).stock[c.k] += c.n; p.carry = null; } },
  build: { tick(sim, p, s, dt) { const b = sim.b(s.b); if (!b || b.done && b.hp >= b.max) { s.e = s.d; return; } if (b.done) { b.hp = Math.min(b.max, b.hp + dt * .25 * (.5 + p.sk.build)); return; } sim.labour(b, p, dt); }, end(sim, p) { learn(p, 'build', .016); p.needs.purpose = Math.min(100, p.needs.purpose + 2); } },
  till: { tick(sim, p, s, dt) { const b = sim.b(s.b); if (b?.crop) b.crop.work += dt * (.6 + p.sk.farm); }, end(sim, p, s) { learn(p, 'farm', .013); const b = sim.b(s.b), c = b?.crop; if (!c) return; if (c.st === 0 && c.work > 170) { c.st = 1; c.g = 0; c.work = 0; } } },
  harvest: { end(sim, p, s) { const b = sim.b(s.b), c = b?.crop; learn(p, 'farm', .013); if (!c || c.st !== 2) return; const g = Math.min(c.y, Math.round(12 + p.sk.farm * 10)); c.y -= g; if (g) sim.pick(p, 'grain', g); if (c.y < 1) { c.st = 0; c.work = 0; c.g = 0; sim.s.flags.harvests = (sim.s.flags.harvests || 0) + 1; } } },
  cook: { end(sim, p) { const S = sim.S(p), st = S.stock; learn(p, 'cook', .012); let n = 0; for (const k of ['fish', 'meat', 'grain', 'fruit']) { const q = Math.min(st[k], 26 - n); if (q > 0) { st[k] -= q; n += q; } if (n >= 26) break; } if (n) { st.meal += n * (1.1 + p.sk.cook * .35); sim.credit(p, n * .04); sim.puff('steam', p.x, p.y); } } },
  craft: { end(sim, p, s) { const S = sim.S(p), st = S.stock; learn(p, 'craft', .014); const shop = s.shop ? 1.5 : 1; if (s.m === 'tools' && st.wood >= 3) { st.wood -= 3; if (st.iron >= 1) { st.iron -= 1; st.tools += 3.2 * shop; } else if (st.stone >= 1) { st.stone -= 1; st.tools += 1.7 * shop; } else st.tools += .9; } else if (s.m === 'cloth' && st.fiber >= 4) { st.fiber -= 4; st.cloth += 1.6 * shop; } else if (s.m === 'goods' && st.wood >= 2) { st.wood -= 2; p.wealth += 1.6 * shop; S.goods = (S.goods || 0) + 1; } sim.credit(p, .5); } },
  heal: { end(sim, p, s) { const q = sim.get(s.id), S = sim.S(p); if (!q || q.dead) return false; const med = S.stock.herbs >= 1; if (med) S.stock.herbs -= 1; learn(p, 'heal', .02); const pow = (8 + p.sk.heal * 22) * (med ? 1.4 : .8) * (S.has.infirmary ? 1.3 : 1); if (q.ill) { q.ill.sev -= pow; if (q.ill.sev <= 0) sim.cure(q); } if (q.inj) { q.inj.sev -= pow; if (q.inj.sev <= 0) q.inj = null; } q.hp = Math.min(100, q.hp + 6); const grave = q.hp < 45; sim.feel(q, p, { aff: grave ? 14 : 5, trust: 7, resp: 7 }); p.rep += .5; if (grave) { sim.remember(q, 'saved', p, 7, `${p.name} nursed me when I was close to death.`); sim.deed(p, 'nursed the dying'); } sim.say(p, sim.rng.pick(['Hold still.', 'You will mend.', 'Drink this.']), 'leaf', 10, q); } },
  teach: { end(sim, p) { learn(p, 'teach', .015); for (const q of sim.members(sim.S(p))) { const a = age(sim, q); if (a >= 5 && a < 17 && Math.hypot(q.x - p.x, q.y - p.y) < 6) { const k = sim.rng.pick(D.SKILLS); q.sk[k] = Math.min(.5, q.sk[k] + .03 + p.sk.teach * .03); sim.feel(q, p, { aff: .6, resp: 1.2 }); const ax = sim.rng.pick(D.AXES); q.bel[ax] += (p.bel[ax] - q.bel[ax]) * .02; } } } },
  learn: { end(sim, p) { const k = sim.rng.pick(D.SKILLS); p.sk[k] = Math.min(.5, p.sk[k] + .015); } },
  look: { end(sim, p) { learn(p, 'explore', .02); sim.world.reveal(p.x, p.y, 6); sim.lookAround(p, p.x, p.y); p.needs.purpose = Math.min(100, p.needs.purpose + 4); } },
  patrol: { end(sim, p) { learn(p, 'guard', .012); sim.credit(p, .3); } },
  trade: { end(sim, p) { sim.marketDeal(p); } },
  caravan: { end(sim, p, s) { sim.caravanDeal(p, s.to); } },
  preach: { end(sim, p) { sim.sermon(p); } },
  tour: { end(sim, p) { sim.leaderTour(p); } },
  bucket: { start(sim, p) { sim.say(p, sim.rng.pick(['Water! Here!', 'Keep it from spreading!', 'Pass it along!']), 'drop', 25); }, end(sim, p, s) { const b = sim.b(s.b); if (b?.fire) { b.fire -= 9; sim.puff('steam', p.x, p.y); p.rep += .4; if (b.fire <= 0) sim.fireOut(b, p); } } },
  rest: { tick(sim, p, s, dt) { p.needs.energy = Math.min(100, p.needs.energy + dt * .06); p.hp = Math.min(100, p.hp + dt * .004); }, end(sim, p) { // whoever is nearby brings the sick food and water
    const S = sim.S(p), n = p.needs; if (n.hunger < 60) n.hunger = Math.min(100, n.hunger + 60 * Math.min(1, sim.takeFood(S, 1))); if (n.thirst < 70 && S.stock.water >= 1) { S.stock.water -= 1; n.thirst = 100; } } },
  sit: { end(sim, p) { p.needs.comfort = Math.min(100, p.needs.comfort + 4); } },
  play: { end(sim, p) { p.needs.social = Math.min(100, p.needs.social + 14); } },
  meetup: { start(sim, p, s) { const q = sim.get(s.id); if (q && !q.dead && !q.talk && Math.hypot(q.x - p.x, q.y - p.y) < 4) sim.interact(p, q, s.kind); } },
  steal: { end(sim, p, s) { sim.steal(p, s); } },
  attend: { tick(sim, p, s) { const g = sim.S(p).gather; if (!g || sim.t >= g.t1) s.e = s.d; else if (g.type === 'festival' && !sim.coarse && hash2(p.id, sim.t | 0) < .01) sim.say(p, null, 'note'); } },
  mourn: { end(sim, p) { p.needs.purpose = Math.min(100, p.needs.purpose + 3); } },
  pray: { end(sim, p) { p.needs.purpose = Math.min(100, p.needs.purpose + 10); p.needs.comfort = Math.min(100, p.needs.comfort + 5); if (p.bel.faith < .9) p.bel.faith += .01; } },
  eatOut: {}, wait: {},
};

export const Tasks = {
  takeFood(S, n) { for (const k of FOODS) if (S.stock[k] >= n) { S.stock[k] -= n; return k === 'meal' ? n * 1.15 : n; } return 0; },
  foodOf(S) { let n = 0; for (const k of FOODS) n += S.stock[k]; return n; },
  farmsOf(S) { return S._farms ||= this.buildings.filter(b => b.sett === S.id && b.type === 'farm' && b.done && !b.ruin); }, // refresh() clears it
  toolBonus(S) { return .75 + .5 * clamp(S.stock.tools / (S.pop * .4 + 1), 0, 1); },
  credit(p, v) { p.wealth += v * (this.S(p).laws.plots ? 1 : .35); },
  deed(p, k) { p.deeds[k] = (p.deeds[k] || 0) + 1; },
  pick(p, k, n) { if (p.carry && p.carry.k === k) p.carry.n += n; else { if (p.carry) this.S(p).stock[p.carry.k] += p.carry.n; p.carry = { k, n }; } },
  deposit(p) {
    const c = p.carry, S = this.S(p); if (!c) return; p.carry = null; let n = c.n; const food = FOODS.includes(c.k);
    if (food) { S.flow[p.job] = (S.flow[p.job] || 0) + n; S.made += n; p.needs.status = Math.min(100, p.needs.status + .8); p.needs.purpose = Math.min(100, p.needs.purpose + 1.6);
      if (S.laws.plots && p.home) { const b = this.b(p.home), keep = Math.min(n * (.25 + p.tr.greedy * .25), 40 - b.food); if (keep > 0) { b.food += keep; n -= keep; } } }
    const cap = S.cap || 420, have = food ? this.foodOf(S) : 0;
    S.stock[c.k] += food ? Math.max(0, Math.min(n, cap - have)) : c.k === 'water' ? Math.min(n, Math.max(0, 260 + S.has.cistern * 300 - S.stock.water)) : n;
    this.credit(p, n * ({ stone: .06, clay: .06, iron: .15, wood: .05, water: .02 }[c.k] || .05)); p.rep += .05; this.deed(p, food ? 'food brought in' : 'loads hauled');
  },

  ring(x, y, i, id = 0) { const a = i * 2.39996 + id, r = 1.5 + .62 * Math.sqrt(i); return this.world.nearestReach(x + Math.cos(a) * r, y + Math.sin(a) * r * .8); },
  storeSpot(p, S) { const b = this.b(S.pile) || S; const d = this.door(b); return this.world.nearestReach(d.x + p.off * 3, d.y + p.off * .8 + .2); },
  hearth(p, S) { const f = S.fires.length ? this.b(S.fires[p.id % S.fires.length]) : null; return f ? { x: f.x + .5, y: f.y + .5 } : { x: S.x, y: S.y }; },
  goHome(p) { const b = p.home && this.b(p.home); return b ? this.door(b) : null; },

  decide(p) {
    const S = this.S(p), n = p.needs, h = this.tod, a = age(this, p), rng = this.rng;
    if (p.stuck > 4) { const q = this.world.nearestReach(S.x, S.y); if (p.stuck > 8) { p.x = q.x; p.y = q.y; p.stuck = 0; } return plan('rest', 'Catching their breath', [act('sit', 30)]); }
    if (p.carry && p.carry.b) { const b = this.b(p.carry.b); if (!b || b.done) { S.stock[p.carry.k] += p.carry.n; p.carry = null; } else { const q = this.site(b, p); return plan('work', `Bringing ${p.carry.k} to the ${D.BUILD[b.type].n.toLowerCase()}`, [go(q.x, q.y), act('deliver', 6)]); } }
    if (p.exileTo) { const q = p.exileTo; p.exileTo = null; return plan('travel', 'Walking away from the settlement', [go(q.x, q.y), act('sit', 60)], { away: 1 }); }
    if (a < 7 && (n.hunger < 55 || n.thirst < 55) && this.foodOf(S) > 2) { // small children are fed where they live
      const q = this.goHome(p) || this.ring(S.x, S.y, p.id % 14), h2 = p.home || null; return plan('need', 'Being fed', [go(q.x, q.y), act('fed', 20, { in: h2 })]); }
    if (n.thirst < 22) return this.drinkPlan(p, S);
    if (n.hunger < 20) { const e = this.eatPlan(p, S); if (e) return e; }
    if (S.burning && a > 13 && p.hp > 40 && rng.chance(.5 + p.tr.brave * .5)) { const b = this.b(S.burning); if (b?.fire > 0) { const q = this.site(b, p), w = S.has.well ? this.door(this.b(S.first.well)) : this.storeSpot(p, S); return plan('alarm', 'Fighting the fire', [go(w.x, w.y), act('wait', 6), go(q.x, q.y), act('bucket', 16, { b: b.id })]); } }
    if ((p.ill && p.ill.sev > 35) || p.hp < 32) { const inf = S.has.infirmary ? this.b(S.first.infirmary) : null, q = inf ? this.door(inf) : this.goHome(p) || this.ring(S.x, S.y, p.id % 20); if (n.thirst < 25 && S.stock.water < 2) return this.drinkPlan(p, S); if (n.hunger < 20 && this.foodOf(S) < 2) { const e = this.eatPlan(p, S); if (e) return e; } return plan('rest', p.ill ? `Sick in bed with ${p.ill.k}` : 'Recovering', [go(q.x, q.y), act('rest', 150, { in: inf ? inf.id : p.home || null })]); }
    const g = S.gather;
    if (g && this.t > g.t0 - 50 && this.t < g.t1 - 15 && (!g.ids || g.ids.includes(p.id)) && a > 3) { const i = this.members(S).indexOf(p), q = this.ring(g.x, g.y, 2 + i % 90); return plan('gather', g.label, [go(q.x, q.y), act('attend', g.t1 - this.t, { g: g.type })]); }
    const bed = 21.2 + p.tr.social * 1.3 - (a < 12 ? 1.6 : 0) - (S.laws.curfew ? .8 : 0), wake = 6.4 - p.tr.diligent * 1.1 + (a > 60 ? -.5 : 0);
    if (h >= bed || h < wake || n.energy < 7) return this.sleepPlan(p, S, h, wake);
    if (p.carry) { const q = this.storeSpot(p, S); return plan('work', `Carrying ${p.carry.k} to the store`, [go(q.x, q.y), act('drop', 6)]); }
    if (n.thirst < 48) return this.drinkPlan(p, S);
    const meal = (h < 8.5 || (h > 11.5 && h < 13.5) || (h > 17.5 && h < 19.5)) ? 64 : 42;
    if (n.hunger < meal) { const e = this.eatPlan(p, S); if (e) return e; }
    if (a < 5) return this.toddler(p, S);
    if (a < 13) return this.childDay(p, S, h);
    const sabbath = S.laws.holy && this.day % 9 === 0;
    if (h < 17.2 && !sabbath && !(a > 73 && p.id % 3)) { const w = this.workPlan(p, S, a); if (w) { w.steps.length && p.tr.diligent < .25 && rng.chance(.3) ? w.steps.unshift(act('sit', 50)) : 0; return w; } }
    return this.leisure(p, S, a, h);
  },

  drinkPlan(p, S) {
    const opt = []; const near = (x, y) => Math.hypot(x - p.x, y - p.y);
    if (S.stock.water >= 1) { const q = this.storeSpot(p, S); opt.push([near(q.x, q.y), q, 1]); }
    if (p.home && S.wells.length && S.stock.water > 12) { const q = this.door(this.b(p.home)); opt.push([near(q.x, q.y), q, 1]); }
    for (const id of S.wells) { const q = this.door(this.b(id)); opt.push([near(q.x, q.y) - 2, { x: q.x + p.off, y: q.y }, 0, 1]); }
    let b = null, bd = 1e9; for (const f of this.world.fresh) { const d = near(f.x, f.y); if (d < bd && this.world.cost[(f.y | 0) * W + (f.x | 0)] > 0) { bd = d; b = f; } } if (b) opt.push([bd + 3 + (this.weather.drought > 25 ? 15 : 0), b, 0]);
    opt.sort((a, b) => a[0] - b[0]); const o = opt[p.stuck % Math.max(1, opt.length)] || [0, S, 0];
    return plan('need', o[2] ? 'Going for a drink from the barrels' : o[3] ? 'Drawing water at the well' : 'Going to drink fresh water', [go(o[1].x, o[1].y), act('drink', 10, { store: o[2], fx: o[1].fx ?? 0 })]);
  },
  eatPlan(p, S) {
    const h = p.home && this.b(p.home), food = this.foodOf(S);
    if (h && h.food >= 1) { const q = this.door(h); return plan('need', 'Eating at home', [go(q.x, q.y), act('eat', 24, { home: 1, in: h.id })]); }
    const late = S.laws.work && p.job === 'none' && age(this, p) > 16;
    if (food >= (late ? S.pop : 1)) { const q = this.storeSpot(p, S), f = this.hearth(p, S), r = this.ring(f.x, f.y, p.id % 14); return plan('need', 'Getting something to eat', [go(q.x, q.y), act('wait', 4), go(r.x, r.y), act('eat', 24)]); }
    // the store is bare: beg, steal, or go hungry into the trees
    const m = this.members(S);
    if (p.needs.hunger < 38) {
      const giver = m.filter(q => q !== p && q.home && q.home !== p.home && this.b(q.home)?.food >= 4 && p.rel[q.id] && p.rel[q.id].aff > 10).sort((a, b) => p.rel[b.id].aff - p.rel[a.id].aff)[0];
      if (giver && p.tr.honest > .3 && this.rng.chance(.6)) return plan('social', `Asking ${giver.name} for food`, [{ k: 'meet', id: giver.id }, act('meetup', 20, { id: giver.id, kind: 'beg' })]);
      if (p.tr.honest < .45 && p.needs.hunger < 30) { const b = this.buildings.filter(b => b.sett === S.id && b.food > 3 && b.id !== p.home)[0]; if (b) { const q = this.door(b); return plan('crime', 'Slipping toward a house that is not theirs', [go(q.x, q.y), act('steal', 14, { b: b.id })]); } }
    }
    const nd = this.findNode(p, S, ['fruit', 'berry', 'palm'], n => n.food >= 1, true); if (nd) return plan('need', 'Searching for wild fruit', [go(nd.ax, nd.ay), act('eat', 30, { wild: nd.id })]);
    return null;
  },
  sleepPlan(p, S, h, wake) {
    const b = p.home && this.b(p.home), mins = ((h > 12 ? 24 - h : -h) + wake) * 60 + this.rng.range(0, 30), d = Math.max(90, mins);
    if (b) { const q = this.door(b); return plan('sleep', 'Going home to sleep', [go(q.x, q.y), act('sleep', d, { in: b.id })]); }
    const f = this.hearth(p, S), q = this.ring(f.x, f.y, 1 + p.id % 24); return plan('sleep', 'Sleeping by the fire', [go(q.x, q.y), act('sleep', d)]);
  },
  toddler(p, S) {
    const m = this.get(p.mother), q = m && !m.dead && m.sett === p.sett ? m : this.get(p.father), c = this.goHome(p) || this.ring(S.x, S.y, p.id % 12);
    if (q && !q.dead && !q.plan?.away && this.rng.chance(.3) && Math.hypot(q.x - S.x, q.y - S.y) < 12) return plan('play', `Toddling after ${q.name}`, [{ k: 'meet', id: q.id }, act('play', 30)]);
    const r = this.world.nearestReach(c.x + this.rng.range(-2, 2), c.y + this.rng.range(0, 2)); return plan('play', 'Playing in the dirt', [go(r.x, r.y), act('play', 50)]);
  },
  childDay(p, S, h) {
    const rng = this.rng;
    if (S.has.school && h > 8 && h < 14) { const b = this.b(S.first.school), q = this.door(b), t = this.ring(q.x, q.y + 2.2, p.id % 16); return plan('school', 'At lessons', [go(t.x, t.y), act('learn', 120)]); }
    if (h < 15 && rng.chance(.3 + p.tr.diligent * .3) && age(this, p) > 8) { const nd = this.findNode(p, S, ['berry', 'fruit'], n => n.food >= 3); if (nd && nd.d < 18) return plan('work', 'Picking berries', [go(nd.ax, nd.ay), act('gather', 40, { n: nd.id, r: 'food' }), ...this.toStore(p, S)]); }
    const pals = this.members(S).filter(q => q !== p && age(this, q) < 14 && age(this, q) > 4 && !q.inside), q = pals.length && rng.pick(pals);
    if (q && rng.chance(.6)) return plan('play', `Playing with ${q.name}`, [{ k: 'meet', id: q.id }, act('meetup', 30, { id: q.id, kind: 'play' }), act('play', 30)]);
    const r = this.world.nearestReach(S.x + rng.range(-7, 7), S.y + rng.range(-5, 6)); return plan('play', rng.pick(['Chasing crabs', 'Playing at shipwrecks', 'Climbing things they should not']), [go(r.x, r.y), act('play', 40)]);
  },
  toStore(p, S) { const q = this.storeSpot(p, S); return [go(q.x, q.y), act('drop', 6)]; },

  // nearest useful resource, measured by walking distance from the settlement
  findNode(p, S, kinds, ok, wild = false) {
    const w = this.world; let best = null, bs = 1e9;
    for (const [d, id] of w.nearList(S.x, S.y, kinds)) {
      if (d > (wild ? 70 : 52) || d - 4.5 > bs) break; // nearest first, and nothing further on could score better
      const n = w.nodes[id]; if (n.gone || !ok(n)) continue; const o = (n.y | 0) * W + (n.x | 0); if (!w.explored[o] || w.block[o]) continue;
      const s = d + Math.hypot(n.x - p.x, n.y - p.y) * .5 + hash2(id, p.id + this.day) * 9 - n.food * .3; if (s < bs) { bs = s; best = n; best._d = d; }
    }
    if (!best) return null; const q = w.nearestReach(best.x + (p.x < best.x ? -.7 : .7), best.y + .25); return { id: best.id, x: best.x, y: best.y, ax: q.x, ay: q.y, d: best._d };
  },

  workPlan(p, S, a) {
    const f = this['job_' + p.job]; let r = f ? f.call(this, p, S, a) : null;
    if (!r && p.job !== 'none') r = this.job_builder(p, S, a) || (this.foodOf(S) < S.cap * .8 ? this.job_forager(p, S, a) : null);
    return r;
  },
  job_forager(p, S) {
    const nd = (this.foodOf(S) < S.pop * 1.5 || this.rng.chance(.72)) ? null : S.stock.fiber < 30 || S.stock.herbs < 12 ? this.findNode(p, S, S.stock.herbs < 8 ? ['herb'] : ['reed', 'herb'], n => n.res >= 2) : null;
    if (nd) return plan('work', this.world.nodes[nd.id].k === 'herb' ? 'Gathering herbs' : 'Cutting reeds for fibre', [go(nd.ax, nd.ay), act('gather', 45, { n: nd.id, r: 'res' }), ...this.toStore(p, S)]);
    const a = this.findNode(p, S, ['fruit', 'berry', 'palm'], n => n.food >= 4); if (!a) return null;
    return plan('work', `Gathering ${{ fruit: 'fruit', berry: 'berries', palm: 'coconuts' }[this.world.nodes[a.id].k]}`, [go(a.ax, a.ay), act('gather', 50, { n: a.id, r: 'food' }), ...this.toStore(p, S)]);
  },
  job_fisher(p, S) {
    const w = this.world, calm = this.weather.k !== 'storm';
    if (S.has.dock && calm && (p.id % 3 || p.sk.fish > .6)) { const b = this.b(S.first.dock), out = b.ground[(p.id + this.day) % b.ground.length], d = this.door(b); return plan('work', 'Fishing from a boat', [go(d.x, d.y), { k: 'sail', x: out.x, y: out.y, from: b.id }, act('fish', 110), { k: 'sail', x: b.wx, y: b.wy, land: { x: d.x, y: d.y } }, ...this.toStore(p, S)]); }
    const f = w.field(S.x, S.y); let b = null, bs = 1e9; for (const s of w.fish) { const o = (s.y | 0) * W + (s.x | 0), d = f[o]; if (d > 60 || !w.explored[o] || !w.cost[o]) continue; const q = d - s.n * .5 + hash2(s.id, p.id) * 8; if (q < bs) { bs = q; b = s; } }
    if (!b) return null; const q = w.nearestWalk(b.x + (b.fx ? 0 : p.off * 4), b.y + (b.fy ? 0 : p.off * 4));
    return plan('work', b.sea ? 'Fishing in the surf' : 'Fishing the river', [go(q.x, q.y), act('fish', 100, { f: b.id, fx: b.fx }), ...this.toStore(p, S)]);
  },
  job_hunter(p, S) {
    const f = this.world.field(S.x, S.y); let b = null, bs = 1e9;
    for (const a of this.animals) { if (!'deer boar goat fowl turtle'.includes(a.k)) continue; const o = (a.y | 0) * W + (a.x | 0), d = f[o]; if (d > 70 || !this.world.explored[o]) continue; const q = d * .5 + Math.hypot(a.x - p.x, a.y - p.y) - { deer: 14, boar: 8, goat: 9, fowl: 0, turtle: 3 }[a.k]; if (q < bs) { bs = q; b = a; } }
    if (!b) return null; return plan('work', `Hunting a ${b.k === 'fowl' ? 'jungle fowl' : b.k}`, [{ k: 'chase', an: b.id }, act('hunt', 20, { an: b.id }), ...this.toStore(p, S)]);
  },
  job_farmer(p, S) {
    const fs = this.farmsOf(S); if (!fs.length) return null;
    const ripe = fs.filter(b => b.crop.st === 2), idle = fs.filter(b => b.crop.st === 0 && this.season < 3), b = ripe.length ? ripe[p.id % ripe.length] : idle.length ? idle[p.id % idle.length] : this.season < 3 ? fs[(p.id + (this.t / 180 | 0)) % fs.length] : null; if (!b) return null;
    const q = this.world.nearestReach(b.x + this.rng.range(.3, b.w - .3), b.y + this.rng.range(.4, b.h - .3));
    return b.crop.st === 2 ? plan('work', 'Bringing in the harvest', [go(q.x, q.y), act('harvest', 45, { b: b.id }), ...this.toStore(p, S)]) : plan('work', b.crop.st ? 'Weeding and watering the field' : 'Breaking ground and sowing', [go(q.x, q.y), act('till', 100, { b: b.id })]);
  },
  job_carrier(p, S) {
    if (S.stock.water > 230 + S.has.cistern * 280) return this.job_builder(p, S) || this.job_woodcutter(p, S);
    let q; if (S.wells.length) { const b = this.b(S.wells[p.id % S.wells.length]); q = this.door(b); } else { const f = this.world.field(S.x, S.y); let bs = 1e9; for (const c of this.world.fresh) { const o = (c.y | 0) * W + (c.x | 0), d = f[o] + hash2(c.x, p.id) * 3; if (d < bs && this.world.cost[o]) { bs = d; q = c; } } }
    if (!q) return null; return plan('work', 'Fetching water', [go(q.x, q.y), act('fill', 14, { fx: q.fx ?? 0 }), ...this.toStore(p, S)]);
  },
  job_woodcutter(p, S) {
    if ((this.s.flags.salvage ?? 46) > 0 && S.id === 0 && this.rng.chance(.65)) { const w = this.world.wreck, q = this.ring(w.lx, w.ly, p.id % 6); return plan('work', 'Salvaging the wreck', [go(q.x, q.y), act('salvage', 50), ...this.toStore(p, S)]); }
    const n = this.findNode(p, S, ['broad', 'jungle', 'pine', 'palm'], n => n.wood >= 2); if (!n) return null; return plan('work', 'Felling a tree', [go(n.ax, n.ay), act('chop', 65, { n: n.id, fx: n.x > n.ax ? 1 : -1 }), ...this.toStore(p, S)]);
  },
  job_miner(p, S) {
    const w = S.want, st = S.stock, f = this.s.flags; const kinds = (w.iron > st.iron && f.iron) ? ['iron'] : (w.clay || 0) - st.clay > (w.stone || 0) - st.stone ? ['clay'] : ['stone'];
    const n = this.findNode(p, S, kinds, n => n.res >= 3, true) || this.findNode(p, S, ['stone', 'clay'], n => n.res >= 3, true); if (!n) return null; const k = this.world.nodes[n.id].k;
    return plan('work', { stone: 'Breaking stone', clay: 'Digging clay', iron: 'Digging ore' }[k], [go(n.ax, n.ay), act('mine', 70, { n: n.id, fx: n.x > n.ax ? 1 : -1 }), ...this.toStore(p, S)]);
  },
  job_builder(p, S) {
    const pr = S.projects.map(i => this.b(i)).filter(b => b && !b.done);
    for (let k = 0; k < pr.length; k++) {
      const b = pr[(k + (pr.length > 1 && p.id % 3 === 0 ? 1 : 0)) % pr.length], q = this.site(b, p), nm = D.BUILD[b.type].n.toLowerCase();
      if (b.lab < this.labourCap(b) - 1) return plan('work', `Building the ${nm}`, [go(q.x, q.y), act('build', 90, { b: b.id, fx: b.x + b.w / 2 > q.x ? 1 : -1 })]);
      for (const m in b.need) if ((b.got[m] || 0) + this.inbound(b, m) < b.need[m] && S.stock[m] >= 1) { const s = this.storeSpot(p, S); return plan('work', `Hauling ${m} for the ${nm}`, [go(s.x, s.y), act('take', 5, { b: b.id, m }), go(q.x, q.y), act('deliver', 6), act('build', 50, { b: b.id, fx: b.x + b.w / 2 > q.x ? 1 : -1 })]); }
    }
    const dm = this.damaged(S); if (dm) { const q = this.site(dm, p); return plan('work', `Repairing the ${D.BUILD[dm.type].n.toLowerCase()}`, [go(q.x, q.y), act('build', 90, { b: dm.id })]); }
    return S.stock.wood < S.want.wood + 20 ? this.job_woodcutter(p, S) : null;
  },
  craftWant(S) { const st = S.stock; return st.tools < S.pop * .4 && st.wood >= 6 ? 'tools' : st.fiber >= 4 && st.cloth < S.pop * .5 ? 'cloth' : st.wood > S.want.wood + 25 ? 'goods' : st.wood >= S.want.wood && st.tools < S.pop ? 'tools' : null; },
  damaged(S) { return this.buildings.find(b => b.sett === S.id && b.done && !b.ruin && !b.fire && b.hp < b.max * .8 && b.type !== 'pile' && b.type !== 'farm'); },
  job_crafter(p, S) {
    const shop = S.has.smithy && S.stock.iron > 1 ? S.first.smithy : S.has.workshop ? S.first.workshop : null, b = shop && this.b(shop), q = b ? this.ring(b.x + b.w / 2, b.y + b.h + .6, p.id % 3) : this.ring(S.x, S.y, 3 + p.id % 8);
    const m = this.craftWant(S); if (!m) return null;
    return plan('work', { tools: 'Making tools', cloth: 'Weaving cloth', goods: 'Carving household goods' }[m], [go(q.x, q.y), act('craft', 100, { m, shop: b ? 1 : 0 })]);
  },
  job_cook(p, S) { const raw = this.foodOf(S) - S.stock.meal; if (raw < 8 || S.stock.meal > S.pop * 2) return raw < S.pop ? this.job_forager(p, S) : null; const f = this.hearth(p, S), q = this.ring(f.x, f.y, p.id % 4); return plan('work', 'Cooking for everyone', [go(q.x, q.y), act('cook', 75, { fx: f.x > q.x ? 1 : -1 })]); },
  job_healer(p, S) {
    const s = this.members(S).filter(q => q !== p && (q.ill || q.inj && q.inj.sev > 8 || q.hp < 50)).sort((a, b) => a.hp - b.hp)[0];
    if (s) return plan('work', `Tending ${s.name}`, [{ k: 'meet', id: s.id }, act('heal', 40, { id: s.id })]);
    if (S.stock.herbs < 25) { const n = this.findNode(p, S, ['herb'], n => n.res >= 2); if (n) return plan('work', 'Gathering herbs', [go(n.ax, n.ay), act('gather', 45, { n: n.id, r: 'res' }), ...this.toStore(p, S)]); } return null;
  },
  job_teacher(p, S) { const b = S.has.school && this.b(S.first.school), q = b ? this.door(b) : this.ring(S.x, S.y, 4); return this.tod < 14 ? plan('work', 'Teaching the children', [go(q.x, q.y), act('teach', 110)]) : null; },
  job_explorer(p, S) {
    const w = this.world, f = w.field(S.x, S.y), r = this.rng; let b = null, bs = 1e9; const left = this.tod < 13; if (this.day % 2 !== p.id % 2 && Math.hypot(p.x - S.x, p.y - S.y) < 15) return null; if (!left && Math.hypot(p.x - S.x, p.y - S.y) < 15) return null;
    for (let k = 0; k < 70; k++) { const x = r.int(3, W - 4), y = r.int(3, 116), o = y * W + x; if (w.explored[o] || !w.reach[o] || f[o] > 1e8) continue; const d = f[o] * .8 + Math.hypot(x - p.x, y - p.y); if (d < bs) { bs = d; b = { x: x + .5, y: y + .5 }; } }
    if (!b) { const u = w.pois.filter(q => q.found); const q = u.length ? r.pick(u) : null; if (q && r.chance(.4) && q.k !== 'den') return plan('work', `Surveying ${q.name}`, [go(q.x, q.y), act('look', 60)]); return null; }
    return plan('work', 'Exploring unknown ground', [go(b.x, b.y), act('look', 30)]);
  },
  job_guard(p, S) { const r = this.rng, pan = this.animals.find(a => a.k === 'panther' && Math.hypot(a.x - S.x, a.y - S.y) < 26); if (pan && p.tr.brave > .4) return plan('work', 'Hunting the panther', [{ k: 'chase', an: pan.id }, act('hunt', 20, { an: pan.id })]); const t = S.has.tower && r.chance(.4) ? this.door(this.b(S.first.tower)) : this.world.nearestReach(S.x + Math.cos(r.range(0, 6.3)) * 13, S.y + Math.sin(r.range(0, 6.3)) * 10); return plan('work', 'On patrol', [go(t.x, t.y), act('patrol', 50)]); },
  job_trader(p, S) {
    const o = this.setts.filter(q => q !== S && !q.gone && q.pop && q.opinion?.[S.id] > -60)[0];
    if (o && this.tod < 11 && this.day % 3 === p.id % 3) { const q = this.storeSpot(p, o), c = this.storeSpot(p, S); return plan('travel', `Taking goods to ${o.name}`, [go(c.x, c.y), act('wait', 8), go(q.x, q.y), act('caravan', 50, { to: o.id }), go(c.x, c.y), act('wait', 5)]); }
    const b = S.has.market && this.b(S.first.market); if (!b) return null; const q = this.ring(b.x + b.w / 2, b.y + b.h + .4, p.id % 4); return plan('work', 'Minding a stall', [go(q.x, q.y), act('trade', 80)]);
  },
  job_priest(p, S) { const b = S.has.temple && this.b(S.first.temple), q = b ? this.door(b) : this.ring(S.x, S.y, 5); return plan('work', 'Speaking to those who will listen', [go(q.x, q.y), act('preach', 100)]); },
  job_leader(p, S) { const pr = S.projects.length && this.b(this.rng.pick(S.projects)), q = pr && this.rng.chance(.5) ? this.site(pr, p) : this.rng.chance(.5) ? this.storeSpot(p, S) : this.ring(S.x, S.y, this.rng.int(2, 20)); return plan('work', 'Making the rounds', [go(q.x, q.y), act('tour', 60)]); },

  leisure(p, S, a, h) {
    const r = this.rng, n = p.needs, opts = [], add = (w, f) => opts.push([w * r.range(.6, 1.4), f]);
    const meet = (q, kind, label) => () => plan('social', label, [{ k: 'meet', id: q.id }, act('meetup', 45, { id: q.id, kind })]);
    const ok = q => q && !q.dead && q.sett === p.sett && !q.plan?.away && q.act !== 'sleep';
    const love = p.love && this.get(p.love); if (ok(love) && a >= 18) add(1.1 + p.tr.romantic * 1.6 + (p.spouse ? -.7 : .3), meet(love, 'court', `Looking for ${love.name}`));
    const sp = p.spouse && this.get(p.spouse); if (ok(sp)) add(.9, meet(sp, 'spouse', `Spending time with ${sp.name}`));
    let fr = null, fb = 12, foe = null, rs = 35; for (const id in p.rel) { const x = p.rel[id], q = this.get(+id); if (x.aff > fb && ok(q) && r.chance(.6)) { fb = x.aff; fr = q; } if (x.res > rs && ok(q)) { rs = x.res; foe = q; } }
    if (fr) add(.5 + p.tr.social + (60 - n.social) / 60, meet(fr, null, `Visiting ${fr.name}`));
    if (foe) { add(p.tr.hot * .9 * rs / 60, meet(foe, 'argue', `Going to have it out with ${foe.name}`)); add(p.tr.kind * (1 - p.tr.stubborn) * .7, meet(foe, 'reconcile', `Going to make peace with ${foe.name}`)); }
    const kid = p.kids.map(i => this.get(i)).find(q => ok(q) && age(this, q) < 12); if (kid) add(.7 + p.tr.kind * .5, meet(kid, 'care', `With ${kid.name}`));
    const old = [p.mother, p.father].map(i => i && this.get(i)).find(q => ok(q) && age(this, q) > 58); if (old && a > 16) add(.5 + p.tr.kind * .4, meet(old, 'care', `Looking in on ${old.name}`));
    for (const id in p.rel) if (p.rel[id].debt < -2 && p.wealth > -p.rel[id].debt) { const q = this.get(+id); if (ok(q)) { add(p.tr.honest * 1.2, meet(q, 'repay', `Going to repay ${q.name}`)); break; } }
    const lead = S.leader && this.get(S.leader); if (a >= 18 && p.amb === 'lead' && lead !== p) { const m = this.members(S), q = m.length && r.pick(m); if (q && q !== p && ok(q) && age(this, q) >= 18) add(.8 * p.tr.ambitious, meet(q, 'campaign', `Winning over ${q.name}`)); }
    if (p.tr.honest < .3 && p.tr.greedy > .6 && h > 19 && r.chance(S.laws.curfew ? .01 : .035) && a > 15) { const b = this.buildings.find(b => b.sett === S.id && b.id !== p.home && (b.food > 5 || b.residents?.some(i => this.get(i).wealth > 15))); if (b) { const q = this.door(b); add(4, () => plan('crime', 'Out after dark, and not for the air', [go(q.x, q.y), act('steal', 14, { b: b.id })])); } }
    if (this.graves.length && r.chance(.1)) { const g = this.graves.find(g => g.x != null && (g.id === p.spouse || g.id === p.mother || g.id === p.father || p.kids.includes(g.id))); if (g && this.b(g.b)?.sett === S.id) { const q = this.world.nearestReach(g.x, g.y + .6); add(1.4, () => plan('mourn', `At the grave of ${this.get(g.id).name}`, [go(q.x, q.y), act('mourn', 60)])); } }
    if (S.has.temple && p.creed != null) { const b = this.b(S.first.temple), q = this.ring(b.x + b.w / 2, b.y + b.h + .8, p.id % 9); add(.3 + Math.max(0, p.bel.faith), () => plan('pray', 'Praying at the temple', [go(q.x, q.y), act('pray', 60)])); }
    if (S.has.market && p.wealth > 3 && h < 20) { const b = this.b(S.first.market), q = this.ring(b.x + b.w / 2, b.y + b.h + .6, 2 + p.id % 8); add(.35 + p.tr.greedy * .3, () => plan('trade', 'Browsing the market', [go(q.x, q.y), act('trade', 50)])); }
    const f = this.hearth(p, S), q = this.ring(f.x, f.y, r.int(0, 15)); add(.75, () => plan('rest', 'Sitting by the fire', [go(q.x, q.y), act('sit', 70)]));
    const w = this.world.nearestReach(S.x + r.range(-14, 14), S.y + r.range(-8, 9)); add(.25 + p.tr.curious * .3, () => plan('rest', r.pick(['Walking to clear their head', 'Watching the sea', 'Looking at the stars']), [go(w.x, w.y), act('sit', 45)]));
    opts.sort((a, b) => b[0] - a[0]); return opts[0][1]();
  },
};
