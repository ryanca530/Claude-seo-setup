// Opens the real page in Chromium. Skips cleanly where Playwright is not installed.
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const load = () => { for (const base of [import.meta.url, 'file:///usr/lib/node_modules/x.js', 'file:///x.js']) try { return createRequire(base)('playwright'); } catch { /* try the next place */ } return null; };
export const playwright = load();
export async function launch(port, options = {}, query = '?fresh&mode=observer') {
  const server = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url)), String(port)], { stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', () => no(new Error('The server did not start'))); });
  const browser = await playwright.chromium.launch(), context = await browser.newContext(options), page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.stack || e.message)); page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_/.test(m.text() + m.location().url)) errors.push(m.text()); });
  const ready = () => page.waitForFunction(() => window.island?.sim && !window.island.busy, null, { timeout: 60000 }); await page.goto(`http://localhost:${port}/${query}`); await ready();
  return { page, errors, ready, url: `http://localhost:${port}/`, close: async () => { await browser.close(); server.kill(); } };
}
