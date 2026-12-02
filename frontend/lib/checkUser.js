import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { isStrapiEnabled, strapiFetch } from "@/lib/strapi";

/**
 * Resolves the signed-in user once per React server request and optionally syncs with Strapi.
 */
export const checkUser = cache(async () => {
  try {
    const user = await currentUser();

    if (!user) {
      return null;
    }

    // Check if user has Pro plan safely
    let subscriptionTier = "free";
    if (
      user.publicMetadata?.subscriptionTier === "pro" ||
      user.unsafeMetadata?.subscriptionTier === "pro"
    ) {
      subscriptionTier = "pro";
    } else {
      try {
        const authObj = await auth();
        if (typeof authObj?.has === "function") {
          subscriptionTier = authObj.has({ plan: "pro" }) ? "pro" : "free";
        }
      } catch (authError) {
        unstable_rethrow(authError);
        console.warn("Could not check Clerk billing plan:", authError.message);
      }
    }

    const email = user.emailAddresses?.[0]?.emailAddress || "";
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
      subscriptionTier,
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

        const effectiveTier =
          subscriptionTier === "pro" || existingUser.subscriptionTier === "pro"
            ? "pro"
            : "free";

        if (subscriptionTier === "pro" && existingUser.subscriptionTier !== "pro") {
          await strapiFetch(`/api/users/${existingUser.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ subscriptionTier: "pro" }),
          });
        }

        return { ...existingUser, subscriptionTier: effectiveTier };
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
        subscriptionTier,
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
      return newUser || fallbackUser;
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
