"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error("Global app error:", error);
    const msg = String(error?.message || error || "");
    if (
      typeof window !== "undefined" &&
      (msg.includes("ChunkLoadError") ||
        msg.includes("Loading chunk") ||
        msg.includes("Failed to find Server Action") ||
        msg.includes("dynamically imported module"))
    ) {
      const key = "servd_global_reload_at";
      const last = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - last > 15000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    }
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-[#F3F7F4] text-[#071A15] p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-stone-200 p-8 text-center shadow-lg">
          <h2 className="text-2xl font-bold mb-2">
            Something needed a refresh
          </h2>
          <p className="text-sm text-stone-600 mb-6">
            An unexpected error occurred while loading Dish-Servd.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              Reload App
            </button>
            <button
              type="button"
              onClick={() => reset?.()}
              className="px-5 py-2.5 rounded-full border border-stone-300 text-stone-700 text-sm font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
