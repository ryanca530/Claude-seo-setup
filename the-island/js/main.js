// Starts the island, keeps time, moves the camera and listens to the player.
import { Sim } from './sim/sim.js';
import { hashString, lerp, clamp } from './sim/rng.js';
import { DAY } from './sim/data.js';
import { Renderer } from './render/renderer.js';
import { UI } from './ui/ui.js';
import * as store from './ui/store.js';
import { Art } from './render/art.js';

const $ = id => document.getElementById(id);
const SPEEDS = [0, 16, 80, 340], DEFAULT = 'Meridian', TICK = 2; // simulated minutes per real second
const seedOf = s => /^\d+$/.test(s) ? Number(s) % 4294967296 : hashString(String(s));

class App {
  constructor() { this.canvas = $('world'); this.r = new Renderer(this.canvas); this.ui = new UI(this); this.speed = 1; this.acc = 0; this.sel = null; this.follow = false; this.drama = false; this.to = null; this.last = 0; this.keys = new Set(); this.input(); addEventListener('resize', () => { this.r.resize(); if (this.ui.view === 'web') this.ui.web.build(); }); }

  setArt(k) { Art.on = k !== 'drawn'; try { localStorage.setItem('island-art', k); } catch { /* private window */ } }
  async boot() {
    try { Art.on = localStorage.getItem('island-art') !== 'drawn'; } catch { /* private window */ }
    const q = new URLSearchParams(location.search), fresh = q.has('fresh') || q.has('seed'), saved = fresh ? null : await store.get('auto').catch(() => null); let ok = false;
    if (saved) try { await this.loadPack(saved, true); ok = true; } catch { /* an old or damaged save: begin again */ } if (!ok) await this.start(q.get('seed') || DEFAULT, true); requestAnimationFrame(t => { this.last = t; this.frame(t); }); setInterval(() => { if (!this.busy && this.speed && !document.hidden) this.ui.saveTo('auto'); }, 60000);
  }
  async start(seed, first) { this.seedText = String(seed); const n = seedOf(this.seedText); const crowd = Number(new URLSearchParams(location.search).get('people')) || 80; const mode = new URLSearchParams(location.search).get('mode'); await this.use(() => new Sim(n, Math.min(200, Math.max(10, crowd))), first); this.opening(); if (first && mode) this.ui.setMode(mode); else this.ui.askMode(); }
  async loadPack(v, first) { const sim = Sim.load(v.data); this.seedText = String(v.seed ?? sim.seed); await this.use(() => sim, first); const S = this.ui.mainS(), p = this.r.P(S.x, S.y); Object.assign(this.r.cam, { x: p.x, y: p.y, z: this.openZ() }); }
  async loadText(s) { const o = JSON.parse(s); await this.loadPack(o.data ? o : { data: s }); this.ui.open(null); }
  async use(make, first) {
    this.busy = true; const L = $('load'); L.hidden = false; L.classList.remove('out'); $('loadbar').style.width = '4%'; $('loadmsg').textContent = 'The Meridian is going down.'; await new Promise(r => setTimeout(r, 30)); const sim = make(); $('loadmsg').textContent = `There is land. ${sim.world.name}.`;
    if (this.painted !== sim.seed) { await this.r.setWorld(sim, k => { $('loadbar').style.width = 4 + k * 92 + '%'; }); this.painted = sim.seed; } else this.r.attach(sim); this.sim = sim; sim.settle(); this.sel = null; this.r.sel = null; this.follow = false; this.acc = 0; this.ui.treeOf = null; this.ui.open(null); this.ui.ticks.splice(0).forEach(k => k.el.remove()); $('ui').hidden = false; this.setSpeed(1); this.ui.arm(null); this.ui.modeUI(); this.ui.at = null; this.ui.status(); this.busy = false; L.classList.add('out'); setTimeout(() => { if (!this.busy) L.hidden = true; }, 750);
  }
  openZ() { return clamp(Math.min(innerWidth, innerHeight * 1.5) / 640, 1.25, 2.3); }
  opening() { const w = this.sim.world, a = this.r.P(w.wreck.lx, w.wreck.ly), b = this.r.P(w.camp.x, w.camp.y), z = this.openZ(); Object.assign(this.r.cam, { x: w.land?.x || 1280, y: 980, z: this.r.minZ * 1.5 }); this.to = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 24 / z, z, k: 1.5 }; }

  setSpeed(i) { if (i) this.lastSpeed = i; this.speed = i; this.ui.speed(i); }
  zoom(k, sx = this.r.w / 2, sy = this.r.h / 2) { const c = this.r.cam, a = this.r.toWorld(sx, sy); c.z = clamp(c.z * k, this.r.minZ, this.r.maxZ); if (!this.follow) { const b = this.r.toWorld(sx, sy); c.x += a.x - b.x; c.y += a.y - b.y; } this.to = null; }
  whole() { this.follow = false; this.setDrama(false); this.to = { x: 1280, y: 960, z: this.r.minZ * 1.08, k: 3 }; }
  setDrama(v) { this.drama = v; $('drama').setAttribute('aria-pressed', v); this.scene = null; if (!v) this.ui.caption(null); else { this.follow = false; this.select(null); } }
  aim() { const mob = innerWidth < 761, pan = !$('panel').hidden, d = !$('drawer').hidden; return { dx: mob ? 0 : d ? Math.min(.22 * innerWidth, 250) : pan ? 120 : 0, dy: mob && (pan || d) ? innerHeight * .19 : 0 }; }
  select(s, go, keepView) { this.sel = s; this.r.sel = s; this.follow = !!(s && s.k === 'p' && go); if (s && this.drama) this.setDrama(false); this.ui.panel(true); if (s && go && s.k !== 'p') { let q = null; const sim = this.sim; if (s.k === 'b') { const b = sim.b(s.id); q = b && this.r.P(b.x + b.w / 2, b.y + b.h / 2); } if (s.k === 's') q = this.r.P(sim.setts[s.id].x, sim.setts[s.id].y); if (s.k === 'm') { const m = sim.h.marks.find(m => m.id === s.id); q = m && this.r.P(m.x, m.y); } if (s.k === 'i') q = this.r.P(sim.world.pois[s.id].x, sim.world.pois[s.id].y); if (q) this.goto(q, Math.max(this.r.cam.z, 1.4)); } if (this.follow && this.r.cam.z < 1.5) this.to = { z: 2.1, k: 3 }; }
  goto(q, z) { const a = this.aim(); this.to = { x: q.x + a.dx / z, y: q.y + a.dy / z, z, k: 3.5 }; }
  goEvent(e) { this.setDrama(false); const p = e.ids.map(i => this.sim.get(i)).find(p => p && !p.dead); if (p && this.sim.t - e.t < 3000) return this.select({ k: 'p', id: p.id }, true); this.follow = false; if (e.x != null) this.goto(this.r.P(e.x, e.y), Math.max(1.6, this.r.cam.z)); if (e.ids.length) this.select({ k: 'p', id: e.ids[0] }, false); }

  // Jumping ahead runs the same simulation in large steps, a slice per frame, so that the page stays alive.
  async jump(days) {
    if (this.busy) return; this.busy = true; const sim = this.sim, t0 = sim.t, end = t0 + days * DAY, from = sim.dateText(), was = sim.mapNow(); let stop = false; $('jump').hidden = false; $('jstop').onclick = () => { stop = true; }; let shown = sim.history.length;
    while (sim.t < end && !stop) { const a = performance.now(); while (sim.t < end && performance.now() - a < 45) if (sim.advance(end)) break; $('jdate').textContent = sim.dateText(); $('jbar').style.width = (sim.t - t0) / (end - t0) * 100 + '%'; const e = sim.history.slice(shown).filter(h => h.imp > 3).at(-1); if (e && performance.now() - (this.jm || 0) > 700) { $('jmsg').textContent = e.title ? `${e.title}. ${e.txt}` : e.txt; shown = sim.history.length; this.jm = performance.now(); } await new Promise(r => setTimeout(r, 0)); }
    sim.fastEnd(); sim.coarse = false; sim.settle(); this.acc = 0; $('jump').hidden = true; $('jmsg').textContent = ''; this.busy = false; if (this.sel?.k === 'p' && sim.get(this.sel.id)?.dead) this.follow = false; if (this.sel?.k === 'b' && !sim.b(this.sel.id)) this.select(null); this.ui.status(); this.ui.summary(from, t0, was); this.ui.saveTo('auto');
  }

  frame(now) {
    requestAnimationFrame(t => this.frame(t)); const dt = Math.min(.1, (now - this.last) / 1000); this.last = now; if (this.busy || !this.sim) return; const sim = this.sim;
    if (this.speed) { this.acc += dt * SPEEDS[this.speed]; const a = performance.now(); let n = 0; while (this.acc >= TICK) { sim.step(TICK); this.acc -= TICK; if (++n > 400 || performance.now() - a > 22) { this.acc = Math.min(this.acc, TICK); break; } } } const logs = sim.fx.filter(f => f.k === 'log'); if (sim.fx.length) { this.r.take(sim.fx, now); sim.fx.length = 0; } for (const l of logs) this.ui.tick(l.e);
    this.camera(dt, now); this.r.render(this.speed ? clamp(this.acc / TICK, 0, 1) : this.hold ?? 1, this.speed ? dt : dt * .25, now); this.hold = this.speed ? clamp(this.acc / TICK, 0, 1) : this.hold; if (now - (this.uiT || 0) > 250) { this.uiT = now; this.ui.status(); } if (now - (this.pT || 0) > 900) { this.pT = now; if (this.sel) this.ui.panel(); }
  }
  camera(dt, now) {
    const c = this.r.cam, K = this.keys, v = 620 / c.z * dt; if (K.size) { const x = (K.has('ArrowRight') || K.has('d') ? 1 : 0) - (K.has('ArrowLeft') || K.has('a') ? 1 : 0), y = (K.has('ArrowDown') || K.has('s') ? 1 : 0) - (K.has('ArrowUp') || K.has('w') ? 1 : 0); if (x || y) { c.x += x * v; c.y += y * v; this.follow = false; this.to = null; } }
    if (this.drama) this.direct(now); if (this.follow && this.sel?.k === 'p') { const p = this.sim.get(this.sel.id); if (!p || p.dead) this.follow = false; else if (p.sx != null || p.act === 'carried') { const m = p.act === 'carried' ? this.sim.get(p.babe) : p, a = this.aim(), q = 1 - Math.exp(-dt * 5); if (m?.sx != null) { c.x = lerp(c.x, m.sx + a.dx / c.z, q); c.y = lerp(c.y, m.sy + a.dy / c.z, q); } } }
    if (this.to) { const t = this.to, q = 1 - Math.exp(-dt * t.k); if (t.z) c.z = Math.exp(lerp(Math.log(c.z), Math.log(t.z), q)); if (t.x != null && !this.follow) { c.x = lerp(c.x, t.x, q); c.y = lerp(c.y, t.y, q); } if (Math.abs(c.z - (t.z || c.z)) < .004 && (t.x == null || this.follow || Math.hypot(c.x - t.x, c.y - t.y) < .6)) this.to = null; }
    if (this.vel && !this.follow) { c.x += this.vel.x * dt; c.y += this.vel.y * dt; const f = Math.exp(-dt * 6); this.vel.x *= f; this.vel.y *= f; if (Math.hypot(this.vel.x, this.vel.y) < 4) this.vel = null; }
  }
  // the director: cut to whatever matters most right now
  direct(now) {
    const sim = this.sim, s = this.scene; if (s) { const p = s.ids?.map(i => sim.get(i)).find(p => p && !p.dead && p.sx != null), a = this.aim(); if (p) { this.to = { x: p.sx, y: p.sy - 10, z: s.z, k: 2.2 }; } else this.to = { x: s.q.x, y: s.q.y, z: s.z, k: 2.2 }; if (now - s.at < (s.w > 45 ? 9000 : 6000)) { if (now - s.at < 3000 || !sim.drama.some(d => d.w > s.w * 1.6 && d.t > s.t)) return; } }
    const fresh = sim.drama.filter(d => sim.t - d.t < 60 * (1 + this.speed * 3) && !(this.seen ||= new Set()).has(d)).sort((a, b) => b.w - a.w)[0]; if (fresh) { this.seen.add(fresh); if (this.seen.size > 300) this.seen.clear(); const nm = (fresh.ids || []).slice(0, 2).map(i => sim.get(i)?.name).filter(Boolean); this.scene = { ...fresh, at: now, q: this.r.P(fresh.x, fresh.y), z: fresh.w > 70 ? 2.1 : 2.7 }; this.ui.caption(fresh.w >= 38 || !nm.length ? fresh.txt : fresh.txt ? `${nm.join(' and ')}: “${fresh.txt}”` : nm.join(' and ')); } else if (!s || now - s.at > 9000) { const c = sim.living.filter(p => !p.dead && !p.inside && p.sx != null && p.act !== 'sleep'); const p = c.sort((a, b) => b.tr.ambitious + b.tr.hot + (b.love ? .5 : 0) - a.tr.ambitious - a.tr.hot - (a.love ? .5 : 0))[Math.floor(Math.random() * Math.min(10, c.length))]; if (p) { this.scene = { ids: [p.id], at: now, t: sim.t, w: 1, z: 2.5, q: { x: p.sx, y: p.sy } }; this.ui.caption(`${p.name} ${p.fam}: ${p.plan?.label || 'taking a moment'}`); } else { const S = this.ui.mainS(); this.scene = { at: now, t: sim.t, w: 1, z: 1.5, q: this.r.P(S.x, S.y) }; this.ui.caption(`${S.name}, asleep`); } }
  }

  input() {
    const c = this.canvas, pts = new Map(); let drag = null, moved = 0, pinch = null; const at = e => ({ x: e.clientX, y: e.clientY });
    c.addEventListener('pointerdown', e => { c.focus({ preventScroll: true }); try { c.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } pts.set(e.pointerId, at(e)); moved = 0; this.vel = null; if (pts.size === 1) { drag = { ...at(e), t: performance.now() }; } else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; moved = 99; } });
    c.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse' && this.sim && !this.busy && performance.now() - (this.hv || 0) > 90) { this.hv = performance.now(); const k = this.r.pick(e.clientX, e.clientY).k; c.classList.toggle('over', k !== 't'); } return; } const p = at(e), o = pts.get(e.pointerId); pts.set(e.pointerId, p);
      if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; this.zoom(d / pinch.d, x, y); if (!this.follow) { this.r.cam.x -= (x - pinch.x) / this.r.cam.z; this.r.cam.y -= (y - pinch.y) / this.r.cam.z; } pinch = { d, x, y }; return; }
      if (drag) { const dx = p.x - o.x, dy = p.y - o.y; moved += Math.abs(dx) + Math.abs(dy); if (moved > 7) { c.classList.add('drag'); this.follow = false; this.to = null; if (this.drama) this.setDrama(false); this.r.cam.x -= dx / this.r.cam.z; this.r.cam.y -= dy / this.r.cam.z; const t = performance.now(), h = Math.max(.008, (t - drag.t) / 1000); drag.t = t; drag.vx = lerp(drag.vx || 0, -dx / this.r.cam.z / h, .4); drag.vy = lerp(drag.vy || 0, -dy / this.r.cam.z / h, .4); } }
    });
    const up = e => { if (!pts.delete(e.pointerId)) return; c.classList.remove('drag'); if (pts.size < 2) pinch = null; if (e.type === 'pointerup' && pts.size === 0) { if (moved <= 7 && this.sim && !this.busy) { const s = this.r.pick(e.clientX, e.clientY); if (this.ui.armed) this.ui.castAt(s, this.r.toTile(e.clientX, e.clientY)); else this.select(s, s.k === 'p'); } else if (drag && moved < 90000 && performance.now() - drag.t < 60) this.vel = { x: clamp(drag.vx || 0, -2400, 2400), y: clamp(drag.vy || 0, -2400, 2400) }; drag = null; } else if (pts.size === 1) { drag = { ...[...pts.values()][0], t: performance.now() }; } else drag = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-clamp(e.deltaY, -120, 120) * .0024), e.clientX, e.clientY); }, { passive: false }); c.addEventListener('dblclick', e => this.zoom(1.6, e.clientX, e.clientY));
    addEventListener('keydown', e => { if (e.target.matches('input,select,textarea') || e.metaKey || e.ctrlKey || e.altKey) { if (e.key === 'Escape') this.ui.open(null); return; } const k = e.key; if (!$('dialog').hidden || this.busy) return; if (k === ' ' && !e.target.matches('button')) { e.preventDefault(); this.setSpeed(this.speed ? 0 : this.lastSpeed || 1); } else if ('123'.includes(k)) this.setSpeed(+k); else if (k === '+' || k === '=') this.zoom(1.3); else if (k === '-') this.zoom(1 / 1.3); else if (k === '0') this.whole(); else if (k === '/') { e.preventDefault(); this.ui.open('search'); } else if (k === 'Escape') { if (this.ui.armed) this.ui.arm(null); else if (this.ui.view) this.ui.open(null); else if (this.drama) this.setDrama(false); else this.select(null); } else if (k === 'f' && this.drama === false) this.setDrama(true); else if (k.startsWith('Arrow') || 'wasd'.includes(k)) { this.keys.add(k); if (k.startsWith('Arrow') && e.target === c) e.preventDefault(); } }); addEventListener('keyup', e => this.keys.delete(e.key)); addEventListener('blur', () => this.keys.clear());
    addEventListener('visibilitychange', () => { if (document.hidden && this.sim && !this.busy) this.ui.saveTo('auto'); });
  }
}
const app = new App(); window.island = app; app.boot();
