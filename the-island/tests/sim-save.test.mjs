import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, problems } from './help.mjs';

test('a save brings back people, ties, buildings, stores and the date, and life goes on identically', () => {
  const a = new Sim(41); a.runDays(100); a.runDays(.4, false); a.settle(); const text = a.save(), b = Sim.load(text);
  assert.equal(b.t, a.t); assert.equal(b.dateText(), a.dateText()); assert.equal(b.living.length, a.living.length); assert.deepEqual(b.people.map(p => [p.id, p.name, p.rel, p.spouse, p.kids, p.home, p.items]), JSON.parse(JSON.stringify(a.people.map(p => [p.id, p.name, p.rel, p.spouse, p.kids, p.home, p.items])))); assert.deepEqual(b.buildings.map(x => [x.id, x.type, x.prog, x.residents]), JSON.parse(JSON.stringify(a.buildings.map(x => [x.id, x.type, x.prog, x.residents])))); assert.deepEqual(b.setts.map(S => S.stock), a.setts.map(S => S.stock)); assert.deepEqual([...b.world.explored], [...a.world.explored]); assert.equal(b.history.length, a.history.length); assert.equal(b.save(), text, 'saving again gives the same file');
  a.runDays(20); b.runDays(20); assert.deepEqual(problems(b), []); assert.equal(b.living.length, a.living.length); assert.equal(b.history.at(-1).txt, a.history.at(-1).txt); assert.equal(b.rng.s, a.rng.s, 'the two islands have not drifted apart');
});
test('damaged saves are refused', () => { for (const t of ['', '{}', '{"v":99}', 'not json']) assert.throws(() => Sim.load(t)); });
test('a jump of ten years equals the same days lived in pieces, and stays consistent', () => { const a = new Sim(43), b = new Sim(43); a.runDays(120); for (let i = 0; i < 40; i++) b.runDays(3); assert.deepEqual(JSON.parse(a.save()), JSON.parse(b.save())); a.runDays(240); assert.deepEqual(problems(a), []); assert.equal(a.year, 11); });
