// Settlements as political things: work, leaders, laws, gatherings, factions, faiths, trials and splits.
import { clamp } from './rng.js';
import * as D from './data.js';
import { age, full } from './people.js';
import { ACT } from './tasks.js';

const WORKFOOD = ['fisher', 'forager', 'hunter', 'farmer'];
const PLACE = ['Newhaven', 'Second Landing', 'Saltmarsh', 'Highmeadow', 'Greywater', 'Fairhope', 'Long Acre', 'Stillwater', 'Eastering', 'Cold Harbour', 'Merrow', 'Thornfield'];

ACT.raid = { start(sim, p) { sim.say(p, 'Take what you can carry!', 'anger', 50); }, end(sim, p, s) { const O = sim.setts[s.to], S = sim.S(p); let n = 0; for (const k of ['meal', 'grain', 'fish', 'meat', 'fruit']) { const q = Math.min(O.stock[k], 14 - n); if (q > 0) { O.stock[k] -= q; n += q; } } if (n) sim.pick(p, 'meal', n); const g = sim.members(O).find(q => Math.hypot(q.x - p.x, q.y - p.y) < 5 && age(sim, q) > 17 && q.tr.brave > .4); if (g && sim.rng.chance(.5)) sim.brawl(p, g); } };

export const Society = {
  newSettlement(name, x, y, parent) {
    const stock = {}; for (const k of ['meal', 'fish', 'meat', 'fruit', 'grain', 'water', 'wood', 'stone', 'clay', 'iron', 'fiber', 'cloth', 'tools', 'herbs']) stock[k] = 0;
    const S = { id: this.setts.length, name, x, y, parent, founded: this.day, stock, laws: {}, leader: null, noLeader: this.day, term: 0, fires: [], wells: [], first: {}, has: { cistern: 0 }, projects: [], want: { wood: 20, stone: 0, clay: 0, iron: 0, fiber: 0, cloth: 0 }, flow: {}, made: 0, era: 0, tension: .1, opinion: {}, queue: [], gather: null, stats: { quarrels: 0, fights: 0, thefts: 0, deaths: 0 }, toBury: [], cases: [], pop: 0, pile: null, cap: 420, gone: 0, color: D.FACTION_COLORS[this.setts.length * 3 % 10], leaders: [] };
    this.setts.push(S); this.world.reveal(x, y, 9); return S;
  },

  daily() {
    this.world.dailyTrails();
    for (const S of this.setts) { if (S.gone) continue; const m = this.members(S); S.pop = m.length; if (!S.pop) { this.abandonSettlement(S); continue; } this.refresh(S); }
    this.dailyPeople();
    this.dailyWorld();
    for (const S of this.setts) { if (S.gone) continue; S._m = null; const m = this.members(S); S.pop = m.length; if (!S.pop) { this.abandonSettlement(S); continue; }
      this.spoil(S); if (S.stock.wood > 420) S.stock.wood = 420 + (S.stock.wood - 420) * .6; this.houseEveryone(S, m); this.shareOut(S); this.politics(S, m); if (this.day % 3 === S.id % 3) this.factionLife(S, m); this.planBuilding(S, m); this.assignJobs(S, m); this.neighbours(S, m); this.calendar(S, m); }
    this.faiths(); (this.s.pops ||= []); if (this.day % 3 === 0) this.s.pops.push([this.day, this.living.reduce((n, p) => n + (p.dead ? 0 : 1), 0)]);
  },

  // the morning share-out: each household takes home a day's food while the store can bear it
  shareOut(S) { for (const b of this.buildings) if (b.sett === S.id && b.residents.length && b.food < b.residents.length * 1.2 && this.foodOf(S) > S.pop * 1.5) { const n = b.residents.length * 1.3; let g = 0; for (const k of ['meal', 'fish', 'meat', 'fruit', 'grain']) { const q = Math.min(S.stock[k], n - g); S.stock[k] -= q; g += q; if (g >= n) break; } b.food += g; } },
  spoil(S) { const k = S.has.granary ? .015 : .05, hot = this.season === 1 ? 1.4 : 1; for (const f of ['fish', 'meat', 'fruit', 'meal']) S.stock[f] *= 1 - k * hot * (f === 'fish' ? 1.5 : 1); S.stock.grain *= 1 - k * .2; S.stock.tools *= .992; S.stock.cloth = Math.max(0, S.stock.cloth - .02); S.hist ||= []; S.hist.push([this.day, Math.round(this.foodOf(S)), S.pop]); if (S.hist.length > 400) S.hist.splice(1, 1); },

  // Work groups are drawn up each morning from what the settlement lacks and what people are good at.
  assignJobs(S, m) {
    const w = m.filter(p => { const a = age(this, p); return a >= 13 && a < 76 && p.hp > 30 && !(p.ill && p.ill.sev > 35); }), n = w.length, st = S.stock, fd = this.foodOf(S) / (S.pop * 1.8 + 1), want = S.want, has = S.has;
    for (const p of m) if (!w.includes(p)) p.job = age(this, p) < 13 ? 'child' : age(this, p) >= 76 ? 'elder' : p.job;
    const q = []; const need = (j, c) => { if (c > 0) q.push([j, Math.round(c)]); };
    const kids = m.filter(p => { const a = age(this, p); return a >= 5 && a < 13; }).length, sick = m.filter(p => p.ill || p.inj && p.inj.sev > 12).length, pan = this.animals.some(a => a.k === 'panther' && Math.hypot(a.x - S.x, a.y - S.y) < 30), winter = this.season === 3;
    let nf = Math.ceil(n * (fd < 1 ? .66 : fd < 2.5 ? .5 : fd < 5 ? .38 : fd < 9 ? .27 : .16)); const farms = winter ? 0 : Math.min(nf * .75, this.buildings.filter(b => b.sett === S.id && b.type === 'farm' && b.done && !b.ruin).length * 1.3);
    if (sick || n > 20) need('healer', 1 + sick / 7); need('carrier', S.wells.length ? (st.water < 60 ? 1 : 0) : st.water < S.pop * 3 ? S.pop / 24 + .4 : 1);
    need('farmer', farms); nf -= Math.round(farms);
    need('fisher', nf * (winter ? .6 : .44)); need('hunter', this.animals.length > 30 ? nf * .17 : nf * .06); need('forager', nf * (winter ? .2 : .36));
    if (n > 12) need('cook', S.pop / 45 + .3);
    if (n > 24) { if (kids > 3) need('teacher', 1); need('explorer', this.world.exploredCount < this.world.landCount * .86 ? 1 + (fd > 3 ? 1 : 0) : .6); need('guard', (pan ? 3 : 0) + (S.tension > .5 ? 2 : .6) + (has.tower ? 1 : 0)); }
    need('crafter', n > 8 ? 1 + n / 30 + (has.workshop ? 1.5 : 0) : 0); if (n > 24 && (has.market || this.setts.filter(x => !x.gone && !x.outcast).length > 1)) need('trader', has.market ? 2 : 1);
    if (n > 20 && this.creeds.some(c => c.sett === S.id)) need('priest', 1);
    need('builder', Math.min(n * .28, S.projects.length * 4)); const sd = Math.max(0, want.stone - st.stone) + Math.max(0, want.clay - st.clay) + (this.s.flags.iron ? Math.max(0, want.iron - st.iron) : 0); need('miner', Math.min(n * .14, sd / 7)); need('woodcutter', st.wood > 260 ? 0 : Math.min(n * .25, 1 + Math.max(0, want.wood + 15 - st.wood) / 9));
    const free = new Set(w), L = S.leader && this.get(S.leader); if (L && free.has(L)) { if (n > 12) { L.job = 'leader'; free.delete(L); } }
    for (const p of w) if (p.labour > this.day && free.has(p)) { p.job = 'miner'; free.delete(p); }
    for (const [j, c] of q) { const k = D.JOBS[j], list = [...free].map(p => [p.sk[k] * 100 + (p.job === j ? 16 : 0) + (j === 'explorer' ? (p.tr.curious + p.tr.brave) * 18 - (age(this, p) > 50 ? 30 : 0) : 0) + (j === 'hunter' || j === 'guard' ? p.tr.brave * 15 - (p.limp ? 20 : 0) : 0) - (j === 'priest' && p.creed == null ? 90 : 0), p]).sort((a, b) => b[0] - a[0] || a[1].id - b[1].id); for (let i = 0; i < c && i < list.length; i++) { const p = list[i][1]; if (p.job !== j) { p.job = j; } free.delete(p); } if (!free.size) break; }
    let i = 0; for (const p of free) { const o = fd < 5 ? ['forager', 'fisher', 'woodcutter'] : st.wood > 260 ? ['builder', 'crafter', 'fisher'] : ['woodcutter', 'builder', 'crafter']; p.job = o[i++ % 3]; }
    S.flow = Object.fromEntries(Object.entries(S.flow).map(([k, v]) => [k, v * .7]));
  },

  // --- leaders ------------------------------------------------------------------------
  lawFit(S, p) { let v = 0; for (const l in S.laws) { const a = D.LAWS[l].ax; v += p.bel[a[0]] * a[1]; } return v; },
  leaderYears(S) { let n = 0; for (let i = S.leaders.length - 1; i >= 0 && S.leaders[i].id === S.leader; i--) n++; return Math.max(0, n - 1); },
  politics(S, m) {
    const ad = m.filter(p => age(this, p) >= 18), L = S.leader && this.get(S.leader), fd = this.foodOf(S) / (S.pop * 1.8 + 1); let sum = 0; S.adults = ad.length;
    const hungry = m.filter(p => p.needs.hunger < 25).length / m.length; S.tension = clamp(S.tension * .85 + .15 * (hungry * 2 + S.stats.quarrels / (S.pop + 10) * .35 + S.stats.fights * .06 + (L ? Math.max(0, 50 - (S.approval ?? 50)) / 60 : .2)), 0, 1); for (const k of ['quarrels', 'fights', 'thefts']) S.stats[k] *= .7;
    if (L && L.sett === S.id && !L.dead) {
      for (const p of ad) { if (p === L) continue; const r = p.rel[L.id] || { resp: 0, aff: 0, trust: 0, loy: 0, res: 0 }, f = p.faction && this.faction(p.faction), lf = L.faction;
        const t = 46 - Math.min(14, this.leaderYears(S) * 3) + r.resp * .18 + r.aff * .16 + r.trust * .08 + r.loy * .14 - r.res * .35 + (fd > 5 ? 5 : fd > 2 ? 0 : fd < .8 ? -28 : -10) + this.lawFit(S, p) * 17 + (f ? f.id === lf ? 16 : -11 - Math.max(0, f.griev || 0) * .25 : 0) - Math.max(0, p.tr.ambitious - .6) * 25 + (p.home ? 2 : -7) + (this.kin(p, L) > 1 ? 15 : 0) + (p.tr.stubborn - .5) * -6 + (L.sk.lead - .4) * 18 - Math.min(10, S.stats.deaths); p.sup += (clamp(t, 0, 100) - p.sup) * .13; sum += p.sup; }
      S.stats.deaths *= .85; S.approval = ad.length > 1 ? sum / (ad.length - 1) : 60; S.appr ||= []; S.appr.push(Math.round(S.approval)); if (S.appr.length > 200) S.appr.shift();
      const due = this.day - S.term; if (ad.length > 5 && !this.queued(S, 'election')) { if (due >= D.YEAR) this.callElection(S, 'The leader\'s year is up'); else if (S.approval < 39 && due > 8) { const c = this.candidates(S, ad).find(p => p !== L); if (c) { this.log('crisis', `${full(c)} challenges ${full(L)} for the leadership of ${S.name}.`, [c.id, L.id], S.x, S.y, 4, S.id); this.feel(L, c, { res: 30, aff: -20 }); this.remember(L, 'challenged', c, -6, `${c.name} turned the people against me.`); this.callElection(S, 'The leadership is challenged'); } } }
      // leaders answer hardship with rules
      if (fd < .9 && !S.laws.ration && !S.laws.council) this.enact(S, 'ration', L); else if (fd > 3.5 && S.laws.ration) this.repeal(S, 'ration');
      if (S.stats.thefts > 1.2 && !S.laws.exile && !S.laws.council) this.enact(S, 'exile', L);
    } else { S.leader = null; S.approval = 50; if (ad.length > 5 && this.day - S.noLeader >= (S.leaders.length ? 2 : 2) && !this.queued(S, 'election')) this.callElection(S, S.leaders.length ? 'The settlement needs a new leader' : 'The survivors gather to choose a leader'); else if (ad.length <= 5 && !S.leader && ad.length) { const c = ad.slice().sort((a, b) => b.sk.lead + b.rep * .01 - a.sk.lead - a.rep * .01)[0]; if (!S.outcast && ad.length > 1) { S.leader = c.id; S.term = this.day; } } }
  },
  queued(S, type) { return S.gather?.type === type || S.queue.some(q => q.type === type); },
  agenda(S, g) { S.queue.push({ ids: null, len: 120, ...g, at: this.t }); },
  callElection(S, why) { this.agenda(S, { type: 'election', label: 'Choosing a leader', why, len: 130 }); },
  candidates(S, ad) {
    const sc = p => p.tr.ambitious * 30 + p.sk.lead * 40 + p.rep * .5 + (p.amb === 'lead' ? 22 : 0) + (this.factions.some(f => f.leader === p.id) ? 30 : 0) + (S.leader === p.id ? 30 : 0) - (age(this, p) > 72 ? 40 : 0) - (age(this, p) < 22 ? 20 : 0); const c = ad.slice().sort((a, b) => sc(b) - sc(a) || a.id - b.id).slice(0, 4); return c.filter((p, i) => i < 2 || sc(p) > 45);
  },
  election(S, g) {
    const ad = this.members(S).filter(p => !p.dead && age(this, p) >= 18); if (ad.length < 2) return; const old = S.leader && this.get(S.leader), C = this.candidates(S, ad), v = C.map(() => 0);
    const pick = new Map(); for (const p of ad) { let b = 0, bs = -1e9; C.forEach((c, i) => { let s = 0; if (c === p) s = 200; else { const r = p.rel[c.id]; if (r) s += r.aff * .5 + r.trust * .35 + r.resp * .6 + r.loy * .4 - r.res * .6 - r.fear * .1; for (const k of D.AXES) s += (1 - Math.abs(p.bel[k] - c.bel[k])) * 7; s += c.sk.lead * 25 + c.rep * .25 + (p.faction && p.faction === c.faction ? 35 : 0) + (c === old ? (p.sup - 50) * .9 : 0) + this.rng.range(-9, 9) + (this.families[c.fam]?.rep || 0) * .1; } if (s > bs) { bs = s; b = i; } }); v[b]++; pick.set(p, C[b]); }
    let w = 0; v.forEach((x, i) => { if (x > v[w]) w = i; }); const W = C[w], run = C.map((c, i) => [c, v[i]]).filter(x => x[0] !== W).sort((a, b) => b[1] - a[1])[0];
    for (const [p, c] of pick) if (p !== c) { this.feel(c, p, { loy: 4, trust: 2, aff: 1.5 }); if (c !== W) p.sup = 42; else p.sup = Math.max(p.sup, 60); if (this.rng.chance(.05)) this.remember(c, 'backed', p, 3, `${p.name} stood up for me at the vote.`); }
    S.leader = W.id; S.term = this.day; S.leaders.push({ id: W.id, t: this.t, v: v[w], of: ad.length }); W.rep += 5; this.remember(W, 'elected', null, 7, `They chose me to lead ${S.name}.`); if (old && old !== W && !old.dead) { this.remember(old, 'deposed', W, -7, `${W.name} took my place.`); this.feel(old, W, { res: 25, aff: -15, jeal: 15 }); old.rep -= 2; }
    if (run && run[1] > 1) { this.feel(run[0], W, { res: 10, jeal: 12 }); this.remember(run[0], 'lost vote', W, -4, `I lost the vote to ${W.name}.`); }
    this.log('election', old === W ? `${full(W)} keeps the leadership of ${S.name}, ${v[w]} votes of ${ad.length}.` : `${full(W)} is chosen to lead ${S.name} with ${v[w]} of ${ad.length} votes${run ? `, ahead of ${full(run[0])}` : ''}.`, [W.id, run?.[0].id, old?.id], S.x, S.y, 4, S.id); this.say(W, 'I won\'t waste this.', 'star', 50);
    for (const p of ad) if (pick.get(p) === W) this.say(p, null, 'cheer'); else if (this.rng.chance(.4)) this.say(p, null, 'anger');
    if (old !== W) { const b = W.bel, lw = {}; if (b.share > .05) lw.common = 1; else lw.plots = 1; if (b.order > .3) lw.exile = 1; if (b.order > .5) lw.curfew = 1; if (b.order < -.3) lw.council = 1; if (b.faith > .45) lw.holy = 1; if (b.faith < -.45) lw.reason = 1; if (W.tr.diligent > .65 && b.share < .3) lw.work = 1; for (const k in S.laws) if (!lw[k] && k !== 'ration') this.repeal(S, k); for (const k in lw) if (!S.laws[k]) this.enact(S, k, W); }
  },
  enact(S, k, L) { S.laws[k] = this.day; this.log('law', `${L ? L.name : S.name} declares ${D.LAWS[k].n}. ${D.LAWS[k].d}`, [L?.id], S.x, S.y, 2, S.id); const a = D.LAWS[k].ax; for (const p of this.members(S)) { const f = p.bel[a[0]] * a[1]; p.sup = clamp(p.sup + f * 7, 0, 100); if (L && f < -.55) this.feel(p, L, { res: 7, aff: -4 }); else if (L && f > .55) this.feel(p, L, { resp: 5 }); } },
  repeal(S, k) { delete S.laws[k]; },
  leaderTour(p) { const S = this.S(p); p.sk.lead = Math.min(1, p.sk.lead + .008); let n = 0; for (const q of this.members(S)) if (q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 6 && n++ < 6) { this.feel(q, p, { resp: 1 + p.sk.lead * 2, aff: p.tr.kind * 2 - .6 }); q.needs.safety = Math.min(100, q.needs.safety + 3); }
    const foe = this.members(S).find(q => Math.hypot(q.x - p.x, q.y - p.y) < 12 && Object.values(q.rel).some(r => r.res > 45)); if (foe && this.rng.chance(.4)) { const id = +Object.keys(foe.rel).find(i => foe.rel[i].res > 45), o = this.get(id); if (o && !o.dead && o !== p) { foe.rel[id].res *= .6; this.say(p, `${foe.name}. ${o.name}. Enough.`, 'dove', 16, foe); this.feel(foe, p, { resp: 3 }); } } },

  // --- gatherings -----------------------------------------------------------------------
  runGatherings() {
    for (const S of this.setts) {
      if (S.gone) continue; const g = S.gather;
      if (g) { if (this.t >= g.t1) { S.gather = null; this.resolve(S, g); } else if (!g.begun && this.t >= g.t0) { g.begun = 1; if (!this.coarse) this.fx.push({ k: 'gather', g, s: S.id }); this.noteDrama(g.x, g.y, 60, g.label, g.data || []); } continue; }
      if (!S.queue.length) continue; const h = this.tod; if (h < 9 || h > 19.2) continue; const q = S.queue.find(q => q.type === 'funeral' || q.type === 'trial' || h > 15.5 && !(q.type === 'wedding' && this.t - q.at < 2 * D.DAY)); if (!q) continue;
      S.queue.splice(S.queue.indexOf(q), 1); let b = null; const has = k => S.has[k] ? this.b(S.first[k]) : null;
      if (q.type === 'wedding') b = has('temple') || has('hall'); else if (q.type === 'funeral') b = this.cemetery(S); else if (q.type === 'sermon') b = has('temple'); else b = has('hall');
      const c = b ? { x: b.x + b.w / 2, y: b.y + b.h + 2.3 } : this.hearth({ id: 0 }, S); S.gather = { ...q, x: c.x, y: c.y, t0: this.t + 50, t1: this.t + 50 + q.len, begun: 0 };
      for (const p of this.members(S)) { const pl = p.plan; if (pl && !p.carry && (pl.type === 'work' || pl.type === 'rest' || pl.type === 'social' || pl.type === 'play') && (!q.ids || q.ids.includes(p.id)) && !p.boat) { p.plan = null; p.path = null; p.cd = 0; p.act = 'idle'; } }
    }
  },
  resolve(S, g) {
    const m = this.members(S), here = m.filter(p => p.act === 'attend' || Math.hypot(p.x - g.x, p.y - g.y) < 8);
    if (g.type === 'election') this.election(S, g);
    else if (g.type === 'wedding') { const [a, b] = g.data.map(i => this.get(i)); if (!a.dead && !b.dead) { this.marry(a, b); for (const p of here) { this.feel(p, a, { aff: 3 }); this.feel(p, b, { aff: 3 }); p.needs.social = Math.min(100, p.needs.social + 25); this.say(p, null, p.id % 2 ? 'heart' : 'cheer'); } this.puff('petals', g.x, g.y, 30); } }
    else if (g.type === 'funeral') { for (const id of g.data) this.bury(S, this.get(id)); for (const p of here) { p.needs.social = Math.min(100, p.needs.social + 8); for (const q of here.slice(0, 5)) if (q !== p) this.feel(p, q, { aff: 1.5, loy: 1 }); } const d = this.get(g.data[0]); this.log('funeral', `${g.data.length > 1 ? `${full(d)} and ${g.data.length - 1} other${g.data.length > 2 ? 's' : ''} are` : `${full(d)} is`} laid to rest. ${here.length} stand at the grave.`, g.data, g.x, g.y, 2, S.id); if (d.rep > 32 && S.leaders.some(l => l.id === d.id) && !this.customs.some(c => c.who === d.id)) this.custom(S, `${d.name}'s Day`, `in memory of ${full(d)}`, 'memorial', d.id); }
    else if (g.type === 'festival') { for (const p of here) { p.needs.social = 100; p.needs.comfort = Math.min(100, p.needs.comfort + 25); p.needs.purpose = Math.min(100, p.needs.purpose + 15); p.sup = Math.min(100, p.sup + 3); for (let k = 0; k < 3; k++) { const q = this.rng.pick(here); if (q !== p) { this.bond(p, q, { aff: 5 }); const r = p.rel[q.id]; if (r.res > 0) r.res *= .7; if (this.canLove(p, q) && !p.spouse && !q.spouse && this.rng.chance(.5)) this.feel(p, q, { attr: 12 }); } } this.say(p, null, this.rng.pick(['note', 'cheer', 'laugh'])); } S.tension *= .6; const c = this.customs.find(c => c.id === g.data[0]); this.log('festival', `${S.name} keeps ${c ? c.name : 'a feast'}. ${here.length} dance until the fire burns low.`, [], g.x, g.y, 2, S.id); this.puff('sparks', g.x, g.y, 30); }
    else if (g.type === 'trial') this.trial(S, g, here);
    else if (g.type === 'sermon') { const p = this.get(g.data[0]); if (p && !p.dead) this.sermon(p); }
  },

  // --- justice ----------------------------------------------------------------------------
  accuse(S, p, crime, v) { if (p.dead || S.outcast || p.sett !== S.id || S.queue.some(q => q.type === 'trial' && q.data[0] === p.id)) return; this.agenda(S, { type: 'trial', label: `The trial of ${p.name}`, data: [p.id, v.id], crime, len: 100 }); },
  trial(S, g, here) {
    const p = this.get(g.data[0]), v = this.get(g.data[1]), J = S.leader && S.leader !== p.id ? this.get(S.leader) : here.filter(q => q !== p && q !== v && age(this, q) > 30).sort((a, b) => b.rep - a.rep)[0]; if (!p || p.dead || !J || p.sett !== S.id) return;
    const sev = { theft: .35, violence: .42, murder: 1.25, sabotage: .8 }[g.crime] + Math.min(.3, (p.convict || 0) * .1), mercy = J.tr.kind * .55 + (J.rel[p.id]?.aff || 0) * .006 + p.rep * .008 - J.bel.order * .25 + (this.kin(J, p) ? .35 : 0) + this.rng.range(-.15, .15), x = sev - mercy; let out;
    if (x > (S.laws.exile ? .5 : .8) && !(p.exiledOn && this.day - p.exiledOn < 72)) out = 'exile'; else if (x > .15) out = 'labour'; else if (x > -.1) out = 'fine'; else out = 'forgiven'; p.convict = (p.convict || 0) + (out === 'forgiven' ? 0 : 1);
    const txt = { exile: `is found guilty of ${g.crime} and sent away from ${S.name}`, labour: `is found guilty of ${g.crime} and owes the settlement hard labour`, fine: `is found guilty of ${g.crime} and made to repay ${v.name}`, forgiven: `is tried for ${g.crime} and forgiven` }[out];
    this.log(out === 'exile' ? 'exile' : 'trial', `${full(p)} ${txt}. ${full(J)} gives the judgement.`, [p.id, v.id, J.id], g.x, g.y, out === 'exile' ? 4 : 3, S.id); this.say(J, out === 'forgiven' ? 'Go home. All of you.' : 'This is what we decided.', 'scales', 55, p);
    const kinV = this.members(S).filter(q => q !== p && (q === v || this.kin(q, v) > 1)), kinP = this.members(S).filter(q => q !== p && this.kin(q, p) > 1);
    if (out === 'forgiven') { p.rep += 1; this.feel(p, J, { aff: 20, loy: 15, resp: 10 }); this.remember(p, 'pardoned', J, 6, `${J.name} forgave me.`); for (const q of kinV) { this.feel(q, J, { res: 14, trust: -12 }); q.sup -= 12; } if (!v.dead) this.remember(v, 'no justice', J, -5, `${J.name} let ${p.name} walk free.`); }
    else { this.feel(p, J, { res: 20, aff: -15 }); for (const q of kinV) { this.feel(q, J, { resp: 7, trust: 6 }); if (q.rel[p.id]) q.rel[p.id].res *= .65; } if (out === 'fine') { const n = Math.min(p.wealth, 10); p.wealth -= n; if (!v.dead) v.wealth += n; } if (out === 'labour') { p.labour = this.day + 9; p.needs.status = 10; p.rep -= 2; }
      if (out === 'exile') { this.remember(p, 'exiled', J, -10, `${J.name} sent me away from ${S.name}.`); for (const q of kinP) { this.feel(q, J, { res: 30, aff: -25, loy: -30 }); q.sup -= 20; this.remember(q, 'kin exiled', J, -6, `${J.name} sent ${p.name} away.`); } this.banish(p, S); } }
  },
  banish(p, S) {
    p.exiledOn = this.day; p.convict = 0; (p.banned ||= []).push(S.id); const o = this.setts.find(q => q !== S && !q.gone && !q.outcast && !p.banned.includes(q.id) && (q.opinion[S.id] ?? 0) < 20); let E = o; if (!E) { E = this.setts.find(q => q.outcast && !q.gone); if (!E) { const c = this.world.pois.find(q => q.k === 'camp'); E = this.newSettlement('The Outcasts\' Fire', c.x, c.y, S.id); E.outcast = 1; const f = this.place('fire', E, { near: c, done: true }); E.pile = f.id; this.refresh(E); } }
    this.emigrate(p, E); p.exile = this.day + 1; const sp = p.spouse && this.get(p.spouse); if (sp && !sp.dead && sp.sett === S.id && this.rel(sp, p).loy > 55 && this.rel(sp, p).aff > 30) { this.emigrate(sp, E); for (const k of p.kids) { const c = this.get(k); if (!c.dead && c.sett === S.id && age(this, c) < 16) this.emigrate(c, E); } this.log('exile', `${full(sp)} follows ${p.name} into exile.`, [sp.id, p.id], sp.x, sp.y, 3, S.id); }
  },
  emigrate(p, E) { this.moveOut(p); if (p.faction) { const f = this.faction(p.faction); if (f && f.sett !== E.id) { f.members = f.members.filter(i => i !== p.id); if (f.leader === p.id) f.leader = null; p.faction = null; } } if (p.carry) { this.S(p).stock[p.carry.k] += p.carry.n; p.carry = null; } p.sett = E.id; p.plan = null; p.path = null; p.talk = null; p.inside = null; p.sup = 50; p.job = 'none'; for (const S of this.setts) S._m = null; const q = this.world.nearestReach(E.x + this.rng.range(-3, 3), E.y + this.rng.range(-2, 3)); p.exileTo = q; if (!this.world.walkable(p.x, p.y)) { const z = this.world.nearestReach(p.x, p.y); p.x = z.x; p.y = z.y; } E.stock.fruit += 3; if (p.faction) { const f = this.faction(p.faction); if (f && f.sett !== E.id) { f.members = f.members.filter(i => i !== p.id); p.faction = null; } } },

  // --- factions: clusters of people who like each other, agree, and resent the same things -----
  faction(id) { return this.factions.find(f => f.id === id); },
  factionLife(S, m) {
    const ad = m.filter(p => age(this, p) >= 18), rng = this.rng, L = S.leader && this.get(S.leader), here = this.factions.filter(f => !f.gone && f.sett === S.id);
    for (const f of here) {
      let mem = f.members.map(i => this.get(i)).filter(p => p && !p.dead && p.sett === S.id); let H = f.leader && this.get(f.leader);
      if (!H || H.dead || H.sett !== S.id) { H = mem.slice().sort((a, b) => b.sk.lead + b.tr.ambitious - a.sk.lead - a.tr.ambitious)[0]; f.leader = H?.id ?? null; if (H) this.log('faction', `${full(H)} now speaks for ${f.name}.`, [H.id], H.x, H.y, 2, S.id); }
      if (H) for (const p of mem.slice()) { const r = p.rel[H.id], s = (r ? r.aff * .4 + r.loy * .4 + r.resp * .2 - r.res * .5 : 0) + p.bel[f.ax] * f.sg * 30; if (p !== H && s < 2 && rng.chance(.5)) { mem.splice(mem.indexOf(p), 1); p.faction = null; this.feel(H, p, { aff: -8, trust: -10 }); this.remember(p, 'left', null, -1, `I left ${f.name}.`); } }
      if (H) for (const p of ad) { if (p.faction || p === H || p.sett !== S.id) continue; let k = 0, n = 0; for (const q of mem) { const r = p.rel[q.id]; if (r) { k += r.aff; n++; } } const r = p.rel[H.id], s = (n ? k / n : 0) * .6 + (r ? r.aff * .35 + r.resp * .25 - r.res * .4 : -8) + p.bel[f.ax] * f.sg * 34 + (p.sup < 40 && L && L.faction !== f.id ? 8 : 0); if (s > 33 && rng.chance(.35)) { mem.push(p); p.faction = f.id; this.feel(H, p, { aff: 5, loy: 5 }); this.feel(p, H, { loy: 8 }); } }
      f.members = mem.map(p => p.id); f.peak = Math.max(f.peak || 0, mem.length);
      if (mem.length < 3) { f.gone = this.day; for (const p of mem) p.faction = null; this.log('faction', `${f.name} falls apart.`, [f.leader], S.x, S.y, 2, S.id); continue; }
      for (let i = 0; i < mem.length; i++) { const q = rng.pick(mem); if (q !== mem[i]) this.feel(mem[i], q, { aff: 2, loy: 2, trust: 1 }); }
      for (const o of here) if (o !== f && !o.gone && o.ax === f.ax && o.sg !== f.sg && H && o.leader) { const O = this.get(o.leader); this.feel(H, O, { aff: -4, res: 3 }); }
      // grievance: how far this group stands from those in charge
      if (L && H && H !== L && L.faction !== f.id) { const g = mem.reduce((s, p) => s + (50 - p.sup) + (p.rel[L.id]?.res || 0) * .4, 0) / mem.length - this.lawFit(S, { bel: { faith: 0, share: 0, order: 0, home: 0, [f.ax]: f.sg } }) * 10; f.griev = clamp((f.griev || 0) * .8 + g * .25, -30, 100);
        if (f.griev > 11 && mem.length >= 8 && S.pop > 44 && this.day > 40 && this.day - (S.lastSplit || 0) > 60 && this.setts.filter(q => !q.gone && !q.outcast).length < 4 && rng.chance(.35)) this.split(S, f, mem, H, L);
        else if (f.griev > 7 && rng.chance(.3)) { const a = rng.pick(mem); this.say(a, rng.pick(['They don\'t speak for us.', 'How long do we put up with this?', 'There is good land elsewhere.']), 'anger', 20); for (const p of mem) p.sup -= 2; } } else f.griev = (f.griev || 0) * .7;
    }
    if (here.filter(f => !f.gone).length < 3 && ad.length > 14 && this.day > 8) {
      for (const H of ad.filter(p => p.sett === S.id && !p.faction && p !== L && (p.tr.ambitious > .55 || p.amb === 'lead') && p.tr.social > .3).sort((a, b) => b.tr.ambitious + b.sk.lead - a.tr.ambitious - a.sk.lead).slice(0, 5)) {
        const ax = D.AXES.reduce((m, k) => Math.abs(H.bel[k]) > Math.abs(H.bel[m]) ? k : m, 'faith'), sg = Math.sign(H.bel[ax]); if (Math.abs(H.bel[ax]) < .35 || this.factions.some(f => !f.gone && f.sett === S.id && f.ax === ax && f.sg === sg)) continue;
        const w = ad.filter(p => p !== H && p.sett === S.id && !p.faction && p.rel[H.id] && p.rel[H.id].aff > 14 && p.bel[ax] * sg > .12); if (w.length < 4) continue;
        const used = this.factions.map(f => f.name), pool = D.FACTION_NAMES[ax + sg].filter(n => !used.includes(n)), name = pool.length ? rng.pick(pool) : `${H.fam}'s People`, f = { id: this.factions.length + 1, name, ax, sg, color: D.FACTION_COLORS[this.factions.length % 10], founder: H.id, leader: H.id, members: [H.id, ...w.map(p => p.id)], sett: S.id, since: this.day, griev: 0, peak: w.length + 1, gone: 0 };
        this.factions.push(f); for (const p of [H, ...w]) { p.faction = f.id; if (p !== H) this.feel(p, H, { loy: 15, resp: 6 }); } this.log('faction', `${full(H)} gathers ${w.length} others who ${D.AXISWORD[ax][sg > 0 ? 1 : 0].replace(/^(\w+?)s /, (_, v) => ({ believe: 'believe', trust: 'trust', see: 'see', long: 'long', distrust: 'distrust' }[v] || v) + ' ')}. They call themselves ${name}.`, [H.id], H.x, H.y, 4, S.id); this.say(H, 'We are not alone in this.', 'star', 45); break;
      }
    }
  },
  split(S, f, mem, H, L) {
    const site = this.world.sites.filter(q => this.setts.every(s => s.gone || Math.hypot(s.x - q.x, s.y - q.y) > 20)).sort((a, b) => Math.hypot(a.x - S.x, a.y - S.y) - Math.hypot(b.x - S.x, b.y - S.y))[0]; if (!site) return;
    const go = new Set(mem); for (const p of mem) { const sp = p.spouse && this.get(p.spouse); if (sp && !sp.dead && sp.sett === S.id) { if (this.rel(sp, p).aff + this.rel(sp, p).loy > 40 && sp.id !== S.leader) go.add(sp); else if (sp.id !== S.leader) { this.remember(sp, 'left behind', p, -8, `${p.name} went with ${f.name}. I stayed.`); this.feel(sp, p, { aff: -25, res: 30 }); } } for (const k of p.kids) { const c = this.get(k); if (!c.dead && c.sett === S.id && age(this, c) < 16) go.add(c); } }
    const names = this.setts.map(s => s.name), nm = this.rng.pick(PLACE.filter(n => !names.includes(n))), E = this.newSettlement(nm, site.x, site.y, S.id), share = go.size / S.pop * .8; S.lastSplit = E.lastSplit = this.day;
    for (const k in S.stock) { const q = Math.floor(S.stock[k] * share); S.stock[k] -= q; E.stock[k] += q; } for (const p of go) this.emigrate(p, E); f.sett = E.id; f.members = mem.map(p => p.id); for (const p of mem) p.faction = f.id; E.leader = H.id; E.term = this.day; E.leaders.push({ id: H.id, t: this.t, v: go.size, of: go.size });
    const p = this.place('pile', E, { near: site, done: true }); E.pile = p.id; this.place('fire', E, { near: site, done: true }); this.refresh(E); E.pop = go.size; if (f.ax === 'share') E.laws[f.sg > 0 ? 'common' : 'plots'] = this.day; else E.laws.common = this.day; S.opinion[E.id] = -35; E.opinion[S.id] = -45; f.griev = 0;
    for (const q of this.members(S)) { this.feel(q, H, { res: 12, aff: -8 }); } for (const q of go) if (age(this, q) > 14) { this.feel(q, L, { res: 8 }); this.remember(q, 'founding', H, 5, `We left ${S.name} with ${H.name} and built our own place.`); }
    this.log('split', `${f.name} break with ${S.name}. ${go.size} people follow ${full(H)} out to found ${nm}.`, [H.id, L.id], S.x, S.y, 5, S.id); this.say(H, 'Take what you can carry. We go.', 'star', 90); this.custom(E, 'Founding Day', `the day they left ${S.name}`, 'feast');
  },
  abandonSettlement(S) { if (S.gone) return; S.gone = this.day + 1; for (const f of this.factions) if (f.sett === S.id && !f.gone) { f.gone = this.day; for (const p of this.living) if (p.faction === f.id) p.faction = null; } for (const b of this.buildings) if (b.sett === S.id) b.ruin = b.type === 'farm' || b.done ? 1 : b.ruin; if (!S.outcast) this.log('split', `${S.name} stands empty.`, [], S.x, S.y, 4, S.id); },
  neighbours(S, m) {
    const rng = this.rng; for (const O of this.setts) { if (O === S || O.gone || !O.pop) continue; S.opinion[O.id] ??= 0; S.opinion[O.id] += (0 - S.opinion[O.id]) * .008 + (m.filter(p => p.exes.length).length ? 0 : 0); }
    if (S.parent != null && !S.outcast && S.pop < 6) { const P = this.setts[S.parent]; if (P && !P.gone) { this.log('split', `The last of ${S.name} give up and walk back to ${P.name}.`, m.map(p => p.id).slice(0, 4), S.x, S.y, 4, S.id); for (const p of m) { this.emigrate(p, P); p.sup = 55; } for (const k in S.stock) { P.stock[k] += S.stock[k] * .7; S.stock[k] = 0; } this.abandonSettlement(S); return; } }
    if (S.outcast && S.pop > 8 && m.filter(p => age(this, p) > 17).length > 4) { const nm = this.rng.pick(PLACE.filter(n => !this.setts.some(s => s.name === n))); S.outcast = 0; S.noLeader = this.day; this.log('split', `There are ${S.pop} people living at the outcasts' fire now. They stop calling it that. They call it ${nm}.`, [], S.x, S.y, 5, S.id); S.name = nm; S.opinion[S.parent] = -30; return; }
    if (S.outcast) { for (const p of m) if (p.exile && this.day - p.exile > 18 && rng.chance(.05)) { const P = this.setts[S.parent]; if (P.gone) continue; const L = P.leader && this.get(P.leader); if (L && L.tr.kind + (L.rel[p.id]?.aff || 0) * .01 > .45) { p.exile = 0; this.emigrate(p, P); p.rep += 4; this.remember(p, 'return', L, 8, `${L.name} let me come home.`); this.feel(p, L, { aff: 25, loy: 30, res: -40 }); this.log('pardon', `${full(L)} pardons ${full(p)}, who comes home from exile.`, [p.id, L.id], p.x, p.y, 4, P.id); } } return; }
    if (this.foodOf(S) < S.pop && this.day % 3 === 0) for (const O of this.setts) if (O !== S && !O.gone && !O.outcast && S.opinion[O.id] < -40 && this.foodOf(O) > O.pop * 2 && rng.chance(.25)) { const R = m.filter(p => age(this, p) > 18 && p.tr.brave > .5 && p.tr.kind < .65 && p.hp > 60).slice(0, 6); if (R.length < 3) break; const c = this.storeSpot(R[0], O), h = this.storeSpot(R[0], S); for (const p of R) { if (p.carry) this.deposit(p); p.talk = null; p.inside = null; p.path = null; p.plan = { type: 'crime', label: `Raiding ${O.name}`, i: 0, away: 1, t0: this.t, steps: [{ k: 'go', x: c.x + p.off, y: c.y }, { k: 'do', a: 'raid', d: 14, to: O.id }, { k: 'go', x: h.x, y: h.y }, { k: 'do', a: 'drop', d: 5 }] }; this.world.walkable(p.x, p.y) || Object.assign(p, this.world.nearestReach(p.x, p.y)); } O.opinion[S.id] = clamp((O.opinion[S.id] ?? 0) - 35, -100, 100); this.log('raid', `Hungry and bitter, ${R.length} people from ${S.name} set out to raid the stores of ${O.name}.`, R.map(p => p.id), S.x, S.y, 5, S.id); break; }
  },
  caravanDeal(p, to) {
    const S = this.S(p), O = this.setts[to]; if (!O || O.gone) return; const best = (A, B) => ['stone', 'wood', 'clay', 'fiber', 'cloth', 'tools', 'herbs', 'grain', 'fruit', 'fish', 'meal'].map(k => [k, A.stock[k] / (A.pop + 5) - B.stock[k] / (B.pop + 5)]).sort((a, b) => b[1] - a[1])[0]; const a = best(S, O), b = best(O, S), v = (X, k) => Math.min(12, Math.floor(X.stock[k] * .25));
    const x = v(S, a[0]), y = v(O, b[0]); if (a[0] !== b[0] && x > 0 && y > 0) { S.stock[a[0]] -= x; O.stock[a[0]] += x; O.stock[b[0]] -= y; S.stock[b[0]] += y; } for (const [A, B] of [[S, O], [O, S]]) A.opinion[B.id] = clamp((A.opinion[B.id] ?? 0) + 7, -100, 100); p.wealth += 1.5; p.sk.trade = Math.min(1, p.sk.trade + .02); S.caravans = (S.caravans || 0) + 1;
    if (S.caravans === 1) this.log('trade', `${full(p)} carries the first goods from ${S.name} to ${O.name}: ${a[0]} for ${b[0]}.`, [p.id], p.x, p.y, 3, S.id); for (const q of this.members(O)) if (Math.hypot(q.x - p.x, q.y - p.y) < 5) this.bond(p, q, { aff: 3, trust: 2 }); this.say(p, 'Good trade.', 'coin', 20);
  },

  // --- belief and custom --------------------------------------------------------------------
  faiths() {
    const rng = this.rng; if (this.creeds.length < 3 && this.day > 5) { const omen = (this.s.flags.omen || 0) > this.day - 6 ? 4 : 1; for (const p of this.living) { if (p.dead || p.creed != null || age(this, p) < 20 || p.bel.faith < .55 || p.sk.preach + p.sk.lead + p.tr.social < .8) continue; if (rng.chance(.006 * omen * (this.creeds.length ? .25 : 1))) { const used = this.creeds.map(c => c.name), pool = D.CREEDS.filter(c => !used.includes(c[0])), c = rng.pick(pool); this.creeds.push({ id: this.creeds.length, name: c[0], tenet: c[1], founder: p.id, since: this.day, sett: p.sett }); p.creed = this.creeds.length - 1; p.rep += 3; this.remember(p, 'vision', null, 9, 'I understood, all at once, what this place is.'); this.log('creed', `${full(p)} begins to teach the way of ${c[0]}: "${c[1]}."`, [p.id], p.x, p.y, 4, p.sett); this.say(p, c[1] + '.', 'star', 70); break; } } }
    for (const c of this.creeds) c.n = this.living.reduce((n, p) => n + (!p.dead && p.creed === c.id ? 1 : 0), 0);
  },
  sermon(p) { const c = p.creed; if (c == null) return; p.sk.preach = Math.min(1, p.sk.preach + .012); this.say(p, this.creeds[c].tenet + '.', 'star', 18); let n = 0; for (const q of this.members(this.S(p))) { if (q === p || age(this, q) < 8 || Math.hypot(q.x - p.x, q.y - p.y) > 7) continue; const r = this.feel(q, p, { resp: q.bel.faith > 0 ? 2 : -2 }); q.bel.faith = clamp(q.bel.faith + (q.bel.faith > -.3 ? .03 : -.01), -1, 1); if (q.creed == null && q.bel.faith > .1 && r.aff + q.bel.faith * 50 > 18 && this.rng.chance(.3)) { q.creed = c; n++; this.bond(q, p, { loy: 8, aff: 4 }); } else if (q.creed != null && q.creed !== c && this.rng.chance(.1)) this.bond(q, p, { aff: -4, res: 3 }); } },
  custom(S, name, origin, kind, who = null) { if (this.customs.some(c => c.name === name && c.sett === S.id)) return; this.customs.push({ id: this.customs.length + 1, name, origin, kind, doy: this.day % D.YEAR, since: this.day, sett: S.id, who }); this.log('custom', `A custom begins in ${S.name}: ${name}, ${origin}.`, [who], S.x, S.y, 2, S.id); },
  calendar(S, m) {
    const f = this.s.flags, doy = this.day % D.YEAR;
    if (S.id === 0 && this.day === D.YEAR - 1) { this.custom(S, 'the Night of Lanterns', 'for those the sea kept', 'memorial'); const c = this.customs.at(-1); c.doy = 0; }
    if ((f.harvests || 0) >= 3 && this.season === 2 && !this.customs.some(c => c.kind === 'harvest' && c.sett === S.id)) this.custom(S, 'the First Loaf', 'held when the grain is in', 'harvest');
    for (const c of this.customs) if (c.sett === S.id && c.doy === doy && !this.queued(S, 'festival') && S.pop > 8) { if (this.foodOf(S) > S.pop) { S.stock[this.foodOf(S) > 0 && S.stock.meal > S.pop ? 'meal' : 'fruit'] *= .8; this.agenda(S, { type: 'festival', label: `Celebrating ${c.name}`, data: [c.id], len: 180 }); } else if (c.since !== this.day) this.log('custom', `There is too little food to keep ${c.name} this year.`, [], S.x, S.y, 2, S.id); }
    if (S.toBury.length) { const ids = S.toBury.splice(0), ps = ids.map(i => this.get(i)); const go = m.filter(q => ps.some(p => this.kin(q, p) > 0 || (q.rel[p.id]?.aff || 0) > 15) || q.job === 'priest' || q.id === S.leader || q.id % 7 === 0).map(q => q.id); this.agenda(S, { type: 'funeral', label: `Burying ${ps[0].name}`, data: ids, ids: go, len: 90 }); }
    const made = S.has, y = this.day - S.founded; let era = 0; if (y > 9 && (S.stock.cloth > 2 || S.era) && (made.hut || made.house || 0) > 2) era = 1; if (era && made.workshop && (made.hut || 0) + (made.house || 0) > 8 && y > 90) era = 2; if (era === 2 && made.market && made.smithy && (made.house || 0) > 7 && y > 230) era = 3; if (era > S.era) { S.era = era; this.log('era', [``, `The rags of the Meridian are giving way to woven island cloth in ${S.name}.`, `${S.name} is a village now. People dress in dyed homespun.`, `${S.name} has become a proper town, with tailors to match.`][era], [], S.x, S.y, 3, S.id); }
  },
};
