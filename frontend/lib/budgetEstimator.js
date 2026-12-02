/**
 * Budget Estimator (INR ₹) — client-side, no API key needed.
 *
 * Logic:
 * 1. Assign each ingredient a realistic Indian retail cost tier based on its category.
 * 2. Apply a quantity multiplier (infer from amount string).
 * 3. Sum up -> per-serving range -> total range for the given servings.
 */

const USD_TO_INR = 85;

/** Category -> [low, high] base cost in Indian Rupees (INR) */
const CATEGORY_COST_INR = {
  Protein: [80, 220],   // chicken, paneer, fish, eggs, tofu
  Dairy: [25, 80],      // butter, milk, cheese, ghee, curd
  Grain: [15, 45],      // atta, rice, pasta, bread
  Vegetable: [15, 50],  // onion, garlic, tomato, carrots
  Spice: [5, 20],       // salt, pepper, cumin, haldi
  Other: [25, 85],      // broth, oil, sauce, beans
};

/**
 * Formats a rupee number cleanly in Indian numbering format (e.g., 1250 -> "1,250").
 */
export function formatRupees(amount) {
  const num = Math.max(1, Math.round(Number(amount) || 0));
  return `₹${num.toLocaleString("en-IN")}`;
}

/**
 * Normalizes a recipe.estimatedCost string (handles both "₹95" and legacy "$3.50").
 */
export function formatEstimatedCostInr(costStr) {
  if (!costStr) return null;
  const raw = String(costStr).trim();
  const numeric = parseFloat(raw.replace(/[^0-9.]/g, ""));
  if (isNaN(numeric) || numeric <= 0) return raw;

  const isInr = raw.includes("₹") || /inr|rs/i.test(raw);
  const inrValue = isInr ? numeric : numeric * USD_TO_INR;
  return formatRupees(inrValue);
}

/** Parse a quantity string -> rough multiplier (1 = standard retail unit) */
function parseQuantityMultiplier(amountStr = "") {
  const s = amountStr.toLowerCase().trim();

  const kg = s.match(/(\d+(?:\.\d+)?)\s*kg/);
  if (kg) return parseFloat(kg[1]) * 2.5;

  const lbs = s.match(/(\d+(?:\.\d+)?)\s*(?:lb|lbs|pound)/);
  if (lbs) return parseFloat(lbs[1]) * 1.5;

  const g = s.match(/(\d+(?:\.\d+)?)\s*g\b/);
  if (g) return Math.max(0.3, Math.min(2, parseFloat(g[1]) / 200));

  const ml = s.match(/(\d+(?:\.\d+)?)\s*ml/);
  if (ml) return Math.max(0.2, Math.min(2, parseFloat(ml[1]) / 250));

  const cup = s.match(/(\d+(?:\.\d+)?)\s*cup/);
  if (cup) return parseFloat(cup[1]) * 0.8;

  const tbs = s.match(/(\d+(?:\.\d+)?)\s*tbsp/);
  if (tbs) return parseFloat(tbs[1]) * 0.15;

  const tsp = s.match(/(\d+(?:\.\d+)?)\s*tsp/);
  if (tsp) return parseFloat(tsp[1]) * 0.08;

  const num = s.match(/^(\d+(?:\.\d+)?)/);
  if (num) return Math.min(parseFloat(num[1]), 6) * 0.35;

  return 0.5;
}

/**
 * Estimate total grocery budget for a recipe in Indian Rupees (₹).
 */
export function estimateBudget(recipe) {
  if (!recipe?.ingredients || recipe.ingredients.length === 0) {
    return null;
  }

  const servings = Math.max(1, parseInt(recipe.servings) || 4);
  let totalLow = 0;
  let totalHigh = 0;

  const rawBreakdown = recipe.ingredients.map((ing) => {
    const category = ing.category || "Other";
    const [catLow, catHigh] = CATEGORY_COST_INR[category] ?? CATEGORY_COST_INR.Other;
    const multiplier = parseQuantityMultiplier(ing.amount);
    const low = catLow * multiplier;
    const high = catHigh * multiplier;
    totalLow += low;
    totalHigh += high;
    return {
      item: ing.item,
      amount: ing.amount,
      category,
      low,
      high,
    };
  });

  // Anchor to AI estimatedCost if present (converting legacy USD to INR if needed)
  let scaleFactor = 1;
  if (recipe.estimatedCost) {
    const raw = String(recipe.estimatedCost);
    const numeric = parseFloat(raw.replace(/[^0-9.]/g, ""));
    if (!isNaN(numeric) && numeric > 0) {
      const isInr = raw.includes("₹") || /inr|rs/i.test(raw);
      const aiPerServingInr = isInr ? numeric : numeric * USD_TO_INR;
      const ourPerServingMid = (totalLow + totalHigh) / 2 / servings;
      if (ourPerServingMid > 0) {
        scaleFactor = aiPerServingInr / ourPerServingMid;
        totalLow *= scaleFactor * 0.85;
        totalHigh *= scaleFactor * 1.15;
      }
    }
  }

  const breakdown = rawBreakdown.map((item) => ({
    ...item,
    low: Math.max(5, Math.round(item.low * scaleFactor)),
    high: Math.max(10, Math.round(item.high * scaleFactor)),
  }));

  const finalLow = Math.max(20, Math.round(totalLow));
  const finalHigh = Math.max(finalLow + 20, Math.round(totalHigh));

  return {
    low: finalLow,
    high: finalHigh,
    perServingLow: Math.max(10, Math.round(finalLow / servings)),
    perServingHigh: Math.max(15, Math.round(finalHigh / servings)),
    servings,
    ingredientCount: recipe.ingredients.length,
    breakdown,
  };
}

/** Returns a human-readable budget tier label calibrated for INR */
export function budgetTier(budget) {
  if (!budget) return null;
  const mid = (budget.low + budget.high) / 2;
  if (mid < 350) return { label: "Budget-Friendly", color: "green", emoji: "🟢" };
  if (mid < 850) return { label: "Mid-Range", color: "amber", emoji: "🟡" };
  return { label: "Premium", color: "red", emoji: "🔴" };
}
