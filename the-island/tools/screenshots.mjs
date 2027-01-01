// Captures the views listed in the README into screenshots/.
import { fileURLToPath } from 'node:url'; import { launch, playwright } from '../tests/browser.mjs';
if (!playwright) { console.error('This needs Playwright: npm install playwright && npx playwright install chromium'); process.exit(1); }
const dir = fileURLToPath(new URL('../screenshots/', import.meta.url)), view = { width: 1280, height: 760 }, which = process.argv[2] || 'all';
const lock = p => p.evaluate(() => { island.r.lockQ = 1; }), until = (p, h) => p.evaluate(h => { const s = island.sim; let n = 0; do { s.step(2); s.fx.length = 0; } while (Math.abs(s.tod - h) > .04 && n++ < 1500); }, h);
const look = (p, x, y, z) => p.evaluate(([x, y, z]) => { const q = island.r.P(x, y); Object.assign(island.r.cam, { x: q.x, y: q.y, z }); island.to = null; island.follow = false; }, [x, y, z]);
const calm = (p, ms = 0) => p.waitForTimeout(ms);

async function early() {
  const { page, close } = await launch(8131, { viewport: view, deviceScaleFactor: 2 }); await lock(page); await calm(page, 5000); await page.screenshot({ path: dir + '1-opening-island.jpg', type: 'jpeg', quality: 88 });
  await page.evaluate(() => { const s = island.sim; s.runDays(5); }); await until(page, 9.6); const w = await page.evaluate(() => { const s = island.sim; let b = null, bn = -1; for (const p of s.living) { if (p.inside || p.boat) continue; const n = s.living.filter(q => !q.inside && q.plan?.type === 'work' && Math.hypot(q.x - p.x, q.y - p.y) < 8).length; if (n > bn) { bn = n; b = [p.x, p.y]; } } return b; }); await look(page, w[0], w[1], 2.7); await calm(page, 2600); await page.screenshot({ path: dir + '2-people-working.jpg', type: 'jpeg', quality: 88 });
  // wait for two people to say something worth hearing
  await page.evaluate(() => { const s = island.sim; s.runDays(14); window.hit = null; const say = s.say; s.say = function (p, txt, icon, w, q) { say.apply(this, arguments); if (!window.hit && !this.coarse && txt && q && p.talk && q.talk && !p.inside && !q.inside && ['heart', 'anger', 'broken'].includes(icon) && Math.hypot(p.x - q.x, p.y - q.y) < 2) window.hit = [p.id, q.id]; }; while (s.tod > 17 || s.tod < 10) s.step(2); for (let n = 0; n < 9000 && !window.hit; n++) { s.fx.length = 0; s.step(2); if (s.tod > 18) while (s.tod > 18 || s.tod < 10) { window.hit = 1; s.step(2); window.hit = null; } } const [a, b] = window.hit.map(i => s.get(i)), q = island.r.P((a.x + b.x) / 2, (a.y + b.y) / 2 - .6); Object.assign(island.r.cam, { x: q.x, y: q.y, z: 4.2 }); island.to = null; island.setSpeed(0); });
  await calm(page, 400); await page.screenshot({ path: dir + '3-social-interaction.jpg', type: 'jpeg', quality: 88 }); await close();
}
async function later() {
  const { page, ready, close } = await launch(8132, { viewport: view, deviceScaleFactor: 2 }); await lock(page); await page.evaluate(() => island.jump(432)); await ready(); await page.evaluate(() => { island.ui.open(null); island.setSpeed(1); }); await until(page, 10.3);
  const S = await page.evaluate(() => { const s = island.ui.mainS(); return [s.x, s.y]; }); await look(page, S[0], S[1] - 1, 1.5); await calm(page, 2800); await page.screenshot({ path: dir + '4-developed-settlement.jpg', type: 'jpeg', quality: 88 });
  await page.evaluate(() => { const s = island.sim, L = s.get(island.ui.mainS().leader); const p = L && !L.inside ? L : s.living.find(p => !p.inside && p.spouse && p.kids.length && p.rel); island.r.cam.z = 2.6; island.select({ k: 'p', id: p.id }, true); }); await calm(page, 2600); await page.screenshot({ path: dir + '5-person-panel.jpg', type: 'jpeg', quality: 88 });
  await page.evaluate(() => { island.select(null); island.ui.open('web'); }); await calm(page, 2200); await page.screenshot({ path: dir + '6-relationship-web.jpg', type: 'jpeg', quality: 88 });
  await page.evaluate(() => island.ui.open(null)); await until(page, 20.7); await look(page, S[0], S[1], 1.9); await calm(page, 2600); await page.screenshot({ path: dir + '7-night.jpg', type: 'jpeg', quality: 88 }); await close();
}
async function mobile() {
  const { page, close } = await launch(8133, { ...playwright.devices['iPhone 13'], defaultBrowserType: undefined }); await lock(page); await calm(page, 4500); await page.evaluate(() => { const p = island.sim.living.find(p => p.sx != null && !p.inside && p.act !== 'carried' && p.spouse); island.select({ k: 'p', id: p.id }, true); }); await calm(page, 2500); await page.screenshot({ path: dir + '8-mobile.jpg', type: 'jpeg', quality: 88 }); await close();
}
async function ages() { // the same island in Year 1, 25, 75 and 150, then what the history pages make of it
  const { page, ready, close } = await launch(8134, { viewport: view, deviceScaleFactor: 2 }); await lock(page); const shot = n => page.screenshot({ path: dir + n + '.jpg', type: 'jpeg', quality: 86 }), whole = () => page.evaluate(() => { island.ui.open(null); Object.assign(island.r.cam, { x: 1280, y: 960, z: island.r.minZ * 1.1 }); island.to = null; island.setSpeed(0); });
  let at = 0; for (const y of [1, 25, 75, 150]) { await page.evaluate(d => island.jump(d), (y - 1 - at) * 36 + (at ? 0 : 3)); at = y - 1; await ready(); if (y === 150) { await calm(page, 600); await shot('13-what-changed'); } await until(page, 11); await whole(); await calm(page, 1500); await shot(`9-year-${String(y).padStart(3, '0')}`); }
  const S = await page.evaluate(() => { const s = island.ui.mainS(); return [s.x, s.y]; }); await look(page, S[0], S[1], 1.4); await calm(page, 1200); await shot('10-town-year-150'); await until(page, 21); await calm(page, 1200); await shot('11-town-at-night'); await page.evaluate(() => { island.ui.chron = 'turns'; island.ui.open('history'); }); await calm(page, 900); await shot('12-turning-points'); await page.evaluate(() => island.ui.setMode('god')); await calm(page, 900); await shot('14-god-powers'); await close();
}
const jobs = { early, later, mobile, ages }; await Promise.all(Object.entries(jobs).filter(([k]) => which === 'all' || which === k).map(([, f]) => f())); console.log('Saved to screenshots/');
