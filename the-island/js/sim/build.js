// Buildings: choosing ground, hauling materials, raising walls, housing people, decay and reclaiming.
import { clamp } from './rng.js';
import { W, H, N, T } from './world.js';
import * as D from './data.js';
import { age, full } from './people.js';

const LAND = t => t === T.SAND || t === T.GRASS || t === T.JUNGLE || t === T.FOREST;
const HOMES = ['house', 'hut', 'lean'];
const BIG = { well: 3, granary: 2, workshop: 3, smithy: 3, hall: 4, market: 4, dock: 3, tower: 2, school: 4, infirmary: 4, temple: 4, cemetery: 1, bridge: 4, wall: 3, ship: 5, road: 2, pyre: 2, cistern: 2 };

export const Build = {
  door(b) { return b.dx != null ? { x: b.dx, y: b.dy } : b.w ? { x: b.x + b.w / 2, y: b.y + b.h + .35 } : { x: b.x, y: b.y }; },
  site(b, p) {
    if (b.tiles) { const i = b.tiles[Math.floor(clamp((b.lab / D.BUILD[b.type].lab), 0, .999) * b.tiles.length)], q = this.world.nearestReach(i % W + .5 + p.off, (i / W | 0) + .5 + p.off); return q; }
    if (b.dx != null) return this.world.nearestReach(b.dx + p.off * 3, b.dy + p.off * 2); const k = p.id % 5; const o = [[-.45, b.h * .6], [b.w + .45, b.h * .6], [b.w * .25, b.h + .4], [b.w * .8, b.h + .4], [b.w * .5, b.h + .5]][k]; return this.world.nearestReach(b.x + o[0], b.y + o[1]);
  },
  inbound(b, m) { let n = 0; for (const p of this.living) if (p.carry && p.carry.b === b.id && p.carry.k === m && !p.dead) n += p.carry.n; return n; },
  labourCap(b) { let g = 0, n = 0; for (const m in b.need) { n += b.need[m]; g += Math.min(b.need[m], b.got[m] || 0); } return D.BUILD[b.type].lab * (b.reclaim ? .5 : 1) * (n ? g / n : 1); },
  labour(b, p, dt) {
    const cap = this.labourCap(b), full0 = D.BUILD[b.type].lab * (b.reclaim ? .5 : 1); b.lab = Math.min(cap, b.lab + dt * (.45 + p.sk.build * 1.1) * this.toolBonus(this.S(p))); b.prog = b.lab / full0;
    if (b.type === 'road') { const n = Math.floor(b.prog * b.tiles.length); while ((b.laid || 0) < n) { this.world.road[b.tiles[b.laid || 0]] = 1; b.laid = (b.laid || 0) + 1; this.world.trailVer++; } }
    if (b.lab >= full0 - .5) this.complete(b, p);
  },

  occupied() { const o = new Uint8Array(N); for (const b of this.buildings) { if (b.tiles || b.gone) continue; for (let y = b.y - 1; y <= b.y + b.h + 1; y++) for (let x = b.x - 1; x <= b.x + b.w; x++) if (x >= 0 && y >= 0 && x < W && y < H) o[y * W + x] = 1; } return o; },
  findSite(type, S, near) {
    const d = D.BUILD[type], w = this.world, f = w.field(S.x, S.y), occ = this.occupied(), cx = near ? near.x : S.x, cy = near ? near.y : S.y; let best = null, bs = 1e9;
    const ideal = { farm: 13, cemetery: 17, hall: 5, market: 6, well: 5, temple: 9, pyre: 20, tower: 14, fire: near ? 1 : 5, pile: 2, lean: 5, hut: 8, house: 8, smithy: 9 }[type] ?? 7, R = type === 'farm' || type === 'cemetery' || type === 'pyre' ? 30 : 24;
    for (let y = Math.max(2, (cy - R) | 0); y < Math.min(H - d.h - 3, cy + R); y++) for (let x = Math.max(2, (cx - R) | 0); x < Math.min(W - d.w - 2, cx + R); x++) {
      const mx = x + d.w / 2, my = y + d.h / 2, dist = Math.hypot(mx - cx, my - cy), fd = f[((y + d.h) | 0) * W + (mx | 0)]; if (dist > R || fd > R * 1.7) continue;
      let s = Math.abs(dist - ideal) + (dist > ideal ? .3 : 1.1) * Math.abs(dist - ideal) + Math.max(0, fd - dist * 1.5) * 2; if (dist < 2.6 && type !== 'fire' && type !== 'pile') s += 30; if (s > bs) continue; let ok = true, lo = 1e9, hi = -1e9;
      for (let j = 0; j <= d.h && ok; j++) for (let i = 0; i < d.w; i++) { const o = (y + j) * W + x + i, t = w.tile[o]; if (!LAND(t) || occ[o] || w.block[o] || !w.reach[o] || (w.road[o] && j < d.h)) { ok = false; break; } const e = w.elevT[o]; if (e < lo) lo = e; if (e > hi) hi = e; if (w.trail[o] > 1) s += .8; if (type === 'farm') s += t === T.GRASS ? 0 : t === T.SAND ? 4 : .9; else if (t === T.JUNGLE || t === T.FOREST) s += .25; if (j === 0 && i === 0 && w.fence[o]) s += 4; }
      if (!ok || hi - lo > 6) continue; if (type !== 'farm' && w.at('rd', mx, my) < 2.2) s += 3; if (s < bs) { bs = s; best = { x, y }; }
    }
    return best;
  },
  coastSite(S) {
    const w = this.world, f = w.field(S.x, S.y); let best = null, bs = 1e9; const occ = this.occupied();
    for (const c of w.fish) { if (!c.sea) continue; const o = (c.y | 0) * W + (c.x | 0), d = f[o]; if (d > 45 || !w.cost[o] || occ[o]) continue; let wet = 0; for (let k = 1; k <= 3; k++) { const t = w.tileAt(c.x + c.fx * k, c.y + c.fy * k); if (t <= T.SHALLOW) wet++; } if (wet < 3) continue; const s = d - c.fy * 5 + (Math.hypot(c.x - w.wreck.x, c.y - w.wreck.y) < 6 ? 20 : 0); if (s < bs) { bs = s; best = c; } } return best;
  },

  place(type, S, o = {}) {
    const d = D.BUILD[type], w = this.world, b = { id: this.s.nextB++, type, x: 0, y: 0, w: d.w, h: d.h, sett: S.id, need: { ...d.mat }, got: {}, lab: 0, prog: 0, done: 0, hp: d.hp, max: d.hp, fire: 0, ruin: 0, v: this.rng.int(0, 3), since: this.day, food: 0, residents: [], owner: null, empty: 0 };
    if (type === 'bridge') { const c = this.bridgeSite(S); if (!c) return null; b.tiles = c.tiles; b.x = c.x; b.y = c.y; b.w = c.w; b.h = c.h; b.dx = c.x - .5; b.dy = c.y + 1; if (w.cost[(b.dy | 0) * W + (b.dx | 0)] === 0) { const q = w.nearestReach(b.dx, b.dy); b.dx = q.x; b.dy = q.y; } }
    else if (type === 'road') { b.tiles = this.roadPlan(S); if (b.tiles.length < 12) return null; b.x = b.tiles[0] % W; b.y = b.tiles[0] / W | 0; b.need = { stone: Math.round(b.tiles.length * .7) }; }
    else if (type === 'wall') { b.tiles = this.wallPlan(S); if (b.tiles.length < 20) return null; b.x = b.tiles[0] % W; b.y = b.tiles[0] / W | 0; }
    else if (d.coast) { const c = this.coastSite(S); if (!c) return null; b.fx = c.fx; b.fy = c.fy; b.dx = c.x; b.dy = c.y; b.wx = c.x + c.fx * 3; b.wy = c.y + c.fy * 3; b.x = Math.min(c.x + c.fx * .5, c.x + c.fx * 3.5) - (c.fx ? 0 : 1); b.y = Math.min(c.y + c.fy * .5, c.y + c.fy * 3.5) - (c.fy ? 0 : .5); b.w = c.fx ? 3 : 2; b.h = c.fy ? 3 : 1;
      b.ground = []; for (let k = 0; k < 80 && b.ground.length < 9; k++) { const a = this.rng.range(0, 6.283), r = this.rng.range(4, 13), x = b.wx + Math.cos(a) * r, y = b.wy + Math.sin(a) * r; if (x < 2 || y < 2 || x > W - 2 || y > H - 2 || w.tileAt(x, y) > T.SHALLOW) continue; const p = w.path(b.wx, b.wy, x, y, true); if (p && p.length < 26) b.ground.push({ x: (x | 0) + .5, y: (y | 0) + .5 }); } if (!b.ground.length) return null; }
    else { const q = this.findSite(type, S, o.near); if (!q) return null; b.x = q.x; b.y = q.y; }
    if (!b.tiles && !d.coast) { const t = []; for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) t.push((b.y + j) * W + b.x + i); for (const n of w.nodes) if (n.x > b.x - .4 && n.x < b.x + b.w + .4 && n.y > b.y - .2 && n.y < b.y + b.h + .9) { n.gone = 1e9; n.food = 0; } if (!d.soft) { w.setBlock(t, 1); for (const p of this.living) if (!p.dead && !p.inside && !p.boat && w.cost[(p.y | 0) * W + (p.x | 0)] === 0) { const z = w.nearestReach(p.x, p.y); p.x = z.x; p.y = z.y; } } }
    if (type === 'farm') b.crop = { st: 0, g: 0, work: 0, y: 0 }; if (type === 'cemetery') b.graves = 0;
    this.buildings.push(b); this.bById.set(b.id, b); if (o.done) { b.lab = d.lab; b.prog = 1; b.done = 1; b.need = {}; } else S.projects.push(b.id);
    this.refresh(S); return b;
  },
  bridgeSite(S) {
    const w = this.world, f = w.field(S.x, S.y); for (const s of [...w.bridgeSites].sort((a, b) => Math.hypot(a.x - S.x, a.y - S.y) - Math.hypot(b.x - S.x, b.y - S.y))) { if (Math.hypot(s.x - S.x, s.y - S.y) > 45) continue; const y = s.y | 0, tiles = []; let x0 = 1e9, x1 = -1; for (const r of [y, y + 1]) { let x = s.x | 0; const wet = x => { const t = w.tile[r * W + x]; return t === T.RIVER || t === T.FORD; }; if (!wet(x)) { if (wet(x + 1)) x++; else if (wet(x - 1)) x--; else continue; } while (wet(x)) x--; x++; while (wet(x)) { tiles.push(r * W + x); x0 = Math.min(x0, x); x1 = Math.max(x1, x); x++; } } if (!tiles.length || tiles.some(t => w.bridge[t])) continue; for (const r of [y, y + 1]) for (let x = x0; x <= x1; x++) if (!tiles.includes(r * W + x)) tiles.push(r * W + x); return { tiles, x: x0, y, w: x1 - x0 + 1, h: 2 }; } return null;
  },
  roadPlan(S) { const w = this.world, set = new Set(), homes = this.buildings.filter(b => b.sett === S.id && b.done && !b.ruin && !b.tiles && b.type !== 'farm').sort((a, b) => (BIG[b.type] || 0) - (BIG[a.type] || 0) || a.id - b.id); for (const b of homes) { const d = this.door(b), p = w.path(S.x, S.y + 1, d.x, d.y); if (!p || p.length > 30) continue; for (const o of p) if (!w.road[o] && !w.bridge[o] && w.tile[o] !== T.FORD) set.add(o); if (set.size > 44) break; } return [...set].slice(0, 46); },
  wallPlan(S) { const w = this.world, out = [], R = clamp(11 + S.pop * .06, 13, 20); let last = -1; for (let a = 0; a < 6.283; a += .025) { const x = (S.x + Math.cos(a) * R * 1.15) | 0, y = (S.y + Math.sin(a) * R * .85) | 0, o = y * W + x; if (o === last || x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue; last = o; const t = w.tile[o]; if (!LAND(t) || w.block[o] || w.road[o] || w.trail[o] || out.includes(o)) continue; if (Math.floor(a * 8) % 9 === 0) continue; if (this.buildings.some(b => !b.tiles && x >= b.x - 1 && x <= b.x + b.w && y >= b.y && y <= b.y + b.h + 1)) continue; out.push(o); } return out; },

  complete(b, p) {
    const S = this.setts[b.sett], d = D.BUILD[b.type], w = this.world, first = !this.s.flags['b_' + b.type]; b.done = 1; b.prog = 1; b.ruin = 0; b.hp = b.max; b.reclaim = 0; b.need = {}; b.doneAt = this.day; S.projects = S.projects.filter(i => i !== b.id); this.s.flags['b_' + b.type] = 1;
    if (b.type === 'bridge') { for (const t of b.tiles) w.bridge[t] = 1; w.fields.clear(); w.recost(); w.trailVer++; } if (b.type === 'road') { for (const t of b.tiles) w.road[t] = 1; w.recost(); w.trailVer++; } if (b.type === 'wall') { for (const t of b.tiles) { w.fence[t] = 1; } w.recost(); }
    this.refresh(S); const who = this.living.filter(q => q.plan && q.plan.steps.some(s => s.b === b.id)); for (const q of who) { q.needs.purpose = Math.min(100, q.needs.purpose + 15); q.rep += .8; this.deed(q, 'buildings raised'); for (const o of who) if (o !== q) this.feel(q, o, { aff: 2, resp: 2 }); }
    if (first || BIG[b.type] >= 3) { const c = this.door(b); this.log('build', `${S.name} finishes ${first ? 'its first ' : 'a '}${d.n.toLowerCase()}${p ? `, with ${full(p)} setting the last of it` : ''}.`, [p?.id], c.x, c.y, first ? Math.max(2, BIG[b.type] || 2) : 2, S.id); } this.puff('sparks', b.x + b.w / 2, b.y + b.h / 2, 12); if (p) this.say(p, null, 'hammer'); if (b.type === 'ship') this.s.flags.shipReady = this.day;
  },
  refresh(S) {
    S.has = { cistern: 0 }; S.first = {}; S.fires = []; S.wells = []; S.cap = 0; for (const b of this.buildings) { if (b.sett !== S.id || !b.done || b.ruin) continue; S.has[b.type] = (S.has[b.type] || 0) + 1; S.first[b.type] ??= b.id; if (b.type === 'fire') S.fires.push(b.id); if (b.type === 'well') S.wells.push(b.id); S.cap += D.BUILD[b.type].store || 0; } S.cap = Math.max(S.cap, 300); if (S.first.granary) S.pile = S.first.granary; else if (S.first.pile) S.pile = S.first.pile;
  },

  // --- housing ------------------------------------------------------------------------------
  roomIn(b) { return b.done && !b.ruin ? (D.BUILD[b.type].cap || 0) - b.residents.length : 0; },
  moveIn(p, b) { if (!b || p.home === b.id) return; this.moveOut(p); p.home = b.id; b.residents.push(p.id); b.empty = 0; if (!b.owner || !b.residents.includes(b.owner)) if (age(this, p) > 16) b.owner = p.id; },
  moveOut(p) { const b = p.home && this.b(p.home); if (b) { b.residents = b.residents.filter(i => i !== p.id); if (b.owner === p.id) b.owner = b.residents.find(i => this.get(i) && age(this, this.get(i)) > 16) ?? null; } p.home = null; },
  household(p) { const g = [p], sp = p.spouse && this.get(p.spouse); if (sp && !sp.dead && sp.sett === p.sett) g.push(sp); for (const q of g.slice()) for (const k of q.kids) { const c = this.get(k); if (!c.dead && c.sett === p.sett && !g.includes(c) && age(this, c) < 18 && !c.spouse) g.push(c); } for (const c of this.members(this.S(p))) if (c.guardian === p.id && age(this, c) < 18 && !g.includes(c)) g.push(c); return g; },
  houseEveryone(S, m) {
    const q = { house: 3, hut: 2, lean: 1 }, hs = this.buildings.filter(b => b.sett === S.id && b.done && !b.ruin && q[b.type]), seen = new Set();
    for (const p of m.slice().sort((a, b) => b.kids.length - a.kids.length || b.wealth - a.wealth || a.id - b.id)) {
      if (seen.has(p.id)) continue; const a = age(this, p); if (a < 18 && [p.mother, p.father, p.guardian].some(i => i && !this.get(i).dead && this.get(i).sett === S.id)) continue; const g = this.household(p); for (const x of g) seen.add(x.id);
      const cur = p.home && this.b(p.home), cq = cur ? q[cur.type] : 0, apart = g.some(x => x.home !== p.home), crowd = cur && cur.residents.length > D.BUILD[cur.type].cap, mixed = cur && cur.residents.length > g.length; if (cur && cq === 3 && !apart && !crowd && !mixed) continue; if (cur && !apart && !crowd && !this.rng.chance(.5)) continue;
      let best = null, bs = cur && !apart ? cq * 10 - (crowd ? 12 : 0) - (mixed && g.length > 1 ? 5 : 0) : -1; for (const b of hs) { const own = b.residents.filter(i => g.some(x => x.id === i)).length, room = D.BUILD[b.type].cap - b.residents.length + own; if (room < g.length) continue; const others = b.residents.length - own; let s = q[b.type] * 10 - others * (b.type === 'lean' ? 1 : 3) - (b.type === 'house' && g.length < 3 ? 2 : 0); for (const i of b.residents) { const r = p.rel[i]; if (r) s += clamp(r.aff, -50, 50) * .06 + this.kin(p, this.get(i)) * 2; } if (s > bs + (cur ? 3 : 0)) { bs = s; best = b; } }
      if (best) for (const x of g) this.moveIn(x, best); else if (apart && cur) for (const x of g) if (this.roomIn(cur) > 0) this.moveIn(x, cur);
    }
    for (const p of m) if (!p.home) { const b = hs.find(b => this.roomIn(b) > 0 && b.type !== 'house') || hs.find(b => this.roomIn(b) > 0); if (b) this.moveIn(p, b); }
  },

  // --- deciding what to raise next -------------------------------------------------------------
  planBuilding(S, m) {
    const d = this.day - S.founded, L = S.leader && this.get(S.leader), bl = L ? L.bel : { faith: 0, share: 0, order: 0, home: 0 }, f = this.s.flags, st = S.stock, has = k => S.has[k] || 0; S.projects = S.projects.filter(i => { const b = this.b(i); return b && !b.done && !b.gone; });
    const pend = k => S.projects.filter(i => this.b(i).type === k).length, homeless = m.filter(p => !p.home).length, inLean = m.filter(p => p.home && this.b(p.home)?.type === 'lean').length, inHut = m.filter(p => p.home && this.b(p.home)?.type === 'hut').length, limit = S.outcast ? 1 : 2 + Math.floor(S.pop / 32) + (d < 6 && S.pop > 30 ? 2 : 0), c = [], add = (k, s) => { if (s > 0 && pend(k) < (k === 'lean' ? 4 : k === 'hut' || k === 'house' || k === 'farm' ? 2 : 1)) c.push([s, k]); };
    const pairs = m.filter(p => p.spouse && p.home && this.b(p.home).residents.length > D.BUILD[this.b(p.home).type].cap - 1).length, canHouse = (has('workshop') && (has('hut') > 3 || d > 50)) || S.era > 1;
    add('fire', has('fire') < Math.ceil(S.pop / 28) ? 80 : 0); if (homeless && (d < 10 || S.pop < 12)) add('lean', homeless > 2 || S.pop < 12 ? 95 : 0); if (d > 2) add(canHouse ? 'house' : 'hut', homeless * 5 + inLean * 2 + pairs * 2 + (canHouse ? inHut * .8 : 0) + (S.pop > m.length * 2 ? 1 : 0));
    const farms = has('farm') + pend('farm'), aim = Math.min(14, Math.ceil(S.pop / 9)); if (d > 3) add('farm', farms < aim ? 52 - farms * 3 + (this.season === 0 || this.season === 1 ? 12 : -14) : 0);
    if (!S.outcast && S.pop > 7) {
      const food = this.foodOf(S); add('granary', d > 7 && (!has('granary') || (has('granary') < 4 && food > S.cap * .8 && S.pop > 60)) ? 48 : 0); add('well', d > 5 && has('well') < (S.pop > 80 ? 2 : 1) ? 50 + this.weather.drought : 0); add('cistern', this.weather.drought > 12 && !has('cistern') && f.b_well ? 40 : 0);
      if (f.cem && S.stats) { const cem = this.buildings.filter(b => b.sett === S.id && b.type === 'cemetery'); if (!cem.length || cem.every(b => b.graves > 54)) add('cemetery', this.graves.length || S.toBury.length ? 70 : 0); }
      add('workshop', d > 11 && !has('workshop') ? 46 : 0); add('infirmary', d > 20 && !has('infirmary') ? 38 + m.filter(p => p.ill).length * 4 : 0); add('dock', d > 15 && !has('dock') && !f['nodock' + S.id] ? 41 : 0); add('hall', d > 26 && S.pop > 24 && !has('hall') ? 40 + bl.share * 14 + bl.order * 6 : 0);
      const kids = m.filter(p => { const a = age(this, p); return a > 4 && a < 14; }).length; add('school', d > 38 && kids > 4 && !has('school') ? 34 + kids - bl.faith * 5 : 0); const cr = m.filter(p => p.creed != null).length; add('temple', d > 30 && cr > 9 && !has('temple') ? 26 + cr * .5 + bl.faith * 18 : 0);
      add('market', d > 45 && S.pop > 24 && !has('market') ? 32 - bl.share * 14 : 0); add('tower', d > 28 && !has('tower') && (f.attacks || this.setts.length > 1 || bl.order > .3) ? 33 + bl.order * 10 : 0); add('smithy', d > 40 && f.iron && has('workshop') && !has('smithy') ? 36 : 0);
      add('bridge', d > 30 && S.pop > 30 && !f.nobridge && this.buildings.filter(b => b.type === 'bridge').length < 3 && !this.setts.some(s => s !== S && s.projects.some(i => this.b(i).type === 'bridge')) ? 31 : 0); add('road', d > 55 && st.stone > 8 && has('road') < 4 && S.pop > 26 && this.day - (S.lastRoad || 0) > 20 ? 29 : 0);
      add('wall', d > 60 && !has('wall') && (f.raids || (f.attacks || 0) > 3 || Object.values(S.opinion).some(o => o < -45) || bl.order > .55) ? 28 + bl.order * 12 : 0); add('pyre', d > 18 && !has('pyre') && bl.home < .1 && S.id === 0 ? 30 - bl.home * 15 : 0);
      const gone = m.filter(p => p.bel.home < -.35).length; add('ship', f.harbor && f.iron && d > 90 && has('dock') && !has('ship') && gone > 7 && S.pop > 45 && this.day - (f.sailed || 0) > 150 ? 24 + gone * .6 - bl.home * 20 : 0);
    }
    c.sort((a, b) => b[0] - a[0]);
    for (const [, k] of c) { if (S.projects.length >= limit) break; const small = k === 'lean' || k === 'fire' ? 3 : 1; for (let i = 0; i < small && S.projects.length < limit && !(k === 'fire' && i); i++) {
      if (HOMES.includes(k) || k === 'farm') { const r = this.buildings.find(b => b.sett === S.id && b.ruin && !b.gone && b.type === k); if (r && k !== 'lean') { r.ruin = 0; r.done = 0; r.reclaim = 1; r.lab = 0; r.prog = .3; r.got = {}; r.need = Object.fromEntries(Object.entries(D.BUILD[k].mat).map(([a, v]) => [a, Math.ceil(v * .4)])); S.projects.push(r.id); this.log('build', `${S.name} begins to reclaim an abandoned ${D.BUILD[k].n.toLowerCase()}.`, [], r.x, r.y, 1, S.id); continue; } }
      const b = this.place(k, S); if (!b) { if (k === 'dock') f['nodock' + S.id] = 1; if (k === 'bridge') f.nobridge = 1; if (k === 'road') S.lastRoad = this.day; break; } if (k === 'road') S.lastRoad = this.day; if (k === 'ship') this.log('escape', `Work begins on a ship to carry people away from ${this.world.name}.`, [L?.id], b.dx, b.dy, 4, S.id); } }
    const want = { wood: 18, stone: has('workshop') ? 6 : 0, clay: 0, iron: has('smithy') ? 6 : 0, fiber: 12, cloth: 4 }; for (const i of S.projects) { const b = this.b(i); for (const k in b.need) want[k] = (want[k] || 0) + Math.max(0, b.need[k] - (b.got[k] || 0)); } S.want = want;
  },

  cemetery(S) { let c = this.buildings.filter(b => b.sett === S.id && b.type === 'cemetery' && !b.gone && b.graves < 60)[0]; if (!c) c = this.place('cemetery', S); return c; },
  bury(S, p) { const c = this.cemetery(S); if (!c) return; const i = c.graves++; const g = { id: p.id, b: c.id, x: c.x + .35 + (i % 10) * .48, y: c.y + .55 + Math.floor(i / 10) * .62, v: p.rep > 15 ? 2 : p.rep > 4 ? 1 : 0, t: this.day }; this.graves.push(g); p.grave = g; },

  decay() {
    for (const b of this.buildings) {
      if (b.gone) continue; const home = HOMES.includes(b.type); if (!b.done) continue;
      if (home && !b.ruin) { if (!b.residents.length) { b.empty++; b.food = Math.max(0, b.food - 1); if (b.empty > 9) b.hp -= b.type === 'lean' ? 5 : 1.6; } else b.hp -= .12; } else if (!b.ruin && b.type !== 'cemetery' && !b.tiles) b.hp -= .05;
      if (b.hp <= b.max * (b.empty > 9 ? .35 : 0) && !b.ruin) this.ruin(b); if (b.ruin) { b.ruin++; if ((b.type === 'lean' && b.ruin > 20) || b.ruin > 420) this.demolish(b); }
    }
  },
  ruin(b) { b.ruin = 1; b.fire = 0; b.hp = Math.max(0, b.hp); const S = this.setts[b.sett]; for (const i of b.residents.slice()) { const p = this.get(i); this.moveOut(p); if (p.inside === b.id) { p.inside = null; if (p.plan) { p.plan = null; p.act = 'idle'; } const d = this.door(b); p.x = d.x; p.y = d.y; } } for (const p of this.living) if (p.inside === b.id) { p.inside = null; const d = this.door(b); p.x = d.x; p.y = d.y; p.plan = null; } this.refresh(S); if (b.type !== 'lean') this.log('ruin', `A ${D.BUILD[b.type].n.toLowerCase()} in ${S.name} falls into ruin.`, [], b.x, b.y, 1, S.id); },
  demolish(b) { b.gone = 1; const t = []; if (!D.BUILD[b.type].soft && !b.tiles && b.dx == null) { for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) t.push((b.y + j) * W + b.x + i); this.world.setBlock(t, 0); } this.buildings.splice(this.buildings.indexOf(b), 1); this.bById.delete(b.id); },
};
