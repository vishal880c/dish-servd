import React from "react";
import { Globe, ArrowRight, Flame } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getRecipeOfTheDay,
  getCategories,
  getAreas,
} from "@/actions/mealdb.actions";
import { getCategoryEmoji, getCountryFlag } from "@/lib/data";
import FilterableBrowseGrid from "@/components/FilterableBrowseGrid";

export default async function DashboardPage() {
  // Fetch all dashboard data in parallel for faster SSR
  const [recipeData, categoriesData, areasData] = await Promise.all([
    getRecipeOfTheDay(),
    getCategories(),
    getAreas(),
  ]);

  const recipeOfTheDay = recipeData?.recipe;
  const rawCategories = categoriesData?.categories || [];
  const categories = Array.from(
    new Map(rawCategories.map((c) => [c.strCategory, c])).values()
  );

  const rawAreas = areasData?.areas || [];
  const areas = Array.from(
    new Map(rawAreas.map((a) => [a.strArea, a])).values()
  );

  return (
    <div className="min-h-screen bg-[#FDFBF7] py-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 animate-fade-up">
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold text-stone-900 mb-4 tracking-tight leading-tight">
            Fresh Recipes,{" "}
            <span className="bg-gradient-to-r from-orange-600 via-amber-500 to-rose-500 bg-clip-text text-transparent">
              Servd Daily
            </span>{" "}
            🔥
          </h1>
          <p className="text-lg sm:text-xl text-stone-600 font-light max-w-2xl">
            Discover thousands of recipes from around the world. Cook, create,
            and savor.
          </p>
        </div>

        {/* Recipe of the Day - Hero Section */}
        {recipeOfTheDay && (
          <section className="mb-24 relative animate-fade-up-delay-1">
            <div className="flex items-center gap-2 mb-6">
              <Flame className="w-6 h-6 text-orange-600 animate-pulse" />
              <h2 className="text-3xl font-serif font-bold text-stone-900">
                Recipe of the Day
              </h2>
            </div>

            <div className="absolute top-20 left-5 z-10 flex items-center gap-3 mb-6">
              <Badge
                variant="outline"
                className="border-2 border-orange-500 text-orange-700 bg-white/95 backdrop-blur-sm font-bold uppercase tracking-wide shadow-sm"
              >
                <Flame className="mr-1 w-4 h-4 text-orange-600" />
                Today&apos;s Special
              </Badge>
            </div>

            <Link
              href={`/recipe?cook=${encodeURIComponent(
                recipeOfTheDay.strMeal
              )}`}
            >
              <div className="relative rounded-3xl bg-white border-2 border-stone-200 overflow-hidden card-interactive hover:border-orange-500 hover:shadow-2xl hover:shadow-orange-500/15 group cursor-pointer">
                <div className="grid md:grid-cols-2 gap-0">
                  {/* Image */}
                  <div className="relative aspect-4/3 md:aspect-auto border-b-2 md:border-b-0 md:border-r-2 border-stone-200 overflow-hidden">
                    <Image
                      src={recipeOfTheDay.strMealThumb}
                      alt={recipeOfTheDay.strMeal}
                      fill
                      priority
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>

                  {/* Content */}
                  <div className="p-8 md:p-12 flex flex-col justify-center">
                    <div className="flex flex-wrap gap-2 mb-6">
                      <Badge
                        variant="outline"
                        className="border border-orange-300 text-orange-700 bg-orange-50 font-bold"
                      >
                        {recipeOfTheDay.strCategory}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border border-emerald-300 text-emerald-700 bg-emerald-50 font-bold"
                      >
                        <Globe className="w-3 h-3 mr-1" />
                        {recipeOfTheDay.strArea}
                      </Badge>
                    </div>

                    <h3 className="text-3xl sm:text-4xl md:text-5xl font-bold text-stone-900 mb-4 group-hover:text-orange-600 transition-colors leading-tight">
                      {recipeOfTheDay.strMeal}
                    </h3>

                    <p className="text-stone-600 mb-6 line-clamp-3 font-light text-lg">
                      {recipeOfTheDay.strInstructions?.substring(0, 200)}...
                    </p>

                    {recipeOfTheDay.strTags && (
                      <div className="flex flex-wrap gap-2 mb-6">
                        {recipeOfTheDay.strTags
                          .split(",")
                          .slice(0, 3)
                          .map((tag, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="bg-amber-50 text-amber-800 border border-amber-200 font-mono text-xs uppercase"
                            >
                              {tag.trim()}
                            </Badge>
                          ))}
                      </div>
                    )}

                    <Button variant="primary" className="w-fit font-bold px-6 py-5 rounded-xl">
                      Start Cooking{" "}
                      <ArrowRight className="w-5 h-5 ml-2 transition-transform duration-300 group-hover:translate-x-1" />
                    </Button>
                  </div>
                </div>
              </div>
            </Link>
          </section>
        )}

        {/* Browse by Categories */}
        <FilterableBrowseGrid
          title="Browse by Category"
          subtitle="Find recipes that match your mood"
          placeholder="Search categories (e.g., Chicken, Vegan)..."
          variant="category"
          sectionClassName="mb-24"
          items={categories.map((category) => ({
            key: category.strCategory,
            label: category.strCategory,
            icon: getCategoryEmoji(category.strCategory),
            href: `/recipes/category/${category.strCategory.toLowerCase()}`,
          }))}
        />

        {/* Browse by Cuisine */}
        <FilterableBrowseGrid
          title="Explore World Cuisines"
          subtitle="Travel the globe through food"
          placeholder="Search cuisines (e.g., Indian, Italian)..."
          variant="cuisine"
          sectionClassName="pb-12"
          items={areas.map((area) => ({
            key: area.strArea,
            label: area.strArea,
            icon: getCountryFlag(area.strArea),
            href: `/recipes/cuisine/${area.strArea
              .toLowerCase()
              .replace(/\s+/g, "-")}`,
          }))}
        />
      </div>
    </div>
  );
}
