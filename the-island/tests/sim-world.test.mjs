import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, W, problems } from './help.mjs'; import { World } from '../js/sim/world.js';
const face = s => JSON.stringify([s.world.name, s.world.pois, s.world.camp, s.people.map(p => [p.name, p.fam, p.born, p.sex, p.trade, p.tr, p.bel, p.sk, p.look, p.amb, p.fear, p.mother, p.father, p.spouse, p.items, p.rel])]);

test('the same seed gives the same island and the same eighty people; another seed does not', () => {
  const a = new Sim(77), b = new Sim(77), c = new Sim(78); assert.equal(a.living.length, 80);
  assert.deepEqual([...a.world.tile], [...b.world.tile]); assert.equal(face(a), face(b)); assert.notEqual(face(a), face(c)); assert.notDeepEqual([...a.world.tile], [...c.world.tile]);
});
test('the same seed keeps living the same way', () => { const a = new Sim(5), b = new Sim(5); a.runDays(12); b.runDays(12); a.runDays(.2, false); b.runDays(.2, false); assert.equal(a.save(), b.save()); });
test('every survivor is a whole person', () => {
  const s = new Sim(9); assert.deepEqual(problems(s), []);
  for (const p of s.people) { assert.ok(p.name && p.fam && p.look && p.amb && p.fear && p.items && p.mem.length, p.name); assert.equal(Object.keys(p.needs).length, 8); }
  assert.ok(new Set(s.people.map(p => p.look.skin)).size > 3); assert.ok(new Set(s.people.map(p => p.look.hair)).size > 3);
});
test('people can walk from camp to food, water, work and every landmark, on all kinds of island', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const w = new World(seed), c = w.camp, can = (x, y, what) => { const q = w.nearestReach(x, y), p = w.path(c.x, c.y, q.x, q.y); assert.ok(p && p.length, `${what} on island ${seed}`); for (const o of p) assert.ok(w.walkable(o % W, o / W | 0), `${what}: path crosses ${o}`); assert.ok(Math.hypot(q.x - x, q.y - y) < 6, `${what} is too far from any path on ${seed}`); };
    for (const k of ['fruit', 'berry', 'palm', 'stone', 'clay', 'broad', 'iron', 'reed', 'herb']) { const n = w.nodes.filter(n => n.k === k).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; assert.ok(n, `${k} exists on ${seed}`); can(n.x, n.y, k); }
    for (const p of w.pois) can(p.x, p.y, p.name); assert.ok(w.fresh.length, 'fresh water'); const f = w.fresh[0]; can(f.x ?? f % W, f.y ?? (f / W | 0), 'water');
  }
});
