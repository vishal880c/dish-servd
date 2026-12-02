"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import PricingSection from "./PricingSection";

export default function PricingModal({
  subscriptionTier = "free",
  isOwner = false,
  proStatus = "free",
  trialDaysLeft = 0,
  proRequestStatus = "none",
  children,
}) {
  const [isOpen, setIsOpen] = useState(false);

  // Allow opening for free/expired users and trial users; owner/paid/approved don't need to upgrade
  const canOpen =
    !isOwner &&
    proStatus !== "paid" &&
    proStatus !== "approved" &&
    (subscriptionTier === "free" || proStatus === "trial");

  return (
    <Dialog open={isOpen} onOpenChange={canOpen ? setIsOpen : undefined}>
      <DialogTrigger asChild disabled={!canOpen}>
        {children}
      </DialogTrigger>

      <DialogContent className="p-6 sm:p-8 pt-4 sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogTitle />
        <div>
          <PricingSection
            subscriptionTier={subscriptionTier}
            isOwner={isOwner}
            proStatus={proStatus}
            trialDaysLeft={trialDaysLeft}
            proRequestStatus={proRequestStatus}
            isModal={true}
            onClose={() => setIsOpen(false)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
