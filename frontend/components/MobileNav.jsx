"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Cookie, Refrigerator, ShoppingCart } from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Explore", icon: Compass },
  { href: "/recipes", label: "Recipes", icon: Cookie },
  { href: "/pantry", label: "Pantry", icon: Refrigerator },
  { href: "/grocery", label: "Grocery", icon: ShoppingCart },
];

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pointer-events-none">
      <nav
        aria-label="Mobile Navigation"
        className="pointer-events-auto mx-auto max-w-md rounded-2xl border border-emerald-500/20 bg-[#071A15]/95 backdrop-blur-md transform-gpu shadow-2xl shadow-emerald-950/30"
      >
        <div className="grid grid-cols-4 h-15">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive =
              pathname === href ||
              (href !== "/dashboard" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                prefetch={href === "/dashboard" || href === "/grocery"}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
                  isActive ? "text-amber-300 font-semibold" : "text-emerald-100/70"
                }`}
              >
                <span
                  className={`px-3 py-1 rounded-full transition-colors duration-200 ${
                    isActive
                      ? "bg-emerald-600/40 text-amber-300"
                      : "bg-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
