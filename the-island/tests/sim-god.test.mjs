import test from 'node:test'; import assert from 'node:assert/strict'; import { Sim, problems, age } from './help.mjs'; import { POWERS, FULL } from '../js/sim/god.js';
const plain = s => { const o = JSON.parse(s.save()); delete o.s.mode; delete o.s.god; delete o.s.line; return JSON.stringify(o); }, YEAR = 36;

test('God and Bloodline left alone live exactly the history that Observer watches', () => {
  const runs = ['observer', 'god', 'bloodline'].map(m => { const s = new Sim(7); s.setMode(m, 5); s.runDays(10 * YEAR, 'fast'); s.godPower(); s.belief(); s.bloodline(); s.runDays(4 * YEAR, 'fast'); return s; }); const [a, b, c] = runs.map(plain); assert.ok(a === b, 'an unused god changes nothing'); assert.ok(a === c, 'an unused bloodline changes nothing'); assert.equal(runs[0].mode, 'observer'); assert.ok(runs[0].creeds.length, 'they found their own faith');
});

test('power fills, stays full and never turns into a problem', () => {
  const s = new Sim(3); s.setMode('god'); const p = [s.godPower()]; for (let i = 0; i < 8; i++) { s.runDays(YEAR, 'fast'); p.push(s.godPower()); } for (let i = 1; i < p.length; i++) assert.ok(p[i] >= p[i - 1]); assert.equal(p.at(-1), FULL); const b = s.belief(); assert.equal(b.name, 'Unnoticed'); assert.ok(b.n > 0, 'belief does not wait for a god');
  const o = new Sim(3); assert.equal(o.act('rain').ok, false, 'an observer has no powers'); s.s.god.p = 5; s.s.god.t = s.t; assert.equal(s.act('quake', s.towns()[0]).ok, false, 'power has to be there');
});

test('every power does something, is paid for, and leaves the island whole', () => {
  const base = new Sim(5); base.runDays(16 * YEAR, 'fast'); const text = base.save(); let worked = 0;
  for (const k in POWERS) { const s = Sim.load(text); s.setMode('god'); s.s.god.p = FULL; s.s.god.t = s.t; const P = POWERS[k], S = s.towns()[0], n = s.fx.length, who = s.living.filter(p => age(s, p) > 20 && age(s, p) < 45 && p.id !== S.leader && p.sett === S.id); let r = { ok: false }; for (const q of P.on === 'person' ? who : [P.on === 'town' ? S : P.on === 'place' ? { x: S.x + 2, y: S.y + 2 } : null]) { r = s.act(k, q); if (r.ok) break; } if (!r.ok) { assert.ok(['peace', 'lead'].includes(k), `${k}: ${r.txt}`); assert.equal(s.godPower(), FULL, 'nothing is spent on nothing'); continue; } worked++; assert.ok(r.txt.length > 5); assert.ok(Math.abs(s.godPower() - (FULL - P.c)) < .01, k); assert.notEqual(plain(s), text, k); s.runDays(YEAR, 'fast'); assert.deepEqual(problems(s).slice(0, 2), [], k); }
  assert.ok(worked >= Object.keys(POWERS).length - 2);
});

test('a cruel god changes history, and the island goes on without them afterwards', () => {
  const base = new Sim(2); base.runDays(25 * YEAR, 'fast'); const text = base.save(), a = Sim.load(text), g = Sim.load(text); g.setMode('god'); const S = g.towns()[0], full = () => { g.s.god.p = FULL; g.s.god.t = g.t; };
  for (const [k, aim] of [['plague', () => S], ['smite', () => g.get(S.leader)], ['quake', () => S], ['sign', () => S]]) { full(); const r = g.act(k, aim()); assert.ok(r.ok, `${k}: ${r.txt}`); } g.runDays(YEAR, 'fast'); a.runDays(YEAR, 'fast'); const low = g.living.length, mine = g.h.turns.filter(e => e.god).length; assert.ok(mine >= 4); assert.ok(low < a.living.length, `${low} against ${a.living.length}`);
  g.runDays(29 * YEAR, 'fast'); a.runDays(29 * YEAR, 'fast'); assert.deepEqual(problems(g).slice(0, 2), []); const after = g.h.turns.filter(e => g.yearOf(e.t) > 26); assert.ok(after.length >= 8, 'history carries on'); assert.ok(after.every(e => !e.god), 'and it is their own'); assert.ok(g.living.length > low * 1.4, `${low} became ${g.living.length}`); assert.ok(Object.keys(g.h.tech).length > Object.keys(base.h.tech).length); assert.notDeepEqual(g.h.turns.slice(-8).map(e => e.title), a.h.turns.slice(-8).map(e => e.title), 'it is a different island now');
});

test('a bloodline is followed through the years and its goals are only hopes', () => {
  const s = new Sim(9); s.setMode('bloodline', 5); const n0 = s.bloodline().all.length; s.runDays(20 * YEAR, 'fast'); const B = s.bloodline(); assert.ok(B.all.length > n0); assert.equal(B.goals.length, 8); const got = s.noteGoals(); assert.ok(got.length && !s.noteGoals().length, 'each goal is noticed once'); const p = B.live.find(p => age(s, p) > 18); assert.ok(s.counsel('aim', p).ok); assert.equal(s.counsel('aim', p).ok, false, 'not twice in a week'); const out = s.living.find(q => !B.live.includes(q)); assert.equal(s.counsel('learn', out).ok, false);
  const t = Sim.load(s.save()); assert.equal(t.mode, 'bloodline'); assert.equal(t.bloodline().live.length, s.bloodline().live.length);
});
