// What cannot be undone: ages, inventions, landmarks, scars, and the record of turning points.
import { clamp } from './rng.js';
import { W, H, T } from './world.js';
import * as D from './data.js';
import { age, full } from './people.js';

export const freshHistory = () => ({ era: 0, eraAt: [0], tech: {}, turns: [], arcs: [], nextArc: 1, marks: [], nextMark: 1, cool: {}, used: {}, audits: [], feuds: [], reg: {}, recent: {}, beast: 'wild', stance: null, ties: {}, maps: [], compact: 0, fires: 0 });

// Ordinary life goes in the parish register once it is ordinary. History keeps what changed something.
const EVERYDAY = new Set(['birth', 'death', 'grown', 'engaged', 'wedding', 'funeral', 'festival', 'divorce', 'adopt', 'theft', 'trial', 'fight', 'feud', 'peace', 'line']);
const LIMIT = { storm: 1, flood: 1, fire: 3, sick: 3, attack: 2, hunt: 2, ruin: 2, build: 7, festival: 2, custom: 3, theft: 3, trial: 3, fight: 3, feud: 3, faction: 4, election: 4, leader: 4, crisis: 3, exile: 3, drought: 2, hunger: 3, trade: 3, arrival: 3, law: 4, funeral: 3, pardon: 2, raid: 3, escape: 3, contact: 2, peace: 2, divorce: 2, adopt: 2, line: 2, engaged: 4, creed: 3 };

export const History = {
  get h() { return this.s.h ||= freshHistory(); },
  log(k, txt, ids = [], x = null, y = null, imp = 2, sett = null, o = null) {
    const e = { t: this.t, k, txt, ids: ids.filter(i => i != null), x, y, imp, sett, ...o }, h = this.h, yr = this.year, g = h.reg[yr] ||= {}; g[k] = (g[k] || 0) + 1;
    const R = (h.recent[k] ||= []), lim = LIMIT[k] ?? 6; while (R.length && R[0] < this.day - 108) R.shift();
    const plain = EVERYDAY.has(k) && imp < 5 && this.living.length > 130 && !e.ids.some(i => this.notable(this.get(i))), many = imp < 5 && !e.turn && R.length >= lim && this.day > 360 && !(k === 'birth' || k === 'wedding' || k === 'death' || k === 'grown');
    if (plain || many) { this.register.push(e); if (this.register.length > 2600) this.register.splice(0, 200); } else { if (this.day > 72) R.push(this.day); this.history.push(e); if (this.history.length > 5000) { let w = 1; for (let i = 1; i < 2000; i++) if (this.history[i].imp < this.history[w].imp) w = i; this.history.splice(w, 1); } }
    if (!this.coarse) { this.fx.push({ k: 'log', e }); if (x != null) this.noteDrama(x, y, imp * 20, txt, e.ids); }
    return e;
  },
  notable(p) { if (!p) return false; const F = this.families[p.fam]; return !!(p.rep > 42 || p.ep || p.led || F?.great && p.seatHeir); },

  // A turning point: something after which the island is different. cause says what led to it, effect says what it left.
  turn(title, txt, o = {}) {
    // the second time something happens it is not the same event, and the record should not read as if it were
    const seen = this.h.titles ||= {}, base = title, n = seen[base] = (seen[base] || 0) + 1; if (n > 1) title = /^The /.test(base) && n < 7 ? `The ${['', '', 'second', 'third', 'fourth', 'fifth', 'sixth'][n]} ${base.slice(4)}` : `${base}, Year ${this.year}`;
    const S = o.S ?? null, e = this.log(o.k || 'turn', txt, o.ids || [], o.x ?? S?.x ?? null, o.y ?? S?.y ?? null, 5, S ? S.id : null, { turn: 1, title, cause: o.cause || null, effect: o.effect || null, arc: o.arc || null });
    const t = { t: this.t, title, txt, k: o.k || 'turn', cause: o.cause || null, effect: o.effect || null, ids: e.ids, x: e.x, y: e.y, sett: e.sett, arc: o.arc || null }; this.h.turns.push(t); if (o.god) t.god = e.god = 1; return t;
  },
  yearOf(t) { return Math.floor(t / D.DAY / D.YEAR) + 1; },
  since(t) { const d = this.yearOf(this.t) - this.yearOf(t); return d < 1 ? 'this year' : d === 1 ? 'last year' : `${d} years ago`; },

  // --- marks on the land ------------------------------------------------------------------
  mark(k, name, x, y, txt, o = {}) {
    const w = this.world; let bx = null, bs = 1e9; const occ = this.occupied(); // somewhere open, close to where it happened
    for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const X = (x | 0) + i, Y = (y | 0) + j, c = Y * W + X; if (X < 2 || Y < 2 || X >= W - 2 || Y >= H - 2 || !w.reach[c] || !w.cost[c] || w.tile[c] === T.FORD || (occ[c] && !o.flat)) continue; const s = Math.hypot(i, j) + (w.road[c] ? 2 : 0) + (this.h.marks.some(m => Math.hypot(m.x - X - .5, m.y - Y - .5) < 1.6) ? 6 : 0); if (s < bs) { bs = s; bx = { x: X + .5, y: Y + .5 }; } }
    const q = bx || w.nearestReach(x, y), m = { id: this.h.nextMark++, k, name, x: q.x, y: q.y, txt, t: this.t, sett: o.S ? o.S.id : null, who: o.who ?? null, r: o.r || 0 }; this.h.marks.push(m); for (const n of w.nodes) if (Math.abs(n.x - m.x) < .8 && Math.abs(n.y - m.y) < .8) { n.gone = 1e9; n.food = 0; } return m;
  },
  hasMark(k, S) { return this.h.marks.some(m => m.k === k && (!S || m.sett === S.id)); },

  // --- invention ---------------------------------------------------------------------------
  knows(S, k) { return !!S.tech?.[k]; },
  yieldOf(S, k) {
    const t = S.tech || {}, sp = S.spec; let v = 1; if (k === 'fish') v += (t.boats ? .25 : 0) + (S.has.harbor ? .35 : 0) + (sp === 'fishing' ? .25 : 0); if (k === 'wood') v += (S.has.sawmill ? .6 : 0) + (t.forge ? .2 : 0) + (sp === 'timber' ? .3 : 0); if (k === 'mine') v += (t.forge ? .5 : 0) + (t.masonry ? .3 : 0) + (sp === 'mining' || sp === 'pottery' ? .3 : 0);
    if (k === 'farm') v += (t.forge ? .15 : 0) + (t.irrigation ? .6 : 0) + (S.has.mill ? .4 : 0) + (sp === 'farming' ? .25 : 0) + (t.roads ? .05 : 0); return v;
  },
  // why this settlement needs it now: 0 is no reason at all
  techNeed(S, k) {
    const f = this.s.flags, h = this.h, has = S.has, st = S.stock, P = S.press || {}, fd = this.foodOf(S) / (S.pop * 1.8 + 1), day = this.day, late = (f.lastFamine || -999) > day - 500 ? 1 : 0;
    switch (k) {
      case 'granary': return 1 + (S.famine ? 1.5 : 0) + (this.season === 2 ? .5 : 0); case 'boats': return .7 + (fd < 2 ? 1.2 : 0) + (has.fire ? .2 : 0);
      case 'kiln': return .5 + (st.clay > 5 ? .5 : 0) + (S.spec === 'pottery' ? 1.5 : 0) + h.fires * .3; case 'forge': return .5 + (st.iron > 0 ? 1 : 0) + (S.spec === 'mining' ? 1.5 : 0) + (st.tools < S.pop * .3 ? .7 : 0);
      case 'sawmill': return .5 + (P.wood || 0) + (S.spec === 'timber' ? 1.5 : 0) + (S.pop > 90 ? .5 : 0); case 'council': return .4 + S.tension * 1.5 + (this.factions.filter(x => !x.gone && x.sett === S.id).length) * .35; case 'school': return .3 + Math.min(1.6, (P.kids || 0) / 14);
      case 'roads': return S.pop < 60 ? .15 : .5 + S.pop / 160 + (this.setts.filter(x => !x.gone && !x.outcast).length > 1 ? .7 : 0); case 'clinic': return .3 + (f.sickDead || 0) * .12 + (P.filth || 0); case 'masonry': return .4 + (h.fires ? .5 : 0) + (has.road ? .5 : 0) + (f.raids ? .7 : 0);
      case 'irrigation': return .3 + late * 1.5 + (this.weather.drought > 20 ? 2 : 0) + (S.spec === 'farming' ? 1 : 0) + (S.pop > 120 ? .5 : 0); case 'brickwork': return .3 + h.fires * .6 + (S.laws.firecode ? 1.2 : 0) + (S.spec === 'pottery' ? 1 : 0) + (P.crowd || 0); case 'writing': return .4 + S.leaders.length * .05 + h.feuds.length * .15 + (S.pop > 120 ? .5 : 0) + (S.laws.firstborn || S.laws.equalshare ? .4 : 0);
      case 'tokens': return .3 + Math.min(2, (S.caravans || 0) / 120) + (S.spec === 'port' ? 1 : 0); case 'mill': return .4 + (S.spec === 'farming' ? 1 : 0) + late + S.pop / 300; case 'harbor': return !has.dock ? 0 : .4 + (f.boatLost || 0) * .4 + (S.spec === 'port' || S.spec === 'fishing' ? 1 : 0) + (h.stance ? .4 : 0);
      case 'sanitation': return .3 + (P.filth || 0) * 1.4 + (f.sickDead || 0) * .05; case 'lighthouse': return .3 + (f.boatLost || 0) * .5 + (h.used.traders ? .8 : 0) + (S.spec === 'port' ? .6 : 0); case 'shipbuilding': return .3 + (P.leave || 0) * 2 + (S.spec === 'port' ? .7 : 0) + (h.used.traders ? .5 : 0); case 'press': return .4 + (h.stance ? 1 : 0) + (P.unequal || 0);
    } return .5;
  },
  techCost(k) { const q = D.TECH[k]; return q.cost * [1, 2.1, 4.4, 3.9, 3.2][q.era]; },
  spark(S, k, pts, why) { if (!S || S.tech?.[k]) return; const q = (S.think ||= {})[k] ||= { p: 0 }; q.p += pts * this.techCost(k); q.why = why; }, // an accident or a shock that teaches something; pts is a share of the whole
  thinkDay(S, m) {
    S.tech ||= {}; const day = this.day; if (S.outcast || S.pop < 9) return; const open = [];
    for (const k in D.TECH) { const q = D.TECH[k]; if (S.tech[k] || q.era > this.h.era || q.pre?.some(z => !S.tech[z]) || q.iron && !this.s.flags.iron || q.sett && this.setts.filter(x => !x.gone && !x.outcast).length < q.sett) continue; open.push([this.techNeed(S, k), k]); } open.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1));
    for (const [nd, k] of open.slice(0, 3)) {
      const q = D.TECH[k], th = (S.think ||= {})[k] ||= { p: 0 }; let best = null, bs = -1, n = 0; for (const p of m) { if (!q.jobs.includes(p.job)) continue; n++; const v = p.sk[D.JOBS[p.job]] + p.tr.curious * .7 + (p.amb === 'craft' ? .25 : 0) + p.off * .2; if (v > bs) { bs = v; best = p; } } if (!best) continue;
      th.p += bs * (.45 + Math.sqrt(n) * .22) * nd * (S.has.school ? 1.25 : 1) * (S.has.archive ? 1.25 : 1) * (S.has.press ? 1.3 : 1); if (th.p >= this.techCost(k)) { this.invent(S, k, best, th.why); break; }
    }
  },
  invent(S, k, p, why = null, how = null) {
    if (S.tech[k]) return; const q = D.TECH[k], h = this.h, first = !h.tech[k]; S.tech[k] = this.day + 1; delete (S.think || {})[k]; if (!first) { return; } h.tech[k] = { t: this.t, by: p?.id ?? null, sett: S.id, why };
    if (p) { p.rep += 14; this.deed(p, 'inventions'); p.needs.purpose = 100; this.remember(p, 'made', null, 9, `I gave them ${q.n.toLowerCase()}.`); } const P = p ? full(p) : S.name, w = S.name, r = this.rng;
    const say = {
      granary: [`${P} props the grain on stilts, above the damp and the rats. In ${w} winter stops being a guess.`], boats: [`${P} hollows, chars and ribs a hull that rides the surf. ${w} can fish where the big fish are.`],
      kiln: why ? [`After ${why}, ${P} notices that the clay under the ashes has gone hard as rock. By the end of the month ${w} has a kiln.`] : [`${P} builds a chimney over a fire pit and bakes the first true pots. They ring when struck.`], council: [`${P} persuades ${w} that no one person should hold both the store and the stick. Each quarter will send a voice.`],
      forge: [`${P} roasts red ore in charcoal until it bleeds metal. The first thing made in ${w} is a door hinge. The second is a blade.`], sawmill: [`${P} sets a long blade in a frame turned by the stream. ${w} has straight boards, and nobody has to split another log by hand.`],
      school: [`${P} gathers the children of ${w} under a roof every morning and teaches them letters with charcoal on planks.`], roads: [`Tired of carts sunk to the axle, ${P} lays flat stones from the store to the water. All of ${w} walks on it to hear the sound.`],
      clinic: [`${P} has kept count of who lived and who did not. ${w} gives them a building, clean linen and the right to send visitors away.`], masonry: [`${P} learns to split stone along its grain. In ${w} people begin to build for grandchildren.`],
      irrigation: why ? [`Remembering ${why}, ${P} cuts a channel from the river to the high fields of ${w}. The water follows.`] : [`${P} cuts a channel from the river, and the fields of ${w} drink when it does not rain.`], brickwork: [`${P} fires clay in blocks by the thousand. The lanes of ${w} start to turn red.`],
      writing: [`${P} has the laws, the debts and the births of ${w} copied out and shelved. From now on people will argue about what was written, not what was said.`], tokens: [`${P} stamps a clay disc and swears it is worth a basket of grain. What matters is that the next settlement believes it.`],
      mill: [`${P} raises sails on the hill above ${w}. The millstone turns all night, and there is bread for anyone awake.`], harbor: [`${P} sinks stone in the shallows until it breaks the swell. ${w} has a harbour, and begins to face the sea.`],
      sanitation: [`${P} proves the foul well and the sick street are the same street. ${w} digs drains, and raises a fountain over the clean spring.`], lighthouse: [`${P} draws a tower with a fire at the top of it. After ${why || 'so many boats lost in the dark'}, ${w} votes for the stone.`],
      shipbuilding: [`${P} lays a keel longer than any house in ${w}. Children are told it is only for fishing. Nobody believes it.`], press: [`${P} cuts letters in iron and prints one page: a complaint about the council of ${w}. Two hundred copies are read aloud by nightfall.`],
    }[k]; this.turn(q.n, how ? how + ' ' + r.pick(say) : r.pick(say), { k: 'tech', S, ids: [p?.id], cause: why ? `It began with ${why}.` : this.needText(S, k), effect: q.d });
  },
  needText(S, k) { const q = { granary: 'Food was rotting on the ground.', boats: 'The shallows could not feed everyone.', kiln: 'There was clay underfoot and nothing to keep rats out of the food.', council: `${S.name} had begun to quarrel in groups.`, forge: 'The last tools from the Meridian were wearing out.', sawmill: 'Every new roof cost a week of splitting logs.', school: `${S.name} was full of children who could not read a name.`, roads: `${S.name} had grown too wide to cross in the mud.`, clinic: 'Too many had died of things that someone once knew how to treat.', masonry: 'Wood burned, and rotted, and blew away.', irrigation: 'There were more mouths than rain.', brickwork: 'The lanes stood too close to trust to timber.', writing: 'No two people remembered the same law.', tokens: 'Barter took all day.', mill: 'Grinding grain took more hands than growing it.', harbor: 'Boats were being broken on the beach.', sanitation: 'The wells had started to taste of the street.', lighthouse: 'Boats went out, and some did not come back.', shipbuilding: 'Some had never stopped looking at the horizon.', press: 'People were tired of hearing the news from those who made it.' }; return q[k]; },
  // knowledge travels with people and goods, and is kept back by enemies
  spreadTech(A, B, p = .5) { for (const k in A.tech || {}) if (!(B.tech ||= {})[k] && !D.TECH[k].pre?.some(z => !B.tech[z]) && this.rng.chance(p)) { B.tech[k] = this.day + 1; return k; } return null; },

  // --- pressures: what is building up under the surface --------------------------------------
  pressures(S, m) {
    const P = S.press ||= {}, n = S.pop || 1; let kids = 0, leave = 0, w = []; for (const p of m) { const a = age(this, p); if (a >= 5 && a < 14) kids++; if (a >= 18) { w.push(p.wealth); if (p.bel.home < -.3) leave++; } } w.sort((a, b) => a - b); let g = 0, sum = 0; w.forEach((x, i) => { g += (i + 1) * x; sum += x; });
    P.kids = kids; P.leave = leave / (w.length || 1); P.unequal = sum > 0 ? clamp(2 * g / (w.length * sum) - (w.length + 1) / w.length, 0, 1) : 0; P.crowd = clamp(n / this.comfortSize(S) - .7, 0, 2); P.filth = clamp(n / 130 - .35 - (S.has.fountain ? 1.2 : 0) - (S.has.well || 0) * .05, 0, 2);
    this._from?.delete(S.id + 'broad,jungle,pine'); const t = this.fastNode(S, ['broad', 'jungle', 'pine'], n => n.wood >= 2); P.wood = t ? clamp(t._d / 26 - .35, 0, 1.5) : 1.5; let f = 0; for (const p of m) if (p.creed != null) f++; P.faith = f / n;
  },
  comfortSize(S) { const t = S.tech || {}; return (S.id === 0 ? 95 : 65) + (t.council ? 14 : 0) + (t.sawmill ? 14 : 0) + (t.irrigation ? 22 : 0) + (t.brickwork ? 32 : 0) + (t.mill ? 22 : 0) + (t.harbor ? 22 : 0) + (t.sanitation ? 40 : 0) + (S.seat ? 15 : 0); },
  // how many people the whole island can carry with what it knows
  capacity() { const t = this.h.tech; let k = 165 + 48 * Math.max(0, this.setts.filter(s => !s.gone && !s.outcast && s.pop > 8).length - 1); for (const [q, v] of [['granary', 15], ['boats', 25], ['kiln', 12], ['forge', 25], ['sawmill', 18], ['clinic', 45], ['irrigation', 85], ['brickwork', 40], ['mill', 75], ['harbor', 60], ['sanitation', 75], ['tokens', 25], ['lighthouse', 20], ['roads', 20]]) if (t[q]) k += v; return Math.min(k, 730); },

  // an island saved before it had a history: credit it with what it has plainly already done
  adoptOldSave() {
    const h = this.s.h = freshHistory(), has = { granary: 'granary', dock: 'boats', smithy: 'forge', hall: 'council', school: 'school', road: 'roads', infirmary: 'clinic' }; for (const S of this.setts) { S.tech ||= {}; S.gov ||= 'circle'; S.districts ||= []; S.reigns ||= []; this.refresh(S); for (const k in has) if (S.has[k]) { S.tech[has[k]] = 1; h.tech[has[k]] ||= { t: this.t, by: null, sett: S.id }; } if (S.tech.forge) { S.tech.kiln = 1; h.tech.kiln ||= { t: this.t, by: null, sett: S.id }; } S.spec ||= this.siteSpec(S.x, S.y); if (S.leader) S.reigns.push({ id: S.leader, from: S.term * D.DAY, to: 0, how: 'vote', gov: S.gov, works: [], laws: [], foes: [], pop0: S.pop }); } this.register ||= [];
  },

  // --- ages -------------------------------------------------------------------------------------
  eraCheck() {
    const h = this.h, L = this.setts.filter(s => !s.gone && !s.outcast && s.pop > 5), big = L.slice().sort((a, b) => b.pop - a.pop)[0]; if (!big) return; const n = this.living.length, has = k => L.some(s => s.has[k]), houses = this.buildings.filter(b => b.done && !b.ruin && D.BUILD[b.type].cap && b.type !== 'lean').length, techs = Object.keys(h.tech).length; let ok = 0, why = '';
    if (h.era === 0) { ok = this.day > 20 && has('well') && has('granary') && has('farm') && houses >= 6 && big.leader != null; why = `There is a well, a full granary and ${houses} roofs that keep the rain out.`; }
    else if (h.era === 1) { ok = houses >= 20 && big.pop > 70 && ['kiln', 'forge', 'sawmill', 'council', 'school', 'roads'].filter(k => h.tech[k]).length >= 4 && has('hall'); why = `${houses} houses, a council hall, and trades handed from parent to child.`; }
    else if (h.era === 2) { ok = L.length >= 2 && n > 190 && techs >= 11 && (h.tech.writing || h.tech.tokens); why = `${L.length} settlements trade, quarrel and marry, and ${n} people call some part of it home.`; }
    else if (h.era === 3) { ok = (h.tech.harbor || h.tech.lighthouse || h.used.traders || h.stance) && n > 300 && techs >= 15 && this.day > 90 * D.YEAR; why = 'Ships know where the island is. What they will be told is another matter.'; }
    if (!ok) return; h.era++; h.eraAt[h.era] = this.t; const E = D.ERAS[h.era], L2 = big.leader && this.get(big.leader); this.turn(`The age of ${E.n}`, `${E.d} ${why}`, { k: 'era', S: big, ids: [L2?.id], cause: why, effect: `${E.opens}. New trouble: ${E.trouble.toLowerCase()}.` }); this.snapMap();
  },
  // a small picture of what stands, so that decades can be laid side by side
  mapNow() { const P = [], w = this.world; for (let i = 0; i < w.road.length; i++) if (w.road[i]) P.push(i); return { y: this.year, n: this.living.length, s: this.setts.filter(s => !s.gone).length, b: this.buildings.filter(b => b.done && !b.tiles).map(b => [Math.round(b.x), Math.round(b.y), b.w, b.h, b.ruin ? 9 : b.type === 'farm' ? 8 : D.BUILD[b.type].q || 7]), r: P.length, p: P, t: this.setts.filter(s => !s.gone && !s.outcast).map(s => [s.name, Math.round(s.x), Math.round(s.y), s.pop]) }; },
  snapMap() { this.h.maps.push(this.mapNow()); },
  roadCount() { let n = 0; for (let i = 0; i < this.world.road.length; i++) n += this.world.road[i]; return n; },
};
