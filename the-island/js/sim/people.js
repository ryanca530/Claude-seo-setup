// The survivors: who they are when they wash ashore, and how new people are made.
import { clamp, lerp, hash2 } from './rng.js';
import * as D from './data.js';

export const SKIN = ['#f3d3b8', '#eac19c', '#d9a77c', '#c48a5e', '#a86f46', '#8a5636', '#6c412a', '#512f20'];
export const HAIR = ['#1d1a1a', '#2e211b', '#4d3222', '#6f4526', '#96602f', '#c08a42', '#dcb566', '#a8442a'];
export const CLOTH = ['#a6553f', '#4b6e8a', '#7c8a52', '#b98b4a', '#7d5a78', '#3f7f78', '#a34a5e', '#5c6a9a', '#8c6a4a', '#c27a3c', '#5d7f5f', '#b5a06a'];

export const age = (sim, p) => ((p.died ?? sim.t / D.DAY) - p.born) / D.YEAR;
export const adult = (sim, p) => age(sim, p) >= 18;
export const full = p => p.name + ' ' + p.fam;

function blankNeeds(rng) { return { hunger: rng.range(45, 75), thirst: rng.range(40, 70), energy: rng.range(55, 85), comfort: 30, safety: 30, social: rng.range(35, 70), status: 45, purpose: 40 }; }

export function makePerson(sim, o) {
  const rng = sim.rng, id = sim.s.nextId++, sex = o.sex ?? (rng.chance(.5) ? 'm' : 'f');
  const used = sim.s.usedNames, pool = sex === 'm' ? D.MALE : D.FEMALE;
  let name = o.name; for (let k = 0; !name || (used[name + o.fam] && k < 30); k++) name = rng.pick(pool);
  used[name + o.fam] = 1;
  const p = {
    id, name, fam: o.fam, maiden: o.fam, sex, born: o.born, mother: o.mother ?? null, father: o.father ?? null, spouse: null, kids: [], exes: [], orient: rng.chance(.07) ? (rng.chance(.5) ? 'both' : sex) : (sex === 'm' ? 'f' : 'm'),
    gen: o.gen ?? 0, trade: o.trade || null, job: 'none', sett: o.sett ?? 0, home: null, faction: null, creed: null,
    tr: {}, bel: {}, sk: {}, look: {}, amb: 'peace', fear: 'sea', needs: blankNeeds(rng), hp: 100, ill: null, inj: null, limp: 0,
    items: [], wealth: 0, rep: 0, sup: 50, mem: [], rel: {}, outfit: 0, love: null, preg: null, debts: 0,
    x: o.x, y: o.y, dir: 1, face: 0, plan: null, act: 'idle', path: null, pi: 0, eta: 0, carry: null, inside: null, talk: null, cd: 0, say: null, lastChat: 0, stuck: 0, deeds: {}, exile: 0, off: rng.range(-.28, .28),
  };
  for (const k of D.TRAITS) p.tr[k] = clamp(rng.gauss(.5, .22), .02, .98);
  for (const k of D.AXES) p.bel[k] = clamp(rng.gauss(0, .5), -1, 1);
  for (const k of D.SKILLS) p.sk[k] = rng.range(.05, .22);
  p.look = { skin: rng.int(0, 7), hair: rng.int(0, 7), style: rng.int(0, 5), build: rng.gauss(0, 1), tall: rng.gauss(0, 1), beard: sex === 'm' && rng.chance(.45) ? 1 : 0, cloth: rng.int(0, 11), cloth2: rng.int(0, 11), cut: rng.int(0, 3) };
  return p;
}

export function inheritFrom(sim, c, a, b) {
  const rng = sim.rng; b = b || a;
  for (const k of D.TRAITS) c.tr[k] = clamp(lerp(a.tr[k], b.tr[k], rng.next()) * .6 + rng.gauss(.5, .2) * .4, .02, .98);
  for (const k of D.AXES) c.bel[k] = clamp((a.bel[k] + b.bel[k]) / 2 * .5 + rng.gauss(0, .3), -1, 1);
  const mix = k => rng.chance(.5) ? a.look[k] : b.look[k];
  Object.assign(c.look, { skin: clamp(Math.round(lerp(a.look.skin, b.look.skin, rng.range(.2, .8))), 0, 7), hair: rng.chance(.4) ? Math.min(a.look.hair, b.look.hair) : mix('hair'), tall: (a.look.tall + b.look.tall) / 2 + rng.gauss(0, .5), build: (a.look.build + b.look.build) / 2 + rng.gauss(0, .6) });
}

export function pickDrives(sim, p) {
  const r = sim.rng, t = p.tr, b = p.bel;
  const w = { lead: t.ambitious * 1.3 + p.sk.lead - .5, family: .45 + t.romantic * .5, wealth: t.greedy * 1.2 - .15, explore: t.curious * 1.1 + p.sk.explore * .5 - .25, craft: t.diligent * .9 - .1, home: -b.home * .9, faith: b.faith * .9, respect: .3 + t.ambitious * .4, love: t.romantic * .8, peace: .7 - t.ambitious * .5 };
  let best = 'peace', bs = -9; for (const k in w) { const s = w[k] + r.range(0, .35); if (s > bs) { bs = s; best = k; } } p.amb = best;
  const f = Object.keys(D.FEARS); p.fear = t.brave > .7 && r.chance(.5) ? 'forgotten' : r.pick(f);
}

// Eighty people: families, couples, siblings and strangers.
export function createSurvivors(sim, n = 80) {
  const { rng, world } = sim, out = [], fams = rng.shuffle(D.SURNAMES.slice()), trades = rng.shuffle(D.TRADES.slice());
  let ti = 0;
  const spot = () => { for (let k = 0; k < 200; k++) { const x = world.wreck.lx + rng.range(-13, 13), y = world.wreck.ly + rng.range(-9, 1); if (world.walkable(x, y) && world.reach[(y | 0) * 160 + (x | 0)]) return { x, y }; } return { x: world.camp.x, y: world.camp.y }; };
  const mk = (a, o) => { const s = o.near ? world.nearestReach(o.near.x + rng.range(-1.5, 1.5), o.near.y + rng.range(-1, 1)) : spot(); const p = makePerson(sim, { ...o, born: -a * D.YEAR, x: s.x, y: s.y }); if (a >= 16) { const t = trades[ti++ % trades.length]; p.trade = t[0]; for (const k in t[1]) p.sk[k] = clamp(t[1][k] + rng.range(-.1, .1) - Math.max(0, 25 - a) * .012, .1, .95); } out.push(p); return p; };
  const wed = (a, b) => { a.spouse = b.id; b.spouse = a.id; sim.bond(a, b, { aff: rng.range(25, 75), trust: rng.range(30, 70), attr: rng.range(25, 75), loy: 45, resp: 25 }); };
  const kin = (a, b, v) => sim.bond(a, b, { aff: rng.range(20, 70) * v, trust: 45 * v, loy: 55 * v });
  let f = 0;
  while (out.length < n - 31) { // families with children, some with a grandparent
    const fam = fams[f++], A = rng.range(25, 46), ma = mk(A, { fam, sex: 'f' }), pa = mk(clamp(A + rng.range(-3, 8), 22, 60), { fam, sex: 'm', near: ma });
    ma.look.skin = clamp(pa.look.skin + rng.int(-1, 1), 0, 7); ma.maiden = rng.pick(D.SURNAMES); ma.orient = 'm'; pa.orient = 'f'; wed(ma, pa);
    const kids = []; for (let a = rng.range(1, Math.min(17, A - 19)), k = 0; a > .5 && k < 4; a -= rng.range(2, 5), k++) { const c = mk(a, { fam, mother: ma.id, father: pa.id, near: ma, gen: 1 }); inheritFrom(sim, c, ma, pa); ma.kids.push(c.id); pa.kids.push(c.id); kin(c, ma, 1); kin(c, pa, 1); for (const q of kids) kin(c, q, .8); kids.push(c); }
    if (rng.chance(.3)) { const g = mk(A + rng.range(24, 29), { fam, near: ma }); (rng.chance(.5) ? pa : ma)[g.sex === 'm' ? 'father' : 'mother'] = g.id; const child = pa.father === g.id || pa.mother === g.id ? pa : ma; g.kids.push(child.id); inheritFrom(sim, child, g, g); kin(g, child, 1); for (const q of kids) kin(g, q, .8); }
  }
  for (let k = 0; k < 3; k++) { const fam = fams[f++], a = mk(rng.range(20, 34), { fam, sex: 'm' }), b = mk(rng.range(20, 32), { fam, sex: 'f', near: a }); a.orient = 'f'; b.orient = 'm'; b.maiden = fams[f++]; wed(a, b); }
  for (let k = 0; k < 3; k++) { const fam = fams[f++], g = rng.range(18, 36), a = mk(g, { fam }), b = mk(clamp(g + rng.range(-5, 5), 15, 42), { fam, near: a }); b.look.skin = a.look.skin; a.sib = [b.id]; b.sib = [a.id]; kin(a, b, .9); }
  while (out.length < n) mk(rng.chance(.16) ? rng.range(50, 68) : rng.range(18, 44), { fam: fams[f++ % fams.length] });
  out.length = n;
  for (const p of out) {
    pickDrives(sim, p); p.items.push(...(rng.chance(.55) ? [{ n: rng.pick(D.HEIRLOOMS), from: null, age: 0 }] : [])); p.wealth = Math.round(rng.range(0, 6) + p.tr.greedy * 6);
    if (rng.chance(.16)) p.inj = { k: rng.pick(['a broken arm', 'a gashed leg', 'cracked ribs', 'a head wound', 'a twisted knee']), sev: rng.range(20, 60), since: 0 };
    if (p.inj && /leg|knee/.test(p.inj.k) && rng.chance(.35)) p.limp = 1;
    p.hp = p.inj ? 100 - p.inj.sev * .7 : rng.range(70, 95);
  }
  return out;
}

// How well two temperaments fit, -1..1. Fixed by who they are; everything else between them is earned.
export function compat(a, b) {
  let v = (hash2(Math.min(a.id, b.id), Math.max(a.id, b.id)) - .5) * .7;
  for (const k of D.AXES) v += (.33 - Math.abs(a.bel[k] - b.bel[k]) * .36) * .45;
  v += .14 - Math.abs(a.tr.social - b.tr.social) * .3 + (a.tr.kind + b.tr.kind - .9) * .3 - (a.tr.hot + b.tr.hot - .9) * .3 - Math.max(0, a.tr.ambitious + b.tr.ambitious - 1.3) * .5;
  return clamp(v, -1, 1);
}
