// Paints the island once, pixel by pixel, as a lit relief seen from the south.
// Height lifts each pixel up the screen, so mountains and cliffs stand up and hide what is behind them.
import { W, H, TS, N, T, FW, FH } from '../sim/world.js';
import { clamp, smooth, hash2 } from '../sim/rng.js';

export const PW = W * TS, PH = H * TS;
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export { mkCanvas };

export function tileNoise(size, cells, oct, seed) { // wraps at the edges
  const out = new Float32Array(size * size); let amp = .5, tot = 0;
  for (let o = 0; o < oct; o++) {
    const n = cells << o, s = n / size; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const fx = x * s, fy = y * s, xi = fx | 0, yi = fy | 0, u = fx - xi, v = fy - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (i, j) => hash2((i % n) + o * 91 + seed, (j % n) * 3 + o * 17); out[y * size + x] += amp * ((g(xi, yi) * (1 - a) + g(xi + 1, yi) * a) * (1 - b) + (g(xi, yi + 1) * (1 - a) + g(xi + 1, yi + 1) * a) * b); }
    tot += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}

export async function paintTerrain(world, scale, progress) {
  const cw = Math.round(PW * scale), ch = Math.round(PH * scale), canvas = mkCanvas(cw, ch), ctx = canvas.getContext('2d'), F = world.F;
  const nz = tileNoise(512, 8, 5, world.seed % 971), nf = tileNoise(512, 64, 3, 5), NS = 511, SL = 128;
  const col = new Float32Array(3);
  for (let X0 = 0; X0 < cw; X0 += SL) {
    const sw = Math.min(SL, cw - X0), img = ctx.createImageData(sw, ch), px = new Uint32Array(img.data.buffer);
    for (let X = 0; X < sw; X++) {
      const wx = (X0 + X + .5) / scale, fx = Math.min(wx / TS * 2, FW - 1.01), i = fx | 0, u = fx - i; let prevSy = null, eUp = 0, pe = 0;
      const sample = (f, j, v) => { const o = j * FW + i; return (f[o] * (1 - u) + f[o + 1] * u) * (1 - v) + (f[o + FW] * (1 - u) + f[o + FW + 1] * u) * v; };
      const i0 = Math.max(0, i - 1), i3 = Math.min(FW - 1, i + 2); const soft = (x, y) => { const a = x | 0, b = y | 0, p = x - a, q = y - b, A = a & NS, B = (a + 1) & NS, C = (b & NS) * 512, D = ((b + 1) & NS) * 512; return (nz[C + A] * (1 - p) + nz[C + B] * p) * (1 - q) + (nz[D + A] * (1 - p) + nz[D + B] * p) * q; };
      for (let Y = 0; Y < ch; Y++) {
        const wy = (Y + .5) / scale, fy = Math.min(wy / TS * 2, FH - 1.01), j = fy | 0, v = fy - j, sd = sample(F.sd, j, v); const n1 = nz[((wy | 0) & NS) * 512 + ((wx | 0) & NS)], n2 = nf[((wy * 1.7 | 0) & NS) * 512 + ((wx * 1.7 | 0) & NS)], n3 = soft(wx * .31, wy * .31 + 99);
        const s = sd + (n1 - .5) * .9; let r, g, b, a = 255, e = 0;
        if (s < 0) { // sea bed fading into open water
          const d = -s; if (d > 7.5) { prevSy = null; continue; } const t = clamp(d / 1.1, 0, 1), q = smooth(d, 7.5, .4); r = 214 * (1 - t) + 86 * t; g = 205 * (1 - t) + 196 * t; b = 160 * (1 - t) + 188 * t; r += (n2 - .5) * 14; g += (n2 - .5) * 14; a = 30 + 205 * q * (.82 + .3 * (n3 - .5)); if (d > 1.6 && n3 > .6 && d < 5) { r *= .8; g *= .88; b *= .92; } a = a * smooth(d, 7.5, 5.5); }
        else {
          e = sample(F.elev, j, v); const wr = sample(F.r, j, v), rk = wr * clamp(e / 20, 0, 1); const rn = 1 - Math.abs(n1 * 2 - 1); e += rk * ((rn - .6) * 16 + (n2 - .5) * 3) * clamp(e / 40, .25, 1.3); if (e < 0) e = 0;
          // slope from neighbouring samples
          const J = j * FW, K = J + FW, E = F.elev, sl = o => (E[o + i + 1] - E[o + i0]) * (1 - u) + (E[o + i3] - E[o + i]) * u, dx = (sl(J) * (1 - v) + sl(K) * v) / TS + rk * (Math.abs(n1 * 2 - 1) - Math.abs(nz[((wy | 0) & NS) * 512 + ((wx + 4 | 0) & NS)] * 2 - 1)) * 2.6, dy = Y ? (e - pe) * scale : 0;
          const wg = sample(F.g, j, v), wj = sample(F.j, j, v), wf = sample(F.f, j, v), ws = clamp(sample(F.s, j, v) + (n1 - .5) * .9 * (1 - Math.abs(sample(F.s, j, v) * 2 - 1)), 0, 1);
          const k = n3, pat = (n1 - .5) * 26 + (n2 - .5) * 16;
          r = wg * (134 + k * 34) + wj * (58 + k * 26) + wf * (88 + k * 24) + pat; g = wg * (164 + k * 14) + wj * (98 + k * 24) + wf * (122 + k * 16) + pat; b = wg * (82 + k * 6) + wj * (56 + k * 10) + wf * (64 + k * 6) + pat * .6;
          if (wg > .3) { const q = smooth(n3, .52, .74) * wg; r += 16 * q; g += 4 * q; b -= 5 * q; }
          const S = smooth(ws, .3, .6); if (S > 0) { const wet = smooth(s, 1.1, .2), q = (n2 - .5) * 18 + (n1 - .5) * 12; r = r * (1 - S) + S * (238 - wet * 44 + q); g = g * (1 - S) + S * (219 - wet * 44 + q); b = b * (1 - S) + S * (168 - wet * 32 + q); }
          const R = smooth(rk + (n1 - .5) * .35, .28, .5); if (R > 0) { const q = (rn - .5) * 46 + (n2 - .5) * 22, hi = clamp((e - 20) / 90, 0, 1); let rr = 138 + hi * 34 + q, gg = 130 + hi * 34 + q, bb = 116 + hi * 42 + q; if (e > 88 + (n1 - .5) * 40) { const z = smooth(e + (n1 - .5) * 40, 88, 106) * clamp(1.15 - Math.abs(dy) * .25, .3, 1); rr += (240 - rr) * z; gg += (245 - gg) * z; bb += (248 - bb) * z; } r = r * (1 - R) + rr * R; g = g * (1 - R) + gg * R; b = b * (1 - R) + bb * R; }
          const lit = clamp(1 + dx * -.5 + clamp(dy, -3, 2) * .16, .5, 1.32); r *= lit; g *= lit; b *= lit;
          // rivers and ponds
          const rd = Math.min(sample(F.rd, j, v), sample(F.pd, j, v)) + (n1 - .5) * .35; if (rd < .75 && e < 44) { const bank = smooth(rd, .75, .12); r += (150 - r) * bank * .6; g += (134 - g) * bank * .6; b += (96 - b) * bank * .6; const q = smooth(rd, .12, -.18); if (q > 0) { const dp = smooth(rd, -.1, -1.3); r += (96 - dp * 52 + (n2 - .5) * 10 - r) * q; g += (176 - dp * 42 + (n2 - .5) * 10 - g) * q; b += (186 - dp * 28 - b) * q; } }
        }
        // project: southern faces stretch down the screen
        const sy = (wy - e) * scale, y0 = Math.max(0, Math.ceil(prevSy == null ? sy - .5 : Math.min(prevSy, sy))), y1 = Math.min(ch - 1, Math.floor(sy)); pe = e;
        const rgba = ((a | 0) << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | (clamp(r, 0, 255) | 0);
        if (y1 - y0 > 2) for (let y = y0; y <= y1; y++) { const q = nf[((y / scale * .7 | 0) & NS) * 512 + ((wx * 2.3 | 0) & NS)], band = nz[((y / scale * 2.2 | 0) & NS) * 512 + ((wx * .5 | 0) & NS)], f = .62 + q * .36 + band * .16; px[y * sw + X] = (255 << 24) | (clamp(b * f, 0, 255) << 16) | (clamp(g * f, 0, 255) << 8) | (clamp(r * f, 0, 255) | 0); }
        else for (let y = Math.max(0, y0); y <= y1; y++) px[y * sw + X] = rgba;
        if (y0 > y1 && sy >= 0 && sy < ch) px[(sy | 0) * sw + X] = rgba; prevSy = sy + .001;
      }
    }
    ctx.putImageData(img, X0, 0); if (progress) progress((X0 + sw) / cw); await new Promise(r => setTimeout(r, 0));
  }
  // small ground detail: tufts, flowers, pebbles, shells
  ctx.save(); ctx.scale(scale, scale); const rnd = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(world.seed % 99991 + 7);
  for (let k = 0; k < 15000; k++) {
    const x = rnd() * W, y = rnd() * H, t = world.tileAt(x, y); if (t < 2) continue; const e = world.elev(x, y), X = x * TS, Y = y * TS - e, q = rnd();
    if (t === T.GRASS || t === T.FOREST) { if (q < .1 && t === T.GRASS) { ctx.fillStyle = ['#f6f0d8', '#f2c94c', '#e88fa0', '#b9a5e0'][k % 4]; for (let i = 0; i < 3; i++) ctx.fillRect(X + rnd() * 6, Y + rnd() * 4, 1.3, 1.3); } else { ctx.strokeStyle = t === T.GRASS ? (q < .5 ? 'rgba(74,110,42,.55)' : 'rgba(176,196,98,.6)') : 'rgba(46,76,38,.55)'; ctx.lineWidth = .8; ctx.beginPath(); for (let i = -1; i < 2; i++) { ctx.moveTo(X + i, Y); ctx.lineTo(X + i * 2.1, Y - 2.4 - rnd() * 1.6); } ctx.stroke(); } }
    else if (t === T.JUNGLE) { ctx.fillStyle = q < .5 ? 'rgba(28,62,32,.5)' : 'rgba(92,146,62,.45)'; ctx.beginPath(); ctx.ellipse(X, Y, 2 + rnd() * 2, 1 + rnd(), rnd() * 3, 0, 7); ctx.fill(); }
    else if (t === T.SAND && q < .25) { ctx.fillStyle = q < .1 ? '#fff7e6' : 'rgba(150,124,84,.6)'; ctx.beginPath(); ctx.ellipse(X, Y, 1 + rnd(), .7, 0, 0, 7); ctx.fill(); }
    else if (t === T.ROCK && q < .5) { ctx.fillStyle = 'rgba(70,66,58,.4)'; ctx.beginPath(); ctx.ellipse(X, Y + .6, 2, 1, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(190,182,164,.8)'; ctx.beginPath(); ctx.ellipse(X, Y, 1.7, 1.1, 0, 0, 7); ctx.fill(); }
  }
  ctx.restore(); return canvas;
}

// Three foam rings, cross-faded while the game runs to make the surf breathe.
export function paintFoam(world) {
  const s = .5, w = PW * s, h = PH * s, nz = tileNoise(256, 16, 3, 41), out = [], F = world.F; 
  for (let k = 0; k < 3; k++) { const c = mkCanvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data; for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) { const sd = world.at('sd', X / s / TS, Y / s / TS); if (sd > .3 || sd < -3.4) continue; const n = nz[(Y & 255) * 256 + (X & 255)], n2 = nz[((Y + 90) & 255) * 256 + ((X + 31 * k) & 255)], t = -sd - .15 - k * .75 - (n - .5) * 1.3, a = Math.max(0, 1 - Math.abs(t) / (.26 - k * .03)) * (k ? smooth(n2, .38, .6) : 1) * (1 - k * .22); if (a > 0) { const o = (Y * w + X) * 4; d[o] = 250; d[o + 1] = 255; d[o + 2] = 252; d[o + 3] = a * 235; } } x.putImageData(im, 0, 0); out.push(c); }
  return out;
}

// A soft mask of where vegetation grows; seasons tint through it.
export function paintSeasonMask(world) {
  const c = mkCanvas(W * 2, H * 2), x = c.getContext('2d'), im = x.createImageData(W * 2, H * 2); for (let j = 0; j < H * 2; j++) for (let i = 0; i < W * 2; i++) { const wx = i / 2, sy = j / 2; let y = sy; for (let k = 0; k < 4; k++) y = Math.min(H - .1, sy + world.elev(wx, y) / TS); const sd = world.at('sd', wx, y), g = world.at('g', wx, y) + world.at('f', wx, y) * .75 + world.at('j', wx, y) * .25; const a = smooth(sd, 1.5, 4) * g * (1 - world.at('s', wx, y)) * (1 - world.at('r', wx, y) * .8) * smooth(Math.min(world.at('rd', wx, y), world.at('pd', wx, y)), .2, 1); const o = (j * W * 2 + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = a * 255; } x.putImageData(im, 0, 0); return c;
}

export function occlusion(world) { // tiles hidden behind higher ground to their south
  const o = new Uint8Array(N); for (let x = 0; x < W; x++) { let m = 1e9; for (let y = H - 1; y >= 0; y--) { const sy = y * TS - world.elevT[y * W + x]; if (sy > m + 5) o[y * W + x] = 1; m = Math.min(m, sy); } } return o;
}
