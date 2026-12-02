"use server";

import { currentUser, clerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { isStrapiEnabled, strapiFetch } from "@/lib/strapi";
import {
  evaluateProAccess,
  getUserPrimaryEmail,
  hasOwnerEmail,
} from "@/lib/proAccess";

/**
 * Allows a regular user to request Pro Chef verification/permission from the app owner.
 * Never grants permanent Pro access directly without a paid plan or owner approval.
 */
export async function requestProAccessAction() {
  try {
    const user = await currentUser();
    if (!user) {
      return {
        success: false,
        error: "Please sign in to request Pro Chef access",
      };
    }

    if (hasOwnerEmail(user)) {
      return {
        success: true,
        message: "You are the owner—Pro Chef is already free forever on your account!",
      };
    }

    const client = await clerkClient();
    await client.users.updateUserMetadata(user.id, {
      publicMetadata: {
        ...(user.publicMetadata || {}),
        proRequestStatus: "pending",
        proRequestedAt: new Date().toISOString(),
      },
    });

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/pantry");
    revalidatePath("/recipe");

    return {
      success: true,
      message:
        "Verification request sent! The owner (vishalkr3r@gmail.com) can now approve your Gmail account for Pro Chef.",
    };
  } catch (error) {
    console.error("Error in requestProAccessAction:", error);
    return {
      success: false,
      error: error.message || "Failed to send verification request",
    };
  }
}

/**
 * Lists all registered users and their trial/Pro permission status (owner-only).
 */
export async function getAllUsersForAdminAction() {
  try {
    const admin = await currentUser();
    if (!admin || !hasOwnerEmail(admin)) {
      return { success: false, error: "Forbidden: Owner access required", users: [] };
    }

    const client = await clerkClient();
    const response = await client.users.getUserList({ limit: 100 });
    const users = (response?.data || []).map((u) => {
      const access = evaluateProAccess(u, false);
      return {
        id: u.id,
        email: getUserPrimaryEmail(u),
        name:
          [u.firstName, u.lastName].filter(Boolean).join(" ") ||
          u.username ||
          "User",
        imageUrl: u.imageUrl || "",
        createdAt: u.createdAt,
        isOwner: access.isOwner,
        proStatus: access.proStatus,
        trialDaysLeft: access.trialDaysLeft,
        proApproved: access.proApproved,
        proRequestStatus: access.proRequestStatus,
      };
    });

    return { success: true, users };
  } catch (error) {
    console.error("Error in getAllUsersForAdminAction:", error);
    return {
      success: false,
      error: error.message || "Failed to load users",
      users: [],
    };
  }
}

/**
 * Approves or revokes permanent Pro Chef permission for a specific Clerk user (owner-only).
 */
export async function setUserProPermissionAction(targetUserId, approved) {
  try {
    const admin = await currentUser();
    if (!admin || !hasOwnerEmail(admin)) {
      return { success: false, error: "Forbidden: Only vishalkr3r@gmail.com can grant Pro permission" };
    }

    if (!targetUserId) {
      return { success: false, error: "Target user ID is required" };
    }

    const client = await clerkClient();
    const targetUser = await client.users.getUser(targetUserId);

    if (hasOwnerEmail(targetUser)) {
      return { success: false, error: "Owner account always retains free Pro Chef access" };
    }

    const nextTier = approved ? "pro" : "free";
    await client.users.updateUserMetadata(targetUserId, {
      publicMetadata: {
        ...(targetUser.publicMetadata || {}),
        proApproved: Boolean(approved),
        proRequestStatus: approved ? "approved" : "revoked",
        subscriptionTier: nextTier,
        proUpdatedAt: new Date().toISOString(),
      },
    });

    if (isStrapiEnabled()) {
      try {
        const res = await strapiFetch(
          `/api/users?filters[clerkId][$eq]=${targetUserId}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const userData = await res.json();
          if (userData?.length > 0) {
            await strapiFetch(`/api/users/${userData[0].id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ subscriptionTier: nextTier }),
            });
          }
        }
      } catch (strapiError) {
        console.warn("Strapi sync skipped:", strapiError.message);
      }
    }

    revalidatePath("/admin");
    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/pantry");
    revalidatePath("/recipe");

    return {
      success: true,
      message: approved
        ? "Pro Chef permission granted!"
        : "Pro Chef permission revoked.",
    };
  } catch (error) {
    console.error("Error in setUserProPermissionAction:", error);
    return {
      success: false,
      error: error.message || "Failed to update Pro permission",
    };
  }
}
