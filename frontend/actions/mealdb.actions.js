"use server";

const MEALDB_BASE = "https://www.themealdb.com/api/json/v1/1";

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
    const data = await fetchMealDB(`/filter.php?c=${encodeURIComponent(category)}`, 86400);
    return {
      success: true,
      meals: data.meals || [],
      category,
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

// Get meals by area
export async function getMealsByArea(area) {
  try {
    const data = await fetchMealDB(`/filter.php?a=${encodeURIComponent(area)}`, 86400);
    return {
      success: true,
      meals: data.meals || [],
      area,
    };
  } catch (error) {
    console.error("Error fetching meals by area:", error);
    return {
      success: true,
      meals: [],
      area,
    };
  }
}
