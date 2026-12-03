import React, { Suspense } from "react";
import { Button } from "./ui/button";
import {
  Cookie,
  Refrigerator,
  Sparkles,
  ShoppingCart,
  ShieldCheck,
  Compass,
} from "lucide-react";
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
    <header className="fixed top-0 w-full border-b border-emerald-950/10 bg-[#F3F7F4]/85 backdrop-blur-md z-50 transform-gpu supports-backdrop-filter:bg-[#F3F7F4]/75">
      <nav className="container mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
        {/* Logo */}
        <Link
          href={user ? "/dashboard" : "/"}
          className="flex items-center gap-2 group shrink-0 transition-transform duration-200 hover:scale-105"
        >
          <Image
            src="/orange-logo.png"
            alt="Servd Logo"
            width={60}
            height={60}
            priority
            className="w-11 sm:w-14 h-auto"
          />
          <span className="hidden sm:inline font-bold tracking-tight text-lg text-[#071A15]">
            servd<span className="text-emerald-600">.</span>
          </span>
        </Link>

        {/* Pill Navigation Links (Desktop) */}
        <div className="hidden md:flex items-center gap-1 rounded-full bg-white/90 border border-emerald-950/10 px-2 py-1 shadow-xs text-sm font-medium text-stone-700">
          <Link
            href="/dashboard"
            className="px-3.5 py-1.5 rounded-full hover:bg-emerald-50 hover:text-emerald-800 transition-colors flex gap-1.5 items-center"
          >
            <Compass className="w-4 h-4 text-emerald-600" />
            Explore
          </Link>
          <Link
            href="/recipes"
            className="px-3.5 py-1.5 rounded-full hover:bg-emerald-50 hover:text-emerald-800 transition-colors flex gap-1.5 items-center"
          >
            <Cookie className="w-4 h-4 text-amber-600" />
            My Recipes
          </Link>
          <Link
            href="/pantry"
            className="px-3.5 py-1.5 rounded-full hover:bg-emerald-50 hover:text-emerald-800 transition-colors flex gap-1.5 items-center"
          >
            <Refrigerator className="w-4 h-4 text-teal-600" />
            My Pantry
          </Link>
          <Link
            href="/grocery"
            className="px-3.5 py-1.5 rounded-full hover:bg-emerald-50 hover:text-emerald-800 transition-colors flex gap-1.5 items-center"
          >
            <ShoppingCart className="w-4 h-4 text-emerald-700" />
            Grocery List
          </Link>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
          <HowToCookModal />

          <Suspense>
            <Show when="signed-in">
              {user?.isOwner && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-xs font-semibold bg-[#071A15] text-white hover:bg-emerald-950 transition-colors border border-emerald-500/20"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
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
                        ? `bg-gradient-to-r from-emerald-700 via-teal-600 to-amber-500 animate-gradient text-white border-none shadow-sm shadow-emerald-700/25 ${
                            user.proStatus === "trial" ? "cursor-pointer" : ""
                          }`
                        : "bg-white text-stone-700 border-emerald-950/15 cursor-pointer hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800"
                    }`}
                  >
                    <Sparkles
                      className={`h-3 w-3 ${
                        user.subscriptionTier === "pro"
                          ? "text-amber-200 fill-amber-200/30"
                          : "text-emerald-600"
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
                  className="text-stone-700 hover:text-emerald-800 hover:bg-emerald-50 font-medium rounded-full"
                >
                  Sign In
                </Button>
              </SignInButton>
              <SignUpButton mode="modal">
                <Button variant="primary" className="rounded-full px-5">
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
