# strapi-plugin-nutrition-label

A small Strapi 5 plugin for food and supplement catalogs. You store the measured amount of a nutrient (say, 13 mg of sodium per serving), and the plugin returns the number a US label is allowed to print (15 mg), using the rounding steps in 21 CFR 101.9(c). Supplement Facts panels use the same steps for these nutrients (21 CFR 101.36(b)(2)(ii)).

It also works out the "servings per container" line from a net amount and a serving size, with the 0.5-serving steps between 2 and 5 servings and the word "about" when the split is not exact (21 CFR 101.9(b)(8)(i)).

No admin screens, no database tables, no dependencies. One service and four read-only endpoints.

## Install

```bash
npm install strapi-plugin-nutrition-label
```

Strapi 5 picks the plugin up from `package.json`. To be explicit, add it to `config/plugins.js`:

```js
module.exports = {
  'nutrition-label': { enabled: true },
};
```

Then open **Settings → Users & Permissions → Roles** and allow the `nutrition-label` actions for the roles that should call them (Public for a storefront, Authenticated for an internal tool).

## Endpoints

All routes live under `/api/nutrition-label`.

| Method | Path | What it returns |
| --- | --- | --- |
| GET | `/nutrients` | The nutrient keys the plugin knows, with label and unit |
| GET | `/round?value=13&nutrient=sodium` | `{ "declared": "15", "text": "15 mg" }` |
| POST | `/panel` | Every known nutrient in the body, rounded |
| GET | `/servings?net=100&serving=30` | `{ "shown": 3.5, "text": "about 3.5 servings per container" }` |

Example panel request:

```bash
curl -X POST http://localhost:1337/api/nutrition-label/panel \
  -H 'Content-Type: application/json' \
  -d '{"data": {"calories": 47, "protein": 4.6, "sodium": 13, "cholesterol": 3}}'
```

```json
{
  "data": {
    "calories": { "nutrient": "calories", "value": 47, "declared": "45", "text": "45" },
    "protein": { "nutrient": "protein", "value": 4.6, "declared": "5", "text": "5 g" },
    "sodium": { "nutrient": "sodium", "value": 13, "declared": "15", "text": "15 mg" },
    "cholesterol": { "nutrient": "cholesterol", "value": 3, "declared": "less than 5", "text": "less than 5 mg" }
  }
}
```

Unknown keys are ignored, so you can send a whole product entry.

## Use it from your own code

```js
const label = strapi.plugin('nutrition-label').service('label');

label.round(2.75, 'fat');      // { declared: '3', text: '3 g', ... }
label.round(0.7, 'protein');   // { declared: 'less than 1', text: 'less than 1 g', ... }
label.servings(454, 30);       // { shown: 15, text: 'about 15 servings per container', ... }
```

A common pattern is a lifecycle hook or a custom controller that adds the rounded values next to the stored ones before a product is sent to the front end, so the website and the printed label never disagree.

## Rounding rules used

| Nutrient keys | Rule |
| --- | --- |
| `calories` | under 5 → 0; up to 50 → nearest 5; above 50 → nearest 10 |
| `fat`, `saturatedFat`, `transFat` | under 0.5 g → 0; under 5 g → nearest 0.5 g; 5 g and up → nearest 1 g |
| `cholesterol` | under 2 mg → 0; 2–5 mg → "less than 5 mg"; above 5 → nearest 5 mg |
| `sodium` | under 5 mg → 0; 5–140 mg → nearest 5 mg; above 140 → nearest 10 mg |
| `carbohydrate`, `fiber`, `sugars`, `protein` | under 0.5 g → 0; under 1 g → "less than 1 g"; then nearest 1 g |

Halves round up. Vitamins and minerals use percent Daily Value rules that depend on the nutrient and are not covered here. This is a helper for developers, not legal advice; check the final panel against the regulation or with a labeling specialist.

## Why we wrote it

We are [BIOMIXA](https://biomixa.com/), a small brand that sells one product, a plain bovine colostrum powder. Rounding mistakes are one of the most common things we see when people compare labels side by side (we wrote about [reading a colostrum label](https://biomixa.com/blogs/news/reading-a-colostrum-label) for shoppers). This plugin is the same rounding code we use for our own pages, packaged for Strapi.

## Tests

```bash
npm test
```

## License

MIT
