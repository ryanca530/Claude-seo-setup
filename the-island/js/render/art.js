// Pictures rendered in Blender from the models in assets/. See assets/blender. If they cannot be loaded, or the player
// prefers the hand-drawn look, every caller falls back to the artwork in sprites.js.
import { detail } from './sprites.js';
import { mkCanvas } from './terrain.js';

const LEVELS = [1, .5, .25];
export const Art = {
  ready: false, on: true, S: null, L: {}, U: 3,
  async load(k = 1) {
    try {
      const { SHEET } = await import('./art/sheet.js'); this.S = SHEET.pics; this.U = SHEET.px / 16;
      await Promise.all(Object.keys(SHEET.sheets).map(async n => {
        const im = new Image(); im.src = new URL(`./art/${n}.webp`, import.meta.url).href; await im.decode(); const a = []; let from = im;
        for (const q of LEVELS) { const s = q * k, c = mkCanvas(Math.ceil(im.naturalWidth * s), Math.ceil(im.naturalHeight * s)), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, c.width, c.height); a.push([c, s]); from = c; } this.L[n] = a;
      }));
      this.ready = true;
    } catch (e) { this.ready = false; this.why = String(e); }
    return this.ready;
  },
  has(k) { return this.ready && this.on && k in this.S; },
  put(ctx, k, x, y, s = 1, flip = false) {
    const p = this.S[k], z = detail.z * s, [c, q] = this.L[p[0]][z > 1.55 ? 0 : z > .78 ? 1 : 2], u = s / this.U;
    if (flip) { ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(c, p[1] * q, p[2] * q, p[3] * q, p[4] * q, -p[5] * u, -p[6] * u, p[3] * u, p[4] * u); ctx.restore(); }
    else ctx.drawImage(c, p[1] * q, p[2] * q, p[3] * q, p[4] * q, x - p[5] * u, y - p[6] * u, p[3] * u, p[4] * u);
  },
  top(k) { const p = this.S[k]; return p[6] / this.U; }, // how far the picture rises above its anchor

  // trees and rocks are asked for thousands of times a frame, so their names are worked out once
  plants: {},
  plant(k, v, season, full) {
    const i = `${k}${v}${season}${full}`; let n = this.plants[i]; if (n !== undefined) return n; const pick = a => a.find(q => q in this.S) || null, two = v & 1;
    n = k === 'stone' || k === 'clay' || k === 'iron' ? pick([`r/${k}/${two}/${full}`]) : pick([`t/${k}/${v & 3}/${season}/${full}`, `t/${k}/${v & 3}/${season}/1`, `t/${k}/${v & 3}/0/${full}`, `t/${k}/${v & 3}/0/1`]); return this.plants[i] = n;
  },
  tree(k, v, season, full) { return this.ready && this.on ? this.plant(k, v, season, full) : null; },
  building(b) { if (!this.ready || !this.on) return null; for (let v = b.v || 0; v >= 0; v--) { const k = `b/${b.type}/${v}`; if (k in this.S) return k; } return null; },
  shore(b) { const n = { dock: 'pier', harbor: 'harbor', shipyard: 'shipyard' }[b.type], k = `s/${n}/${b.fx > 0 ? 'E' : b.fx < 0 ? 'W' : b.fy > 0 ? 'S' : 'N'}`; return n && this.has(k) ? k : null; },
};
// what stands at a place where something happened
export const MARK = { memorial: 'memorial', stone: 'stone', flag: 'flag', battle: 'battle', flood: 'post', trophy: 'totem', sacred: 'sacred', taboo: 'taboo', tree: 'deadtree', burn: 'deadtree', compact: 'arch', charter: 'stone', treaty: 'flag', gift: 'memorial', crack: 'taboo', dike: 'post', wreck: 'post', cave: 'taboo', abandoned: 'taboo' };
