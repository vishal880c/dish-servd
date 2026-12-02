"use server";

import { unstable_cache } from "next/cache";
import { isGeminiConfigured, generateGeminiJson } from "@/lib/gemini";

const MEALDB_BASE = "https://www.themealdb.com/api/json/v1/1";

function formatAreaName(rawArea) {
  return decodeURIComponent(rawArea || "")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function createCountryFallbackMeals(areaName) {
  const clean = areaName || "Traditional";
  return [
    {
      idMeal: `ai-${clean}-1`,
      title: `Traditional ${clean} Spiced Rice Platter`,
      description: `Fragrant seasoned rice cooked in authentic ${clean} style with aromatic spices and herbs.`,
      category: "dinner",
      cuisine: clean.toLowerCase(),
    },
    {
      idMeal: `ai-${clean}-2`,
      title: `Classic ${clean} Slow-Simmered Stew`,
      description: `Hearty homemade ${clean} stew simmered with tender vegetables, garlic, and regional spices.`,
      category: "dinner",
      cuisine: clean.toLowerCase(),
    },
    {
      idMeal: `ai-${clean}-3`,
      title: `Authentic ${clean} Grilled Skewers`,
      description: `Marinated and flame-grilled skewers seasoned in traditional ${clean} spices.`,
      category: "lunch",
      cuisine: clean.toLowerCase(),
    },
    {
      idMeal: `ai-${clean}-4`,
      title: `Crispy ${clean} Stuffed Flatbread`,
      description: `Golden pan-baked flatbread filled with savory herbs and traditional ${clean} flavors.`,
      category: "snack",
      cuisine: clean.toLowerCase(),
    },
    {
      idMeal: `ai-${clean}-5`,
      title: `${clean} Homestyle Lentil & Herb Soup`,
      description: `Warming soup made with lentils, fresh herbs, and classic ${clean} tempering.`,
      category: "lunch",
      cuisine: clean.toLowerCase(),
    },
    {
      idMeal: `ai-${clean}-6`,
      title: `Sweet ${clean} Spiced Dessert`,
      description: `A beloved traditional ${clean} sweet treat infused with cardamom, nuts, and honey.`,
      category: "dessert",
      cuisine: clean.toLowerCase(),
    },
  ];
}

const getCachedAiCountryMeals = unstable_cache(
  async (areaName) => {
    if (!isGeminiConfigured()) {
      return createCountryFallbackMeals(areaName);
    }

    try {
      const prompt = `
You are a world-renowned culinary historian and chef.
List 8 famous, authentic, traditional dishes specifically from "${areaName}" cuisine.

Return ONLY a valid JSON array with this exact structure (no markdown, no explanations):
[
  {
    "title": "Authentic dish name (e.g. Kabuli Pulao, Mantu, Bolani)",
    "description": "Brief 1-sentence description of this traditional ${areaName} dish",
    "category": "breakfast|lunch|dinner|snack|dessert"
  }
]

Rules:
- Every dish MUST be a genuine traditional dish from ${areaName} food culture.
- Keep titles concise, recognizable, and suitable for looking up a full recipe.
- Include a mix of main courses, street foods/snacks, and desserts if applicable.
`;
      const dishes = await generateGeminiJson(prompt);
      if (Array.isArray(dishes) && dishes.length > 0) {
        return dishes
          .filter((d) => d?.title)
          .slice(0, 8)
          .map((d, idx) => ({
            idMeal: `ai-${areaName.toLowerCase().replace(/\s+/g, "-")}-${idx + 1}`,
            title: String(d.title).trim(),
            description: String(d.description || `Authentic ${areaName} specialty dish.`).trim(),
            category: String(d.category || "dinner").toLowerCase(),
            cuisine: areaName.toLowerCase(),
          }));
      }
    } catch (aiErr) {
      console.warn(`AI country dishes fallback for ${areaName}:`, aiErr.message);
    }

    return createCountryFallbackMeals(areaName);
  },
  ["ai-country-meals-v1"],
  { revalidate: 604800 }
);

/**
 * Fetches JSON from TheMealDB with ISR caching and a 5s timeout so slow networks never stall SSR.
 */
async function fetchMealDB(path, revalidateSeconds) {
  const response = await fetch(`${MEALDB_BASE}${path}`, {
    next: { revalidate: revalidateSeconds },
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(`MealDB request failed (${response.status})`);
  }

  return response.json();
}

// Get random recipe of the day
export async function getRecipeOfTheDay() {
  try {
    const data = await fetchMealDB("/random.php", 86400);
    return {
      success: true,
      recipe: data.meals?.[0] || null,
    };
  } catch (error) {
    console.warn("Recipe of the day fetch fallback:", error.message);
    return {
      success: true,
      recipe: null,
    };
  }
}

// Get all categories
export async function getCategories() {
  try {
    const data = await fetchMealDB("/list.php?c=list", 604800);
    const rawCategories = data.meals || [];
    const uniqueCategories = Array.from(
      new Map(rawCategories.map((c) => [c.strCategory, c])).values()
    );

    return {
      success: true,
      categories: uniqueCategories,
    };
  } catch (error) {
    console.warn("Categories fetch fallback:", error.message);
    return {
      success: true,
      categories: [],
    };
  }
}

// Get all areas/cuisines
export async function getAreas() {
  try {
    const data = await fetchMealDB("/list.php?a=list", 604800);
    const rawAreas = data.meals || [];
    const uniqueAreas = Array.from(
      new Map(rawAreas.map((a) => [a.strArea, a])).values()
    );

    return {
      success: true,
      areas: uniqueAreas,
    };
  } catch (error) {
    console.warn("Areas fetch fallback:", error.message);
    return {
      success: true,
      areas: [],
    };
  }
}

// Get meals by category
export async function getMealsByCategory(category) {
  try {
    const cleanCategory = decodeURIComponent(category || "").trim();
    const data = await fetchMealDB(`/filter.php?c=${encodeURIComponent(cleanCategory)}`, 86400);
    return {
      success: true,
      meals: data.meals || [],
      category: cleanCategory,
    };
  } catch (error) {
    console.error("Error fetching meals by category:", error);
    return {
      success: true,
      meals: [],
      category,
    };
  }
}

// Get meals by area (resolves strArea -> strCountry for TheMealDB, with AI traditional dishes fallback)
export async function getMealsByArea(area) {
  const formattedArea = formatAreaName(area);
  const normalizeAreaKey = (str) =>
    String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

  const targetKey = normalizeAreaKey(formattedArea);

  let matchedArea = null;
  try {
    const { areas } = await getAreas();
    matchedArea =
      areas.find(
        (a) =>
          normalizeAreaKey(a.strArea) === targetKey ||
          normalizeAreaKey(a.strCountry) === targetKey
      ) || null;
  } catch {
    // ignore area list lookup errors
  }

  const candidates = Array.from(
    new Set(
      [matchedArea?.strCountry, matchedArea?.strArea, formattedArea].filter(Boolean)
    )
  );

  for (const candidate of candidates) {
    try {
      const data = await fetchMealDB(
        `/filter.php?a=${encodeURIComponent(candidate)}`,
        86400
      );
      if (Array.isArray(data.meals) && data.meals.length > 0) {
        return {
          success: true,
          meals: data.meals,
          area: matchedArea?.strArea || formattedArea,
          country: matchedArea?.strCountry || candidate,
          source: "mealdb",
        };
      }
    } catch (error) {
      console.warn(`MealDB area lookup failed for ${candidate}:`, error.message);
    }
  }

  // Country not yet populated in MealDB → serve authentic traditional dishes for that country
  const countryLabel = matchedArea?.strCountry || formattedArea;
  const countryMeals = await getCachedAiCountryMeals(countryLabel);
  return {
    success: true,
    meals: countryMeals,
    area: matchedArea?.strArea || formattedArea,
    country: countryLabel,
    source: "ai",
  };
}
