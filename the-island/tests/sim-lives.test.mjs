import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, age, problems } from './help.mjs';

test('fifteen years: children grow up, couples marry, babies come, people die, and no family is corrupted', () => {
  const s = new Sim(21), kids = s.living.filter(p => age(s, p) < 12).map(p => [p, age(s, p)]); let last = s.t;
  for (let y = 0; y < 15; y++) { s.runDays(36); assert.ok(s.t > last); last = s.t; assert.deepEqual(problems(s), [], `year ${y + 1}`); }
  for (const [p, a] of kids) if (!p.dead) { assert.ok(Math.abs(age(s, p) - a - 15) < .01); assert.ok(age(s, p) >= 15); } const grown = kids.filter(([p]) => !p.dead && age(s, p) >= 18); assert.ok(grown.length > 2); assert.ok(grown.filter(([p]) => p.job && !['child', 'pupil', 'none'].includes(p.job)).length > grown.length / 2, 'grown children take up work');
  const n = k => s.history.filter(h => h.k === k).length; assert.ok(n('wedding') >= 5); assert.ok(n('birth') >= 15); assert.ok(n('death') >= 3); assert.ok(s.people.length > 95); assert.ok(s.living.length > 60, 'the colony survives');
  const born = s.people.filter(p => p.gen > 0 || p.born > 0); assert.ok(born.every(p => p.mother)); assert.ok(born.some(p => s.get(p.mother).exes.length || s.get(p.mother).spouse), 'families form'); const times = s.history.map(h => h.t); assert.ok(times.every((t, i) => !i || t >= times[i - 1]), 'history is in order');
});
test('death passes on goods, keepsakes and grudges', () => {
  const s = new Sim(8); s.runDays(4); const p = s.living.find(p => p.kids.some(k => age(s, s.get(k)) > 8) && p.spouse); p.wealth = 90; p.items = [{ n: 'a brass compass', age: 2 }]; const foe = s.living.find(q => q.fam !== p.fam && age(s, q) > 20); s.rel(p, foe).res = 90; s.rel(p, foe).aff = -80; const near = [p.spouse, ...p.kids].map(i => s.get(i)), w0 = near.reduce((n, q) => n + q.wealth, 0), kid = near.find(q => p.kids.includes(q.id) && age(s, q) > 8), r0 = s.rel(kid, foe).res, sp = s.get(p.spouse);
  s.die(p, 'of old age'); s.step(10); assert.ok(p.dead && p.will); assert.ok(near.reduce((n, q) => n + q.wealth, 0) > w0 + 40, 'wealth is inherited'); assert.ok(near.some(q => q.items.some(i => i.n === 'a brass compass')), 'the compass has a new owner'); assert.ok(s.rel(kid, foe).res > r0, 'so does the grudge'); assert.equal(sp.spouse, null); assert.ok(sp.grief > s.day); assert.ok(!s.living.includes(p)); assert.ok(sp.mem.some(m => m.k === 'loss' && m.o === p.id)); assert.deepEqual(problems(s), []);
});
