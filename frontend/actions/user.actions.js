"use server";

import { currentUser, clerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;

// Upgrade current user to Pro in Clerk metadata and Strapi
export async function upgradeToProAction() {
  try {
    const user = await currentUser();
    if (!user) {
      return {
        success: false,
        error: "Please sign in to upgrade to Pro",
      };
    }

    // 1. Update user metadata directly in Clerk
    try {
      const client = await clerkClient();
      await client.users.updateUserMetadata(user.id, {
        publicMetadata: {
          subscriptionTier: "pro",
        },
      });
    } catch (clerkError) {
      console.warn("Could not update Clerk metadata:", clerkError.message);
    }

    // 2. Sync to Strapi if token and URL are available (graceful fallback)
    if (STRAPI_API_TOKEN && STRAPI_API_TOKEN !== "your-strapi-api-token-here") {
      try {
        const res = await fetch(
          `${STRAPI_URL}/api/users?filters[clerkId][$eq]=${user.id}`,
          {
            headers: {
              Authorization: `Bearer ${STRAPI_API_TOKEN}`,
            },
            cache: "no-store",
          }
        );

        if (res.ok) {
          const userData = await res.json();
          if (userData && userData.length > 0) {
            const strapiUserId = userData[0].id;
            await fetch(`${STRAPI_URL}/api/users/${strapiUserId}`, {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${STRAPI_API_TOKEN}`,
              },
              body: JSON.stringify({ subscriptionTier: "pro" }),
            });
          }
        }
      } catch (strapiError) {
        console.warn("Strapi sync skipped or unavailable:", strapiError.message);
      }
    }

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/pantry");
    revalidatePath("/recipe");

    return {
      success: true,
      message: "🎉 You are now upgraded to Pro Chef!",
    };
  } catch (error) {
    console.error("Error in upgradeToProAction:", error);
    return {
      success: false,
      error: error.message || "Failed to upgrade",
    };
  }
}
