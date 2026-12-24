"use client";
import { useEffect, useRef } from "react";
import { reducedMotion } from "./useSeen";

type Box = { x: number; y: number; w: number; h: number };
/** Where a dot belongs right now. `s` is its progress along a loop, so it can restart instead of flying back. */
type Spot = { x: number; y: number; a: number; hot?: boolean; s?: number };
type Label = { x: number; y: number; text: string; dot?: boolean; align?: CanvasTextAlign };
type Shape = { at: (i: number, t: number) => Spot; labels?: Label[]; size?: number };

const COUNT = { orders: 700, sound: 5200 };
const rand = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Follows a path of points; `s` runs from 0 to 1. */
function along(path: [number, number][], s: number): [number, number] {
  const f = Math.min(s, 0.9999) * (path.length - 1);
  const i = Math.floor(f);
  const t = f - i;
  const e = t * t * (3 - 2 * t);
  return [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * e];
}

/** Operations: 700 dots, one per order, taking a new shape for each chapter. */
function orders(b: Box, chapter: number): Shape {
  const X = (f: number) => b.x + b.w * f;
  const Y = (f: number) => b.y + b.h * f;
  const flow = (paths: [number, number][][], width: number, speed: number, labels: Label[]): Shape => ({
    labels,
    at(i, t) {
      const path = paths[i % paths.length];
      const s = (rand(i, 1) + t * speed * (0.8 + 0.4 * rand(i, 2))) % 1;
      const [x, y] = along(path, s);
      const lane = (Math.floor(rand(i, 3) * 7) - 3) / 3;
      return { x, y: y + lane * width, s, a: Math.min(1, s * 12, (1 - s) * 12), hot: i % 9 === 0 };
    },
  });
  if (chapter === 0) {
    const from: [number, number] = [X(0.02), Y(0.55)];
    return flow(
      [
        [from, [X(0.3), Y(0.55)], [X(0.9), Y(0.86)]],
        [from, [X(0.3), Y(0.55)], [X(0.9), Y(0.2)]],
      ],
      b.h * 0.055,
      0.13,
      [
        { x: X(0.02), y: Y(0.55) - b.h * 0.13, text: "Orders", align: "left" },
        { x: X(0.9), y: Y(0.2) - b.h * 0.1, text: "BITS Hyderabad", dot: true, align: "right" },
        { x: X(0.9), y: Y(0.86) + b.h * 0.13, text: "MIT Manipal", dot: true, align: "right" },
      ],
    );
  }
  if (chapter === 1) {
    const cols = 35;
    const gap = Math.min(b.w / cols, b.h / 21);
    const x0 = b.x + (b.w - gap * (cols - 1)) / 2;
    const y0 = b.y + (b.h - gap * 19) / 2;
    return {
      size: 1.3,
      labels: [{ x: x0, y: y0 - gap * 1.4, text: "One dot per order", align: "left" }],
      at(i, t) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const scan = (t * 9) % 32;
        return { x: x0 + c * gap, y: y0 + r * gap, a: Math.abs(scan - r) < 1 ? 1 : 0.62, hot: Math.abs(scan - r) < 1 };
      },
    };
  }
  if (chapter === 2) {
    const nodes: [number, number, string][] = [
      [0.04, 0.3, "Manufacturers"],
      [0.34, 0.68, "Supply terms"],
      [0.66, 0.3, "Amazon and Flipkart"],
      [0.95, 0.68, "Customers"],
    ];
    return flow(
      [nodes.map(([x, y]) => [X(x), Y(y)])],
      b.h * 0.05,
      0.09,
      nodes.map(([x, y, text], i) => ({ x: X(x), y: Y(y) + (i % 2 ? b.h * 0.2 : -b.h * 0.14), text, align: i === 0 ? "left" : i === 3 ? "right" : "center" })),
    );
  }
  if (chapter === 3) {
    return {
      at(i, t) {
        const k = i % 15;
        const r = Math.sqrt(rand(i, 4)) * Math.min(b.w / 13, b.h / 8);
        const a = rand(i, 5) * 6.283 + t * (0.5 + 0.5 * rand(k, 6)) * (k % 2 ? 1 : -1);
        return { x: X(0.1 + (k % 5) * 0.2) + Math.cos(a) * r, y: Y(0.18 + Math.floor(k / 5) * 0.32) + Math.sin(a) * r, a: 0.9, hot: k === Math.floor(t * 1.2) % 15 };
      },
    };
  }
  // The summit: 200 seats around a stage, everyone else steps out
  const seats: [number, number][] = [];
  for (let row = 0; seats.length < 200; row++) {
    const n = 16 + row * 5;
    for (let c = 0; c < n && seats.length < 200; c++) {
      const a = Math.PI * (0.08 + (0.84 * c) / (n - 1));
      const R = 0.3 + row * 0.1;
      seats.push([Math.cos(a) * R, Math.sin(a) * R]);
    }
  }
  const k = Math.min(b.w / 2, b.h / 0.98);
  return {
    size: 1.5,
    labels: [{ x: X(0.5), y: Y(0.04), text: "Stage", align: "center", dot: true }],
    at(i, t) {
      const seat = seats[i];
      if (!seat) return { x: X(0.5) + (rand(i, 7) - 0.5) * b.w * 1.4, y: Y(1.5), a: 0 };
      const wave = Math.max(0, Math.sin(seat[0] * 5 - t * 2.2)) ** 6;
      return { x: X(0.5) + seat[0] * k, y: Y(0.04) + seat[1] * k - wave * 7, a: 0.7 + wave * 0.3, hot: wave > 0.5 };
    },
  };
}

/** Marketing: sound settles into a word, and every few seconds another wave runs through it. */
function sound(b: Box, words: string, face: string): Shape {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(b.w));
  c.height = Math.max(1, Math.round(b.h));
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const narrow = b.w < 520;
  const lines = narrow && words.includes(" ") ? [words.slice(0, words.lastIndexOf(" ")), words.slice(words.lastIndexOf(" ") + 1)] : [words];
  let size = b.h / lines.length;
  do g.font = `900 ${(size -= 4)}px ${face}`;
  while (size > 20 && Math.max(...lines.map((l) => g.measureText(l).width)) > b.w);
  g.textBaseline = "middle";
  g.textAlign = narrow ? "center" : "left";
  lines.forEach((l, i) => g.fillText(l, narrow ? b.w / 2 : 0, b.h / 2 + (i - (lines.length - 1) / 2) * size * 0.95));
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const inside: number[] = [];
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) inside.push(i >> 2);
  return {
    size: Math.max(0.5, Math.min(1.35, Math.sqrt(inside.length / COUNT.sound) / 3.7)),
    at(i, t) {
      // An even spread over the letters, with a little noise so no grid shows
      const p = inside[Math.floor(((i + rand(i, 1)) / COUNT.sound) * inside.length)] ?? 0;
      const x = b.x + (p % c.width) + (rand(i, 8) - 0.5) * 2;
      const y = b.y + Math.floor(p / c.width) + (rand(i, 9) - 0.5) * 2;
      const front = ((t * 0.42) % 1.9) * (b.w + 200) - 100;
      const push = Math.exp(-(((x - b.x - front) / 46) ** 2));
      return { x: x + push * 12, y: y - push * 9 * (rand(i, 3) - 0.3), a: 0.95, hot: push > 0.35 };
    },
  };
}

/** A field of dots that starts at a tool in someone's hand and becomes the current chapter. */
export default function Particles({ kind, chapter, words = "" }: { kind: "orders" | "sound"; chapter: number; words?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const now = useRef({ chapter, words });
  const update = useRef<() => void>(undefined);
  now.current = { chapter, words };

  useEffect(() => update.current?.(), [chapter, words]);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d")!;
    const still = reducedMotion();
    const root = getComputedStyle(document.documentElement);
    const face = root.getPropertyValue("--tektur") || "sans-serif";
    const n = COUNT[kind];
    const pos = new Float32Array(n * 2);
    const vel = new Float32Array(n * 2);
    const loop = new Float32Array(n);
    let shape: Shape;
    let origin = { x: 0, y: 0 };
    let w = 1;
    let h = 1;
    let begun = 0;
    let raf = 0;

    function build() {
      const dpr = Math.min(devicePixelRatio, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const wide = w > 860;
      if (kind === "orders") {
        const box = wide ? { x: w * 0.47, y: h * 0.14, w: w * 0.47, h: h * 0.72 } : { x: w * 0.07, y: h * 0.08, w: w * 0.86, h: h * 0.4 };
        shape = orders(box, now.current.chapter);
        origin = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
      } else {
        const box = wide ? { x: w * 0.3, y: h * 0.06, w: w * 0.64, h: h * 0.5 } : { x: w * 0.06, y: h * 0.2, w: w * 0.88, h: h * 0.28 };
        shape = sound(box, now.current.words, face);
        origin = wide ? { x: w * 0.215, y: h * 0.31 } : { x: w * 0.3, y: h * 0.11 };
      }
    }

    function draw(time: number) {
      begun ||= time;
      const t = (time - begun) / 1000;
      g.clearRect(0, 0, w, h);

      if (kind === "sound" && !still) {
        // Rings leave the megaphone: a burst at first, then one now and again
        for (let k = 0; k < 5; k++) {
          const age = t < 1.8 ? t - k * 0.16 : ((t * 0.42) % 1.9) * 1.9 - k * 0.09 - 0.05;
          if (age <= 0 || age > 1.6 || (t >= 1.8 && k > 2)) continue;
          g.strokeStyle = `rgba(255,90,46,${(t < 1.8 ? 0.75 : 0.28) * (1 - age / 1.6)})`;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(origin.x, origin.y, 30 + age * w * 0.5, -0.62, 0.62);
          g.stroke();
        }
      }

      const size = (kind === "orders" ? 2.2 : 1.35) * (shape.size ?? 1);
      for (let i = 0; i < n; i++) {
        const spot = shape.at(i, t);
        const x = i * 2;
        const y = x + 1;
        const wait = kind === "orders" ? 0.95 + rand(i, 11) * 0.7 : 0.5 + rand(i, 11) * 0.9;
        if (still) {
          pos[x] = spot.x;
          pos[y] = spot.y;
        } else if (t < wait) {
          if (kind === "orders") {
            // Chaos: thrown off the clipboard, swirling with no order at all
            const a = rand(i, 12) * 6.283 + t * (2 + 3 * rand(i, 13)) * (i % 2 ? 1 : -1);
            const r = (1 - Math.exp(-t * 4)) * (0.15 + rand(i, 14)) * Math.min(w * 0.5, h * 0.5);
            pos[x] = origin.x + Math.cos(a) * r + Math.sin(t * 9 + i) * 6;
            pos[y] = origin.y + Math.sin(a) * r * 0.8;
          } else {
            // Riding the wave fronts away from the megaphone
            const a = (rand(i, 12) - 0.5) * 1.24;
            const r = 30 + Math.max(0, t - (i % 5) * 0.16) * w * 0.5;
            pos[x] = origin.x + Math.cos(a) * r;
            pos[y] = origin.y + Math.sin(a) * r;
          }
          vel[x] = vel[y] = 0;
        } else if (spot.s !== undefined && spot.s < loop[i] - 0.5) {
          pos[x] = spot.x;
          pos[y] = spot.y;
          vel[x] = vel[y] = 0;
        } else {
          const k = 0.045 + rand(i, 15) * 0.05;
          vel[x] = (vel[x] + (spot.x - pos[x]) * k) * 0.72;
          vel[y] = (vel[y] + (spot.y - pos[y]) * k) * 0.72;
          pos[x] += vel[x];
          pos[y] += vel[y];
        }
        loop[i] = spot.s ?? 0;
        g.globalAlpha = Math.max(0, spot.a);
        g.fillStyle = spot.hot ? "#ff5a2e" : "#eef2f7";
        const d = spot.hot ? size * 1.25 : size;
        g.fillRect(pos[x] - d, pos[y] - d, d * 2, d * 2);
      }

      const shown = still ? 1 : Math.min(1, Math.max(0, t - 1.5) * 2);
      g.font = `700 ${w > 860 ? 19 : 14}px ${face}`;
      for (const l of shape.labels ?? []) {
        g.globalAlpha = shown;
        g.textAlign = l.align ?? "center";
        g.fillStyle = l.dot ? "#ff7a55" : "#eef2f7";
        g.fillText(l.text, l.x, l.y);
      }
      g.globalAlpha = 1;
      if (!still) raf = requestAnimationFrame(draw);
    }

    const refresh = () => {
      if (!canvas.clientWidth) return;
      build();
      if (still) draw(performance.now());
    };
    update.current = refresh;
    refresh();
    const observer = new ResizeObserver(refresh);
    observer.observe(canvas);
    // Let the camera reach the tool before anything leaves it
    const id = still ? 0 : window.setTimeout(() => (raf = requestAnimationFrame(draw)), 500);
    return () => {
      clearTimeout(id);
      cancelAnimationFrame(raf);
      observer.disconnect();
      update.current = undefined;
    };
  }, [kind]);

  return <canvas ref={ref} className="particles" aria-hidden="true" />;
}
