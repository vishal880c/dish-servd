"use client";

import React, { useState } from "react";
import { Check, Loader2, Clock, ShieldCheck } from "lucide-react";
import { Show, SignInButton } from "@clerk/nextjs";
import { CheckoutButton } from "@clerk/nextjs/experimental";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { requestProAccessAction } from "@/actions/user.actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default function PricingSection({
  subscriptionTier = "free",
  isOwner = false,
  proStatus = "free",
  trialDaysLeft = 0,
  proRequestStatus = "none",
}) {
  const [requesting, setRequesting] = useState(false);
  const [localRequestStatus, setLocalRequestStatus] = useState(proRequestStatus);
  const router = useRouter();

  const planId = process.env.NEXT_PUBLIC_CLERK_PRO_PLAN_ID;
  const hasValidPlanId =
    typeof planId === "string" &&
    planId.startsWith("cplan_") &&
    !planId.includes("your_") &&
    !planId.includes("actual");

  const handleRequestPermission = async () => {
    try {
      setRequesting(true);
      const res = await requestProAccessAction();
      if (res?.success) {
        setLocalRequestStatus("pending");
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res?.error || "Failed to send verification request");
      }
    } catch (err) {
      toast.error("Request failed: " + (err.message || "An error occurred"));
    } finally {
      setRequesting(false);
    }
  };

  const hasPermanentPro =
    isOwner || proStatus === "paid" || proStatus === "approved";

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-12 text-center md:text-left">
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Membership Plans
        </span>
        <h2 className="text-4xl md:text-5xl font-bold mt-2 mb-3 text-[#071A15]">
          Simple, Transparent Pricing
        </h2>
        <p className="text-base md:text-lg text-stone-600 font-normal">
          7-day free Pro Chef trial per Gmail account. Subscribe or get owner
          verification to continue after 7 days.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* Free Plan */}
        <Card className="rounded-3xl border border-emerald-950/15 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-3xl font-bold text-[#071A15]">
              Sous Chef
            </CardTitle>
            <div className="text-5xl font-bold text-[#071A15]">
              $0
              <span className="text-lg font-normal text-stone-400">/mo</span>
            </div>
            <CardDescription className="text-stone-600 font-normal text-base">
              Includes 7-day Pro Chef trial for new Gmail accounts.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <ul className="space-y-4">
              {[
                "7-day free Pro Chef trial (1 Gmail)",
                "10 pantry scans per month after trial",
                "5 AI meal recommendations after trial",
                "Standard Recipes",
              ].map((item, i) => (
                <li key={i} className="flex gap-3 text-stone-700">
                  <Check className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>

          <CardFooter className="mt-auto">
            <Link href="/dashboard" className="w-full">
              <Button
                variant="outline"
                className="w-full rounded-full border-2 border-emerald-900/15 hover:bg-emerald-50 hover:text-emerald-800"
              >
                Get Started
              </Button>
            </Link>
          </CardFooter>
        </Card>

        {/* Pro Plan */}
        <Card className="relative rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-[#071A15] via-[#0B251E] to-[#13382E] text-white shadow-2xl shadow-emerald-950/20 overflow-hidden">
          <Badge className="absolute top-0 right-0 rounded-none rounded-bl-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-[#071A15] font-bold uppercase tracking-wide border-none px-4 py-1.5">
            {proStatus === "trial"
              ? `${trialDaysLeft}D TRIAL LEFT`
              : isOwner
              ? "OWNER FREE"
              : "MOST POPULAR"}
          </Badge>

          <CardHeader>
            <CardTitle className="text-3xl font-bold text-white">
              Head Chef (Pro Chef)
            </CardTitle>
            <div className="text-5xl font-bold text-amber-300">
              $7.99
              <span className="text-lg font-normal text-emerald-200/60">/mo</span>
            </div>
            <CardDescription className="text-emerald-100/75 font-light text-base">
              Free for 7 days per Gmail. Paid plan or owner permission required
              afterwards.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <ul className="space-y-4">
              {[
                "Unlimited pantry scans",
                "Unlimited AI recipes",
                "Priority Support",
                "Recipes with Nutritional analysis",
                "Chef's Tips & Tricks",
                "Ingredient Substitutions",
              ].map((item, i) => (
                <li key={i} className="flex gap-3 text-emerald-50">
                  <Badge className="bg-emerald-500/25 p-1 rounded-full h-6 w-6 flex items-center justify-center border border-emerald-400/30">
                    <Check className="h-4 w-4 text-amber-300" />
                  </Badge>
                  <span className="font-medium">{item}</span>
                </li>
              ))}
            </ul>

            {proStatus === "trial" && (
              <div className="mt-5 p-3 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-200 text-xs flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0 text-amber-300" />
                <span>
                  Your 7-day free trial has <strong>{trialDaysLeft} day(s)</strong>{" "}
                  remaining on this Gmail account.
                </span>
              </div>
            )}

            {proStatus === "expired" && (
              <div className="mt-5 p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs">
                Your 7-day free trial has ended. Subscribe to a Pro plan or request
                owner verification below to continue using Pro Chef.
              </div>
            )}
          </CardContent>

          <CardFooter className="flex flex-col gap-3">
            <Show when="signed-in">
              {hasPermanentPro ? (
                <Button
                  disabled
                  className="w-full rounded-full bg-amber-400 text-[#071A15] font-bold disabled:opacity-95 gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {isOwner
                    ? "Owner Pro Chef (Free Forever)"
                    : "Pro Chef Active"}
                </Button>
              ) : (
                <>
                  {hasValidPlanId && (
                    <CheckoutButton
                      planId={planId}
                      planPeriod="month"
                      newSubscriptionRedirectUrl="/dashboard"
                      checkoutProps={{
                        appearance: {
                          elements: {
                            drawerRoot: {
                              zIndex: 2000,
                            },
                          },
                        },
                      }}
                    >
                      <Button className="w-full rounded-full bg-amber-400 hover:bg-amber-300 text-[#071A15] font-bold">
                        Subscribe to Pro Plan ($7.99/mo)
                      </Button>
                    </CheckoutButton>
                  )}

                  <Button
                    type="button"
                    variant={hasValidPlanId ? "outline" : "default"}
                    disabled={
                      requesting || localRequestStatus === "pending"
                    }
                    onClick={handleRequestPermission}
                    className={`w-full rounded-full flex items-center justify-center gap-2 font-semibold ${
                      hasValidPlanId
                        ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
                        : "bg-amber-400 hover:bg-amber-300 text-[#071A15]"
                    }`}
                  >
                    {requesting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sending Verification Request...</span>
                      </>
                    ) : localRequestStatus === "pending" ? (
                      <span>⏳ Pending Owner Verification</span>
                    ) : (
                      <span>Request Permission from Owner</span>
                    )}
                  </Button>
                </>
              )}
            </Show>
            <Show when="signed-out">
              <SignInButton mode="modal">
                <Button className="w-full rounded-full bg-amber-400 hover:bg-amber-300 text-[#071A15] font-bold">
                  Sign in with Gmail (7-Day Free Trial)
                </Button>
              </SignInButton>
            </Show>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
