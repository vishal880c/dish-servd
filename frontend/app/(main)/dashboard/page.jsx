import React from "react";
import {
  Globe,
  ArrowRight,
  Flame,
  Refrigerator,
  Sparkles,
  Cookie,
  ShoppingCart,
} from "lucide-react";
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

const QUICK_LINKS = [
  {
    href: "/pantry",
    label: "Scan Pantry",
    icon: Refrigerator,
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100",
  },
  {
    href: "/pantry/recipes",
    label: "What Can I Cook?",
    icon: Sparkles,
    accent: "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100",
  },
  {
    href: "/recipes",
    label: "Saved Cookbook",
    icon: Cookie,
    accent: "bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100",
  },
  {
    href: "/grocery",
    label: "Grocery List",
    icon: ShoppingCart,
    accent: "bg-stone-100 text-stone-800 border-stone-200 hover:bg-stone-200/70",
  },
];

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
    <div className="min-h-screen bg-[#F3F7F4] py-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header & Quick Actions */}
        <div className="mb-10 animate-fade-up">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-emerald-700 mb-2">
                Culinary Explore Hub
              </span>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-[#071A15] tracking-tight leading-tight">
                Fresh Recipes,{" "}
                <span className="bg-gradient-to-r from-emerald-700 via-teal-600 to-amber-600 bg-clip-text text-transparent">
                  Servd Daily
                </span>
              </h1>
              <p className="text-base sm:text-lg text-stone-600 font-normal max-w-2xl mt-2">
                Explore dishes from 190+ countries, scan ingredients, and cook
                with confidence.
              </p>
            </div>

            {/* Quick Action Strip */}
            <div className="flex flex-wrap gap-2.5">
              {QUICK_LINKS.map(({ href, label, icon: Icon, accent }) => (
                <Link
                  key={href}
                  href={href}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold transition-all active:scale-95 ${accent}`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Recipe of the Day - Magazine Spotlight */}
        {recipeOfTheDay && (
          <section className="mb-20 relative animate-fade-up-delay-1">
            <div className="flex items-center gap-2 mb-5">
              <Flame className="w-5 h-5 text-amber-500 animate-pulse" />
              <h2 className="text-2xl sm:text-3xl font-bold text-[#071A15]">
                Recipe of the Day
              </h2>
            </div>

            <Link
              href={`/recipe?cook=${encodeURIComponent(
                recipeOfTheDay.strMeal
              )}`}
            >
              <div className="relative rounded-[2rem] bg-white border border-emerald-950/10 overflow-hidden card-interactive hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-950/10 group cursor-pointer">
                <div className="grid md:grid-cols-12 gap-0">
                  {/* Image */}
                  <div className="md:col-span-6 relative aspect-4/3 md:aspect-auto min-h-[260px] overflow-hidden">
                    <Image
                      src={recipeOfTheDay.strMealThumb}
                      alt={recipeOfTheDay.strMeal}
                      fill
                      priority
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute top-4 left-4 z-10">
                      <Badge className="rounded-full bg-[#071A15]/90 text-amber-300 border border-amber-400/30 backdrop-blur-md font-bold uppercase tracking-wider px-3 py-1">
                        <Flame className="mr-1 w-3.5 h-3.5 text-amber-400" />
                        Today&apos;s Pick
                      </Badge>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="md:col-span-6 p-7 sm:p-10 md:p-12 flex flex-col justify-center bg-gradient-to-br from-white to-emerald-50/30">
                    <div className="flex flex-wrap gap-2 mb-5">
                      <Badge
                        variant="outline"
                        className="rounded-full border-emerald-200 text-emerald-800 bg-emerald-50 font-semibold px-3"
                      >
                        {recipeOfTheDay.strCategory}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="rounded-full border-amber-200 text-amber-800 bg-amber-50 font-semibold px-3"
                      >
                        <Globe className="w-3 h-3 mr-1" />
                        {recipeOfTheDay.strArea}
                      </Badge>
                    </div>

                    <h3 className="text-3xl sm:text-4xl font-bold text-[#071A15] mb-3 group-hover:text-emerald-700 transition-colors leading-tight">
                      {recipeOfTheDay.strMeal}
                    </h3>

                    <p className="text-stone-600 mb-6 line-clamp-3 font-normal text-base leading-relaxed">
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
                              className="rounded-full bg-stone-100 text-stone-700 border border-stone-200 font-mono text-[11px] uppercase"
                            >
                              {tag.trim()}
                            </Badge>
                          ))}
                      </div>
                    )}

                    <Button
                      variant="primary"
                      className="w-fit font-bold px-7 py-5 rounded-full"
                    >
                      Start Cooking{" "}
                      <ArrowRight className="w-4 h-4 ml-2 transition-transform duration-300 group-hover:translate-x-1" />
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
          subtitle="Pick a course or mood to discover curated dishes"
          placeholder="Search categories (e.g., Chicken, Vegan)..."
          variant="category"
          sectionClassName="mb-20"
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
          subtitle="Authentic flavors from 190+ countries worldwide"
          placeholder="Search countries (e.g., Indian, Italian)..."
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
