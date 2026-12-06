/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Users,
  ChefHat,
  Flame,
  Lightbulb,
  Bookmark,
  BookmarkCheck,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShoppingCart,
  IndianRupee,
  TrendingDown,
  Languages,
} from "lucide-react";
import { INDIAN_LANGUAGES } from "@/lib/indianLanguages";
import { addItemsToGrocery } from "@/lib/groceryStore";
import {
  isRecipeSavedLocally,
  saveRecipeLocally,
  removeRecipeLocally,
} from "@/lib/savedRecipesStore";
import {
  estimateBudget,
  budgetTier,
  formatRupees,
  formatEstimatedCostInr,
} from "@/lib/budgetEstimator";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import useFetch from "@/hooks/use-fetch";
import {
  getOrGenerateRecipe,
  saveRecipeToCollection,
  removeRecipeFromCollection,
  translateRecipeAction,
} from "@/actions/recipe.actions";
import { toast } from "sonner";
import Image from "next/image";
import CookingModeModal from "@/components/CookingModeModal";
import ShareRecipeModal from "@/components/ShareRecipeModal";
import RecipePDFDownload from "@/components/RecipePDFDownload";
import { ClockLoader } from "react-spinners";
import ProLockedSection from "@/components/ProLockedSection";

function RecipeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const recipeName = searchParams.get("cook");
  const diet = searchParams.get("diet");

  const [recipe, setRecipe] = useState(null);
  const [recipeId, setRecipeId] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isCookingModeOpen, setIsCookingModeOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState("en");
  const [translations, setTranslations] = useState({});
  const [translating, setTranslating] = useState(false);

  // Get or generate recipe
  const {
    loading: loadingRecipe,
    data: recipeData,
    fn: fetchRecipe,
  } = useFetch(getOrGenerateRecipe);

  // Save to collection
  const {
    loading: saving,
    data: saveData,
    fn: saveToCollection,
  } = useFetch(saveRecipeToCollection);

  // Remove from collection
  const {
    loading: removing,
    data: removeData,
    fn: removeFromCollection,
  } = useFetch(removeRecipeFromCollection);

  // Fetch recipe on mount or when query changes
  useEffect(() => {
    if (recipeName && !recipe) {
      const formData = new FormData();
      formData.append("recipeName", recipeName);
      if (diet) formData.append("diet", diet);
      fetchRecipe(formData);
    }
  }, [recipeName, diet]);

  // Reset translation map if recipe changes
  useEffect(() => {
    setSelectedLang("en");
    setTranslations({});
  }, [recipeName, diet]);

  // Update recipe when data arrives
  useEffect(() => {
    if (recipeData?.success) {
      setRecipe(recipeData.recipe);
      setRecipeId(recipeData.recipeId);
      setIsSaved(
        Boolean(
          recipeData.isSaved ||
            isRecipeSavedLocally(recipeData.recipeId, recipeData.recipe?.title)
        )
      );

      if (recipeData.fromDatabase) {
        toast.success("Recipe loaded from database");
      } else {
        toast.success("New recipe generated and saved!");
      }
    }
  }, [recipeData]);

  // Handle save success
  useEffect(() => {
    if (saveData?.success) {
      if (recipe) {
        saveRecipeLocally(recipe, recipeId);
      }
      if (saveData.alreadySaved) {
        setIsSaved(true);
        toast.info("Recipe is already in your collection");
      } else {
        setIsSaved(true);
        toast.success("Recipe saved to your collection!");
      }
    }
  }, [saveData]);

  // Handle remove success
  useEffect(() => {
    if (removeData?.success) {
      removeRecipeLocally(recipeId, recipe?.title);
      setIsSaved(false);
      toast.success("Recipe removed from collection");
    }
  }, [removeData]);

  // Toggle save/unsave
  const handleAddAllToGrocery = () => {
    const activeRecipe = translations[selectedLang] || recipe;
    if (!activeRecipe?.ingredients || activeRecipe.ingredients.length === 0) {
      return;
    }
    const items = activeRecipe.ingredients.map((ing, idx) => ({
      name: ing.item,
      quantity: ing.amount,
      category:
        recipe?.ingredients?.[idx]?.category || ing.category || "Produce",
    }));
    addItemsToGrocery(items);
    toast.success(`🛒 Added ${items.length} items to your Grocery List!`);
  };

  const handleToggleSave = async () => {
    if (!recipe) return;
    const effectiveId = recipeId || Date.now();

    if (isSaved) {
      removeRecipeLocally(effectiveId, recipe.title);
      setIsSaved(false);
    } else {
      saveRecipeLocally(recipe, effectiveId);
      setIsSaved(true);
    }

    const formData = new FormData();
    formData.append("recipeId", effectiveId);

    if (isSaved) {
      await removeFromCollection(formData);
    } else {
      await saveToCollection(formData);
    }
  };

  const handleLanguageChange = async (langCode) => {
    if (!recipe || langCode === selectedLang) return;

    if (langCode === "en" || translations[langCode]) {
      setSelectedLang(langCode);
      return;
    }

    try {
      setTranslating(true);
      const res = await translateRecipeAction({
        recipe,
        targetLanguageCode: langCode,
      });

      if (res?.success && res.translatedRecipe) {
        setTranslations((prev) => ({
          ...prev,
          [langCode]: res.translatedRecipe,
        }));
        setSelectedLang(langCode);
        toast.success(`Recipe translated to ${res.languageName || langCode}!`);
      } else {
        toast.error(res?.message || "Could not translate recipe");
      }
    } catch (err) {
      toast.error(err.message || "Translation failed");
    } finally {
      setTranslating(false);
    }
  };

  const displayRecipe = translations[selectedLang] || recipe;

  // No recipe name in URL
  if (!recipeName) {
    return (
      <div className="min-h-screen bg-stone-50 pt-24 pb-16 px-4">
        <div className="container mx-auto max-w-4xl text-center py-20">
          <div className="bg-orange-50 w-20 h-20 border-2 border-orange-200 flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-10 h-10 text-orange-600" />
          </div>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">
            No recipe specified
          </h2>
          <p className="text-stone-600 mb-6 font-light">
            Please select a recipe from the dashboard
          </p>
          <Link href="/dashboard">
            <Button className="bg-orange-600 hover:bg-orange-700">
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Loading state
  if (loadingRecipe === null || loadingRecipe) {
    return (
      <div className="min-h-screen bg-stone-50 pt-24 pb-16 px-4">
        <div className="container mx-auto max-w-4xl">
          <div className="text-center py-20">
            <ClockLoader className="mx-auto mb-6" color="#dc6300" />
            <h2 className="text-3xl font-bold text-stone-900 mb-2 tracking-tight">
              Preparing Your Recipe
            </h2>
            <p className="text-stone-600 font-light">
              Our AI chef is crafting detailed instructions for{" "}
              <span className="font-bold text-orange-600">{recipeName}</span>
              ...
            </p>
            <div className="mt-8 max-w-md mx-auto">
              <div className="flex items-center gap-3 text-sm text-stone-500">
                <div className="flex-1 h-1 bg-stone-200 overflow-hidden relative">
                  <div className="absolute left-0 top-0 h-full bg-orange-600 animate-slow-fill" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  console.log(recipe, recipeData);

  // Error state
  if (loadingRecipe === false && !recipe) {
    return (
      <div className="min-h-screen bg-stone-50 pt-24 pb-16 px-4">
        <div className="container mx-auto max-w-4xl text-center py-20">
          <div className="bg-red-50 w-20 h-20 border-2 border-red-200 flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-10 h-10 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">
            Failed to load recipe
          </h2>
          <p className="text-stone-600 mb-6 font-light">
            Something went wrong while loading the recipe. Please try again.
          </p>
          <div className="flex gap-3 justify-center">
            <Button
              onClick={() => router.back()}
              variant="outline"
              className="border-2 border-stone-900 hover:bg-stone-900 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
            <Button
              onClick={() => window.location.reload()}
              className="bg-orange-600 hover:bg-orange-700"
            >
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Main recipe view
  return (
    <div className="min-h-screen bg-stone-50 pt-20 sm:pt-24 pb-24 sm:pb-16 px-3 sm:px-4">
      <div className="container mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-stone-600 hover:text-orange-600 transition-colors mb-4 sm:mb-6 font-medium text-sm sm:text-base"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>

          {/* Title Section */}
          <div className="bg-white p-4 sm:p-8 md:p-10 border-2 border-stone-200 mb-6 rounded-2xl sm:rounded-none">
            {/* Badges */}
            {recipe.imageUrl && (
              <div className="relative w-full h-52 sm:h-72 overflow-hidden mb-5 sm:mb-7 rounded-xl sm:rounded-none">
                <Image
                  src={recipe.imageUrl}
                  alt={recipe.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1200px"
                  priority
                />
              </div>
            )}

            <div className="flex flex-wrap gap-2 mb-4">
              <Badge
                variant="outline"
                className="text-orange-600 border-2 border-orange-200 capitalize"
              >
                {recipe.cuisine}
              </Badge>
              <Badge
                variant="outline"
                className="text-stone-600 border-2 border-stone-200 capitalize"
              >
                {recipe.category}
              </Badge>
              {recipe.estimatedCost && (
                <Badge
                  variant="outline"
                  className="text-green-700 bg-green-50 border-2 border-green-200 font-semibold"
                >
                  💰 {formatEstimatedCostInr(recipe.estimatedCost)} / serving
                </Badge>
              )}
              {(() => {
                const budget = estimateBudget(recipe);
                const tier = budgetTier(budget);
                if (!budget || !tier) return null;
                return (
                  <Badge
                    variant="outline"
                    className={`font-semibold border-2 ${
                      tier.color === "green"
                        ? "text-green-700 bg-green-50 border-green-200"
                        : tier.color === "amber"
                        ? "text-amber-700 bg-amber-50 border-amber-200"
                        : "text-red-700 bg-red-50 border-red-200"
                    }`}
                  >
                    {tier.emoji} ~{formatRupees(budget.low)} – {formatRupees(budget.high)} total
                  </Badge>
                );
              })()}
              {recipe.dietaryTags?.map((tag, idx) => (
                <Badge
                  key={idx}
                  variant="outline"
                  className="text-amber-700 bg-amber-50 border-2 border-amber-200"
                >
                  🌱 {tag}
                </Badge>
              ))}
            </div>

            {/* Title */}
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-stone-900 mb-3 sm:mb-4 tracking-tight">
              {displayRecipe.title}
            </h1>

            {/* Description */}
            <p className="text-base sm:text-lg text-stone-600 mb-5 sm:mb-6 font-light">
              {displayRecipe.description}
            </p>

            {/* Indian Language Switcher */}
            <div className="mb-5 sm:mb-6 p-3 sm:p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800">
                  <Languages className="w-4 h-4 text-emerald-700" />
                  <span>Read Recipe in Indian Languages</span>
                </div>
                {translating && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Translating...
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {INDIAN_LANGUAGES.map((lang) => {
                  const isActive = selectedLang === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      disabled={translating}
                      onClick={() => handleLanguageChange(lang.code)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                        isActive
                          ? "bg-emerald-700 text-white shadow-xs"
                          : "bg-white text-stone-700 border border-emerald-900/10 hover:bg-emerald-100/70 hover:text-emerald-800"
                      }`}
                    >
                      {lang.nativeName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Meta Info */}
            <div className="flex flex-wrap gap-6 text-stone-600 mb-6">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-orange-600" />
                <span className="font-medium">
                  {parseInt(recipe.prepTime) + parseInt(recipe.cookTime)} mins
                  total
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-orange-600" />
                <span className="font-medium">{recipe.servings} servings</span>
              </div>
              {recipe.nutrition?.calories && (
                <div className="flex items-center gap-2">
                  <Flame className="w-5 h-5 text-orange-600" />
                  <span className="font-medium">
                    {recipe.nutrition.calories} cal/serving
                  </span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <Button
                onClick={handleToggleSave}
                disabled={saving || removing}
                className={`${
                  isSaved
                    ? "bg-green-600 hover:bg-green-700 border-2 border-green-700"
                    : "bg-orange-600 hover:bg-orange-700 border-2 border-orange-700"
                } text-white gap-1.5 sm:gap-2 transition-all text-xs sm:text-sm px-3 sm:px-4`}
              >
                {saving || removing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {saving ? "Saving..." : "Removing..."}
                  </>
                ) : isSaved ? (
                  <>
                    <BookmarkCheck className="w-4 h-4" />
                    Saved to Collection
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    Save to Collection
                  </>
                )}
              </Button>
              <Button
                onClick={() => setIsCookingModeOpen(true)}
                className="bg-stone-900 hover:bg-stone-800 text-white gap-1.5 sm:gap-2 border-2 border-stone-900 shadow-sm text-xs sm:text-sm px-3 sm:px-4"
              >
                <ChefHat className="w-4 h-4 text-orange-400 shrink-0" />
                <span>Cooking Mode</span>
                <span className="hidden sm:inline">(Voice &amp; Audio)</span>
              </Button>
              <RecipePDFDownload
                recipe={displayRecipe}
                languageCode={selectedLang}
              />
              <ShareRecipeModal recipe={displayRecipe} />
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column - Ingredients & Nutrition */}
          <div className="lg:col-span-1 space-y-6">
            {/* Ingredients */}
            <div className="bg-white p-4 sm:p-6 border-2 border-stone-200 rounded-2xl sm:rounded-none lg:sticky lg:top-24">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-2xl font-bold text-stone-900 flex items-center gap-2">
                  <ChefHat className="w-6 h-6 text-orange-600" />
                  Ingredients
                </h2>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAddAllToGrocery}
                  className="gap-1.5 text-xs border-orange-600 text-orange-700 hover:bg-orange-50 font-medium"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  + Grocery List
                </Button>
              </div>

              {/* Group by category */}
              {Object.entries(
                (Array.isArray(displayRecipe?.ingredients)
                  ? displayRecipe.ingredients
                  : []
                ).reduce((acc, ing) => {
                  const cat = ing?.category || "Other";
                  if (!acc[cat]) acc[cat] = [];
                  acc[cat].push(ing);
                  return acc;
                }, {})
              ).map(([category, items]) => (
                <div key={category} className="mb-6 last:mb-0">
                  <h3 className="text-sm font-bold text-stone-500 uppercase tracking-wide mb-3">
                    {category}
                  </h3>
                  <ul className="space-y-2">
                    {items.map((ingredient, i) => (
                      <li
                        key={i}
                        className="flex justify-between items-start gap-2 text-stone-700 py-2 border-b border-stone-100 last:border-0"
                      >
                        <span className="flex-1">{ingredient.item}</span>
                        <span className="font-bold text-orange-600 text-sm whitespace-nowrap">
                          {ingredient.amount}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {/* Nutrition Info */}
              {recipe.nutrition && (
                <div className="mt-6 pt-6 border-t-2 border-stone-200">
                  <h3 className="font-bold text-stone-900 mb-3 uppercase tracking-wide text-sm flex items-center gap-2">
                    Nutrition (per serving)
                    {!recipeData.isPro && (
                      <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-semibold">
                        PRO
                      </span>
                    )}
                  </h3>

                  <ProLockedSection
                    isPro={recipeData.isPro}
                    lockText="Nutrition info is Pro-only"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-orange-50 p-3 text-center border-2 border-orange-100">
                        <div className="text-2xl font-bold text-orange-600">
                          {recipe.nutrition.calories}
                        </div>
                        <div className="text-xs text-stone-500 font-bold uppercase tracking-wide">
                          Calories
                        </div>
                      </div>

                      <div className="bg-stone-50 p-3 text-center border-2 border-stone-100">
                        <div className="text-2xl font-bold text-stone-900">
                          {recipe.nutrition.protein}
                        </div>
                        <div className="text-xs text-stone-500 font-bold uppercase tracking-wide">
                          Protein
                        </div>
                      </div>

                      <div className="bg-stone-50 p-3 text-center border-2 border-stone-100">
                        <div className="text-2xl font-bold text-stone-900">
                          {recipe.nutrition.carbs}
                        </div>
                        <div className="text-xs text-stone-500 font-bold uppercase tracking-wide">
                          Carbs
                        </div>
                      </div>

                      <div className="bg-stone-50 p-3 text-center border-2 border-stone-100">
                        <div className="text-2xl font-bold text-stone-900">
                          {recipe.nutrition.fat}
                        </div>
                        <div className="text-xs text-stone-500 font-bold uppercase tracking-wide">
                          Fat
                        </div>
                      </div>
                    </div>

                    {/* Visual Macro Ratio Bar — computed from real nutrition data */}
                    {(() => {
                      const parseG = (val) => parseFloat((val || "0").toString().replace(/[^\d.]/g, "")) || 0;
                      const p = parseG(recipe.nutrition.protein);
                      const c = parseG(recipe.nutrition.carbs);
                      const f = parseG(recipe.nutrition.fat);
                      const total = p + c + f || 1;
                      const pPct = Math.round((p / total) * 100);
                      const cPct = Math.round((c / total) * 100);
                      const fPct = 100 - pPct - cPct;
                      return (
                        <div className="mt-4 pt-3 border-t border-stone-100">
                          <div className="flex justify-between items-center text-xs font-semibold text-stone-500 mb-1.5 uppercase tracking-wider">
                            <span>Macro Distribution</span>
                            <span className="text-[10px] text-stone-400 font-normal">per Serving</span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-stone-100 overflow-hidden flex shadow-inner">
                            <div style={{ width: `${pPct}%` }} className="bg-red-500 transition-all" title={`Protein ${pPct}%`} />
                            <div style={{ width: `${cPct}%` }} className="bg-amber-400 transition-all" title={`Carbs ${cPct}%`} />
                            <div style={{ width: `${fPct}%` }} className="bg-blue-400 transition-all" title={`Fat ${fPct}%`} />
                          </div>
                          <div className="flex justify-between text-[11px] text-stone-500 mt-2 font-medium">
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                              Protein · {pPct}%
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                              Carbs · {cPct}%
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />
                              Fat · {fPct}%
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </ProLockedSection>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Budget, Instructions & Tips */}
          <div className="lg:col-span-2 space-y-6">
          {/* ── Budget Estimator Card ─────────────────────────────────── */}
          {(() => {
            const budget = estimateBudget(recipe);
            const tier = budgetTier(budget);
            if (!budget) return null;

            const tierColors = {
              green: {
                bg: "bg-green-50", border: "border-green-200",
                title: "text-green-800", badge: "bg-green-100 text-green-800 border-green-300",
                bar: "bg-green-500", barBg: "bg-green-100",
              },
              amber: {
                bg: "bg-amber-50", border: "border-amber-200",
                title: "text-amber-800", badge: "bg-amber-100 text-amber-800 border-amber-300",
                bar: "bg-amber-500", barBg: "bg-amber-100",
              },
              red: {
                bg: "bg-red-50", border: "border-red-200",
                title: "text-red-800", badge: "bg-red-100 text-red-800 border-red-300",
                bar: "bg-red-500", barBg: "bg-red-100",
              },
            };
            const c = tierColors[tier.color];
            const maxCost = Math.max(...budget.breakdown.map((b) => b.high));

            return (
              <div className={`${c.bg} border-2 ${c.border} p-4 sm:p-6 rounded-2xl sm:rounded-none overflow-hidden`}>
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <div className="flex items-center gap-2">
                    <IndianRupee className={`w-5 h-5 ${c.title} shrink-0`} />
                    <h3 className={`font-bold text-lg ${c.title}`}>
                      Grocery Budget Estimate
                    </h3>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border shrink-0 ${c.badge}`}>
                    {tier.emoji} {tier.label}
                  </span>
                </div>

                {/* Total range */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                  <div className="min-w-0 bg-white rounded-xl border border-stone-200 p-4 text-center">
                    <div className={`text-lg sm:text-xl font-bold whitespace-nowrap ${c.title}`}>
                      ~{formatRupees(budget.low)} – {formatRupees(budget.high)}
                    </div>
                    <div className="text-xs text-stone-500 font-medium mt-1">
                      Total ({budget.servings} servings)
                    </div>
                  </div>
                  <div className="min-w-0 bg-white rounded-xl border border-stone-200 p-4 text-center">
                    <div className="text-lg sm:text-xl font-bold whitespace-nowrap text-stone-700">
                      ~{formatRupees(budget.perServingLow)} – {formatRupees(budget.perServingHigh)}
                    </div>
                    <div className="text-xs text-stone-500 font-medium mt-1">
                      Per Serving
                    </div>
                  </div>
                  <div className="min-w-0 bg-white rounded-xl border border-stone-200 p-4 text-center">
                    <div className="text-lg sm:text-xl font-bold text-stone-700">
                      {budget.ingredientCount}
                    </div>
                    <div className="text-xs text-stone-500 font-medium mt-1">
                      Ingredients
                    </div>
                  </div>
                </div>

                {/* Per-ingredient cost bar chart */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <TrendingDown className="w-3.5 h-3.5" /> Cost by Ingredient
                  </p>
                  {budget.breakdown
                    .sort((a, b) => b.high - a.high)
                    .slice(0, 8)
                    .map((ing, i) => {
                      const pct = maxCost > 0 ? Math.round((ing.high / maxCost) * 100) : 0;
                      return (
                        <div key={i} className="flex items-center gap-3 text-xs">
                          <span className="w-28 sm:w-36 truncate text-stone-700 font-medium shrink-0">
                            {ing.item}
                          </span>
                          <div className={`flex-1 h-2 rounded-full ${c.barBg} overflow-hidden`}>
                            <div
                              className={`${c.bar} h-2 rounded-full transition-all duration-500`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-stone-500 w-20 sm:w-24 text-right shrink-0">
                            {formatRupees(ing.low)}–{formatRupees(ing.high)}
                          </span>
                        </div>
                      );
                    })}
                </div>

                <p className="text-[10px] text-stone-400 mt-4">
                  * Estimates based on average Indian retail prices (INR). Actual cost varies by store, city, and brand.
                </p>
              </div>
            );
          })()}

            {/* Instructions */}
            <div className="bg-white p-4 sm:p-6 md:p-8 border-2 border-stone-200 rounded-2xl sm:rounded-none">
              <h2 className="text-2xl font-bold text-stone-900 mb-6">
                Step-by-Step Instructions
              </h2>

              <div>
                {(Array.isArray(displayRecipe?.instructions)
                  ? displayRecipe.instructions
                  : []
                ).map((step, index, arr) => (
                  <div
                    key={step?.step ?? index}
                    className={`relative pl-12 pb-8 ${
                      index !== arr.length - 1
                        ? "border-l-2 border-orange-300 ml-5"
                        : "ml-5"
                    }`}
                  >
                    {/* Step Number */}
                    <div className="absolute -left-5 top-0 w-10 h-10 bg-orange-600 text-white flex items-center justify-center font-bold border-2 border-orange-700">
                      {step.step}
                    </div>

                    {/* Step Content */}
                    <div>
                      <h3 className="font-bold text-lg text-stone-900 mb-2">
                        {step.title}
                      </h3>
                      <p className="text-stone-700 font-light mb-3">
                        {step.instruction}
                      </p>
                      {step.tip && (
                        <div className="bg-orange-50 border-l-4 border-orange-600 p-4">
                          <p className="text-sm text-orange-900 flex items-start gap-2">
                            <Lightbulb className="w-4 h-4 mt-0.5 flex-shrink-0 fill-orange-600" />
                            <span>
                              <strong className="font-bold">Pro Tip:</strong>{" "}
                              {step.tip}
                            </span>
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Completion Message */}
              <div className="mt-8 p-6 bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-green-900 mb-1">
                      You&apos;re all done!
                    </h3>
                    <p className="text-sm text-green-800 font-light">
                      Plate your masterpiece and enjoy your delicious{" "}
                      {displayRecipe.title}!
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* General Tips */}
            {displayRecipe.tips && displayRecipe.tips.length > 0 && (
              <div className="bg-gradient-to-br from-orange-50 to-amber-50 p-8 border-2 border-orange-200">
                <h2 className="text-2xl font-bold text-stone-900 mb-4 flex items-center gap-2">
                  <Lightbulb className="w-6 h-6 text-orange-600 fill-orange-600" />
                  Chef&apos;s Tips & Tricks
                  {!recipeData.isPro && (
                    <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-semibold">
                      PRO
                    </span>
                  )}
                </h2>

                <ProLockedSection
                  isPro={recipeData.isPro}
                  lockText="Chef tips are Pro-only"
                  ctaText="Unlock Pro Tips →"
                >
                  <ul className="space-y-3">
                    {displayRecipe.tips.map((tip, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 text-stone-700"
                      >
                        <CheckCircle2 className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                        <span className="font-light">{tip}</span>
                      </li>
                    ))}
                  </ul>
                </ProLockedSection>
              </div>
            )}

            {/* Substitutions */}
            {displayRecipe.substitutions && displayRecipe.substitutions.length > 0 && (
              <div className="bg-white p-8 border-2 border-stone-200">
                <h2 className="text-2xl font-bold text-stone-900 mb-4 flex items-center gap-2">
                  Ingredient Substitutions
                  {!recipeData.isPro && (
                    <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-semibold">
                      PRO
                    </span>
                  )}
                </h2>

                <p className="text-stone-600 mb-6 text-sm font-light">
                  Don&apos;t have everything? Here are some alternatives you can
                  use:
                </p>

                <ProLockedSection
                  isPro={recipeData.isPro}
                  lockText="Substitutions are Pro-only"
                >
                  <div className="space-y-4">
                    {(Array.isArray(displayRecipe?.substitutions)
                      ? displayRecipe.substitutions
                      : []
                    ).map((sub, i) => (
                      <div
                        key={i}
                        className="border-b-2 border-stone-100 pb-4 last:border-0 last:pb-0"
                      >
                        <h3 className="font-bold text-stone-900 mb-2">
                          Instead of{" "}
                          <span className="text-orange-600">
                            {sub?.original || ""}
                          </span>
                          :
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {(Array.isArray(sub?.alternatives)
                            ? sub.alternatives
                            : []
                          ).map((alt, j) => (
                            <Badge
                              key={j}
                              variant="outline"
                              className="text-stone-600 border-2 border-stone-200"
                            >
                              {alt}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </ProLockedSection>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hands-Free Voice Cooking Mode Modal */}
      <CookingModeModal
        isOpen={isCookingModeOpen}
        onClose={() => setIsCookingModeOpen(false)}
        recipe={displayRecipe}
        languageCode={selectedLang}
      />
    </div>
  );
}

export default function RecipePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-50 pt-24 pb-16 px-4">
          <div className="container mx-auto max-w-4xl text-center py-20">
            <Loader2 className="w-16 h-16 text-orange-600 animate-spin mx-auto mb-6" />
            <p className="text-stone-600">Loading recipe...</p>
          </div>
        </div>
      }
    >
      <RecipeContent />
    </Suspense>
  );
}
