'use strict';
// Rounding increments for declared amounts, 21 CFR 101.9(c). Supplement Facts panels use the same
// increments for these nutrients (21 CFR 101.36(b)(2)(ii)).
const NUTRIENTS = {
  calories: { label: 'Calories', unit: '', group: 'calories' },
  fat: { label: 'Total fat', unit: 'g', group: 'fat' },
  saturatedFat: { label: 'Saturated fat', unit: 'g', group: 'fat' },
  transFat: { label: 'Trans fat', unit: 'g', group: 'fat' },
  cholesterol: { label: 'Cholesterol', unit: 'mg', group: 'cholesterol' },
  sodium: { label: 'Sodium', unit: 'mg', group: 'sodium' },
  carbohydrate: { label: 'Total carbohydrate', unit: 'g', group: 'gram' },
  fiber: { label: 'Dietary fiber', unit: 'g', group: 'gram' },
  sugars: { label: 'Total sugars', unit: 'g', group: 'gram' },
  protein: { label: 'Protein', unit: 'g', group: 'gram' },
};

// Round half up, with a small allowance for binary floating point (2.75 / 0.5 and similar).
const near = (x, step) => Math.round((Math.floor(x / step + 0.5 + 1e-9) * step) * 1000) / 1000;

/** Declared amount as text without a unit, or null when the input is not a usable number. */
function declared(value, nutrient) {
  if (value === null || value === undefined || value === '') return null;
  const x = Number(value);
  const n = NUTRIENTS[nutrient];
  if (!n || !Number.isFinite(x) || x < 0) return null;
  switch (n.group) {
    case 'calories': return String(x < 5 ? 0 : near(x, x <= 50 ? 5 : 10));
    case 'fat': return String(x < 0.5 ? 0 : near(x, x < 5 ? 0.5 : 1));
    case 'cholesterol':
      if (x < 2) return '0';
      return x <= 5 ? 'less than 5' : String(near(x, 5));
    case 'sodium': return String(x < 5 ? 0 : near(x, x <= 140 ? 5 : 10));
    default:
      if (x < 0.5) return '0';
      return x < 1 ? 'less than 1' : String(near(x, 1));
  }
}

function labelText(value, nutrient) {
  const d = declared(value, nutrient);
  if (d === null) return null;
  const u = NUTRIENTS[nutrient].unit;
  return u ? `${d} ${u}` : d;
}

/**
 * Servings per container, 21 CFR 101.9(b)(8)(i): rounded to the nearest whole number, except that
 * 2 to 5 servings round to the nearest 0.5; "about" is added when the split is not exact.
 */
function servings(netAmount, servingSize) {
  const net = Number(netAmount); const size = Number(servingSize);
  if (!Number.isFinite(net) || !Number.isFinite(size) || net <= 0 || size <= 0) return null;
  const raw = net / size;
  const shown = Math.max(1, raw >= 2 && raw <= 5 ? near(raw, 0.5) : near(raw, 1));
  const exact = Math.abs(raw - shown) < 1e-9;
  return { raw: Math.round(raw * 1000) / 1000, shown, text: `${exact ? '' : 'about '}${shown} serving${shown === 1 ? '' : 's'} per container` };
}

module.exports = { NUTRIENTS, declared, labelText, servings };
