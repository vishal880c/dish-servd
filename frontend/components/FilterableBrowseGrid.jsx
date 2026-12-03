"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";

/**
 * Reusable searchable grid for Dashboard Categories and World Cuisines.
 */
export default function FilterableBrowseGrid({
  title,
  subtitle,
  placeholder,
  items = [],
  variant = "category",
  sectionClassName = "",
}) {
  const [query, setQuery] = useState("");

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items;
    return items.filter((item) =>
      item.label.toLowerCase().includes(normalized)
    );
  }, [items, query]);

  const isCategory = variant === "category";

  return (
    <section className={sectionClassName}>
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl md:text-5xl font-bold text-stone-900 mb-2">
            {title}
          </h2>
          <p className="text-stone-600 text-lg font-light">{subtitle}</p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-orange-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border-2 border-stone-200 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-stone-900 placeholder:text-stone-400 transition-all shadow-xs"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {filteredItems.length > 0 ? (
        <div
          className={
            isCategory
              ? "grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4"
              : "grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4"
          }
        >
          {filteredItems.map((item) => (
            <Link key={item.key} href={item.href}>
              {isCategory ? (
                <div className="rounded-2xl bg-white p-6 border-2 border-stone-200/80 card-interactive hover:border-orange-500 hover:bg-gradient-to-b hover:from-white hover:to-orange-50/70 hover:shadow-xl hover:shadow-orange-500/10 text-center group cursor-pointer h-full">
                  <div className="text-4xl mb-3 transition-transform duration-300 group-hover:scale-115">
                    {item.icon}
                  </div>
                  <h3 className="font-bold text-stone-900 group-hover:text-orange-600 transition-colors text-sm">
                    {item.label}
                  </h3>
                </div>
              ) : (
                <div className="rounded-2xl bg-white p-5 border-2 border-stone-200/80 card-interactive hover:border-emerald-500 hover:bg-gradient-to-br hover:from-white hover:to-emerald-50/60 hover:shadow-xl hover:shadow-emerald-500/10 group cursor-pointer h-full">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl transition-transform duration-300 group-hover:scale-115">
                      {item.icon}
                    </span>
                    <span className="font-bold text-stone-900 group-hover:text-emerald-700 transition-colors text-sm">
                      {item.label}
                    </span>
                  </div>
                </div>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <div className="bg-white border-2 border-dashed border-stone-200 p-8 text-center space-y-3">
          <p className="text-stone-600 text-sm">
            No {isCategory ? "categories" : "cuisines"} matched &ldquo;{query}&rdquo;.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setQuery("")}
              className="px-4 py-2 text-xs font-semibold border-2 border-stone-900 text-stone-900 hover:bg-stone-900 hover:text-white transition-colors"
            >
              Clear Search
            </button>
            <Link
              href={`/recipe?cook=${encodeURIComponent(query.trim())}`}
              className="px-4 py-2 text-xs font-semibold bg-orange-600 text-white hover:bg-orange-700 transition-colors"
            >
              Search AI Recipe for &ldquo;{query.trim()}&rdquo;
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
