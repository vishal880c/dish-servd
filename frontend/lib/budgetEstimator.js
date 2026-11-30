/**
 * Budget Estimator — client-side, no API key needed.
 *
 * Logic:
 * 1. Assign each ingredient a cost tier based on its category.
 * 2. Apply a quantity multiplier (infer from amount string).
 * 3. Sum up → per-serving range → total range for the given servings.
 */

/** Category → [low, high] cost in USD */
const CATEGORY_COST = {
  Protein:   [1.5,  4.0],  // meat, fish, eggs, tofu
  Dairy:     [0.4,  1.2],  // butter, milk, cheese
  Grain:     [0.2,  0.6],  // flour, rice, pasta, bread
  Vegetable: [0.3,  0.9],  // onion, garlic, tomato
  Spice:     [0.05, 0.2],  // salt, pepper, cumin
  Other:     [0.5,  1.5],  // broth, oil, sauce, misc
};

/** Parse a quantity string → rough multiplier (1 = single unit/tbsp) */
function parseQuantityMultiplier(amountStr = "") {
  const s = amountStr.toLowerCase().trim();

  // Large quantities → bigger multiplier
  const kg  = s.match(/(\d+(?:\.\d+)?)\s*kg/);
  if (kg)  return parseFloat(kg[1]) * 2.5;

  const lbs = s.match(/(\d+(?:\.\d+)?)\s*(?:lb|lbs|pound)/);
  if (lbs) return parseFloat(lbs[1]) * 1.5;

  const g   = s.match(/(\d+(?:\.\d+)?)\s*g\b/);
  if (g)   return Math.max(0.3, Math.min(2, parseFloat(g[1]) / 200));

  const ml  = s.match(/(\d+(?:\.\d+)?)\s*ml/);
  if (ml)  return Math.max(0.2, Math.min(2, parseFloat(ml[1]) / 250));

  const cup = s.match(/(\d+(?:\.\d+)?)\s*cup/);
  if (cup) return parseFloat(cup[1]) * 0.8;

  const tbs = s.match(/(\d+(?:\.\d+)?)\s*tbsp/);
  if (tbs) return parseFloat(tbs[1]) * 0.1;

  const tsp = s.match(/(\d+(?:\.\d+)?)\s*tsp/);
  if (tsp) return parseFloat(tsp[1]) * 0.05;

  // Plain number at start (e.g. "3 eggs", "2 cloves")
  const num = s.match(/^(\d+(?:\.\d+)?)/);
  if (num) return Math.min(parseFloat(num[1]), 6) * 0.3;

  return 0.5; // default single-unit fallback
}

/**
 * Estimate total grocery budget for a recipe.
 * Returns { low, high, perServingLow, perServingHigh, breakdown }.
 */
export function estimateBudget(recipe) {
  if (!recipe?.ingredients || recipe.ingredients.length === 0) {
    return null;
  }

  const servings = Math.max(1, parseInt(recipe.servings) || 4);
  let totalLow  = 0;
  let totalHigh = 0;

  const breakdown = recipe.ingredients.map((ing) => {
    const category = ing.category || "Other";
    const [catLow, catHigh] = CATEGORY_COST[category] ?? CATEGORY_COST.Other;
    const multiplier = parseQuantityMultiplier(ing.amount);
    const low  = catLow  * multiplier;
    const high = catHigh * multiplier;
    totalLow  += low;
    totalHigh += high;
    return {
      item: ing.item,
      amount: ing.amount,
      category,
      low:  +low.toFixed(2),
      high: +high.toFixed(2),
    };
  });

  // If AI already provided estimatedCost per serving, use it to anchor our range
  if (recipe.estimatedCost) {
    const aiPerServing = parseFloat(
      recipe.estimatedCost.replace(/[^0-9.]/g, "")
    );
    if (!isNaN(aiPerServing) && aiPerServing > 0) {
      // Blend AI figure with our bottom-up estimate
      const ourPerServingMid = (totalLow + totalHigh) / 2 / servings;
      const scale = aiPerServing / (ourPerServingMid || 1);
      totalLow  *= scale * 0.85;
      totalHigh *= scale * 1.15;
    }
  }

  const perServingLow  = totalLow  / servings;
  const perServingHigh = totalHigh / servings;

  return {
    low:  +totalLow.toFixed(2),
    high: +totalHigh.toFixed(2),
    perServingLow:  +perServingLow.toFixed(2),
    perServingHigh: +perServingHigh.toFixed(2),
    servings,
    ingredientCount: recipe.ingredients.length,
    breakdown,
  };
}

/** Returns a human-readable budget tier label */
export function budgetTier(budget) {
  if (!budget) return null;
  const mid = (budget.low + budget.high) / 2;
  if (mid < 8)  return { label: "Budget-Friendly",  color: "green",  emoji: "🟢" };
  if (mid < 18) return { label: "Mid-Range",          color: "amber",  emoji: "🟡" };
  return          { label: "Premium",               color: "red",    emoji: "🔴" };
}
