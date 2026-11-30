"use server";

import { currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;

// Upgrade current user to Pro in Strapi (Development / Instant Subscribe)
export async function upgradeToProAction() {
  try {
    const user = await currentUser();
    if (!user) {
      throw new Error("User not authenticated");
    }

    if (!STRAPI_API_TOKEN) {
      throw new Error("Strapi token not configured");
    }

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
      if (userData.length > 0) {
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

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/pantry");
    revalidatePath("/recipe");

    return {
      success: true,
      message: "🎉 Upgraded to Pro Chef successfully!",
    };
  } catch (error) {
    console.error("Error in upgradeToProAction:", error);
    throw new Error(error.message || "Failed to upgrade");
  }
}
