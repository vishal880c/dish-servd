/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { Bookmark, Loader2, ChefHat } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import useFetch from "@/hooks/use-fetch";
import { getSavedRecipes } from "@/actions/recipe.actions";
import RecipeCard from "@/components/RecipeCard";
import {
  getLocalSavedRecipes,
  mergeRemoteSavedRecipes,
} from "@/lib/savedRecipesStore";

export default function SavedRecipesPage() {
  const [recipes, setRecipes] = useState([]);

  const {
    loading,
    data: recipesData,
    fn: fetchSavedRecipes,
  } = useFetch(getSavedRecipes);

  useEffect(() => {
    setRecipes(getLocalSavedRecipes());

    const handleUpdate = () => {
      setRecipes(getLocalSavedRecipes());
    };
    window.addEventListener("savedRecipesUpdated", handleUpdate);

    fetchSavedRecipes();

    return () => {
      window.removeEventListener("savedRecipesUpdated", handleUpdate);
    };
  }, []);

  useEffect(() => {
    if (recipesData?.success && recipesData.recipes?.length > 0) {
      setRecipes(mergeRemoteSavedRecipes(recipesData.recipes));
    }
  }, [recipesData]);

  return (
    <div className="min-h-screen bg-[#F3F7F4] pt-24 pb-16 px-4">
      <div className="container mx-auto max-w-7xl animate-fade-up">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3.5 rounded-2xl bg-emerald-100 border border-emerald-200 text-emerald-700">
            <Bookmark className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-[#071A15] tracking-tight leading-tight">
              My Saved Recipes
            </h1>
            <p className="text-stone-600">
              Your personal collection of favorite recipes
            </p>
          </div>
        </div>

        {/* Loading State (only show if no locally saved recipes yet) */}
        {loading && recipes.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-12 h-12 text-emerald-700 animate-spin mb-6" />
            <p className="text-stone-600">Loading your saved recipes...</p>
          </div>
        )}

        {/* Recipes Grid */}
        {recipes.length > 0 && (
          <div className="grid md:grid-cols-2 gap-6">
            {recipes.map((recipe, index) => (
              <RecipeCard
                key={recipe.documentId || recipe.id || index}
                recipe={recipe}
                variant="list"
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && recipes.length === 0 && (
          <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-emerald-900/15">
            <div className="bg-emerald-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Bookmark className="w-10 h-10 text-emerald-700" />
            </div>
            <h3 className="text-2xl font-bold text-[#071A15] mb-2">
              No Saved Recipes Yet
            </h3>
            <p className="text-stone-600 mb-8 max-w-md mx-auto">
              Start exploring recipes and save your favorites to build your
              personal cookbook!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/dashboard">
                <Button variant="primary" className="gap-2 rounded-full px-6">
                  <ChefHat className="w-4 h-4" />
                  Explore Recipes
                </Button>
              </Link>
              <Link href="/pantry">
                <Button variant="outline" className="rounded-full px-6 gap-2">
                  Check Your Pantry
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
