'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { declared, labelText, servings } = require('../server/rounding');
const plugin = require('../strapi-server');

const cases = {
  calories: [[4.9, '0'], [5, '5'], [47, '45'], [48, '50'], [52, '50'], [55, '60'], [114, '110']],
  fat: [[0.49, '0'], [0.5, '0.5'], [2.7, '2.5'], [2.75, '3'], [4.9, '5'], [5.4, '5'], [5.5, '6']],
  cholesterol: [[1.9, '0'], [2, 'less than 5'], [5, 'less than 5'], [7, '5'], [8, '10']],
  sodium: [[4, '0'], [12, '10'], [13, '15'], [140, '140'], [144, '140'], [146, '150']],
  protein: [[0.4, '0'], [0.7, 'less than 1'], [1.4, '1'], [1.5, '2'], [4.6, '5']],
};
for (const [n, list] of Object.entries(cases)) {
  test(`rounding: ${n}`, () => { for (const [x, want] of list) assert.equal(declared(x, n), want, `${n} ${x}`); });
}
test('bad input', () => {
  for (const v of [null, '', 'abc', -1, undefined]) assert.equal(declared(v, 'protein'), null);
  assert.equal(declared(1, 'nope'), null);
  assert.equal(labelText('12', 'sodium'), '10 mg');
});
test('servings per container', () => {
  assert.deepEqual(servings(120, 2), { raw: 60, shown: 60, text: '60 servings per container' });
  assert.equal(servings(100, 30).text, 'about 3.5 servings per container');
  assert.equal(servings(454, 30).text, 'about 15 servings per container');
  assert.equal(servings(25, 20).text, 'about 1 serving per container');
  assert.equal(servings(0, 2), null);
});

// Minimal stand-ins for the Strapi objects the controller touches.
function fakeStrapi() {
  const svc = plugin.services.label({});
  return { plugin: () => ({ service: () => svc }) };
}
function fakeCtx(query = {}, body) {
  return { query, request: { body }, body: undefined, badRequest(msg) { this.status = 400; this.body = { error: msg }; } };
}
test('controller: round + panel + servings', async () => {
  const c = plugin.controllers.label({ strapi: fakeStrapi() });
  let ctx = fakeCtx({ value: '13', nutrient: 'sodium' }); await c.round(ctx);
  assert.equal(ctx.body.data.text, '15 mg');
  ctx = fakeCtx({ value: 'x', nutrient: 'sodium' }); await c.round(ctx);
  assert.equal(ctx.status, 400);
  ctx = fakeCtx({}, { data: { calories: 47, protein: 4.6, unknown: 1 } }); await c.panel(ctx);
  assert.deepEqual(Object.keys(ctx.body.data), ['calories', 'protein']);
  assert.equal(ctx.body.data.calories.declared, '45');
  ctx = fakeCtx({ net: '120', serving: '2' }); await c.servings(ctx);
  assert.equal(ctx.body.data.shown, 60);
  ctx = fakeCtx(); await c.nutrients(ctx);
  assert.ok(ctx.body.data.length >= 10);
});
test('routes point at existing handlers', () => {
  const ctrl = plugin.controllers.label({ strapi: fakeStrapi() });
  for (const r of plugin.routes['content-api'].routes) assert.equal(typeof ctrl[r.handler.split('.')[1]], 'function', r.path);
});
