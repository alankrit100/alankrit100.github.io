"use client";
import { useEffect, useRef, useState } from "react";

/** True once the element has been scrolled into view. */
export function useSeen<T extends HTMLElement>(threshold = 0.4) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
