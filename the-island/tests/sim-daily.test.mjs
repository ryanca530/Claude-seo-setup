import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, age, problems } from './help.mjs'; import { ACT } from '../js/sim/tasks.js';

test('a week lived step by step: people reach homes, work, food and water, and nobody stays stuck', () => {
  const s = new Sim(12); s.runDays(20); const at = new Map(), still = new Map(), did = { eat: 0, drink: 0, sleep: 0, work: 0, home: 0 }; let worst = 0, moved = 0;
  for (let k = 0; k < 7 * 720; k++) {
    s.step(2); s.fx.length = 0;
    for (const p of s.living) {
      if (p.dead) continue; worst = Math.max(worst, p.stuck || 0); if (p.act === 'eat') did.eat++; if (p.act === 'drink') did.drink++; if (p.act === 'sleep') { did.sleep++; if (p.inside && p.inside === p.home) did.home++; } if (p.plan?.type === 'work' && p.act !== 'walk') did.work++;
      assert.ok(p.boat || p.act === 'carried' || p.inside || s.world.walkable(p.x, p.y), `${p.name} stands somewhere impossible, doing ${p.act}`);
      const o = at.get(p.id); if (o && Math.hypot(o[0] - p.x, o[1] - p.y) > .01) moved++; if (p.act === 'walk' && o && Math.hypot(o[0] - p.x, o[1] - p.y) < .001) still.set(p.id, (still.get(p.id) || 0) + 1); else still.set(p.id, 0); assert.ok(still.get(p.id) < 60, `${p.name} has walked on the spot for two hours`); at.set(p.id, [p.x, p.y]);
    }
  }
  for (const k in did) assert.ok(did[k] > 100, `${k}: ${did[k]}`); assert.ok(moved > 50000, 'people move'); assert.ok(worst < 25, `someone failed ${worst} plans in a row`); assert.deepEqual(problems(s), []);
});
test('needs fall with time and rise when they are met', () => {
  const s = new Sim(3), p = s.living.find(p => age(s, p) > 20 && age(s, p) < 50), a = { ...p.needs }; p.plan = { type: 'idle', label: 'Waiting', i: 0, t0: s.t, steps: [{ k: 'do', a: 'wait', d: 200 }] }; for (let i = 0; i < 90; i++) s.updatePerson(p, 2);
  for (const k of ['hunger', 'thirst', 'energy', 'social']) assert.ok(p.needs[k] < a[k], k); const S = s.S(p), h = p.needs.hunger, t = p.needs.thirst, f = s.foodOf(S), w = S.stock.water; ACT.eat.end(s, p, {}); ACT.drink.end(s, p, { store: 1 }); assert.ok(p.needs.hunger > h); assert.ok(p.needs.thirst > t); assert.ok(f - s.foodOf(S) > .5 && f - s.foodOf(S) < 1.5, 'one meal leaves the store'); assert.equal(S.stock.water, w - 1, 'one drink leaves the store');
});
test('gathering takes from the land and adds to the store', () => {
  const s = new Sim(3), p = s.living.find(p => age(s, p) > 20 && !p.carry), n = s.world.nodes.find(n => n.food > 6), S = s.S(p), f0 = n.food, st = s.foodOf(S); ACT.gather.end(s, p, { n: n.id, r: 'food' }); const g = p.carry.n; assert.ok(g > 0); assert.equal(n.food, f0 - g); ACT.drop.end(s, p, {}); assert.ok(Math.abs(s.foodOf(S) - st - g) < 1e-6); assert.equal(p.carry, null);
});
test('an emptied island starves: food runs out, people weaken and some die', () => {
  const s = new Sim(4); s.runDays(3); const n0 = s.living.length, h0 = s.living.reduce((a, p) => a + p.needs.hunger, 0) / n0;
  const strip = () => { for (const n of s.world.nodes) n.food = 0; for (const f of s.world.fish) f.n = 0; for (const S of s.setts) for (const k of ['meal', 'fish', 'meat', 'fruit', 'grain']) S.stock[k] = 0; for (const b of s.buildings) { b.food = 0; if (b.crop) b.crop.y = 0; } s.animals.length = 0; for (const p of s.living) if (p.carry && ['fish', 'meat', 'fruit', 'grain', 'meal'].includes(p.carry.k)) p.carry.n = 0; }; for (let d = 0; d < 80 && s.living.length > n0 - 8; d++) { strip(); s.runDays(.25); }
  const h1 = s.living.reduce((a, p) => a + p.needs.hunger, 0) / s.living.length; assert.ok(h1 < h0 / 2, `hunger ${h0} then ${h1}`); assert.ok(s.living.length < n0, 'famine kills'); assert.ok(s.people.some(p => /hunger|starv/.test(p.cause || '')), 'by name');
});
test('feelings and memories change after people meet', () => {
  const s = new Sim(6), [a, b] = s.living.filter(p => age(s, p) > 20 && !p.spouse); const snap = () => JSON.stringify([s.rel(a, b), s.rel(b, a)]); const r0 = snap(); for (let i = 0; i < 6; i++) { a.talk = b.talk = null; s.interact(a, b); } assert.notEqual(snap(), r0);
  const sum = () => s.living.reduce((n, p) => n + Object.values(p.rel).reduce((m, r) => m + Math.abs(r.aff), 0), 0), k0 = s.living.reduce((n, p) => n + Object.keys(p.rel).length, 0), f0 = sum(); s.runDays(20); const rels = s.living.flatMap(p => Object.values(p.rel)); assert.ok(rels.length > k0 * 1.5, 'people get to know each other'); assert.ok(sum() > f0); assert.ok(rels.some(r => r.aff > 40) && rels.some(r => r.aff < -10) && rels.some(r => r.attr > 20), 'love, friendship and dislike all appear'); assert.ok(s.living.some(p => p.mem.length > 3));
});
