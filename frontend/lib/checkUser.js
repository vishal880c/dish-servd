import { auth, currentUser } from "@clerk/nextjs/server";

const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;

export const checkUser = async () => {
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

    if (!STRAPI_API_TOKEN || STRAPI_API_TOKEN === "your-strapi-api-token-here") {
      console.warn("⚠️ STRAPI_API_TOKEN not configured — using session user.");
      return fallbackUser;
    }

    try {
      // Check if user exists in Strapi
      const existingUserResponse = await fetch(
        `${STRAPI_URL}/api/users?filters[clerkId][$eq]=${user.id}`,
        {
          headers: {
            Authorization: `Bearer ${STRAPI_API_TOKEN}`,
          },
          cache: "no-store",
        }
      );

      if (!existingUserResponse.ok) {
        const errorText = await existingUserResponse.text();
        console.warn("Strapi response not ok, using session user:", errorText);
        return fallbackUser;
      }

      const existingUserData = await existingUserResponse.json();

      if (existingUserData.length > 0) {
        const existingUser = existingUserData[0];

        // User is Pro if set in Clerk OR set in Strapi Admin
        const effectiveTier =
          subscriptionTier === "pro" || existingUser.subscriptionTier === "pro"
            ? "pro"
            : "free";

        // Sync Clerk Pro purchase to Strapi if Clerk says pro
        if (subscriptionTier === "pro" && existingUser.subscriptionTier !== "pro") {
          await fetch(`${STRAPI_URL}/api/users/${existingUser.id}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${STRAPI_API_TOKEN}`,
            },
            body: JSON.stringify({ subscriptionTier: "pro" }),
          });
        }

        return { ...existingUser, subscriptionTier: effectiveTier };
      }

      // Get authenticated role
      const rolesResponse = await fetch(
        `${STRAPI_URL}/api/users-permissions/roles`,
        {
          headers: {
            Authorization: `Bearer ${STRAPI_API_TOKEN}`,
          },
        }
      );

      if (!rolesResponse.ok) {
        console.warn("Could not fetch Strapi roles, using session user.");
        return fallbackUser;
      }

      const rolesData = await rolesResponse.json();
      const authenticatedRole = rolesData?.roles?.find(
        (role) => role.type === "authenticated"
      );

      if (!authenticatedRole) {
        console.warn("Authenticated role not found in Strapi, using session user.");
        return fallbackUser;
      }

      // Create new user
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

      const newUserResponse = await fetch(`${STRAPI_URL}/api/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${STRAPI_API_TOKEN}`,
        },
        body: JSON.stringify(userData),
      });

      if (!newUserResponse.ok) {
        console.warn("Error creating user in Strapi, using session user.");
        return fallbackUser;
      }

      const newUser = await newUserResponse.json();
      return newUser || fallbackUser;
    } catch (strapiError) {
      console.warn("⚠️ Strapi sync warning in checkUser:", strapiError.message);
      return fallbackUser;
    }
  } catch (globalError) {
    console.error("❌ Unexpected error in checkUser:", globalError.message);
    return null;
  }
};
