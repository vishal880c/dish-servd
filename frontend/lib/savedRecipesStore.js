"use client";

const STORAGE_KEY = "servd_saved_recipes";

function normalizeTitleKey(title) {
  return String(title || "").trim().toLowerCase();
}

export function getLocalSavedRecipes() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("Error reading saved recipes:", e);
    return [];
  }
}

function persistLocalSavedRecipes(recipes) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
    window.dispatchEvent(new Event("savedRecipesUpdated"));
  } catch (e) {
    console.error("Error saving recipes locally:", e);
  }
}

export function isRecipeSavedLocally(recipeId, title) {
  const list = getLocalSavedRecipes();
  const titleKey = normalizeTitleKey(title);
  return list.some(
    (r) =>
      (recipeId && (r.id === recipeId || r.documentId === String(recipeId))) ||
      (titleKey && normalizeTitleKey(r.title) === titleKey)
  );
}

export function saveRecipeLocally(recipe, recipeId) {
  if (!recipe?.title) return getLocalSavedRecipes();
  const current = getLocalSavedRecipes();
  const titleKey = normalizeTitleKey(recipe.title);

  const alreadyExists = current.some(
    (r) =>
      (recipeId && (r.id === recipeId || r.documentId === String(recipeId))) ||
      normalizeTitleKey(r.title) === titleKey
  );

  if (alreadyExists) {
    return current;
  }

  const idValue = recipeId || recipe.id || Date.now();
  const entry = {
    id: idValue,
    documentId: String(recipe.documentId || idValue),
    title: recipe.title,
    description: recipe.description || "",
    category: recipe.category || "dinner",
    cuisine: recipe.cuisine || "other",
    prepTime: recipe.prepTime || 20,
    cookTime: recipe.cookTime || 30,
    servings: recipe.servings || 4,
    estimatedCost: recipe.estimatedCost || "",
    imageUrl: recipe.imageUrl || "",
    savedAt: new Date().toISOString(),
  };

  const updated = [entry, ...current];
  persistLocalSavedRecipes(updated);
  return updated;
}

export function removeRecipeLocally(recipeId, title) {
  const current = getLocalSavedRecipes();
  const titleKey = normalizeTitleKey(title);
  const updated = current.filter(
    (r) =>
      !(
        (recipeId && (r.id === recipeId || r.documentId === String(recipeId))) ||
        (titleKey && normalizeTitleKey(r.title) === titleKey)
      )
  );
  persistLocalSavedRecipes(updated);
  return updated;
}

export function mergeRemoteSavedRecipes(remoteRecipes = []) {
  if (!Array.isArray(remoteRecipes) || remoteRecipes.length === 0) {
    return getLocalSavedRecipes();
  }

  const current = getLocalSavedRecipes();
  const seenTitles = new Set(current.map((r) => normalizeTitleKey(r.title)));
  const merged = [...current];

  remoteRecipes.forEach((remote) => {
    if (!remote?.title) return;
    const key = normalizeTitleKey(remote.title);
    if (!seenTitles.has(key)) {
      seenTitles.add(key);
      merged.push({
        ...remote,
        documentId: String(remote.documentId || remote.id || key),
      });
    }
  });

  persistLocalSavedRecipes(merged);
  return merged;
}
