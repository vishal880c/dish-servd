"use client";

import { useEffect } from "react";
import Link from "next/link";

function isStaleBuildError(error) {
  const msg = String(error?.message || error || "");
  return (
    msg.includes("ChunkLoadError") ||
    msg.includes("Loading chunk") ||
    msg.includes("Failed to find Server Action") ||
    msg.includes("dynamically imported module")
  );
}

export default function AppError({ error, reset }) {
  useEffect(() => {
    console.error("App client error caught by boundary:", error);
    if (typeof window !== "undefined" && isStaleBuildError(error)) {
      const key = "servd_chunk_reload_at";
      const lastReload = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - lastReload > 15000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    }
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-20 bg-[#F3F7F4]">
      <div className="max-w-md w-full bg-white rounded-3xl border border-emerald-950/10 p-8 text-center shadow-lg">
        <h2 className="text-2xl font-bold text-[#071A15] mb-2">
          Page needed a quick refresh
        </h2>
        <p className="text-sm text-stone-600 mb-6">
          Something went out of sync while loading this view. Reloading usually
          fixes it right away.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer"
          >
            Reload Page
          </button>
          <button
            type="button"
            onClick={() => reset?.()}
            className="px-5 py-2.5 rounded-full border border-stone-300 hover:bg-stone-50 text-stone-700 text-sm font-semibold cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded-full border border-emerald-200 hover:bg-emerald-50 text-emerald-800 text-sm font-semibold"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
