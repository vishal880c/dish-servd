"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, X, ArrowUpRight } from "lucide-react";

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
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            {isCategory ? "Collections" : "Global Kitchen"}
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#071A15] mt-1 mb-1">
            {title}
          </h2>
          <p className="text-stone-600 text-base sm:text-lg font-normal">
            {subtitle}
          </p>
        </div>

        {/* Pill Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-emerald-600 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="w-full pl-11 pr-9 py-2.5 rounded-full bg-white border border-emerald-950/15 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15 text-sm text-[#071A15] placeholder:text-stone-400 transition-all shadow-xs"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700"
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
              ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3.5 cv-auto"
              : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 cv-auto"
          }
        >
          {filteredItems.map((item) => (
            <Link key={item.key} href={item.href}>
              {isCategory ? (
                <div className="rounded-3xl bg-white p-5 border border-emerald-950/10 card-interactive hover:border-emerald-500/60 hover:bg-gradient-to-b hover:from-white hover:to-emerald-50/70 hover:shadow-xl hover:shadow-emerald-900/10 text-center group cursor-pointer h-full flex flex-col items-center justify-center">
                  <div className="w-14 h-14 rounded-2xl bg-[#F3F7F4] group-hover:bg-emerald-100/80 flex items-center justify-center text-3xl mb-3 transition-all duration-300 group-hover:scale-110">
                    {item.icon}
                  </div>
                  <h3 className="font-bold text-[#071A15] group-hover:text-emerald-700 transition-colors text-sm">
                    {item.label}
                  </h3>
                </div>
              ) : (
                <div className="rounded-2xl bg-white px-4 py-3.5 border border-emerald-950/10 card-interactive hover:border-emerald-500/60 hover:bg-emerald-50/40 hover:shadow-lg hover:shadow-emerald-900/10 group cursor-pointer h-full flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl shrink-0 transition-transform duration-300 group-hover:scale-115">
                      {item.icon}
                    </span>
                    <span className="font-semibold text-[#071A15] group-hover:text-emerald-800 transition-colors text-sm truncate">
                      {item.label}
                    </span>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-stone-300 group-hover:text-emerald-600 shrink-0 transition-colors" />
                </div>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-dashed border-emerald-900/20 p-8 text-center space-y-3">
          <p className="text-stone-600 text-sm">
            No {isCategory ? "categories" : "cuisines"} matched &ldquo;{query}&rdquo;.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setQuery("")}
              className="px-4 py-2 rounded-full text-xs font-semibold border border-emerald-950/20 text-[#071A15] hover:bg-emerald-50 transition-colors"
            >
              Clear Search
            </button>
            <Link
              href={`/recipe?cook=${encodeURIComponent(query.trim())}`}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
            >
              Search AI Recipe for &ldquo;{query.trim()}&rdquo;
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
