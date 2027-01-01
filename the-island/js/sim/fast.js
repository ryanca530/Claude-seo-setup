// A day at a time. For long jumps the same people do the same jobs under the same yields, prices, laws and tempers,
// but nobody is walked along a path: each person's day is settled in one go and the usual daily systems run after it.
import { clamp, hash2 } from './rng.js';
import { W } from './world.js';
import * as D from './data.js';
import { age, full } from './people.js';
import { ACT, FOODS } from './tasks.js';

const learn = (p, k, v) => { p.sk[k] = Math.min(1, p.sk[k] + v * (1.05 - p.sk[k])); };
const WALK = 1.3 / .19; // minutes for each tile of travel
const trips = (d, work) => clamp(500 / (work + 2 * d * WALK), .7, 5);

export const Fast = {
  // One slice of a long jump: call until it returns true. Starts and ends on ordinary ticks.
  advance(end) {
    if (this.t >= end) { this.fastEnd(); return true; }
    const was = this.coarse; this.coarse = true;
    const dawn = Math.floor(this.tod) === 4 && this.t % 60 < 10;
    if (dawn && end - this.t >= D.DAY) { if (!this._fast) this.fastBegin(); this.fastDay(); } else { this.fastEnd(); this.step(10); }
    this.coarse = was; if (this.t >= end) { this.fastEnd(); return true; } return false;
  },
  runFast(days) { const end = this.t + days * D.DAY; while (!this.advance(end)); this.settle(); },
  fastBegin() { this._fast = 1; for (const p of this.living) { if (p.carry) { this.S(p).stock[p.carry.k] += p.carry.n; p.carry = null; } p.plan = null; p.path = null; p.talk = null; p.boat = 0; p.inside = null; p.near = null; p.exileTo = null; if (p.act !== 'carried') p.act = 'idle'; } for (const S of this.setts) if (S.gather) { S.queue.unshift({ type: S.gather.type, label: S.gather.label, data: S.gather.data, ids: S.gather.ids, len: S.gather.len, crime: S.gather.crime, why: S.gather.why, at: S.gather.at }); S.gather = null; } },
  fastEnd() { if (!this._fast) return; this._fast = 0; for (const p of this.living) { p.plan = null; p.path = null; p.pi = 0; p.eta = 0; p.stuck = 0; p.cd = 0; p.act = 'idle'; p.lastChat = this.t - 60; const b = p.home && this.b(p.home), S = this.S(p), q = b ? this.door(b) : this.ring(S.x, S.y, p.id % 24); p.x = q.x; p.y = q.y; p.inside = b ? b.id : null; } for (const p of this.living) if (p.babe) { const m = this.get(p.babe); if (m && !m.dead) { p.x = m.x; p.y = m.y; p.inside = m.inside; } } },

  // Everybody within reach of somebody. During a long jump positions mean nothing, so draw a handful from the settlement.
  around(p, r, n = 8) {
    const m = this.members(this.S(p)); if (!this._fast) return m.filter(q => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < r);
    const out = []; for (let i = 0; i < n && m.length > 1; i++) { const q = m[Math.floor(this.rng.next() * m.length)]; if (q !== p && !q.dead && !out.includes(q)) out.push(q); } return out;
  },

  fastDay() {
    this._from?.clear();
    const L = this.living, r = this.rng;
    for (let h = 0; h < 24; h++) { this.t += 60; this.weatherHour(); if (this.anyFire) { this.fireHour(); this.fastBuckets(); } }
    this.healthDay();
    const G = new Map(); // who spends the day beside whom
    for (const p of L) { if (p.dead) continue; const b = p.home && this.b(p.home); if (b) { p.x = b.x + .5; p.y = b.y + b.h + .5; } if (p.babe && age(this, p) >= 1.6) { p.babe = null; p.act = 'idle'; } const k = p.sett + p.job; let g = G.get(k); if (!g) G.set(k, g = []); g.push(p); }
    const build = new Map();
    for (const p of L) { if (p.dead) continue; this.fastNeeds(p); if (p.dead) continue; const S = this.S(p), well = p.hp > 32 && !(p.ill && p.ill.sev > 35), a = age(this, p); if (well && a >= 13 && !(S.laws.holy && this.day % 9 === 0)) this.fastWork(p, S, build); }
    for (const p of L) if (!p.dead && age(this, p) > 4) this.fastSocial(p, G);
    for (const S of this.setts) if (!S.gone) this.fastGather(S);
    this.fastTread(); this.beastDay(); this.mayDie();
    this.daily(); this.mayDie();
  },
  mayDie() { if (this._died) { this.living = this.living.filter(p => !p.dead); this._died = false; } },

  fastNeeds(p) {
    const S = this.S(p), n = p.needs, h = p.home && this.b(p.home), r = this.rng; let need = .97, got = 0;
    if (h && h.food > 0) { const q = Math.min(h.food, need); h.food -= q; got += q; } for (const k of FOODS) { if (got >= need) break; const q = Math.min(S.stock[k], (need - got) * (S.laws.ration ? .75 : 1)); S.stock[k] -= q; got += S.laws.ration ? q / .75 : q; } if (got < .5 && r.chance(.6)) got += .4;
    n.hunger = got >= .94 ? n.hunger + (58 + p.off * 30 - n.hunger) * .6 : Math.max(0, n.hunger - 62 * (1 - got)); if (got < .1) p.stuckFood = (p.stuckFood || 0) + 1; else p.stuckFood = 0;
    if (n.hunger <= 0) { p.hp -= 12; if (p.hp <= 0) { this.die(p, 'of hunger'); return; } }
    S.stock.water = Math.max(0, S.stock.water - 1.3); n.thirst = 60; n.energy = 78; n.social = Math.max(0, n.social - 13 - p.tr.social * 18); if (h) n.comfort = clamp(n.comfort + 5, 0, 100); else n.comfort = Math.max(0, n.comfort - 6);
  },

  // the nearest stand of something, and how far it is to walk there
  fastNode(S, kinds, ok) { const w = this.world, L = w.nearList(S.x, S.y, kinds), M = this._from ||= new Map(), key = S.id + kinds.join(); for (let i = M.get(key) || 0; i < L.length; i++) { const d = L[i][0], id = L[i][1], n = w.nodes[id], o = (n.y | 0) * W + (n.x | 0); if (n.gone || !w.explored[o] || w.block[o] || !ok(n)) continue; M.set(key, i); n._d = d; return n; } M.set(key, L.length); return null; },
  fastTake(S, p, kinds, res, want) { let got = 0, guard = 0; while (got < want && guard++ < 6) { const n = this.fastNode(S, kinds, n => n[res] >= 2); if (!n) break; const g = Math.min(n[res], want - got); n[res] -= g; got += g; if (res === 'wood' && n.wood < .5) { n.gone = this.day + 1; n.wood = 0; n.food = 0; } } return got; },

  fastWork(p, S, B) {
    const r = this.rng, st = S.stock, tb = this.toolBonus(S), sk = p.sk, give = (k, n) => { if (n > 0) { p.carry = { k, n }; this.deposit(p); } }; let j = p.job;
    if (j === 'carrier' && st.water > 230 + S.has.cistern * 280) j = 'builder'; if (j === 'miner' && !((S.want.stone || 0) > st.stone || (S.want.clay || 0) > st.clay || (S.want.iron || 0) > st.iron)) j = st.stone < 60 || st.clay < 40 ? 'miner' : 'builder';
    switch (j) {
      case 'fisher': { const dock = S.has.dock, n = Math.round((dock ? 1.55 : 1.9) * (4.5 + sk.fish * 9) * (dock ? 1.45 : .8) * tb * this.yieldOf(S, 'fish') * r.range(.7, 1.25) * (this.weather.k === 'storm' ? .4 : 1)); learn(p, 'fish', .024); give('fish', n); break; }
      case 'hunter': { learn(p, 'hunt', .04); const A = this.animals.filter(a => 'deer boar goat fowl turtle'.includes(a.k)); if (!A.length) break; for (let i = 0; i < 2; i++) if (r.chance(.35 + sk.hunt * .5)) { const a = r.pick(A), x = this.animals.indexOf(a); if (x < 0) continue; this.animals.splice(x, 1); give('meat', { deer: 18, boar: 20, goat: 13, fowl: 5, turtle: 9 }[a.k]); } else if (r.chance(.03)) this.hurt(p, 'a boar gore', r.range(18, 45), 'killed by a wild boar'); break; }
      case 'forager': { learn(p, 'forage', .03); const n = this.fastNode(S, ['fruit', 'berry', 'palm'], n => n.food >= 4); if (n) give('fruit', Math.round(this.fastTake(S, p, ['fruit', 'berry', 'palm'], 'food', Math.min(3, trips(n._d, 60)) * (5 + sk.forage * 6)))); if (st.fiber < 50) give('fiber', this.fastTake(S, p, ['reed'], 'res', 3 + sk.forage * 3)); if (st.herbs < 25) give('herbs', this.fastTake(S, p, ['herb'], 'res', 2 + sk.forage * 2)); break; }
      case 'farmer': { const F = this.farmsOf(S); if (!F.length) { j = 'builder'; } else { learn(p, 'farm', .05); for (let i = 0; i < 5; i++) { const ripe = F.find(b => b.crop.st === 2), idle = this.season < 3 && F.find(b => b.crop.st === 0), b = ripe || idle || F[(p.id + i + this.day) % F.length], s = { b: b.id }; if (b.crop.st === 2) { const g = Math.min(b.crop.y, Math.round(12 + sk.farm * 10)); b.crop.y -= g; give('grain', g); if (b.crop.y < 1) { b.crop.st = 0; b.crop.work = 0; b.crop.g = 0; this.s.flags.harvests = (this.s.flags.harvests || 0) + 1; } } else if (this.season < 3) { b.crop.work += 95 * (.6 + sk.farm); if (b.crop.st === 0 && b.crop.work > 170) { b.crop.st = 1; b.crop.g = 0; b.crop.work = 0; } } void s; } break; } }
      // falls through when there is no field to work
      case 'builder': this.fastBuild(p, S); break;
      case 'carrier': give('water', 60); break;
      case 'woodcutter': { learn(p, 'wood', .03); const T = ['broad', 'jungle', 'pine', 'palm']; if ((this.s.flags.salvage ?? 46) > 0 && S.id === 0 && r.chance(.65)) { for (let i = 0; i < 2; i++) ACT.salvage.end(this, p); if (p.carry) this.deposit(p); break; } const n = this.fastNode(S, T, n => n.wood >= 2); if (!n) break; const k = trips(n._d, 65); give('wood', Math.round(this.fastTake(S, p, T, 'wood', k * (3.5 + sk.wood * 4) * tb) * this.yieldOf(S, 'wood'))); if (r.chance(.0025 * k)) this.hurt(p, 'a crushed foot', r.range(20, 50), 'killed by a falling tree'); break; }
      case 'miner': { learn(p, 'mine', .03); const w = S.want, f = this.s.flags; let k = (w.iron > st.iron && f.iron) ? 'iron' : (w.clay || 0) - st.clay > (w.stone || 0) - st.stone ? 'clay' : 'stone'; const has = n => n.res >= 2; let n = this.fastNode(S, [k], has); if (!n) for (const o of ['stone', 'clay']) if (o !== k && (w[o] || 0) > st[o] && (n = this.fastNode(S, [o], has))) { k = o; break; } if (!n) break; give(k, Math.round(this.fastTake(S, p, [k], 'res', trips(n._d, 70) * (3 + sk.mine * 4) * tb) * this.yieldOf(S, 'mine'))); break; }
      case 'crafter': for (let i = 0; i < 4; i++) { const m = this.craftWant(S); if (!m) break; ACT.craft.end(this, p, { m, shop: S.has.workshop || S.has.smithy ? 1 : 0 }); } break;
      case 'cook': for (let i = 0; i < 5; i++) if (this.foodOf(S) - st.meal > 8 && st.meal < S.pop * 2) ACT.cook.end(this, p); break;
      case 'healer': { const s = this.members(S).filter(q => q !== p && (q.ill || q.inj && q.inj.sev > 8 || q.hp < 50)).sort((a, b) => a.hp - b.hp).slice(0, 4); for (const q of s) ACT.heal.end(this, p, { id: q.id }); if (!s.length && st.herbs < 30) give('herbs', this.fastTake(S, p, ['herb'], 'res', 6)); break; }
      case 'teacher': { learn(p, 'teach', .03); for (const q of this.members(S)) { const a = age(this, q); if (a >= 5 && a < 17 && r.chance(.5)) { const k = r.pick(D.SKILLS); q.sk[k] = Math.min(.5, q.sk[k] + .03 + sk.teach * .03); this.feel(q, p, { aff: .6, resp: 1.2 }); } } break; }
      case 'explorer': { learn(p, 'explore', .04); if (this.day % 2 !== p.id % 2) { this.fastBuild(p, S); break; } const w = this.world, f = w.field(S.x, S.y); let b = null, bs = 1e9; for (let k = 0; k < 40; k++) { const x = r.int(3, W - 4), y = r.int(3, 116), o = y * W + x; if (w.explored[o] || !w.reach[o] || f[o] > 1e8) continue; if (f[o] < bs) { bs = f[o]; b = { x: x + .5, y: y + .5 }; } } if (b) { const path = w.path(S.x, S.y, b.x, b.y); if (path) for (let i = 0; i < path.length && !p.dead; i += 3) { const o = path[i]; w.reveal(o % W, o / W | 0, 4.2); this.lookAround(p, o % W, o / W | 0); } } break; }
      case 'guard': learn(p, 'guard', .03); this.credit(p, .6); break;
      case 'trader': { const o = this.setts.filter(q => q !== S && !q.gone && q.pop && !q.outcast && !this.atWar(S, q) && (q.opinion?.[S.id] ?? 0) > -60); if (o.length && this.day % 3 === p.id % 3) this.caravanDeal(p, o[(this.day + p.id) % o.length].id); else if (S.has.market) for (let i = 0; i < 3; i++) this.marketDeal(p); break; }
      case 'priest': this.sermon(p); break;
      case 'leader': this.leaderTour(p); this.leaderTour(p); break;
    }
    if (p.job !== 'none' && !p.dead) { p.needs.purpose = Math.min(100, p.needs.purpose + 1.5); p.needs.status = Math.min(100, p.needs.status + .6); }
  },

  fastBuild(p, S) {
    let min = 430; const tb = this.toolBonus(S), rate = (.45 + p.sk.build * 1.1) * tb; learn(p, 'build', .04);
    for (const id of S.projects.slice()) { const b = this.b(id); if (!b || b.done) continue; let guard = 0; while (min > 20 && !b.done && guard++ < 12) { const cap = this.labourCap(b); if (b.lab < cap - .5) { const t = Math.min(min, (cap - b.lab) / rate + .5); min -= t; this.labour(b, p, t); } else { let got = 0; for (const m in b.need) { const q = Math.min(7, b.need[m] - (b.got[m] || 0), Math.floor(S.stock[m])); if (q > 0) { S.stock[m] -= q; b.got[m] = (b.got[m] || 0) + q; min -= 26; got = 1; break; } } if (!got) break; } } if (min <= 20) break; }
    if (min > 120) { const dm = this.damaged(S); if (dm) dm.hp = Math.min(dm.max, dm.hp + 90 * .25 * (.5 + p.sk.build)); else if (S.stock.wood < S.want.wood + 20) { const n = this.fastNode(S, ['broad', 'jungle', 'pine', 'palm'], n => n.wood >= 2); if (n) { p.carry = { k: 'wood', n: Math.round(this.fastTake(S, p, ['broad', 'jungle', 'pine', 'palm'], 'wood', 4)) }; this.deposit(p); } } }
  },

  fastSocial(p, G) {
    const r = this.rng, S = this.S(p), a = age(this, p); let k = a < 13 ? 1.3 : .75 + p.tr.social * .9; if (S.pop > 200) k *= .8;
    const ok = q => q && q !== p && !q.dead && q.sett === p.sett && !(q.ill && q.ill.sev > 35);
    for (; k > 0; k--) {
      if (k < 1 && !r.chance(k)) break; let q = null, kind = null; const x = r.next();
      if (a >= 18 && p.love && x < .16 + p.tr.romantic * .16 && !p.spouse) { q = this.get(p.love); kind = 'court'; } else if (p.spouse && x < .22) { q = this.get(p.spouse); kind = 'spouse'; }
      else if (x < .42 && p.home) { const R = this.b(p.home)?.residents; q = R?.length > 1 ? this.get(r.pick(R)) : null; if (q && a > 24 && age(this, q) < 14) kind = 'care'; } else if (x < .68) q = r.pick(G.get(p.sett + p.job) || [p]);
      else if (x < .84) { const ids = Object.keys(p.rel); if (ids.length) { let b = null, bs = -1; for (let i = 0; i < 4; i++) { const id = r.pick(ids), v = Math.abs(p.rel[id].aff) + p.rel[id].res; if (v > bs) { bs = v; b = id; } } q = this.get(+b); const z = p.rel[b]; if (z.res > 45 && r.chance(p.tr.hot * .5)) kind = 'argue'; } }
      if (!ok(q)) { q = r.pick(this.members(S)); kind = null; } if (!ok(q) || age(this, q) < 4) continue; if (kind === 'argue' && a < 14) kind = null; this.interact(p, q, kind, true); p.talk = q.talk = null; if (p.dead) return;
    }
    if (a > 15 && p.tr.honest < .3 && p.tr.greedy > .6 && r.chance(S.laws.curfew || S.laws.watch ? .003 : .009)) { const H = this.members(S).filter(q => q.home && q.home !== p.home && q.wealth > 15), v = H.length && r.pick(H); if (v) this.steal(p, { b: v.home }); }
    if (a > 17 && (p.amb === 'lead' || p.tr.ambitious > .75) && r.chance(.05)) { const q = r.pick(this.members(S)); if (ok(q) && age(this, q) >= 18) this.interact(p, q, 'campaign', true); }
  },

  fastGather(S) {
    let big = 0; for (const q of S.queue.slice()) {
      if (S.gone) break; if (!(q.type === 'funeral' || q.type === 'trial')) { if (big) continue; if (q.type === 'wedding' && this.t - q.at < 2 * D.DAY) continue; big = 1; }
      S.queue.splice(S.queue.indexOf(q), 1); const b = S.has.hall ? this.b(S.first.hall) : null, c = q.type === 'funeral' ? this.cemetery(S) || S : b || this.hearth({ id: 0 }, S), m = this.members(S), cap = q.type === 'funeral' ? 24 : 60, here = []; for (let i = 0; i < m.length && here.length < cap; i++) { const p = m[(i * 7 + this.day) % m.length]; if (!here.includes(p) && (!q.ids || q.ids.includes(p.id)) && age(this, p) > 3) here.push(p); } this.resolve(S, { ...q, x: c.x + 1, y: c.y + 1, here });
    }
  },
  fastBuckets() { for (const b of this.buildings) if (b.fire > 0) { const S = this.setts[b.sett], n = clamp(S.pop * .09, 1, 9) * (S.laws.watch || S.laws.firecode ? 1.7 : 1) * (S.has.well ? 1.2 : .8); b.fire -= n * 5.4 * this.rng.range(.2, 1); if (b.fire <= 0) this.fireOut(b, this.rng.pick(this.members(S)) || null); } },
  // a few people a day really do walk their route, so that trails keep telling where people go
  fastTread() { const r = this.rng, w = this.world, L = this.living, n = Math.min(7, L.length * .05); for (let i = 0; i < n; i++) { const p = r.pick(L); if (p.dead || age(this, p) < 7) continue; const S = this.S(p), b = p.home && this.b(p.home), a = b ? this.door(b) : S, goal = p.job === 'woodcutter' ? this.fastNode(S, ['broad', 'jungle', 'pine', 'palm'], n => n.wood >= 2) : p.job === 'farmer' ? r.pick(this.farmsOf(S)) : p.job === 'fisher' && S.has.dock ? this.door(this.b(S.first.dock)) : p.job === 'miner' ? this.fastNode(S, ['stone', 'clay'], n => n.res >= 2) : this.storeSpot(p, S); if (!goal) continue; const s = w.nearestReach(a.x, a.y), e = w.nearestReach(goal.x, goal.y), path = w.path(s.x, s.y, e.x, e.y), k = Math.round(24 * L.length * .05 / n + 8); if (path) for (let j = 0; j < path.length; j++) { w.tread(path[j], k); if (j % 4 === 0) w.reveal(path[j] % W, path[j] / W | 0, 2.5); } } },
};
void hash2; void full;
