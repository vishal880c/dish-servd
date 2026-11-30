import arcjet, { shield, tokenBucket, detectBot } from "@arcjet/next";

const arcjetKey = process.env.ARCJET_KEY && !process.env.ARCJET_KEY.startsWith("your-")
  ? process.env.ARCJET_KEY
  : "ajkey_dummy_dev_key";

const ruleMode = process.env.NODE_ENV === "production" ? "LIVE" : "DRY_RUN";

// Base Arcjet instance with global protections
export const aj = arcjet({
  key: arcjetKey,
  rules: [
    // Shield WAF - protect against common attacks
    shield({
      mode: ruleMode,
    }),

    // Bot protection - allow search engines only
    detectBot({
      mode: ruleMode,
      allow: ["CATEGORY:SEARCH_ENGINE"],
    }),
  ],
});

// Free tier pantry scan limits (10 scans per month)
export const freePantryScans = aj.withRule(
  tokenBucket({
    mode: ruleMode,
    characteristics: ["userId"], // Track by Clerk user ID
    refillRate: 10, // 10 tokens
    interval: "30d", // per month (30 days)
    capacity: 10, // max 10 tokens
  })
);

// Free tier meal recommendations (5 per month)
export const freeMealRecommendations = aj.withRule(
  tokenBucket({
    mode: ruleMode,
    characteristics: ["userId"],
    refillRate: 5,
    interval: "30d",
    capacity: 5,
  })
);

// Pro tier - effectively unlimited (very high limits)
export const proTierLimit = aj.withRule(
  tokenBucket({
    mode: ruleMode,
    characteristics: ["userId"],
    refillRate: 1000,
    interval: "1d",
    capacity: 1000,
  })
);
