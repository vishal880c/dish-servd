import React from "react";
import { ArrowRight, Star, Flame, Clock, Users, Sparkles } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { checkUser } from "@/lib/checkUser";
import { SITE_STATS, FEATURES, HOW_IT_WORKS_STEPS } from "@/lib/data";
import PricingSection from "@/components/PricingSection";
import Link from "next/link";

export default async function LandingPage() {
  const user = await checkUser();
  const subscriptionTier = user?.subscriptionTier || "free";
  const isOwner = Boolean(user?.isOwner);
  const proStatus = user?.proStatus || "free";
  const trialDaysLeft = user?.trialDaysLeft ?? 0;
  const proRequestStatus = user?.proRequestStatus || "none";

  return (
    <div className="min-h-screen bg-[#F3F7F4] text-[#0B1915]">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-24 sm:pt-32 pb-16 sm:pb-24 px-4">
        {/* Botanical Emerald & Honey Gold Ambient Glow (CSS radial, zero GPU blur cost) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[920px] h-[520px] -z-10"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(16, 185, 129, 0.16) 0%, rgba(245, 158, 11, 0.10) 45%, transparent 75%)",
          }}
        />

        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-12 items-center gap-12 lg:gap-16">
            {/* Text Content */}
            <div className="lg:col-span-7 text-center lg:text-left animate-fade-up">
              <Badge
                variant="outline"
                className="rounded-full border border-emerald-600/30 text-emerald-800 bg-emerald-50/90 px-4 py-1.5 text-xs font-bold mb-6 uppercase tracking-wider shadow-xs"
              >
                <Sparkles className="mr-1.5 w-3.5 h-3.5 text-amber-500" />
                AI Culinary Studio
              </Badge>

              <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold mb-5 sm:mb-6 leading-[1.02] sm:leading-[0.98] tracking-tight text-[#071A15]">
                Turn your{" "}
                <span className="italic bg-gradient-to-r from-emerald-700 via-teal-600 to-amber-600 bg-clip-text text-transparent">
                  leftovers
                </span>{" "}
                into <br className="hidden sm:block" />
                chef-worthy meals.
              </h1>

              <p className="text-lg sm:text-xl text-stone-600 mb-8 max-w-xl mx-auto lg:mx-0 font-normal leading-relaxed">
                Snap any food photo or fridge shelf. Servd detects real
                ingredients, builds custom recipes, and estimates grocery costs
                in Indian Rupees.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                <Link href="/dashboard" className="w-full sm:w-auto">
                  <Button
                    size="xl"
                    variant="primary"
                    className="w-full sm:w-auto px-8 py-6 text-base rounded-full group"
                  >
                    Start Cooking Free
                    <ArrowRight className="ml-2 w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
                  </Button>
                </Link>
                <Link href="/pantry" className="w-full sm:w-auto">
                  <Button
                    size="xl"
                    variant="outline"
                    className="w-full sm:w-auto px-7 py-6 text-base rounded-full border-2 border-emerald-900/15 bg-white/80 hover:bg-white"
                  >
                    Scan My Pantry
                  </Button>
                </Link>
              </div>

              {/* Inline Pill Highlights */}
              <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3 text-xs font-semibold text-emerald-950/75">
                <span className="px-3 py-1.5 rounded-full bg-white/80 border border-emerald-900/10">
                  10k+ Home Cooks
                </span>
                <span className="px-3 py-1.5 rounded-full bg-white/80 border border-emerald-900/10">
                  190+ World Cuisines
                </span>
                <span className="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
                  ★ 4.9 Rating
                </span>
              </div>
            </div>

            {/* Editorial Tilted Hero Card */}
            <div className="lg:col-span-5 relative animate-fade-up-delay-1">
              <div
                aria-hidden="true"
                className="hidden sm:block absolute inset-0 rounded-[2rem] bg-gradient-to-br from-emerald-700 to-teal-500 rotate-3 opacity-20 scale-[1.02]"
              />
              <Card className="relative aspect-square sm:aspect-4/5 rounded-[2rem] border border-emerald-950/15 bg-white overflow-hidden py-0 shadow-2xl shadow-emerald-950/15">
                <Image
                  src="/pasta-dish.png"
                  alt="Delicious pasta dish"
                  width={500}
                  height={500}
                  priority
                  sizes="(max-width: 768px) 100vw, 500px"
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                />

                {/* Dark Glass Floating Card */}
                <Card className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 rounded-2xl bg-[#071A15]/95 text-white border border-emerald-400/20 shadow-xl py-0 animate-float">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <div>
                        <h3 className="font-bold text-base sm:text-lg text-white">
                          Rustic Tomato Basil Pasta
                        </h3>
                        <div className="flex gap-0.5 mt-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className="w-3 h-3 fill-amber-400 text-amber-400"
                            />
                          ))}
                        </div>
                      </div>
                      <Badge className="rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-bold text-xs">
                        98% MATCH
                      </Badge>
                    </div>
                    <div className="flex gap-4 text-xs text-emerald-100/80 font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-400" /> 25 mins
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3 text-emerald-400" /> 2 servings
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Midnight Forest Stats Dock */}
      <section className="px-4 -mt-4 mb-12">
        <div className="max-w-5xl mx-auto rounded-3xl bg-gradient-to-r from-[#071A15] via-[#0C2921] to-[#071A15] border border-emerald-500/20 py-10 px-6 shadow-xl shadow-emerald-950/15">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {SITE_STATS.map((stat, i) => (
              <div key={i} className="animate-fade-up">
                <div className="text-3xl sm:text-4xl font-bold mb-1 bg-gradient-to-r from-amber-200 via-emerald-200 to-white bg-clip-text text-transparent">
                  {stat.val}
                </div>
                <div className="text-emerald-300/80 text-xs sm:text-sm uppercase tracking-wider font-semibold">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bento Features Grid */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-4 animate-fade-up">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                Smart Kitchen Suite
              </span>
              <h2 className="text-4xl md:text-5xl font-bold mt-2 text-[#071A15]">
                Designed for Everyday Cooks
              </h2>
            </div>
            <p className="text-stone-600 text-base md:text-lg max-w-md font-normal">
              From instant camera scans to full step-by-step voice & timer
              cooking mode.
            </p>
          </div>

          <div className="grid md:grid-cols-12 gap-5">
            {FEATURES.map((feature, index) => {
              const IconComponent = feature.icon;
              const isWide = index === 0 || index === 3;
              return (
                <Link
                  key={index}
                  href={feature.href || "/dashboard"}
                  className={`block group ${
                    isWide ? "md:col-span-7" : "md:col-span-5"
                  }`}
                >
                  <Card className="relative h-full rounded-3xl border border-emerald-950/10 bg-white card-interactive group-hover:border-emerald-500/50 group-hover:shadow-xl group-hover:shadow-emerald-900/10 py-0 overflow-hidden cursor-pointer">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-3 -bottom-6 text-8xl font-black text-emerald-950/[0.04] select-none"
                    >
                      0{index + 1}
                    </span>
                    <CardContent className="p-7 sm:p-8">
                      <div className="flex justify-between items-start mb-6">
                        <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 p-3.5 text-emerald-700 group-hover:from-emerald-700 group-hover:to-teal-600 group-hover:text-white transition-all duration-300">
                          <IconComponent className="w-6 h-6" />
                        </div>
                        <Badge
                          variant="secondary"
                          className="rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1"
                        >
                          {feature.limit}
                        </Badge>
                      </div>
                      <h3 className="text-2xl font-bold mb-2 text-[#071A15] group-hover:text-emerald-700 transition-colors">
                        {feature.title}
                      </h3>
                      <p className="text-stone-600 text-base font-normal">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Horizontal 3-Step Showcase */}
      <section className="py-12 px-4">
        <div className="max-w-6xl mx-auto rounded-[2rem] bg-gradient-to-br from-[#071A15] via-[#0B251E] to-[#13382E] text-white p-8 sm:p-12 md:p-16 border border-emerald-500/20 shadow-2xl shadow-emerald-950/20">
          <div className="mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
              How Servd Works
            </span>
            <h2 className="text-4xl md:text-5xl font-bold mt-2">
              Cook Smarter in 3 Steps
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {HOW_IT_WORKS_STEPS.map((item, i) => (
              <div
                key={i}
                className="rounded-3xl bg-white/[0.06] border border-white/10 p-7 hover:bg-white/[0.1] hover:border-amber-400/40 transition-all duration-300 group"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#071A15] font-black text-lg mb-5 group-hover:scale-110 transition-transform">
                  {item.step}
                </div>
                <h3 className="text-2xl font-bold mb-2 text-white group-hover:text-amber-300 transition-colors">
                  {item.title}
                </h3>
                <p className="text-base text-emerald-100/75 font-light">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 px-4">
        <PricingSection
          subscriptionTier={subscriptionTier}
          isOwner={isOwner}
          proStatus={proStatus}
          trialDaysLeft={trialDaysLeft}
          proRequestStatus={proRequestStatus}
        />
      </section>
    </div>
  );
}
