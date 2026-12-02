"use server";

import { currentUser, clerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { isStrapiEnabled, strapiFetch } from "@/lib/strapi";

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

    // 2. Sync to Strapi if enabled (graceful bounded-timeout fallback)
    if (isStrapiEnabled()) {
      try {
        const res = await strapiFetch(
          `/api/users?filters[clerkId][$eq]=${user.id}`,
          { cache: "no-store" }
        );

        if (res.ok) {
          const userData = await res.json();
          if (userData && userData.length > 0) {
            const strapiUserId = userData[0].id;
            await strapiFetch(`/api/users/${strapiUserId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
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
