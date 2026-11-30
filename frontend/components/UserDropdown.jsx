/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { UserButton } from "@clerk/nextjs";
import { Refrigerator, Cookie, ShoppingCart } from "lucide-react";
import React, { useState, useEffect } from "react";

const UserDropdown = () => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="w-8 h-8 rounded-full bg-stone-200" />;
  }

  return (
    <UserButton>
      <UserButton.MenuItems>
        <UserButton.Link
          label="My Recipes"
          labelIcon={<Cookie size={16} />}
          href="/recipes"
        />
        <UserButton.Link
          label="My Pantry"
          labelIcon={<Refrigerator size={16} />}
          href="/pantry"
        />
        <UserButton.Link
          label="Grocery List"
          labelIcon={<ShoppingCart size={16} />}
          href="/grocery"
        />
        <UserButton.Action label="manageAccount" />
      </UserButton.MenuItems>
    </UserButton>
  );
};

export default UserDropdown;
