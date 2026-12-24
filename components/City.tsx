"use client";
import { useEffect, useRef } from "react";

/** Loads the 3D city after first paint. Until then the opening shows a plain drawn silhouette. */
export default function City() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop: (() => void) | undefined;
    let cancelled = false;

    Promise.all([import("@/lib/city-scene"), document.fonts.ready])
      .then(([{ createCity }]) => {
        if (cancelled) return;
        stop = createCity(canvas, { still, onReady: () => (canvas.dataset.ready = "true") });
      })
      .catch((e) => {
        canvas.dataset.failed = "true";
        console.warn("3D scene unavailable, using the plain background.", e);
      });

    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return <canvas ref={ref} className="city" aria-hidden="true" />;
}
