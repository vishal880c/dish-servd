import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { auth, currentUser, clerkClient } from "@clerk/nextjs/server";
import { isStrapiEnabled, strapiFetch } from "@/lib/strapi";
import { evaluateProAccess, getUserPrimaryEmail } from "@/lib/proAccess";

/**
 * Resolves the signed-in user once per React server request, applies 7-day/owner Pro rules,
 * and optionally syncs with Strapi.
 */
export const checkUser = cache(async () => {
  try {
    const user = await currentUser();

    if (!user) {
      return null;
    }

    let hasPaidClerkPlan = false;
    if (!user.publicMetadata?.proApproved) {
      try {
        const authObj = await auth();
        if (typeof authObj?.has === "function") {
          hasPaidClerkPlan = Boolean(authObj.has({ plan: "pro" }));
        }
      } catch (authError) {
        unstable_rethrow(authError);
        console.warn("Could not check Clerk billing plan:", authError.message);
      }
    }

    const access = evaluateProAccess(user, hasPaidClerkPlan);

    // Lock the 7-day trial start date onto the user's Clerk metadata once
    if (
      !access.isOwner &&
      !user.publicMetadata?.trialStartedAt &&
      access.trialStartedAt
    ) {
      try {
        const client = await clerkClient();
        await client.users.updateUserMetadata(user.id, {
          publicMetadata: {
            ...(user.publicMetadata || {}),
            trialStartedAt: access.trialStartedAt,
          },
        });
      } catch (metaErr) {
        console.warn("Could not persist trialStartedAt:", metaErr.message);
      }
    }

    const email = getUserPrimaryEmail(user);
    const username =
      user.username || (email ? email.split("@")[0] : "user");

    const fallbackUser = {
      id: 1,
      clerkId: user.id,
      username,
      email,
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      imageUrl: user.imageUrl || "",
      subscriptionTier: access.subscriptionTier,
      isOwner: access.isOwner,
      proStatus: access.proStatus,
      trialDaysLeft: access.trialDaysLeft,
      proRequestStatus: access.proRequestStatus,
    };

    if (!isStrapiEnabled()) {
      return fallbackUser;
    }

    try {
      const existingUserResponse = await strapiFetch(
        `/api/users?filters[clerkId][$eq]=${user.id}`,
        { cache: "no-store" }
      );

      if (!existingUserResponse.ok) {
        return fallbackUser;
      }

      const existingUserData = await existingUserResponse.json();

      if (existingUserData.length > 0) {
        const existingUser = existingUserData[0];

        if (existingUser.subscriptionTier !== access.subscriptionTier) {
          await strapiFetch(`/api/users/${existingUser.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ subscriptionTier: access.subscriptionTier }),
          });
        }

        return {
          ...existingUser,
          subscriptionTier: access.subscriptionTier,
          isOwner: access.isOwner,
          proStatus: access.proStatus,
          trialDaysLeft: access.trialDaysLeft,
          proRequestStatus: access.proRequestStatus,
        };
      }

      const rolesResponse = await strapiFetch("/api/users-permissions/roles");
      if (!rolesResponse.ok) {
        return fallbackUser;
      }

      const rolesData = await rolesResponse.json();
      const authenticatedRole = rolesData?.roles?.find(
        (role) => role.type === "authenticated"
      );

      if (!authenticatedRole) {
        return fallbackUser;
      }

      const userData = {
        username,
        email,
        password: `clerk_managed_${user.id}_${Date.now()}`,
        confirmed: true,
        blocked: false,
        role: authenticatedRole.id,
        clerkId: user.id,
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        imageUrl: user.imageUrl || "",
        subscriptionTier: access.subscriptionTier,
      };

      const newUserResponse = await strapiFetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData),
      });

      if (!newUserResponse.ok) {
        return fallbackUser;
      }

      const newUser = await newUserResponse.json();
      return {
        ...(newUser || fallbackUser),
        subscriptionTier: access.subscriptionTier,
        isOwner: access.isOwner,
        proStatus: access.proStatus,
        trialDaysLeft: access.trialDaysLeft,
        proRequestStatus: access.proRequestStatus,
      };
    } catch (strapiError) {
      console.warn("⚠️ Strapi sync warning in checkUser:", strapiError.message);
      return fallbackUser;
    }
  } catch (globalError) {
    unstable_rethrow(globalError);
    console.error("❌ Unexpected error in checkUser:", globalError.message);
    return null;
  }
});
