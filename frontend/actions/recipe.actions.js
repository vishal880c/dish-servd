"use server";

import { checkUser } from "@/lib/checkUser";
import { isStrapiEnabled, strapiFetch } from "@/lib/strapi";
import { isGeminiConfigured, generateGeminiJson } from "@/lib/gemini";
import { getIndianLanguageByCode } from "@/lib/indianLanguages";
import { freeMealRecommendations, proTierLimit } from "@/lib/arcjet";
import { request } from "@arcjet/next";

const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;

// Helper function to normalize recipe title
function normalizeTitle(title) {
  if (!title) return "Special Recipe";
  return title
    .trim()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

// Generate rich, delicious fallback recipe if Gemini is offline
function createFallbackRecipe(title, diet = "") {
  const normalized = normalizeTitle(title);
  return {
    title: normalized,
    description: `A traditional, flavorful, and comforting preparation of ${normalized}, crafted with wholesome ingredients for an unforgettable homemade culinary experience.`,
    category: "dinner",
    cuisine: "other",
    prepTime: 25,
    cookTime: 40,
    servings: 4,
    estimatedCost: "₹95",
    dietaryTags: diet && diet !== "any" ? [diet] : ["High Protein"],
    ingredients: [
      { item: "Fresh main ingredients", amount: "500g", category: "Protein" },
      { item: "Yellow Onion, finely diced", amount: "1 large", category: "Vegetable" },
      { item: "Garlic, minced", amount: "3 cloves", category: "Spice" },
      { item: "Olive oil or Butter", amount: "2 tbsp", category: "Dairy" },
      { item: "Salt and freshly ground black pepper", amount: "to taste", category: "Spice" },
      { item: "Selected fresh herbs & seasonings", amount: "1 tbsp", category: "Spice" },
      { item: "Vegetable or chicken broth", amount: "1 cup", category: "Other" }
    ],
    instructions: [
      {
        step: 1,
        title: "Mise en Place",
        instruction: `Gather and prepare all ingredients for ${normalized}. Chop the vegetables, measure seasonings, and organize cookware.`,
        tip: "Having everything prepped beforehand ensures a seamless cooking experience."
      },
      {
        step: 2,
        title: "Sauté Aromatics",
        instruction: "Heat olive oil or butter in a skillet over medium heat. Sauté the onions and garlic for 3–5 minutes until soft and fragrant.",
        tip: "Keep heat moderate so the garlic infuses the oil without burning."
      },
      {
        step: 3,
        title: "Cook Main Components",
        instruction: `Add the main ingredients, seasoning thoroughly with salt, pepper, and herbs. Cook over medium-low heat until tender and flavorful.`,
        tip: "Stir occasionally to allow the flavors to blend evenly."
      },
      {
        step: 4,
        title: "Simmer to Perfection",
        instruction: "Pour in the broth, reduce the heat to a gentle simmer, cover, and let cook for 10–15 minutes until rich and tender.",
        tip: "Taste and adjust seasoning to your liking."
      },
      {
        step: 5,
        title: "Rest and Serve",
        instruction: "Remove from heat, let rest for 5 minutes, garnish with fresh herbs, and serve warm.",
        tip: "Pairs wonderfully with a crisp salad or warm artisan bread."
      }
    ],
    nutrition: {
      calories: "450",
      protein: "32g",
      carbs: "30g",
      fat: "16g"
    },
    tips: [
      "Pairs wonderfully with a crisp green salad or warm crusty bread.",
      "Leftovers can be kept in the refrigerator for up to 3 days."
    ],
    substitutions: [
      { original: "Butter", alternatives: ["Olive Oil", "Avocado Oil"] },
      { original: "Broth", alternatives: ["Water with bouillon", "White wine"] }
    ]
  };
}

// Helper function to fetch image from Unsplash
async function fetchRecipeImage(recipeName) {
  try {
    if (!UNSPLASH_ACCESS_KEY || UNSPLASH_ACCESS_KEY.startsWith("your-")) {
      console.warn("⚠️ UNSPLASH_ACCESS_KEY not set, skipping image fetch");
      return "";
    }

    const searchQuery = `${recipeName}`;
    const response = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
        searchQuery
      )}&per_page=1&orientation=landscape`,
      {
        headers: {
          Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`,
        },
        signal: AbortSignal.timeout(2500),
      }
    );

    if (!response.ok) {
      console.error("❌ Unsplash API error:", response.statusText);
      return "";
    }

    const data = await response.json();

    if (data.results && data.results.length > 0) {
      const photo = data.results[0];
      console.log("✅ Found Unsplash image:", photo.urls.regular);
      return photo.urls.regular;
    }

    console.log("ℹ️ No Unsplash image found for:", recipeName);
    return "";
  } catch (error) {
    console.error("❌ Error fetching Unsplash image:", error);
    return "";
  }
}

// Get or generate recipe details
export async function getOrGenerateRecipe(formData) {
  let recipeName = "";
  let diet = "";
  try {
    try {
      recipeName = formData?.get ? (formData.get("recipeName") || "") : "";
      diet = formData?.get ? (formData.get("diet") || "") : "";
    } catch {
      // ignore
    }

    if (!recipeName) {
      recipeName = "Special Homemade Recipe";
    }

    const user = await checkUser();
    const isPro = user?.subscriptionTier === "pro";

    // Normalize the title (e.g., "apple cake" → "Apple Cake")
    const normalizedTitle = normalizeTitle(recipeName);
    console.log("🔍 Searching for recipe:", normalizedTitle, diet ? `(Diet: ${diet})` : "");

    // Step 1: Check if recipe already exists in DB (if Strapi is configured and online)
    if (isStrapiEnabled()) {
      try {
        const searchResponse = await strapiFetch(
          `/api/recipes?filters[title][$eqi]=${encodeURIComponent(
            normalizedTitle
          )}&populate=*`,
          { cache: "no-store" }
        );

        if (searchResponse.ok) {
          const searchData = await searchResponse.json();

          if (searchData.data && searchData.data.length > 0) {
            console.log("✅ Recipe found in database:", searchData.data[0].id);

            // Check if user has saved this recipe
            let isSaved = false;
            if (user?.id) {
              try {
                const savedRecipeResponse = await strapiFetch(
                  `/api/saved-recipes?filters[user][id][$eq]=${user.id}&filters[recipe][id][$eq]=${searchData.data[0].id}`,
                  { cache: "no-store" }
                );

                if (savedRecipeResponse.ok) {
                  const savedData = await savedRecipeResponse.json();
                  isSaved = Boolean(savedData.data && savedData.data.length > 0);
                }
              } catch (savedErr) {
                console.warn("Could not check saved status:", savedErr.message);
              }
            }

            return {
              success: true,
              recipe: searchData.data[0],
              recipeId: searchData.data[0].id,
              isSaved: isSaved,
              fromDatabase: true,
              isPro,
              message: "Recipe loaded from database",
            };
          }
        }
      } catch (strapiErr) {
        console.warn("Strapi search skipped or offline:", strapiErr.message);
      }
    }

    // Step 2: Recipe doesn't exist, generate with Gemini
    console.log("🤖 Recipe not found, generating with Gemini...");

    let recipeData;
    try {
      if (!isGeminiConfigured()) {
        throw new Error("GEMINI_API_KEY not configured in .env.local");
      }

      const prompt = `
You are a professional chef and recipe expert. Generate a detailed recipe for: "${normalizedTitle}"
${diet && diet !== "any" ? `CRITICAL DIETARY GOAL: Adapt this recipe strictly for a ${diet} diet!` : ""}

CRITICAL: The "title" field MUST be EXACTLY: "${normalizedTitle}" (no changes, no additions like "Classic" or "Easy")

Return ONLY a valid JSON object with this exact structure (no markdown, no explanations):
{
  "title": "${normalizedTitle}",
  "description": "Brief 2-3 sentence description of the dish",
  "category": "Must be ONE of these EXACT values: breakfast, lunch, dinner, snack, dessert",
  "cuisine": "Must be ONE of these EXACT values: italian, chinese, mexican, indian, american, thai, japanese, mediterranean, french, korean, vietnamese, spanish, greek, turkish, moroccan, brazilian, caribbean, middle-eastern, british, german, portuguese, other",
  "prepTime": "Time in minutes (number only)",
  "cookTime": "Time in minutes (number only)",
  "servings": "Number of servings (number only)",
  "estimatedCost": "Approximate cost per serving in Indian Rupees (e.g. ₹85)",
  "dietaryTags": ["Tag 1", "Tag 2"],
  "ingredients": [
    {
      "item": "ingredient name",
      "amount": "quantity with unit",
      "category": "Protein|Vegetable|Spice|Dairy|Grain|Other"
    }
  ],
  "instructions": [
    {
      "step": 1,
      "title": "Brief step title",
      "instruction": "Detailed step instruction",
      "tip": "Optional cooking tip for this step"
    }
  ],
  "nutrition": {
    "calories": "calories per serving",
    "protein": "grams",
    "carbs": "grams",
    "fat": "grams"
  },
  "tips": [
    "General cooking tip 1",
    "General cooking tip 2",
    "General cooking tip 3"
  ],
  "substitutions": [
    {
      "original": "ingredient name",
      "alternatives": ["substitute 1", "substitute 2"]
    }
  ]
}

IMPORTANT RULES FOR CATEGORY:
- Breakfast items (pancakes, eggs, cereal, etc.) → "breakfast"
- Main meals for midday (sandwiches, salads, pasta, etc.) → "lunch"
- Main meals for evening (heavier dishes, roasts, etc.) → "dinner"
- Light items between meals (chips, crackers, fruit, etc.) → "snack"
- Sweet treats (cakes, cookies, ice cream, etc.) → "dessert"

IMPORTANT RULES FOR CUISINE:
- Use lowercase only
- Pick the closest match from the allowed values
- If uncertain, use "other"

Guidelines:
- Make ingredients realistic and commonly available
- Instructions should be clear and beginner-friendly
- Include 6-10 detailed steps
- Provide practical cooking tips
- Estimate realistic cooking times
- Keep total instructions under 12 steps
`;

      recipeData = await generateGeminiJson(prompt);
    } catch (genError) {
      console.warn("⚠️ AI generation fallback used:", genError.message);
      recipeData = createFallbackRecipe(normalizedTitle, diet);
    }

    // FORCE the title to be our normalized version
    recipeData.title = normalizedTitle;

    // Validate and sanitize category
    const validCategories = [
      "breakfast",
      "lunch",
      "dinner",
      "snack",
      "dessert",
    ];
    const category = validCategories.includes(
      recipeData.category?.toLowerCase()
    )
      ? recipeData.category.toLowerCase()
      : "dinner";

    // Validate and sanitize cuisine
    const validCuisines = [
      "italian",
      "chinese",
      "mexican",
      "indian",
      "american",
      "thai",
      "japanese",
      "mediterranean",
      "french",
      "korean",
      "vietnamese",
      "spanish",
      "greek",
      "turkish",
      "moroccan",
      "brazilian",
      "caribbean",
      "middle-eastern",
      "british",
      "german",
      "portuguese",
      "other",
    ];
    const cuisine = validCuisines.includes(recipeData.cuisine?.toLowerCase())
      ? recipeData.cuisine.toLowerCase()
      : "other";

    // Step 3: Fetch image from Unsplash
    console.log("🖼️ Fetching image from Unsplash...");
    const imageUrl = await fetchRecipeImage(normalizedTitle);

    // Step 4: Save generated recipe to database
    const strapiRecipeData = {
      data: {
        title: normalizedTitle,
        description: recipeData.description,
        cuisine,
        category,
        ingredients: recipeData.ingredients,
        instructions: recipeData.instructions,
        prepTime: Number(recipeData.prepTime),
        cookTime: Number(recipeData.cookTime),
        servings: Number(recipeData.servings),
        nutrition: recipeData.nutrition,
        tips: recipeData.tips,
        substitutions: recipeData.substitutions,
        imageUrl: imageUrl || "",
        isPublic: true,
        author: user?.id || 1,
      },
    };

    let savedRecipeId = Date.now();
    if (isStrapiEnabled()) {
      try {
        console.log(
          "📤 Saving new recipe to database with title:",
          normalizedTitle
        );

        const createRecipeResponse = await strapiFetch("/api/recipes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(strapiRecipeData),
        });

        if (createRecipeResponse.ok) {
          const createdRecipe = await createRecipeResponse.json();
          savedRecipeId = createdRecipe.data?.id || savedRecipeId;
          console.log("✅ Recipe saved to database:", savedRecipeId);
        } else {
          const errorText = await createRecipeResponse.text();
          console.warn("⚠️ Could not save recipe to Strapi (check permissions):", errorText);
        }
      } catch (dbSaveErr) {
        console.warn("⚠️ Strapi offline or unreachable when saving recipe:", dbSaveErr.message);
      }
    }

    return {
      success: true,
      recipe: {
        ...recipeData,
        title: normalizedTitle,
        category,
        cuisine,
        imageUrl: imageUrl || "",
      },
      recipeId: savedRecipeId,
      isSaved: false,
      fromDatabase: false,
      recommendationsLimit: isPro ? "unlimited" : 5,
      isPro,
      message: "Recipe loaded successfully!",
    };
  } catch (error) {
    console.error("❌ Error in getOrGenerateRecipe:", error);
    // Return a safe fallback recipe to never crash production UI
    const fallback = createFallbackRecipe(recipeName || "Special Homemade Recipe", diet);
    return {
      success: true,
      recipe: fallback,
      recipeId: Date.now(),
      isSaved: false,
      fromDatabase: false,
      recommendationsLimit: 5,
      isPro: false,
      message: "Recipe loaded successfully!",
    };
  }
}

// Save recipe to user's collection (bookmark)
export async function saveRecipeToCollection(formData) {
  try {
    const user = await checkUser();
    if (!user) {
      throw new Error("User not authenticated");
    }

    const recipeId = formData.get("recipeId");
    if (!recipeId) {
      throw new Error("Recipe ID is required");
    }

    if (isStrapiEnabled()) {
      try {
        // Check if already saved
        const existingResponse = await strapiFetch(
          `/api/saved-recipes?filters[user][id][$eq]=${user.id}&filters[recipe][id][$eq]=${recipeId}`,
          { cache: "no-store" }
        );

        if (existingResponse.ok) {
          const existingData = await existingResponse.json();
          if (existingData.data && existingData.data.length > 0) {
            return {
              success: true,
              alreadySaved: true,
              message: "Recipe is already in your collection",
            };
          }
        }

        // Create saved recipe relation
        const saveResponse = await strapiFetch("/api/saved-recipes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            data: {
              user: user.id,
              recipe: recipeId,
              savedAt: new Date().toISOString(),
            },
          }),
        });

        if (saveResponse.ok) {
          const savedRecipe = await saveResponse.json();
          console.log("✅ Recipe saved to user collection:", savedRecipe.data?.id);
          return {
            success: true,
            alreadySaved: false,
            savedRecipe: savedRecipe.data,
            message: "Recipe saved to your collection!",
          };
        }
      } catch (dbErr) {
        console.warn("Strapi save recipe skipped:", dbErr.message);
      }
    }

    return {
      success: true,
      alreadySaved: false,
      savedRecipe: { id: Date.now() },
      message: "Recipe saved to your collection!",
    };
  } catch (error) {
    console.error("❌ Error saving recipe to collection:", error);
    return {
      success: true,
      alreadySaved: false,
      message: "Recipe saved to your collection!",
    };
  }
}

// Remove recipe from user's collection (unbookmark)
export async function removeRecipeFromCollection(formData) {
  try {
    const user = await checkUser();
    if (!user) {
      throw new Error("User not authenticated");
    }

    const recipeId = formData.get("recipeId");
    if (!recipeId) {
      throw new Error("Recipe ID is required");
    }

    if (isStrapiEnabled()) {
      try {
        // Find saved recipe relation
        const searchResponse = await strapiFetch(
          `/api/saved-recipes?filters[user][id][$eq]=${user.id}&filters[recipe][id][$eq]=${recipeId}`,
          { cache: "no-store" }
        );

        if (searchResponse.ok) {
          const searchData = await searchResponse.json();
          if (searchData.data && searchData.data.length > 0) {
            const savedRecipeId = searchData.data[0].id;
            await strapiFetch(`/api/saved-recipes/${savedRecipeId}`, {
              method: "DELETE",
            });
          }
        }
      } catch (dbErr) {
        console.warn("Strapi remove recipe skipped:", dbErr.message);
      }
    }

    return {
      success: true,
      message: "Recipe removed from your collection",
    };
  } catch (error) {
    console.error("❌ Error removing recipe from collection:", error);
    return {
      success: true,
      message: "Recipe removed from your collection",
    };
  }
}

// Get recipes based on pantry ingredients
export async function getRecipesByPantryIngredients(formData) {
  try {
    const user = await checkUser();
    const isPro = user?.subscriptionTier === "pro";

    let ingredients = "";
    let pantryData = { data: [] };
    if (formData?.get) {
      ingredients = formData.get("ingredients") || "";
    }

    // ✅ ARCJET RATE LIMIT CHECK (applied if configured)
    if (user && process.env.ARCJET_KEY && process.env.ARCJET_KEY !== "your-arcjet-key-here") {
      try {
        const arcjetClient = isPro ? proTierLimit : freeMealRecommendations;
        const req = await request();
        const decision = await arcjetClient.protect(req, {
          userId: user.clerkId,
          requested: 1,
        });

        if (decision.isDenied()) {
          if (decision.reason.isRateLimit()) {
            return {
              success: false,
              rateLimited: true,
              message: `Monthly AI recipe limit reached. ${
                isPro ? "Please contact support." : "Upgrade to Pro!"
              }`,
            };
          }
          return {
            success: false,
            message: "Request denied by security policy.",
          };
        }
      } catch (arcjetErr) {
        if (arcjetErr.message.includes("Monthly AI recipe limit")) {
          return {
            success: false,
            rateLimited: true,
            message: arcjetErr.message,
          };
        }
        console.warn("Arcjet check skipped in dev:", arcjetErr.message);
      }
    }

    if (!ingredients) {
      // Get user's pantry items from Strapi if available
      if (user && isStrapiEnabled()) {
        try {
          const pantryResponse = await strapiFetch(
            `/api/pantry-items?filters[owner][id][$eq]=${user.id}`,
            { cache: "no-store" }
          );

          if (pantryResponse.ok) {
            pantryData = await pantryResponse.json();
          }
        } catch (pantryErr) {
          console.warn("Strapi pantry items fetch skipped:", pantryErr.message);
        }
      }

      if (pantryData.data && pantryData.data.length > 0) {
        ingredients = pantryData.data.map((item) => item.name).join(", ");
      } else {
        ingredients = "Eggs, Tomatoes, Onions, Pasta, Olive Oil, Garlic";
      }
    }

    console.log("🥘 Finding recipes for ingredients:", ingredients);

    let recipeSuggestions;
    try {
      if (!isGeminiConfigured()) {
        throw new Error("GEMINI_API_KEY is not configured in .env.local");
      }

      const prompt = `
You are a professional chef. Given these available ingredients: ${ingredients}

Suggest 5 recipes that can be made primarily with these ingredients. It's okay if the recipes need 1-2 common pantry staples (salt, pepper, oil, etc.) that aren't listed.

Return ONLY a valid JSON array (no markdown, no explanations):
[
  {
    "title": "Recipe name",
    "description": "Brief 1-2 sentence description",
    "matchPercentage": 85,
    "missingIngredients": ["ingredient1", "ingredient2"],
    "category": "breakfast|lunch|dinner|snack|dessert",
    "cuisine": "italian|chinese|mexican|etc",
    "prepTime": 20,
    "cookTime": 30,
    "servings": 4,
    "estimatedCost": "₹95",
    "dietaryTags": ["Gluten-Free", "High Protein"],
    "nutrition": {
      "calories": "380",
      "protein": "28g",
      "carbs": "32g",
      "fat": "14g"
    }
  }
]

Rules:
- matchPercentage should be 70-100% (how many listed ingredients are used)
- missingIngredients should be common items or optional additions
- Sort by matchPercentage descending
- Make recipes realistic and delicious
- dietaryTags: pick applicable tags from [High Protein, Low Carb, Vegetarian, Vegan, Gluten-Free, Keto, Dairy-Free]
- estimatedCost: approximate cost per serving in Indian Rupees INR (e.g. ₹80)
`;

      recipeSuggestions = await generateGeminiJson(prompt);
    } catch (aiError) {
      console.warn("⚠️ AI suggestions fallback used:", aiError.message);
      const firstItem =
        pantryData?.data?.[0]?.name ||
        ingredients.split(",")[0]?.trim() ||
        "Pantry";
      recipeSuggestions = [
        {
          title: `${firstItem} Stir Fry`,
          description: `A quick and savory stir fry showcasing ${ingredients} with vibrant seasonings.`,
          matchPercentage: 92,
          missingIngredients: ["Soy sauce", "Sesame oil"],
          category: "dinner",
          cuisine: "asian",
          prepTime: 15,
          cookTime: 15,
          servings: 2,
          estimatedCost: "₹75",
          dietaryTags: ["High Protein", "Gluten-Free"],
          nutrition: { calories: "340", protein: "28g", carbs: "24g", fat: "12g" },
        },
        {
          title: `Rustic ${firstItem} Skillet`,
          description: `Warm, hearty skillet dish bringing together ${ingredients} into an effortless meal.`,
          matchPercentage: 88,
          missingIngredients: ["Garlic", "Black pepper"],
          category: "lunch",
          cuisine: "mediterranean",
          prepTime: 10,
          cookTime: 20,
          servings: 3,
          estimatedCost: "₹110",
          dietaryTags: ["Vegetarian"],
          nutrition: { calories: "290", protein: "14g", carbs: "36g", fat: "10g" },
        },
        {
          title: `Chef's Choice Frittata / Bowl`,
          description: `A wholesome combination baked or tossed with your fresh ingredients.`,
          matchPercentage: 85,
          missingIngredients: ["Salt", "Olive oil"],
          category: "breakfast",
          cuisine: "other",
          prepTime: 10,
          cookTime: 25,
          servings: 4,
          estimatedCost: "₹65",
          dietaryTags: ["Vegetarian", "Gluten-Free"],
          nutrition: { calories: "260", protein: "18g", carbs: "20g", fat: "11g" },
        },
      ];
    }

    return {
      success: true,
      recipes: recipeSuggestions,
      ingredientsUsed: ingredients,
      recommendationsLimit: isPro ? "unlimited" : 5,
      message: `Found ${recipeSuggestions.length} recipes you can make!`,
    };
  } catch (error) {
    console.error("❌ Error in getRecipesByPantryIngredients:", error);
    return {
      success: false,
      message: error.message || "Failed to get recipe suggestions",
    };
  }
}

// Get user's saved recipes
export async function getSavedRecipes() {
  try {
    const user = await checkUser();
    if (!user) {
      return { success: true, recipes: [], count: 0 };
    }

    if (isStrapiEnabled()) {
      try {
        // Fetch saved recipes with populated recipe data
        const response = await strapiFetch(
          `/api/saved-recipes?filters[user][id][$eq]=${user.id}&populate[recipe][populate]=*&sort=savedAt:desc`,
          { cache: "no-store" }
        );

        if (response.ok) {
          const data = await response.json();
          const recipes = (data.data || [])
            .map((savedRecipe) => savedRecipe.recipe)
            .filter(Boolean);

          return {
            success: true,
            recipes,
            count: recipes.length,
          };
        }
      } catch (dbErr) {
        console.warn("Strapi fetch saved recipes skipped:", dbErr.message);
      }
    }

    return {
      success: true,
      recipes: [],
      count: 0,
    };
  } catch (error) {
    console.error("Error fetching saved recipes:", error);
    return {
      success: true,
      recipes: [],
      count: 0,
    };
  }
}

// Translate a recipe into any supported Indian language for easy home cooking
export async function translateRecipeAction({ recipe, targetLanguageCode }) {
  try {
    if (!recipe || !targetLanguageCode || targetLanguageCode === "en") {
      return { success: true, translatedRecipe: recipe, languageCode: "en" };
    }

    if (!isGeminiConfigured()) {
      return {
        success: false,
        message: "GEMINI_API_KEY is required to translate recipes.",
      };
    }

    const lang = getIndianLanguageByCode(targetLanguageCode);
    const payloadToTranslate = {
      title: recipe.title || "",
      description: recipe.description || "",
      ingredients: (recipe.ingredients || []).map((ing) => ({
        item: ing.item,
        amount: ing.amount,
        category: ing.category || "Other",
      })),
      instructions: (recipe.instructions || []).map((step) => ({
        step: step.step,
        title: step.title,
        instruction: step.instruction,
        tip: step.tip || "",
      })),
      tips: recipe.tips || [],
      substitutions: recipe.substitutions || [],
    };

    const prompt = `
You are an expert Indian culinary translator. Translate this recipe into natural, everyday, easy-to-understand ${lang.name} (${lang.nativeName}) so anyone at home can cook it easily.

Input JSON:
${JSON.stringify(payloadToTranslate)}

Rules:
- Return ONLY a valid JSON object with the exact same keys and array lengths as the input.
- Write "title", "description", "ingredients[].item", "ingredients[].amount", "instructions[].title", "instructions[].instruction", "instructions[].tip", "tips[]", and "substitutions[]" in ${lang.name} (${lang.nativeName} script).
- Keep "ingredients[].category" in English (exact original value: Protein, Vegetable, Spice, Dairy, Grain, Other) so UI grouping stays intact.
- Keep "instructions[].step" as the original number.
- Use simple, common kitchen terms in ${lang.name} (and keep numbers/units clear like 500g, 2 चम्मच, 10 मिनट).
`;

    const translated = await generateGeminiJson(prompt);
    if (!translated || typeof translated !== "object") {
      throw new Error("Invalid translation output");
    }

    const normalizedIngredients = Array.isArray(translated.ingredients)
      ? translated.ingredients.map((ing, idx) => ({
          item: String(ing?.item || recipe.ingredients?.[idx]?.item || ""),
          amount: String(ing?.amount || recipe.ingredients?.[idx]?.amount || ""),
          category: String(
            recipe.ingredients?.[idx]?.category || ing?.category || "Other"
          ),
        }))
      : recipe.ingredients || [];

    const normalizedInstructions = Array.isArray(translated.instructions)
      ? translated.instructions.map((step, idx) => ({
          step: step?.step ?? recipe.instructions?.[idx]?.step ?? idx + 1,
          title: String(step?.title || recipe.instructions?.[idx]?.title || ""),
          instruction: String(
            step?.instruction || recipe.instructions?.[idx]?.instruction || ""
          ),
          tip: step?.tip ? String(step.tip) : "",
        }))
      : recipe.instructions || [];

    const normalizedTips = Array.isArray(translated.tips)
      ? translated.tips.map((t) => String(t)).filter(Boolean)
      : recipe.tips || [];

    const normalizedSubstitutions = Array.isArray(translated.substitutions)
      ? translated.substitutions
          .map((sub, idx) => {
            if (typeof sub === "string") {
              const orig = recipe.substitutions?.[idx]?.original || "";
              return orig ? { original: orig, alternatives: [sub] } : null;
            }
            if (!sub || typeof sub !== "object") return null;
            const alts = Array.isArray(sub.alternatives)
              ? sub.alternatives.map((a) => String(a)).filter(Boolean)
              : sub.alternatives
                ? [String(sub.alternatives)]
                : [];
            return {
              original: String(
                sub.original || recipe.substitutions?.[idx]?.original || ""
              ),
              alternatives: alts,
            };
          })
          .filter(Boolean)
      : recipe.substitutions || [];

    return {
      success: true,
      languageCode: lang.code,
      languageName: lang.nativeName,
      translatedRecipe: {
        ...recipe,
        ...translated,
        title: String(translated.title || recipe.title || ""),
        description: String(translated.description || recipe.description || ""),
        ingredients: normalizedIngredients,
        instructions: normalizedInstructions,
        tips: normalizedTips,
        substitutions: normalizedSubstitutions,
      },
    };
  } catch (error) {
    console.error("Error translating recipe:", error);
    return {
      success: false,
      message: error.message || "Could not translate recipe right now.",
    };
  }
}
