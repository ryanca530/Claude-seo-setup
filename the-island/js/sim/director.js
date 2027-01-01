// Once in ten years the island is looked over as a whole. If nothing has really changed, something already under strain is allowed to give way.
import * as D from './data.js';
const Y = D.YEAR;

export const Director = {
  measure() {
    const h = this.h, T = this.towns(), B = this.buildings.filter(b => b.done && !b.ruin), kinds = {}, since = this.t - 10 * Y * D.DAY, c = {}; for (const b of B) kinds[b.type] = (kinds[b.type] || 0) + 1; let n = 0; for (const e of this.history) if (e.t > since && e.imp > 2) { c[e.k] = (c[e.k] || 0) + 1; n++; }
    const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0] || ['none', 0], food = T.reduce((v, S) => v + this.foodOf(S), 0) / (this.living.length * 1.8 + 1); let quality = 0; for (const b of B) if (D.BUILD[b.type].cap) quality += D.BUILD[b.type].q;
    return { y: this.year, pop: this.living.length, build: B.length, towns: T.length, tech: Object.keys(h.tech).length, food: +food.toFixed(1), kinds: Object.keys(kinds).length, divers: Object.keys(c).length, top: top[0], topShare: n ? +(top[1] / n).toFixed(2) : 0, look: Math.round(quality + B.length + this.roadCount() * .4 + h.marks.length * 6), turns: h.turns.filter(t => t.t > since).length, era: h.era };
  },
  audit() {
    const h = this.h, M = this.measure(), P = h.audits.at(-1), dull = []; this.snapMap(); if (P) { if (M.pop < P.pop * 1.05) dull.push('the number of people'); if (M.build < P.build * 1.06) dull.push('the buildings'); if (M.tech <= P.tech) dull.push('what people know'); if (M.look < P.look * 1.06) dull.push('the look of the place'); if (M.divers < 6 || M.topShare > .4) dull.push('the news'); if (M.turns < 2) dull.push('the course of things'); if (M.towns <= P.towns && M.towns < 3 && this.year > 60) dull.push('the map'); }
    M.dull = dull; M.did = null; h.audits.push(M); if (dull.length < 3 && !(dull.includes('the map') && this.year > 80) && !(dull.includes('the course of things'))) return M;
    // what gives way depends on what has stood still, and only on strains that are really there
    const want = { 'the map': ['colony', 'feud', 'faith', 'scandal', 'famine', 'strike'], 'the number of people': ['wreck2', 'neighbour', 'colony', 'famine'], 'what people know': ['traders', 'mission', 'greatfire', 'plague', 'neighbour'], 'the buildings': ['greatfire', 'greatflood', 'quake', 'colony', 'bareland'], 'the look of the place': ['greatfire', 'greatflood', 'raiders', 'bareland', 'quake'], 'the news': ['scandal', 'faith', 'rivalry', 'flag'], 'the course of things': ['reform', 'flag', 'rescue', 'compact', 'strike', 'rivalry'] }, R = this.ripe(true); if (!R.length) { M.did = 'nothing was ready'; return M; }
    for (const q of R) { q.v += .1; for (const d of dull) if (want[d].includes(q.k)) q.v += .9; if (h.used[q.k]) q.v *= .6; } R.sort((a, b) => b.v - a.v || (a.k < b.k ? -1 : 1)); const q = R[0]; this.startArc(q.k, q.S, { ...q.d }, 'audit'); M.did = q.k; return M;
  },
  historyDay() {
    const h = this.h, day = this.day; this.arcsDay(); const T = this.towns(); if (!T.length) { if (!h.collapse) this.writeCollapse(); return; }
    if (day % 3 === 0) { this.eraCheck(); this.brew(); for (const S of T) { this.pressures(S, this.members(S)); if (S.gov === 'circle' && S.tech.council && S.has.hall && S.pop > 90 && day - S.founded > 20 * Y && !this.arcOn('reform', S) && this.rng.chance(.012)) { S.gov = 'council'; S.govAt = day; this.log('law', `There are too many people in ${S.name} to fit round one fire. Each lane sends somebody to the hall instead, and they call it a council.`, [S.leader], S.x, S.y, 4, S.id); } } } this.tradeDay();
    if (!h.used.last && this.year > 40 && day % 9 === 0) { const E = this.living.filter(p => !p.dead && p.gen < 2 && p.born < 0); if (E.length === 1) this.startArc('last', this.S(E[0]), { p: E[0].id }); else if (!E.length) { const p = this.people.filter(p => p.born < 0 && !p.left).sort((a, b) => b.died - a.died)[0]; if (p) this.startArc('last', T[0], { p: p.id }); } }
    for (const f of h.feuds) if (!f.end) { f.heat = Math.max(0, f.heat - .012); if (day % 36 === f.id % 36 && (f.heat < 8 || !this.famIn(f.a).length || !this.famIn(f.b).length)) { f.end = day; f.how = f.heat < 8 ? 'it wore out' : 'one of the families died out'; } }
    if (day % Y === 7) this.tidy();
    if (day > 0 && day % (10 * Y) === 0) this.audit();
  },
  // the long dead are remembered for a few things and a few people
  tidy() {
    for (const p of this.people) { if (!p.dead || p.slim || p.left || this.day - p.died < 2 * Y) continue; p.slim = 1; const r = Object.entries(p.rel).sort((a, b) => Math.abs(b[1].aff) + b[1].res - Math.abs(a[1].aff) - a[1].res).slice(0, 8); p.rel = Object.fromEntries(r); p.mem = p.mem.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 8).sort((a, b) => a.t - b.t); }
  },
  // if the island empties, or never spreads, the record says why
  writeCollapse() { const h = this.h, d = this.people.filter(p => p.dead && !p.left).slice(-12), how = {}; for (const p of d) how[p.cause] = (how[p.cause] || 0) + 1; h.collapse = { y: this.year, why: `The last people died ${Object.keys(how).slice(0, 3).join(', ')}.` }; this.turn('The island falls silent', `In Year ${this.year} the last fire on ${this.world.name} goes out. ${h.collapse.why}`, { k: 'end', cause: h.turns.at(-1)?.title || null, effect: 'The goats come down into the lanes.' }); },
  whyFew() { // a plain account of why there are fewer towns than expected, or null when there are not
    const h = this.h, n = this.towns().length, want = this.year >= 148 ? 3 : this.year >= 98 ? 2 : 1; if (n >= want) return null; if (h.collapse) return h.collapse.why; const gone = this.setts.filter(S => S.gone && !S.outcast), hard = h.turns.filter(t => ['hunger', 'sick', 'war', 'fire', 'flood', 'quake'].includes(t.k)).slice(-4); return [gone.length ? `${gone.map(S => `${S.name} was abandoned in Year ${Math.floor(S.gone / Y) + 1}`).join('; ')}.` : '', hard.length ? `It was set back by ${hard.map(t => `"${t.title}" (Year ${this.yearOf(t.t)})`).join(', ')}.` : ''].filter(Boolean).join(' ') || null;
  },
};

