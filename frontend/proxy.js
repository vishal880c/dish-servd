import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import arcjet, { shield, detectBot } from "@arcjet/next";

const isProtectedRoute = createRouteMatcher([
  "/recipes",
  "/pantry(.*)",
  "/admin(.*)",
]);

const hasValidArcjetKey = Boolean(
  process.env.ARCJET_KEY &&
    !process.env.ARCJET_KEY.startsWith("your-") &&
    process.env.ARCJET_KEY !== "ajkey_dummy_dev_key"
);

// Arcjet global protection (only active when valid key is provided)
const aj = hasValidArcjetKey
  ? arcjet({
      key: process.env.ARCJET_KEY,
      rules: [
        shield({
          mode: process.env.NODE_ENV === "production" ? "LIVE" : "DRY_RUN",
        }),
        detectBot({
          mode: process.env.NODE_ENV === "production" ? "LIVE" : "DRY_RUN",
          allow: [
            "CATEGORY:SEARCH_ENGINE",
            "CATEGORY:PREVIEW",
            "CATEGORY:MONITOR",
          ],
        }),
      ],
    })
  : null;

export default clerkMiddleware(async (auth, req) => {
  // Apply Arcjet protection only if Arcjet key is properly configured
  if (aj) {
    try {
      const decision = await aj.protect(req);
      if (decision.isDenied()) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } catch (arcjetError) {
      console.warn("⚠️ Arcjet protection bypassed due to error:", arcjetError.message);
    }
  }

  // Only enforce Clerk authentication on protected routes so public routes stay fast
  if (isProtectedRoute(req)) {
    const { userId } = await auth();
    if (!userId) {
      const signInUrl = new URL("/sign-in", req.url);
      signInUrl.searchParams.set("redirect_url", req.url);
      return NextResponse.redirect(signInUrl);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
