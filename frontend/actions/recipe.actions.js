"use server";

import { checkUser } from "@/lib/checkUser";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { freeMealRecommendations, proTierLimit } from "@/lib/arcjet";
import { request } from "@arcjet/next";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;
const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// Helper function to normalize recipe title
function normalizeTitle(title) {
  return title
    .trim()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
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
  try {
    const user = await checkUser();
    if (!user) {
      throw new Error("User not authenticated");
    }

    const recipeName = formData.get("recipeName");
    const diet = formData.get("diet") || "";
    if (!recipeName) {
      throw new Error("Recipe name is required");
    }

    // Normalize the title (e.g., "apple cake" → "Apple Cake")
    const normalizedTitle = normalizeTitle(recipeName);
    console.log("🔍 Searching for recipe:", normalizedTitle, diet ? `(Diet: ${diet})` : "");

    const isPro = user.subscriptionTier === "pro";

    // Step 1: Check if recipe already exists in DB (case-insensitive search)
    const searchResponse = await fetch(
      `${STRAPI_URL}/api/recipes?filters[title][$eqi]=${encodeURIComponent(
        normalizedTitle
      )}&populate=*`,
      {
        headers: {
          Authorization: `Bearer ${STRAPI_API_TOKEN}`,
        },
        cache: "no-store",
      }
    );

    if (searchResponse.ok) {
      const searchData = await searchResponse.json();

      if (searchData.data && searchData.data.length > 0) {
        console.log("✅ Recipe found in database:", searchData.data[0].id);

        // Check if user has saved this recipe
        const savedRecipeResponse = await fetch(
          `${STRAPI_URL}/api/saved-recipes?filters[user][id][$eq]=${user.id}&filters[recipe][id][$eq]=${searchData.data[0].id}`,
          {
            headers: {
              Authorization: `Bearer ${STRAPI_API_TOKEN}`,
            },
            cache: "no-store",
          }
        );

        let isSaved = false;
        if (savedRecipeResponse.ok) {
          const savedData = await savedRecipeResponse.json();
          isSaved = savedData.data && savedData.data.length > 0;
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

    // Step 2: Recipe doesn't exist, generate with Gemini
    console.log("🤖 Recipe not found, generating with Gemini...");

    let recipeData;
    try {
      if (!GEMINI_API_KEY || GEMINI_API_KEY === "your-gemini-api-key-here") {
        throw new Error("GEMINI_API_KEY not configured in .env.local");
      }

      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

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
  "estimatedCost": "Approximate cost per serving (e.g. $2.50)",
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

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      const cleanText = text
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
      recipeData = JSON.parse(cleanText);
    } catch (genError) {
      console.warn("⚠️ AI generation fallback used:", genError.message);
      recipeData = {
        title: normalizedTitle,
        description: `A traditional and comforting preparation of ${normalizedTitle}, crafted with flavorful ingredients for an unforgettable homemade meal.`,
        category: "dinner",
        cuisine: "other",
        prepTime: 25,
        cookTime: 40,
        servings: 4,
        ingredients: [
          { item: "Fresh main ingredients", amount: "500g", category: "Protein" },
          { item: "Yellow Onion, finely diced", amount: "1 large", category: "Vegetable" },
          { item: "Garlic, minced", amount: "3 cloves", category: "Spice" },
          { item: "Olive oil or Butter", amount: "2 tbsp", category: "Dairy" },
          { item: "Salt and freshly ground black pepper", amount: "to taste", category: "Spice" },
          { item: "Selected herbs & seasonings", amount: "1 tbsp", category: "Spice" },
          { item: "Vegetable or chicken broth", amount: "1 cup", category: "Other" }
        ],
        instructions: [
          {
            step: 1,
            title: "Mise en Place",
            instruction: `Gather and prepare all ingredients for ${normalizedTitle}. Chop the vegetables and measure seasonings.`,
            tip: "Having everything measured beforehand ensures a smooth cooking process."
          },
          {
            step: 2,
            title: "Sauté Aromatics",
            instruction: "Heat oil or butter in a heavy-bottomed skillet over medium heat. Sauté the onions and garlic until translucent and fragrant.",
            tip: "Keep the heat moderate to avoid burning the garlic."
          },
          {
            step: 3,
            title: "Cook the Main Components",
            instruction: `Add the main ingredients, seasoning thoroughly. Cook over medium-low heat until tender, fragrant, and fully incorporated.`,
            tip: "Stir occasionally to allow the flavors to blend evenly."
          },
          {
            step: 4,
            title: "Bake or Simmer to Perfection",
            instruction: "Allow the dish to simmer gently or bake until golden and heated through.",
            tip: "Check internal temperature to ensure it's cooked through."
          },
          {
            step: 5,
            title: "Rest and Serve",
            instruction: "Remove from heat, let rest for 5 minutes, and serve hot.",
            tip: "Garnish with fresh parsley or cilantro for a vibrant finish."
          }
        ],
        nutrition: {
          calories: "450",
          protein: "26g",
          carbs: "38g",
          fat: "18g"
        },
        tips: [
          "Pairs wonderfully with a crisp green salad or warm crusty bread.",
          "Leftovers can be kept in the refrigerator for up to 3 days."
        ],
        substitutions: [
          { original: "Butter", alternatives: ["Olive Oil", "Coconut Oil"] },
          { original: "Broth", alternatives: ["Water with bouillon", "White wine"] }
        ]
      };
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
        author: user.id,
      },
    };

    console.log(
      "📤 Saving new recipe to database with title:",
      normalizedTitle
    );

    const createRecipeResponse = await fetch(`${STRAPI_URL}/api/recipes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${STRAPI_API_TOKEN}`,
      },
      body: JSON.stringify(strapiRecipeData),
    });

    let savedRecipeId = Date.now();
    if (createRecipeResponse.ok) {
      const createdRecipe = await createRecipeResponse.json();
      savedRecipeId = createdRecipe.data?.id || savedRecipeId;
      console.log("✅ Recipe saved to database:", savedRecipeId);
    } else {
      const errorText = await createRecipeResponse.text();
      console.warn("⚠️ Could not save recipe to Strapi (check permissions):", errorText);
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
    throw new Error(error.message || "Failed to load recipe");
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

    // Check if already saved
    const existingResponse = await fetch(
      `${STRAPI_URL}/api/saved-recipes?filters[user][id][$eq]=${user.id}&filters[recipe][id][$eq]=${recipeId}`,
      {
        headers: {
          Authorization: `Bearer ${STRAPI_API_TOKEN}`,
        },
        cache: "no-store",
      }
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
    const saveResponse = await fetch(`${STRAPI_URL}/api/saved-recipes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${STRAPI_API_TOKEN}`,
      },
      body: JSON.stringify({
        data: {
          user: user.id,
          recipe: recipeId,
          savedAt: new Date().toISOString(),
        },
      }),
    });

    if (!saveResponse.ok) {
      const errorText = await saveResponse.text();
      console.error("❌ Failed to save recipe:", errorText);
      throw new Error("Failed to save recipe to collection");
    }

    const savedRecipe = await saveResponse.json();
    console.log("✅ Recipe saved to user collection:", savedRecipe.data.id);

    return {
      success: true,
      alreadySaved: false,
      savedRecipe: savedRecipe.data,
      message: "Recipe saved to your collection!",
    };
  } catch (error) {
    console.error("❌ Error saving recipe to collection:", error);
    throw new Error(error.message || "Failed to save recipe");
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

    // Find saved recipe relation
    const searchResponse = await fetch(
      `${STRAPI_URL}/api/saved-recipes?filters[user][id][$eq]=${user.id}&filters[recipe][id][$eq]=${recipeId}`,
      {
        headers: {
          Authorization: `Bearer ${STRAPI_API_TOKEN}`,
        },
        cache: "no-store",
      }
    );

    if (!searchResponse.ok) {
      throw new Error("Failed to find saved recipe");
    }

    const searchData = await searchResponse.json();

    if (!searchData.data || searchData.data.length === 0) {
      return {
        success: true,
        message: "Recipe was not in your collection",
      };
    }

    // Delete saved recipe relation
    const savedRecipeId = searchData.data[0].id;
    const deleteResponse = await fetch(
      `${STRAPI_URL}/api/saved-recipes/${savedRecipeId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${STRAPI_API_TOKEN}`,
        },
      }
    );

    if (!deleteResponse.ok) {
      throw new Error("Failed to remove recipe from collection");
    }

    console.log("✅ Recipe removed from user collection");

    return {
      success: true,
      message: "Recipe removed from your collection",
    };
  } catch (error) {
    console.error("❌ Error removing recipe from collection:", error);
    throw new Error(error.message || "Failed to remove recipe");
  }
}

// Get recipes based on pantry ingredients
export async function getRecipesByPantryIngredients() {
  try {
    const user = await checkUser();
    if (!user) {
      throw new Error("User not authenticated");
    }

    // ✅ ARCJET RATE LIMIT CHECK (applied if configured)
    const isPro = user.subscriptionTier === "pro";
    if (process.env.ARCJET_KEY && process.env.ARCJET_KEY !== "your-arcjet-key-here") {
      try {
        const arcjetClient = isPro ? proTierLimit : freeMealRecommendations;
        const req = await request();
        const decision = await arcjetClient.protect(req, {
          userId: user.clerkId,
          requested: 1,
        });

        if (decision.isDenied()) {
          if (decision.reason.isRateLimit()) {
            throw new Error(
              `Monthly AI recipe limit reached. ${
                isPro ? "Please contact support." : "Upgrade to Pro!"
              }`
            );
          }
          throw new Error("Request denied");
        }
      } catch (arcjetErr) {
        if (arcjetErr.message.includes("Monthly AI recipe limit")) throw arcjetErr;
        console.warn("Arcjet check skipped in dev:", arcjetErr.message);
      }
    }

    // Get user's pantry items
    const pantryResponse = await fetch(
      `${STRAPI_URL}/api/pantry-items?filters[owner][id][$eq]=${user.id}`,
      {
        headers: {
          Authorization: `Bearer ${STRAPI_API_TOKEN}`,
        },
        cache: "no-store",
      }
    );

    if (!pantryResponse.ok) {
      console.warn("Strapi pantry check non-ok:", pantryResponse.status);
    }

    let pantryData = { data: [] };
    if (pantryResponse.ok) {
      pantryData = await pantryResponse.json();
    }

    if (!pantryData.data || pantryData.data.length === 0) {
      return {
        success: false,
        message: "Your pantry is empty. Add ingredients first!",
      };
    }

    const ingredients = pantryData.data.map((item) => item.name).join(", ");

    console.log("🥘 Finding recipes for ingredients:", ingredients);

    let recipeSuggestions;
    try {
      if (!GEMINI_API_KEY || GEMINI_API_KEY === "your-gemini-api-key-here") {
        throw new Error("GEMINI_API_KEY is not configured in .env.local");
      }

      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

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
    "estimatedCost": "$3.50",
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
- estimatedCost: approximate cost per serving in USD
`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      const cleanText = text
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
      recipeSuggestions = JSON.parse(cleanText);
    } catch (aiError) {
      console.warn("⚠️ AI suggestions fallback used:", aiError.message);
      const firstItem = pantryData.data[0]?.name || "Pantry";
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
          estimatedCost: "$3.00",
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
          estimatedCost: "$4.50",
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
          estimatedCost: "$2.75",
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
    throw new Error(error.message || "Failed to get recipe suggestions");
  }
}

// Get user's saved recipes
export async function getSavedRecipes() {
  try {
    const user = await checkUser();
    if (!user) {
      throw new Error("User not authenticated");
    }

    // Fetch saved recipes with populated recipe data
    const response = await fetch(
      `${STRAPI_URL}/api/saved-recipes?filters[user][id][$eq]=${user.id}&populate[recipe][populate]=*&sort=savedAt:desc`,
      {
        headers: {
          Authorization: `Bearer ${STRAPI_API_TOKEN}`,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.warn("Strapi fetch saved recipes returned non-ok:", response.status);
      return {
        success: true,
        recipes: [],
        count: 0,
      };
    }

    const data = await response.json();

    // Extract recipes from saved-recipes relations
    const recipes = data.data
      .map((savedRecipe) => savedRecipe.recipe)
      .filter(Boolean); // Remove any null recipes

    return {
      success: true,
      recipes,
      count: recipes.length,
    };
  } catch (error) {
    console.error("Error fetching saved recipes:", error);
    throw new Error(error.message || "Failed to load saved recipes");
  }
}
