import React from "react";
import { ArrowRight, Star, Flame, Clock, Users } from "lucide-react";
import Image from "next/image";
import { SignUpButton } from "@clerk/nextjs";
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
    <div className="min-h-screen bg-[#FDFBF7] text-stone-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-28 sm:pt-32 pb-20 px-4">
        {/* Warm Culinary Ambient Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[480px] rounded-full bg-gradient-to-tr from-orange-200/45 via-amber-100/40 to-emerald-100/35 blur-3xl -z-10"
        />

        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-center gap-12 md:gap-20">
            {/* Text Content */}
            <div className="flex-1 text-center md:text-left animate-fade-up">
              <Badge
                variant="outline"
                className="border-2 border-orange-500/80 text-orange-700 bg-orange-50/90 text-sm font-bold mb-6 uppercase tracking-wide shadow-xs"
              >
                <Flame className="mr-1 text-orange-600" />
                #1 AI Cooking Assistant
              </Badge>

              <h1 className="text-5xl sm:text-6xl md:text-8xl font-bold mb-6 leading-[0.95] tracking-tight">
                Turn your{" "}
                <span className="italic bg-gradient-to-r from-orange-600 via-amber-500 to-rose-500 bg-clip-text text-transparent underline decoration-4 decoration-orange-500/70 underline-offset-4">
                  leftovers
                </span>{" "}
                into <br />
                masterpieces.
              </h1>

              <p className="text-xl md:text-2xl text-stone-600 mb-10 max-w-lg mx-auto md:mx-0 font-light">
                Snap a photo of your fridge. We&apos;ll tell you what to cook.
                Save money, reduce waste, and eat better tonight.
              </p>

              <Link href="/dashboard" className="inline-block">
                <Button
                  size="xl"
                  variant="primary"
                  className="px-8 py-6 text-lg rounded-2xl group"
                >
                  Start Cooking Free{" "}
                  <ArrowRight className="ml-2 w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
                </Button>
              </Link>

              <p className="mt-6 text-sm text-stone-500">
                <span className="font-bold text-stone-900">10k+ cooks</span>{" "}
                joined last month
              </p>
            </div>

            {/* Hero Image */}
            <Card className="relative aspect-square md:aspect-4/5 rounded-3xl border-2 border-stone-900/90 bg-stone-200 overflow-hidden py-0 shadow-2xl shadow-orange-900/10 animate-fade-up-delay-1">
              <Image
                src="/pasta-dish.png"
                alt="Delicious pasta dish"
                width={500}
                height={500}
                priority
                sizes="(max-width: 768px) 100vw, 500px"
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
              />

              {/* Floating Card */}
              <Card className="absolute bottom-6 left-6 right-6 rounded-2xl bg-white/95 backdrop-blur-md border border-stone-200 shadow-xl py-0 animate-float">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-bold text-lg">
                        Rustic Tomato Basil Pasta
                      </h3>
                      <div className="flex gap-0.5 mt-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className="w-3 h-3 fill-orange-500 text-orange-500"
                          />
                        ))}
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className="border-2 border-green-700 bg-green-50 text-green-700 font-bold"
                    >
                      98% MATCH
                    </Badge>
                  </div>
                  <div className="flex gap-4 text-xs text-stone-500 font-medium">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> 25 mins
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" /> 2 servings
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="py-12 border-y border-stone-800 bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center px-4">
          {SITE_STATS.map((stat, i) => (
            <div key={i} className="animate-fade-up">
              <div className="text-4xl font-bold mb-1 bg-gradient-to-r from-amber-200 via-orange-300 to-amber-100 bg-clip-text text-transparent">
                {stat.val}
              </div>
              <Badge
                variant="secondary"
                className="bg-transparent text-amber-400 text-sm uppercase tracking-wider font-medium border-none"
              >
                {stat.label}
              </Badge>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="mb-16 animate-fade-up">
            <h2 className="text-5xl md:text-6xl font-bold mb-4">
              Your Smart Kitchen
            </h2>
            <p className="text-stone-600 text-xl font-light">
              Everything you need to master your meal prep.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {FEATURES.map((feature, index) => {
              const IconComponent = feature.icon;
              return (
                <Link
                  key={index}
                  href={feature.href || "/dashboard"}
                  className="block group"
                >
                  <Card className="h-full rounded-2xl border-2 border-stone-200/80 bg-white card-interactive group-hover:border-orange-500 group-hover:shadow-xl group-hover:shadow-orange-500/10 py-0 cursor-pointer">
                    <CardContent className="p-8">
                      <div className="flex justify-between items-start mb-6">
                        <div className="rounded-xl border border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 p-3 text-orange-600 group-hover:border-orange-500 group-hover:from-orange-500 group-hover:to-amber-500 group-hover:text-white transition-all duration-300">
                          <IconComponent className="w-6 h-6" />
                        </div>
                        <Badge
                          variant="secondary"
                          className="text-xs font-mono bg-emerald-50 text-emerald-700 uppercase tracking-wide border border-emerald-200"
                        >
                          {feature.limit}
                        </Badge>
                      </div>
                      <h3 className="text-2xl font-bold mb-3 group-hover:text-orange-600 transition-colors">
                        {feature.title}
                      </h3>
                      <p className="text-stone-600 text-lg font-light">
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

      {/* How It Works */}
      <section className="py-24 px-4 border-y border-stone-800 bg-gradient-to-br from-stone-900 via-stone-900 to-orange-950/60 text-stone-50">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-5xl md:text-6xl font-bold mb-16 animate-fade-up">
            Cook in 3 Steps
          </h2>

          <div className="space-y-12">
            {HOW_IT_WORKS_STEPS.map((item, i) => (
              <div key={i} className="group">
                <div className="flex gap-6 items-start">
                  <Badge
                    variant="outline"
                    className="text-6xl font-bold bg-gradient-to-b from-orange-400 to-amber-500 bg-clip-text text-transparent border-none p-0 h-auto transition-transform duration-300 group-hover:scale-110"
                  >
                    {item.step}
                  </Badge>
                  <div>
                    <h3 className="text-2xl font-bold mb-3 group-hover:text-amber-300 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-lg text-stone-400 font-light">
                      {item.desc}
                    </p>
                  </div>
                </div>
                {i < HOW_IT_WORKS_STEPS.length - 1 && (
                  <hr className="my-8 border-stone-800" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing - Now Using Component */}
      <section className="py-24 px-4">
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
