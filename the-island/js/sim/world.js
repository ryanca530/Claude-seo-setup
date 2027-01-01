// The island itself: a hand-laid geography, gently reshaped by the seed.
// Everything here is either regenerated from the seed or listed in saveWorld().
import { RNG, makeNoise, clamp, smooth } from './rng.js';

export const W = 160, H = 120, TS = 16, N = W * H;
export const T = { DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, JUNGLE: 4, FOREST: 5, ROCK: 6, MOUNT: 7, RIVER: 8, FORD: 9, CLIFF: 10, POND: 11 };
export const TNAME = ['Open ocean', 'Shallows', 'Beach', 'Grassland', 'Jungle', 'Forest', 'Highland', 'Mountain', 'River', 'Ford', 'Cliff', 'Pond'];
export const FW = W * 2 + 1, FH = H * 2 + 1; // fields are sampled twice per tile

const COAST = [[18, 54], [21, 40], [33, 28], [48, 21], [62, 15], [80, 11], [98, 13], [114, 16], [128, 22], [139, 32], [145, 44], [151, 55], [146, 65], [137, 69], [133, 77], [140, 87], [139, 97], [127, 102], [116, 98], [110, 105], [102, 107], [96, 102], [88, 95], [76, 92], [64, 94], [56, 101], [50, 108], [41, 107], [33, 98], [27, 87], [19, 76], [13, 65]];
const PEAKS = [[86, 32, 17, 1], [102, 29, 12, .78], [71, 31, 11, .66], [94, 40, 8, .5]];
const RIVER1 = [[84, 38], [83, 44], [81, 50], [85, 58], [80, 66], [82, 74], [77, 81], [76, 88], [75, 94]];
const RIVER2 = [[101, 36], [102, 41], [108, 48], [113, 55], [122, 59], [130, 65], [137, 71]];
const BIOMES = [['j', 34, 50], ['j', 42, 66], ['j', 33, 80], ['j', 47, 36], ['j', 44, 92], ['f', 120, 46], ['f', 112, 30], ['f', 130, 34], ['f', 124, 84], ['f', 108, 68], ['f', 62, 46], ['g', 64, 76], ['g', 66, 62], ['g', 94, 78], ['g', 102, 88], ['g', 92, 62], ['g', 138, 56], ['g', 60, 22], ['g', 134, 94]];
const POIS = [
  ['ruins', 39, 46], ['cave', 73, 45], ['spring', 57, 62], ['den', 128, 34], ['camp', 130, 90], ['carvings', 46, 30],
  ['harbor', 143, 58], ['iron', 108, 41], ['grove', 30, 70], ['lookout', 105, 98], ['falls', 86, 50],
];
const NAMES = {
  island: ['Saint Orla', 'Corrigan Island', 'Halcyon', 'Tern Island', 'Vesper Isle', 'Marrow Island', 'Isle of Calloway', 'Ninefold Island'],
  bay: ['Meridian Bay', 'Wreckwater Bay', 'Lantern Bay', 'Crescent Bay'],
  mount: ['Mount Solace', 'The Sleeper', 'Mount Harrow', 'Old Crown'],
  river: ['Silverrun', 'the Lark', 'the Wend', 'Coldwater'],
  river2: ['the Brindle', 'Foxglove Creek', 'the Little Wend', 'Heron Creek'],
  ruins: ['The Drowned Court', 'The Sunken Terraces', 'The Stone Choir'], cave: ['Echo Cave', 'The Hollow', 'Bellmouth Cave'],
  spring: ['Mercy Spring', 'The Blue Eye', 'Sweetwater Spring'], den: ['Fang Wood', 'The Black Thicket', 'Stalker\'s Wood'],
  camp: ['The Forgotten Camp', 'Nobody\'s Camp', 'The Cold Hearth'], carvings: ['The Spiral Stones', 'The Watching Stones', 'The Tide Marks'],
  harbor: ['Farewell Harbor', 'Gannet Harbor', 'The Outer Gate'], iron: ['Redstone Scar', 'The Rust Bluff', 'Ember Ledge'],
  grove: ['The Honey Grove', 'Breadfruit Grove', 'The Sweet Hollow'], lookout: ['Widow\'s Head', 'Signal Head', 'Watcher\'s Point'],
  falls: ['Whisper Falls', 'Veil Falls', 'Thunder Steps'],
};

function spline(pts, closed, sub = 6) {
  const out = [], n = pts.length;
  const at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let k = 0; k < sub; k++) {
      const t = k / sub, t2 = t * t, t3 = t2 * t;
      const f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
function segDist(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t);
}

export class World {
  constructor(seed) {
    this.seed = seed >>> 0;
    const rng = new RNG(this.seed ^ 0x15A4D), { fbm, noise } = makeNoise(this.seed % 9973);
    this.noise = noise; this.fbm = fbm;
    this.flip = rng.chance(0.5);
    const fx = x => this.flip ? W - x : x;
    const jig = (p, a) => [fx(p[0] + rng.range(-a, a)), p[1] + rng.range(-a, a)];
    const coast = spline(COAST.map(p => jig(p, 1.6)), true);
    const peaks = PEAKS.map(p => [...jig(p, 1.2), p[2] * rng.range(.95, 1.08), p[3]]);
    this.river1 = spline(RIVER1.map(p => jig(p, .9)), false);
    this.river2 = spline(RIVER2.map(p => jig(p, .9)), false);
    const biomes = BIOMES.map(b => [b[0], ...jig([b[1], b[2]], 3)]);
    this.names = {};
    for (const k in NAMES) this.names[k] = rng.pick(NAMES[k]);
    this.name = this.names.island;
    this.pois = POIS.map(([k, x, y]) => { const q = jig([x, y], k === 'falls' || k === 'cave' ? .4 : 1.5); return { k, name: this.names[k], x: q[0], y: q[1] }; });
    const poi = k => this.pois.find(p => p.k === k);
    const camp0 = [fx(65), 84], heads = [[fx(46), 102], [fx(106), 101]];
    const spring = poi('spring'), lake = this.river2[18];
    this.lake = { x: lake[0], y: lake[1], r: 2.6 };

    // --- fields -----------------------------------------------------------
    const mk = () => new Float32Array(FW * FH);
    const F = this.F = { elev: mk(), sd: mk(), rd: mk(), pd: mk(), g: mk(), j: mk(), f: mk(), r: mk(), s: mk() };
    const nc = coast.length;
    for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
      const x = i / 2, y = j / 2, o = j * FW + i;
      let d = 1e9, inside = false;
      for (let a = 0, b = nc - 1; a < nc; b = a++) {
        const A = coast[a], B = coast[b];
        const q = segDist(x, y, A, B); if (q < d) d = q;
        if ((A[1] > y) !== (B[1] > y) && x < (B[0] - A[0]) * (y - A[1]) / (B[1] - A[1]) + A[0]) inside = !inside;
      }
      const sd = (inside ? d : -d) + (fbm(x * .16, y * .16, 3) - .5) * 3.4;
      F.sd[o] = sd;
      let rd = 1e9;
      for (const [R, w0, w1] of [[this.river1, .75, 1.5], [this.river2, .6, 1.25]])
        for (let k = 0; k < R.length - 1; k++) rd = Math.min(rd, segDist(x, y, R[k], R[k + 1]) - (w0 + (w1 - w0) * k / R.length));
      F.rd[o] = rd + (noise(x * .7, y * .7) - .5) * .5;
      const pd = Math.min(Math.hypot(x - spring.x, (y - spring.y) * 1.25) - 1.7, Math.hypot(x - this.lake.x, (y - this.lake.y) * 1.25) - this.lake.r);
      F.pd[o] = pd + (noise(x * .6 + 50, y * .6) - .5) * .6;
      // mountain mass
      let m = 0; const wx = x + (fbm(x * .15 + 7, y * .15, 3) - .5) * 7, wy = y + (fbm(x * .15, y * .15 + 31, 3) - .5) * 7;
      for (const p of peaks) m = Math.max(m, p[3] * Math.max(0, 1 - Math.hypot(wx - p[0], (wy - p[1]) * 1.15) / p[2]) + Math.max(0, .0));
      const ridge = 1 - Math.abs(fbm(x * .22 + 3, y * .22, 4) * 2 - 1);
      // raised headlands and the northern cliffs
      let hl = 0; for (const h of heads) hl = Math.max(hl, smooth(Math.hypot(x - h[0], y - h[1]), 12, 4));
      const north = smooth(y, 30, 22) * (.45 + .55 * smooth(fbm(x * .09, 4.4, 2), .35, .6));
      const cl = Math.max(hl, north);
      let e = smooth(sd, 0, 9) * 9 + (fbm(x * .1, y * .1, 3) - .5) * 9 * smooth(sd, 2, 10);
      e += cl * (26 * smooth(sd, .2, 2) + 5 * smooth(sd, 2, 7));
      e += smooth(m, .20, .32) * (26 + ridge * 10) + Math.pow(m, 1.25) * 105 * (.72 + ridge * .5) * smooth(m, .1, .35);
      const carve = smooth(rd, 2.6, -.2); if (m < .2) e -= carve * Math.min(7, e * .6);
      if (sd < 0) e = 0;
      F.elev[o] = Math.max(0, e);
      // biome weights
      const bx = x + (fbm(x * .12 + 90, y * .12, 3) - .5) * 16, by = y + (fbm(x * .12, y * .12 + 60, 3) - .5) * 16;
      let wg = 0, wj = 0, wf = 0;
      for (const b of biomes) { const q = Math.pow(Math.hypot(bx - b[1], by - b[2]) + .6, -3.4); if (b[0] === 'g') wg += q; else if (b[0] === 'j') wj += q; else wf += q; }
      const camp = smooth(Math.hypot(x - camp0[0], y - camp0[1]), 13, 7); wg += camp * (wj + wf) * 4;
      const ws = wg + wj + wf; F.g[o] = wg / ws; F.j[o] = wj / ws; F.f[o] = wf / ws;
      F.r[o] = Math.max(smooth(m, .1, .24), cl * smooth(sd, 3.2, 1.2));
      const bay = smooth(Math.abs(x - fx(76)), 26, 12) * smooth(y, 76, 88);
      F.s[o] = smooth(sd, 2.2 + bay * 3.4, 1 + bay * 2.6) * (1 - cl);
    }
    // --- tiles --------------------------------------------------------------
    const tile = this.tile = new Uint8Array(N);
    this.elevT = new Float32Array(N);
    const at = (f, x, y) => f[Math.round(y * 2) * FW + Math.round(x * 2)];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const cx = x + .5, cy = y + .5, o = y * W + x, sd = at(F.sd, cx, cy), e = at(F.elev, cx, cy);
      this.elevT[o] = e;
      const grad = Math.max(Math.abs(at(F.elev, Math.min(W, cx + .5), cy) - at(F.elev, cx - .5, cy)), Math.abs(at(F.elev, cx, Math.min(H, cy + .5)) - at(F.elev, cx, cy - .5)));
      let t;
      if (sd < -3.2) t = T.DEEP; else if (sd < 0) t = T.SHALLOW;
      else if (grad > 10.5) t = e > 44 ? T.MOUNT : T.CLIFF;
      else if (e > 46) t = T.MOUNT;
      else if (at(F.pd, cx, cy) < .1) t = T.POND;
      else if (at(F.rd, cx, cy) < .12) t = T.RIVER;
      else if (at(F.r, cx, cy) > .5) t = T.ROCK;
      else if (at(F.s, cx, cy) > .5) t = T.SAND;
      else { const g = at(F.g, cx, cy), j = at(F.j, cx, cy), f = at(F.f, cx, cy); t = g >= j && g >= f ? T.GRASS : j > f ? T.JUNGLE : T.FOREST; }
      tile[o] = t;
    }
    // fords: shallow crossings so that the whole island can be walked from the first day
    const ford = (R, k, r) => { const p = R[k]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x; if (tile[o] === T.RIVER && Math.hypot(x + .5 - p[0], y + .5 - p[1]) < r) tile[o] = T.FORD; } return { x: p[0], y: p[1] }; };
    this.fords = [ford(this.river1, 30, 2.1), ford(this.river2, 25, 2.1)];
    this.bridgeSites = [[this.river1, 40], [this.river1, 23], [this.river2, 30]].map(([R, k]) => ({ x: R[k][0], y: R[k][1], dx: R[k + 1][0] - R[k - 1][0], dy: R[k + 1][1] - R[k - 1][1] }));

    this.cost = new Float32Array(N); this.waterCost = new Float32Array(N); this.block = new Uint8Array(N);
    this.fence = new Uint8Array(N); this.road = new Uint8Array(N); this.trail = new Uint8Array(N); this.wear = new Uint16Array(N);
    this.bridge = new Uint8Array(N); this.explored = new Uint8Array(N); this.exploredCount = 0; this.exVer = 1; this.trailVer = 1;
    this.navVer = 1; this.cache = new Map(); this.fields = new Map(); this.near = new Map();
    this._g = new Float64Array(N); this._from = new Int32Array(N); this._st = new Int32Array(N); this._stamp = 0;
    this._heap = new Int32Array(N * 4); this._hk = new Float64Array(N * 4);
    this.recost();
    this.camp = this.nearestWalk(camp0[0], camp0[1]);
    this.reach = this.flood(this.camp.x, this.camp.y);
    for (const p of this.pois) { const q = this.nearestReach(p.x, p.y); p.x = q.x; p.y = q.y; }
    // settlement sites known to be liveable
    this.sites = [[65, 84], [96, 80], [134, 58], [34, 74], [62, 62], [130, 92], [112, 74]].map(([x, y]) => this.nearestReach(fx(x), y));
    // the wreck lies just off the bay
    let w = { x: fx(72), y: 95 }; while (at(F.sd, w.x, w.y) > -1.4 && w.y < 108) w.y += .5; while (at(F.sd, w.x, w.y) < -2.2 && w.y > 86) w.y -= .5;
    this.wreck = { x: w.x, y: w.y, ...{ lx: this.nearestReach(w.x, w.y - 1).x, ly: this.nearestReach(w.x, w.y - 1).y } };
    this.landCount = 0; for (let i = 0; i < N; i++) if (tile[i] > 1) this.landCount++;
    this.makeNodes(rng);
  }

  makeNodes(rng) {
    const nodes = this.nodes = [], { tile } = this;
    const clear = [[this.camp.x, this.camp.y, 6], ...this.pois.map(p => [p.x, p.y, 2.4]), ...this.fords.map(p => [p.x, p.y, 2.5])];
    const add = (k, x, y, food, wood, res) => nodes.push({ id: nodes.length, k, x, y, v: rng.int(0, 3), s: rng.range(.85, 1.2), food, maxFood: food, wood, maxWood: wood, res, maxRes: res, gone: 0 });
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const o = y * W + x, t = tile[o]; if (!this.reach[o] && t !== T.MOUNT) continue;
      const cx = x + rng.range(.25, .75), cy = y + rng.range(.25, .75), r = rng.next(), dens = this.fbm(x * .14 + 20, y * .14, 3);
      if (clear.some(c => Math.hypot(cx - c[0], cy - c[1]) < c[2])) continue;
      if (t === T.JUNGLE) { if (r < .30 + dens * .5) { const q = rng.next(); q < .10 ? add('fruit', cx, cy, 10, 4, 0) : q < .17 ? add('palm', cx, cy, 5, 5, 0) : q < .22 ? add('reed', cx, cy, 0, 0, 8) : q < .25 ? add('herb', cx, cy, 0, 0, 5) : add('jungle', cx, cy, 0, 9, 0); } }
      else if (t === T.FOREST) { if (r < .22 + dens * .5) { const q = rng.next(); q < .07 ? add('berry', cx, cy, 9, 0, 0) : q < .10 ? add('herb', cx, cy, 0, 0, 5) : q < .42 ? add('pine', cx, cy, 0, 10, 0) : add('broad', cx, cy, 0, 9, 0); } }
      else if (t === T.GRASS) { if (r < .09) { const q = rng.next(); q < .30 ? add('berry', cx, cy, 9, 0, 0) : q < .45 ? add('reed', cx, cy, 0, 0, 8) : q < .55 ? add('herb', cx, cy, 0, 0, 5) : q < .65 ? add('fruit', cx, cy, 10, 4, 0) : add('broad', cx, cy, 0, 9, 0); } }
      else if (t === T.SAND) { if (r < .10 && this.at('sd', cx, cy) > 1.6) add('palm', cx, cy, 5, 5, 0); }
      else if (t === T.ROCK) { if (r < .10) add('stone', cx, cy, 0, 0, 40); else if (r < .17) add('pine', cx, cy, 0, 10, 0); }
      else if (t === T.MOUNT && this.elevT[o] < 78 && r < .10) add('pine', cx, cy, 0, 10, 0);
    }
    const cluster = (k, x, y, n, rad, res) => { for (let i = 0; i < n; i++) { const q = this.nearestReach(x + rng.range(-rad, rad), y + rng.range(-rad, rad)); add(k, q.x + rng.range(-.2, .2), q.y + rng.range(-.2, .2), 0, 0, res); } };
    const q = this.river1[22], c = this.river1[33];
    cluster('stone', q[0] + (this.flip ? 7 : -7), q[1], 7, 2.6, 90); cluster('stone', this.camp.x + (this.flip ? 11 : -11), this.camp.y + 1, 4, 2, 60);
    cluster('clay', c[0] + (this.flip ? 2.5 : -2.5), c[1], 6, 1.8, 90);
    const fe = this.pois.find(p => p.k === 'iron'); cluster('iron', fe.x, fe.y, 7, 2.2, 80);
    const gr = this.pois.find(p => p.k === 'grove'); cluster('fruit', gr.x, gr.y, 0, 3, 0);
    for (let i = 0; i < 12; i++) { const z = this.nearestReach(gr.x + rng.range(-4, 4), gr.y + rng.range(-4, 4)); add('fruit', z.x, z.y, 14, 4, 0); }
    this.nodeBy = {}; this.ore = new Uint8Array(N); for (const n of nodes) { (this.nodeBy[n.k] ||= []).push(n.id); if (n.k === 'stone' || n.k === 'clay' || n.k === 'iron') this.ore[(n.y | 0) * W + (n.x | 0)] = 1; } // nobody builds on top of a pit
    // fishing spots and drinking places
    this.fish = []; this.fresh = [];
    const cand = [];
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
      const o = y * W + x; if (!this.reach[o] || this.tile[o] === T.FORD) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const t = tile[o + dx + dy * W];
        if (t === T.SHALLOW || t === T.RIVER || t === T.POND) { cand.push({ x: x + .5, y: y + .5, fx: dx, fy: dy, t }); break; }
      }
    }
    for (const c of cand) if (c.t !== T.SHALLOW) this.fresh.push(c);
    for (const c of rng.shuffle(cand)) if (!this.fish.some(f => Math.hypot(f.x - c.x, f.y - c.y) < (c.t === T.SHALLOW ? 7 : 9))) this.fish.push({ id: this.fish.length, x: c.x, y: c.y, fx: c.fx, fy: c.fy, sea: c.t === T.SHALLOW, n: 40, max: c.t === T.SHALLOW ? 60 : 35 });
  }

  at(f, x, y) { // bilinear field sample
    const F = this.F[f]; x = clamp(x * 2, 0, FW - 1.001); y = clamp(y * 2, 0, FH - 1.001);
    const i = x | 0, j = y | 0, u = x - i, v = y - j, o = j * FW + i;
    return (F[o] * (1 - u) + F[o + 1] * u) * (1 - v) + (F[o + FW] * (1 - u) + F[o + FW + 1] * u) * v;
  }
  elev(x, y) { return this.at('elev', x, y); }
  tileAt(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? T.DEEP : this.tile[(y | 0) * W + (x | 0)]; }
  walkable(x, y) { return x >= 0 && y >= 0 && x < W && y < H && this.cost[(y | 0) * W + (x | 0)] > 0; }

  recost() {
    const base = [0, 0, 1.12, 1, 1.5, 1.3, 1.45, 0, 0, 2.4, 0, 0];
    for (let i = 0; i < N; i++) {
      let c = this.bridge[i] ? .7 : base[this.tile[i]];
      if (this.block[i]) c = 0;
      else if (c && this.road[i]) c = .6;
      else if (c && this.trail[i]) c = Math.min(c, this.trail[i] > 1 ? .72 : .85);
      if (c && this.fence[i] && !this.road[i]) c = 9;
      this.cost[i] = c;
      this.waterCost[i] = this.tile[i] === T.DEEP ? 1 : this.tile[i] === T.SHALLOW ? 1.1 : 0;
    }
    this.navVer++; this.cache.clear();
  }
  setBlock(tiles, v) { for (const i of tiles) this.block[i] = v; this.recost(); }

  flood(x, y) {
    const r = new Uint8Array(N), q = [(y | 0) * W + (x | 0)]; r[q[0]] = 1;
    while (q.length) { const o = q.pop(); for (const d of [1, -1, W, -W]) { const n = o + d; if (n >= 0 && n < N && !r[n] && this.cost[n] > 0) { r[n] = 1; q.push(n); } } }
    return r;
  }
  spiral(x, y, test, max = 60) {
    const X = clamp(x | 0, 0, W - 1), Y = clamp(y | 0, 0, H - 1);
    if (test(X, Y)) return { x, y };
    for (let r = 1; r < max; r++) {
      let best = null, bd = 1e9;
      for (let i = -r; i <= r; i++) for (const [a, b] of [[i, -r], [i, r], [-r, i], [r, i]]) {
        const u = X + a, v = Y + b; if (u < 0 || v < 0 || u >= W || v >= H) continue;
        if (test(u, v)) { const d = Math.hypot(u + .5 - x, v + .5 - y); if (d < bd) { bd = d; best = { x: u + .5, y: v + .5 }; } }
      }
      if (best) return best;
    }
    return { x: this.camp.x, y: this.camp.y };
  }
  nearestWalk(x, y) { return this.spiral(x, y, (u, v) => this.cost[v * W + u] > 0); }
  nearestReach(x, y) { return this.spiral(x, y, (u, v) => this.cost[v * W + u] > 0 && this.reach[v * W + u]); }

  // --- pathfinding: A* on an eight-way grid, no corner cutting, with a cache ------
  path(x0, y0, x1, y1, water = false) {
    const a = (y0 | 0) * W + (x0 | 0), b = (y1 | 0) * W + (x1 | 0), cost = water ? this.waterCost : this.cost;
    if (a === b) return [b];
    const key = (a * N + b) * 2 + (water ? 1 : 0), hit = this.cache.get(key); if (hit !== undefined) return hit;
    let res = null;
    if (cost[b] > 0) {
      const g = this._g, from = this._from, st = this._st, heap = this._heap, hk = this._hk, S = ++this._stamp, bx = b % W, by = b / W | 0;
      let n = 0;
      const push = (k, i) => { let c = n++; while (c > 0) { const p = (c - 1) >> 1; if (hk[p] <= k) break; hk[c] = hk[p]; heap[c] = heap[p]; c = p; } hk[c] = k; heap[c] = i; };
      const pop = () => { const r = heap[0], k = hk[--n], i = heap[n]; let c = 0; for (;;) { let l = c * 2 + 1; if (l >= n) break; if (l + 1 < n && hk[l + 1] < hk[l]) l++; if (hk[l] >= k) break; hk[c] = hk[l]; heap[c] = heap[l]; c = l; } hk[c] = k; heap[c] = i; return r; };
      const h = i => { const dx = Math.abs(i % W - bx), dy = Math.abs((i / W | 0) - by); return (Math.max(dx, dy) + .414 * Math.min(dx, dy)); };
      g[a] = 0; st[a] = S; from[a] = -1; push(h(a), a);
      const lim = heap.length - 10;
      while (n > 0 && n < lim) {
        const k0 = hk[0], o = pop(); if (k0 > g[o] + h(o) + 1e-9) continue; if (o === b) { res = []; let c = b; while (c !== -1) { res.push(c); c = from[c]; } res.reverse(); break; }
        const x = o % W, y = o / W | 0, go = g[o];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const i = Y * W + X, c = cost[i]; if (!c) continue;
          if (dx && dy && (!cost[o + dx] || !cost[o + dy * W])) continue;
          const ng = go + c * (dx && dy ? 1.414 : 1);
          if (st[i] !== S || ng < g[i]) { st[i] = S; g[i] = ng; from[i] = o; push(ng + h(i), i); }
        }
      }
    }
    if (this.cache.size > 6000) this.cache.clear();
    this.cache.set(key, res);
    return res;
  }
  // Everything of certain kinds within a long walk of a point, nearest first. Nodes never move, so the list keeps.
  nearList(x, y, kinds) { const f = this.field(x, y), key = ((y | 0) * W + (x | 0)) + kinds.join(), hit = this.near.get(key); if (hit && hit.f === f) return hit.L; const L = []; for (const k of kinds) for (const id of this.nodeBy[k] || []) { const n = this.nodes[id], d = f[(n.y | 0) * W + (n.x | 0)]; if (d <= 70) L.push([d, id]); } L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); this.near.set(key, { f, L }); return L; }
  // Travel distance from a point over terrain and bridges only, so that it is the same after a reload.
  field(x, y) {
    const src = (y | 0) * W + (x | 0), key = src; let f = this.fields.get(key); if (f) return f;
    const base = [0, 0, 1.12, 1, 1.5, 1.3, 1.45, 0, 0, 2.4, 0, 0];
    f = new Float32Array(N).fill(1e9); f[src] = 0;
    const buckets = [[src]];
    for (let b = 0; b < buckets.length; b++) { const q = buckets[b]; if (!q) continue; for (let k = 0; k < q.length; k++) { const o = q[k]; if ((f[o] | 0) < b) continue; const X = o % W; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy || X + dx < 0 || X + dx >= W) continue; const i = o + dx + dy * W; if (i < 0 || i >= N) continue; const c = this.bridge[i] ? .7 : base[this.tile[i]]; if (!c) continue; const d = f[o] + c * (dx && dy ? 1.414 : 1); if (d < f[i] - 1e-4) { f[i] = d; (buckets[d | 0] ||= []).push(i); } } } }
    this.fields.set(key, f); return f;
  }

  reveal(x, y, r) {
    let n = 0; const R = Math.ceil(r);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { if (i * i + j * j > r * r) continue; const X = (x | 0) + i, Y = (y | 0) + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const o = Y * W + X; if (!this.explored[o]) { this.explored[o] = 1; if (this.tile[o] > 1) { n++; this.exploredCount++; } } }
    if (n) this.exVer++;
    return n;
  }
  tread(i, n = 1) { this.wear[i] = Math.min(65000, this.wear[i] + n); }
  // once a day trodden ground turns into trails, and unused trails grow over
  dailyTrails() {
    let ch = false;
    for (let i = 0; i < N; i++) {
      const w = this.wear[i]; if (!w && !this.trail[i]) continue;
      this.wear[i] = Math.floor(w * .93);
      const t = w > 260 ? 2 : w > 90 ? 1 : 0, c = this.trail[i];
      if (t > c || (t < c && w < (c === 2 ? 180 : 55))) { this.trail[i] = t; ch = true; }
    }
    if (ch) { this.trailVer++; this.recost(); }
  }

  save() {
    const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); const out = []; for (let i = 0; i < u.length;) { let n = 1; while (i + n < u.length && u[i + n] === u[i] && n < 9999) n++; out.push(u[i].toString(36) + (n > 1 ? '*' + n.toString(36) : '')); i += n; } return out.join(' '); };
    return {
      fence: b64(this.fence), road: b64(this.road), trail: b64(this.trail), wear: b64(this.wear), explored: b64(this.explored), block: b64(this.block), bridge: b64(this.bridge),
      nodes: this.nodes.filter(n => n.food !== n.maxFood || n.wood !== n.maxWood || n.res !== n.maxRes || n.gone).map(n => [n.id, n.food, n.wood, n.res, n.gone]), fish: this.fish.map(f => f.n), pois: this.pois.map(p => p.found || 0),
    };
  }
  load(d) {
    const un = (s, a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let i = 0; for (const q of s.split(' ')) { const [v, n] = q.split('*'); const e = i + (n ? parseInt(n, 36) : 1); u.fill(parseInt(v, 36), i, e); i = e; } };
    for (const k of ['fence', 'road', 'trail', 'wear', 'explored', 'block', 'bridge']) un(d[k], this[k]);
    for (const [id, f, w, r, g] of d.nodes) Object.assign(this.nodes[id], { food: f, wood: w, res: r, gone: g });
    d.fish.forEach((n, i) => this.fish[i].n = n); d.pois.forEach((n, i) => this.pois[i].found = n);
    this.exploredCount = 0; for (let i = 0; i < N; i++) if (this.explored[i] && this.tile[i] > 1) this.exploredCount++;
    this.recost(); this.exVer++; this.trailVer++;
  }
}
