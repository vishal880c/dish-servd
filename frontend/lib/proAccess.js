export const OWNER_EMAIL = "vishalkr3r@gmail.com";
export const PRO_TRIAL_DAYS = 7;
export const PRO_TRIAL_MS = PRO_TRIAL_DAYS * 24 * 60 * 60 * 1000;

/**
 * Returns the primary lowercase email string for a Clerk user object.
 */
export function getUserPrimaryEmail(user) {
  const primary = user?.emailAddresses?.find(
    (e) => e.id === user?.primaryEmailAddressId
  )?.emailAddress;
  return (primary || user?.emailAddresses?.[0]?.emailAddress || "")
    .trim()
    .toLowerCase();
}

/**
 * Checks whether any email attached to the Clerk user belongs to the app owner.
 */
export function hasOwnerEmail(user) {
  if (!user?.emailAddresses?.length) return false;
  return user.emailAddresses.some(
    (entry) => entry.emailAddress?.trim().toLowerCase() === OWNER_EMAIL
  );
}

/**
 * Evaluates Pro Chef access rules:
 * 1. Owner (vishalkr3r@gmail.com) gets Pro Chef free forever.
 * 2. Paid plan holders and owner-approved users get Pro Chef.
 * 3. Regular Gmail users get a one-time 7-day Pro Chef trial starting at account creation/first login.
 * 4. After 7 days, access reverts to free until the user subscribes or gets owner permission.
 */
export function evaluateProAccess(clerkUser, hasPaidClerkPlan = false) {
  if (!clerkUser) {
    return {
      subscriptionTier: "free",
      isPro: false,
      isOwner: false,
      proStatus: "free",
      trialDaysLeft: 0,
      trialStartedAt: null,
      proApproved: false,
      proRequestStatus: "none",
    };
  }

  if (hasOwnerEmail(clerkUser)) {
    return {
      subscriptionTier: "pro",
      isPro: true,
      isOwner: true,
      proStatus: "owner",
      trialDaysLeft: null,
      trialStartedAt: null,
      proApproved: true,
      proRequestStatus: "approved",
    };
  }

  const proApproved = clerkUser.publicMetadata?.proApproved === true;
  if (hasPaidClerkPlan || proApproved) {
    return {
      subscriptionTier: "pro",
      isPro: true,
      isOwner: false,
      proStatus: hasPaidClerkPlan ? "paid" : "approved",
      trialDaysLeft: null,
      trialStartedAt: Number(
        clerkUser.publicMetadata?.trialStartedAt || clerkUser.createdAt || Date.now()
      ),
      proApproved,
      proRequestStatus: "approved",
    };
  }

  const trialStartedAt = Number(
    clerkUser.publicMetadata?.trialStartedAt || clerkUser.createdAt || Date.now()
  );
  const elapsedMs = Math.max(0, Date.now() - trialStartedAt);
  const trialActive = elapsedMs < PRO_TRIAL_MS;
  const trialDaysLeft = trialActive
    ? Math.max(1, Math.ceil((PRO_TRIAL_MS - elapsedMs) / (24 * 60 * 60 * 1000)))
    : 0;

  return {
    subscriptionTier: trialActive ? "pro" : "free",
    isPro: trialActive,
    isOwner: false,
    proStatus: trialActive ? "trial" : "expired",
    trialDaysLeft,
    trialStartedAt,
    proApproved: false,
    proRequestStatus: clerkUser.publicMetadata?.proRequestStatus || "none",
  };
}
