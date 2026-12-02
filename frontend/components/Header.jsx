import React, { Suspense } from "react";
import { Button } from "./ui/button";
import { Cookie, Refrigerator, Sparkles, ShoppingCart, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import HowToCookModal from "./HowToCookModal";
import PricingModal from "./PricingModal";
import Image from "next/image";
import { checkUser } from "@/lib/checkUser";
import { Badge } from "./ui/badge";
import UserDropdown from "./UserDropdown";

export default async function Header() {
  const user = await checkUser();

  return (
    <header className="fixed top-0 w-full border-b border-stone-200 bg-stone-50/90 backdrop-blur-md z-50 transform-gpu supports-backdrop-filter:bg-stone-50/75">
      <nav className="container mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
        {/* Logo */}
        <Link
          href={user ? "/dashboard" : "/"}
          className="flex items-center gap-2 group shrink-0"
        >
          <Image
            src="/orange-logo.png"
            alt="Servd Logo"
            width={60}
            height={60}
            priority
            className="w-12 sm:w-16 h-auto"
          />
        </Link>

        {/* Navigation Links */}
        <div className="hidden md:flex items-center space-x-8 text-sm font-medium text-stone-600">
          <Link
            href="/recipes"
            className="hover:text-orange-600 transition-colors flex gap-1.5 items-center"
          >
            <Cookie className="w-4 h-4" />
            My Recipes
          </Link>
          <Link
            href="/pantry"
            className="hover:text-orange-600 transition-colors flex gap-1.5 items-center"
          >
            <Refrigerator className="w-4 h-4" />
            My Pantry
          </Link>
          <Link
            href="/grocery"
            className="hover:text-orange-600 transition-colors flex gap-1.5 items-center"
          >
            <ShoppingCart className="w-4 h-4" />
            Grocery List
          </Link>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2 sm:space-x-4 shrink-0">
          <HowToCookModal />

          <Suspense>
            <Show when="signed-in">
              {user?.isOwner && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
                  <span className="hidden sm:inline">Permissions</span>
                  <span className="sm:hidden">Admin</span>
                </Link>
              )}

              {/* Pricing Modal with Built-in Trigger */}
              {user && (
                <PricingModal
                  subscriptionTier={user.subscriptionTier}
                  isOwner={user.isOwner}
                  proStatus={user.proStatus}
                  trialDaysLeft={user.trialDaysLeft}
                  proRequestStatus={user.proRequestStatus}
                >
                  <Badge
                    variant="outline"
                    className={`flex h-8 px-2.5 sm:px-3 gap-1.5 rounded-full text-xs font-semibold transition-all ${
                      user.subscriptionTier === "pro"
                        ? `bg-linear-to-r from-orange-600 to-amber-500 text-white border-none shadow-sm ${
                            user.proStatus === "trial" ? "cursor-pointer" : ""
                          }`
                        : "bg-stone-200/50 text-stone-600 border-stone-200 cursor-pointer hover:bg-stone-300/50 hover:border-stone-300"
                    }`}
                  >
                    <Sparkles
                      className={`h-3 w-3 ${
                        user.subscriptionTier === "pro"
                          ? "text-white fill-white/20"
                          : "text-stone-500"
                      }`}
                    />
                    <span>
                      {user.isOwner ||
                      user.proStatus === "paid" ||
                      user.proStatus === "approved"
                        ? "Pro Chef"
                        : user.proStatus === "trial"
                        ? `Pro (${user.trialDaysLeft}d)`
                        : "Free Plan"}
                    </span>
                  </Badge>
                </PricingModal>
              )}

              <UserDropdown />
            </Show>

            <Show when="signed-out">
              <SignInButton mode="modal">
                <Button
                  variant="ghost"
                  className="text-stone-600 hover:text-orange-600 hover:bg-orange-50 font-medium"
                >
                  Sign In
                </Button>
              </SignInButton>
              <SignUpButton mode="modal">
                <Button variant="primary" className="rounded-full px-6">
                  Get Started
                </Button>
              </SignUpButton>
            </Show>
          </Suspense>
        </div>
      </nav>
    </header>
  );
}
