'use strict';
const { NUTRIENTS, declared, labelText, servings } = require('./rounding');

const service = () => ({
  nutrients() {
    return Object.entries(NUTRIENTS).map(([key, n]) => ({ key, label: n.label, unit: n.unit }));
  },
  round(value, nutrient) {
    const d = declared(value, nutrient);
    return d === null ? null : { nutrient, value: Number(value), declared: d, text: labelText(value, nutrient) };
  },
  /** Rounds every known nutrient in an object such as { calories: 47, protein: 4.6, sodium: 13 }. */
  panel(amounts = {}) {
    const out = {};
    for (const [key, value] of Object.entries(amounts)) {
      if (NUTRIENTS[key]) out[key] = this.round(value, key);
    }
    return out;
  },
  servings,
});

const controller = ({ strapi }) => ({
  async nutrients(ctx) {
    ctx.body = { data: strapi.plugin('nutrition-label').service('label').nutrients() };
  },
  async round(ctx) {
    const { value, nutrient } = ctx.query;
    const result = strapi.plugin('nutrition-label').service('label').round(value, nutrient);
    if (!result) return ctx.badRequest('Pass a non-negative number as value and one of the nutrient keys from /nutrients.');
    ctx.body = { data: result };
  },
  async panel(ctx) {
    const body = ctx.request.body && ctx.request.body.data ? ctx.request.body.data : ctx.request.body;
    if (!body || typeof body !== 'object') return ctx.badRequest('Send a JSON object of nutrient amounts.');
    ctx.body = { data: strapi.plugin('nutrition-label').service('label').panel(body) };
  },
  async servings(ctx) {
    const result = strapi.plugin('nutrition-label').service('label').servings(ctx.query.net, ctx.query.serving);
    if (!result) return ctx.badRequest('Pass net and serving as positive numbers in the same unit.');
    ctx.body = { data: result };
  },
});

const routes = {
  'content-api': {
    type: 'content-api',
    routes: [
      { method: 'GET', path: '/nutrients', handler: 'label.nutrients', config: { policies: [] } },
      { method: 'GET', path: '/round', handler: 'label.round', config: { policies: [] } },
      { method: 'POST', path: '/panel', handler: 'label.panel', config: { policies: [] } },
      { method: 'GET', path: '/servings', handler: 'label.servings', config: { policies: [] } },
    ],
  },
};

module.exports = {
  register() {},
  bootstrap() {},
  services: { label: service },
  controllers: { label: controller },
  routes,
};
