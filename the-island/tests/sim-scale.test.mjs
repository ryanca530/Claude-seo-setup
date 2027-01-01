import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, problems } from './help.mjs';
test('one hundred and eighty people run far faster than the fastest clock', () => {
  const s = new Sim(51, 180); assert.equal(s.living.length, 180); s.runDays(30); assert.ok(s.living.length >= 150, `${s.living.length} alive`); const rest = s.runDays; for (let k = 0; k < 60; k++) s.step(2); const t = performance.now(); let worst = 0; for (let k = 0; k < 720; k++) { const a = performance.now(); s.step(2); s.fx.length = 0; worst = Math.max(worst, performance.now() - a); } const ms = (performance.now() - t) / 720; console.log(`${s.living.length} people: ${ms.toFixed(2)} ms a step, worst ${worst.toFixed(0)} ms`); assert.ok(ms < 3, `${ms} ms`); assert.deepEqual(problems(s), []); void rest;
});
