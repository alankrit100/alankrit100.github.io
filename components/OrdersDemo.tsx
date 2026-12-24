"use client";
import { useEffect, useRef } from "react";
import { reducedMotion, useSeen } from "./useSeen";

const TOTAL = 700;

/** One dot per order, filling up as the campaign runs. */
export default function OrdersDemo() {
  const [ref, seen] = useSeen<HTMLDivElement>(0.35);
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    let raf = 0;
    let filled = 0;
    const draw = () => {
      const w = c.clientWidth;
      const cols = w > 420 ? 35 : 25;
      const gap = w / cols;
      const h = (TOTAL / cols) * gap;
      const dpr = Math.min(devicePixelRatio, 2);
      if (c.width !== Math.round(w * dpr)) {
        c.style.height = `${h}px`;
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < TOTAL; i++) {
        const on = i < filled;
        ctx.fillStyle = on ? "#ff5a2e" : "#2a3441";
        ctx.beginPath();
        ctx.arc((i % cols) * gap + gap / 2, Math.floor(i / cols) * gap + gap / 2, on ? gap * 0.32 : gap * 0.2, 0, 7);
        ctx.fill();
      }
      if (count.current) count.current.textContent = String(filled);
    };
    if (seen) {
      if (reducedMotion()) filled = TOTAL;
      else {
        const t0 = performance.now();
        const tick = (now: number) => {
          const t = Math.max(0, Math.min(1, (now - t0) / 2600));
          filled = Math.round(TOTAL * (1 - Math.pow(1 - t, 3)));
          draw();
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }
    }
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(c);
    return () => (cancelAnimationFrame(raf), ro.disconnect());
  }, [seen]);

  return (
    <div className="demo" ref={ref}>
      <p className="demo-title">One dot is one order</p>
      <canvas ref={canvas} className="orders" role="img" aria-label="700 dots, one for each order" />
      <div className="demo-foot"><span><b className="count" ref={count}>700</b> orders, and a few more</span></div>
    </div>
  );
}
