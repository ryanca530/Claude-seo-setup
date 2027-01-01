import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, age, problems } from './help.mjs'; import { BUILD } from '../js/sim/data.js';

test('nothing is built without materials and labour', () => {
  const s = new Sim(31), S = s.setts[0]; for (const k of ['wood', 'stone', 'clay', 'fiber', 'iron']) S.stock[k] = 0; const b = s.place('house', S); assert.ok(b && !b.done && Object.keys(b.need).length); const t0 = s.t;
  let first = 0, prog = 0; for (let k = 0; k < 14 * 144 && !b.done; k++) { s.step(10); if (!s.bById.has(b.id)) break; assert.ok(b.prog >= prog - 1e-9); if (b.prog > 0 && !first) { first = s.t; assert.ok(Object.values(b.got).some(v => v > 0), 'work began with nothing on site'); } prog = b.prog; if (b.done) for (const m in b.need) assert.ok(b.got[m] >= b.need[m] - 1e-6, `finished without enough ${m}`); } assert.ok(b.done || b.prog > 0 || Object.values(b.got).some(v => v > 0), 'the house gets under way'); if (b.done) assert.ok(s.t - t0 > 400, 'too quick');
});
test('twelve years: the settlement grows, leaders rise and fall, and factions come from real ties', () => {
  const s = new Sim(33), ap = []; const shared = []; let seen = new Set();
  for (let m = 0; m < 144; m++) { s.runDays(3); ap.push(s.setts[0].approval); for (const f of s.factions) if (!f.gone && !seen.has(f.id) && f.members.length > 3) { seen.add(f.id); const M = f.members.map(i => s.get(i)).filter(p => p && !p.dead), ad = s.living.filter(p => !p.dead && p.sett === f.sett && age(s, p) >= 18), mean = (A, B) => { let t = 0, n = 0; for (const a of A) for (const b of B) if (a !== b) { t += a.rel[b.id]?.aff || 0; n++; } return t / (n || 1); }, bel = A => A.reduce((n, p) => n + p.bel[f.ax] * f.sg, 0) / A.length; shared.push([mean(M, M), mean(M, ad.filter(p => !M.includes(p))), bel(M), bel(ad)]); } }
  assert.deepEqual(problems(s), []); const done = s.buildings.filter(b => b.done && !b.ruin), kinds = new Set(done.map(b => b.type)); assert.ok(done.length > 35, `${done.length} buildings`); assert.ok(kinds.size >= 9, [...kinds].join()); assert.ok(done.filter(b => BUILD[b.type].cap && b.residents.length).length > 10); assert.ok(s.setts[0].era >= 2);
  const el = s.history.filter(h => h.k === 'election'); assert.ok(el.length >= 2); assert.ok(Math.max(...ap) - Math.min(...ap) > 12, 'approval moves'); assert.ok(shared.length, 'a faction forms'); for (const [inn, out, b, all] of shared) { assert.ok(inn > out, `members like each other more (${inn.toFixed(1)} against ${out.toFixed(1)})`); assert.ok(b > all, 'and share a belief'); }
});
test('a leader who fails loses support, and one who feeds people gains it', () => {
  const s = new Sim(35); s.runDays(8); const S = s.setts[0]; assert.ok(S.leader); const copy = Sim.load(s.save()), T = copy.setts[0], keep = ['meal', 'fish', 'meat', 'fruit', 'grain']; for (let d = 0; d < 12; d++) { for (const k of keep) { S.stock[k] = 80; T.stock[k] = 0; } for (const b of copy.buildings) b.food = 0; S.stock.water = T.stock.water = 300; if (!T.leader) break; s.runDays(1); copy.runDays(1); }
  const mean = x => { const m = x.living.filter(p => p.sett === 0 && age(x, p) >= 18); return m.reduce((n, p) => n + p.sup, 0) / m.length; }; assert.ok(!T.leader || T.leader !== S.leader || mean(copy) < mean(s) - 3, `well fed ${mean(s)}, hungry ${mean(copy)}`);
});
