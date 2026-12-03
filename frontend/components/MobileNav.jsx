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
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-stone-200/90 bg-[#FDFBF7]/95 backdrop-blur-md transform-gpu pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.04)]"
    >
      <div className="grid grid-cols-4 h-15">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              prefetch={href === "/dashboard" || href === "/grocery"}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
                isActive ? "text-orange-600 font-semibold" : "text-stone-500"
              }`}
            >
              <span
                className={`px-3 py-0.5 rounded-full transition-colors duration-200 ${
                  isActive ? "bg-orange-100/90" : "bg-transparent"
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? "text-orange-600" : "text-stone-500"}`} />
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
