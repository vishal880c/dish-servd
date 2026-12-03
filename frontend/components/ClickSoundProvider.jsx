"use client";

import { useEffect, useRef } from "react";

/**
 * Plays a crisp, zero-latency Web Audio API tactile click sound whenever the user
 * taps or clicks any interactive button, link, or card across the app.
 */
export default function ClickSoundProvider() {
  const audioCtxRef = useRef(null);

  useEffect(() => {
    const playClick = () => {
      try {
        if (localStorage.getItem("servd_sound_enabled") === "false") return;

        const AudioCtx =
          window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;

        if (ctx.state === "suspended") {
          ctx.resume();
        }

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        // Soft warm pop/click envelope (~35ms)
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.035);

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.04);
      } catch {
        // Ignore audio errors on restricted devices
      }
    };

    const handlePointerDown = (e) => {
      const target = e.target?.closest?.(
        'button, a, [role="button"], input[type="submit"], [data-slot="button"]'
      );
      if (!target || target.disabled) return;
      playClick();
    };

    document.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  return null;
}
