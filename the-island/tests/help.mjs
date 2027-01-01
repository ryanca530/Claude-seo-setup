import { Sim, age } from '../js/sim/sim.js';
import { W } from '../js/sim/world.js';
export { Sim, age, W };
export const bad = v => typeof v !== 'number' || !Number.isFinite(v);
// Every rule about bodies, families and property that must hold at any moment.
export function problems(sim) {
  const out = [], say = s => out.push(s), year = 36;
  for (const p of sim.people) {
    const a = age(sim, p), nm = `${p.name} ${p.fam} (${p.id})`;
    if (!p.dead && (a < 0 || a > 105)) say(`${nm} is ${a} years old`);
    for (const [k, other] of [['mother', p.mother], ['father', p.father]]) if (other) { const q = sim.get(other); if (!q) { say(`${nm} has no such ${k}`); continue; } const gap = (p.born - q.born) / year; if (gap < 15 || gap > 75) say(`${nm}'s ${k} is ${gap.toFixed(1)} years older`); if (!q.kids.includes(p.id)) say(`${nm} is missing from the children of ${q.name}`); }
    for (const k of p.kids) { const c = sim.get(k); if (!c || (c.mother !== p.id && c.father !== p.id)) say(`${nm} claims child ${k}`); }
    if (p.spouse && !p.dead) { const q = sim.get(p.spouse); if (!q || q.spouse !== p.id) say(`${nm} is married to someone who is not married back`); if (q?.dead && !p.dead) say(`${nm} is still married to the dead`); if (q && (p.kids.includes(q.id) || q.kids.includes(p.id) || (p.mother && p.mother === q.mother))) say(`${nm} married close family`); if (a < 18 || age(sim, q) < 18) say(`${nm} is a married child`); }
    if (p.dead) { if (p.died > sim.day + 1 || p.ageAt < 0 || p.ageAt > 105) say(`${nm} died wrongly`); continue; }
    for (const k in p.needs) if (bad(p.needs[k]) || p.needs[k] < 0 || p.needs[k] > 100) say(`${nm} ${k} is ${p.needs[k]}`);
    if (bad(p.x) || bad(p.y) || bad(p.hp) || bad(p.wealth) || p.wealth < 0) say(`${nm} has broken numbers`);
    for (const id in p.rel) { if (!sim.get(+id)) say(`${nm} knows nobody number ${id}`); const r = p.rel[id]; for (const k of ['aff', 'trust', 'resp', 'attr', 'jeal', 'res', 'fear', 'loy', 'debt']) if (bad(r[k]) || Math.abs(r[k]) > 101) say(`${nm} feels ${k}=${r[k]} for ${id}`); }
    if (p.home) { const b = sim.b(p.home); if (!b || !b.residents.includes(p.id)) say(`${nm} lives in a house that does not know it`); }
    if (p.faction) { const f = sim.faction(p.faction); if (!f || f.gone || !f.members.includes(p.id)) say(`${nm} belongs to a faction that is not there`); }
    if (!sim.setts[p.sett] || sim.setts[p.sett].gone) say(`${nm} belongs to an empty settlement`);
  }
  for (const S of sim.setts) for (const k in S.stock) if (bad(S.stock[k]) || S.stock[k] < 0) say(`${S.name} stock of ${k} is ${S.stock[k]}`);
  for (const b of sim.buildings) { for (const i of b.residents) { const p = sim.get(i); if (!p || p.dead || p.home !== b.id) say(`building ${b.id} houses ${i} wrongly`); } if (bad(b.hp) || bad(b.prog)) say(`building ${b.id} has broken numbers`); }
  return out;
}
