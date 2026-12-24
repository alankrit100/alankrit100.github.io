"use client";
import { useEffect, useRef, useState } from "react";
import { SILHOUETTE } from "@/lib/silhouette-path";
import Btn from "./Btn";
import SoundButton from "./SoundButton";

const stops = [
  ["work", "Work"],
  ["kattalan", "Kattalan"],
  ["experience", "Experience"],
] as const;

/** The navbar is the night itself: a line from 23:00 to 06:00 with a stop for each section. */
export default function Nav() {
  const bar = useRef<HTMLElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const y = window.scrollY + innerHeight * 0.4;
      const tops = [0, ...stops.map(([id]) => document.getElementById(id)!.offsetTop), document.getElementById("contact")!.offsetTop];
      // 0 at the top, each stop at the middle of its label, 1 at contact
      const marks = [0, ...stops.map((_, i) => (i + 0.5) / stops.length), 1];
      let i = 0;
      while (i < tops.length - 2 && y >= tops[i + 1]) i++;
      const t = Math.min(1, Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i])));
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const start = window.scrollY / max;
      const line = window.scrollY < 4 ? 0 : marks[i] + (marks[i + 1] - marks[i]) * t;
      bar.current?.style.setProperty("--night", String(line));
      setActive(y >= tops[tops.length - 1] ? "contact" : i ? stops[i - 1][0] : "");
      const mins = Math.round((23 * 60 + Math.min(1, start) * 420) / 5) * 5;
      if (clock.current) clock.current.textContent = `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
    };
    const queue = () => (raf ||= requestAnimationFrame(read));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    read();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
      removeEventListener("keydown", onKey);
    };
  }, []);

  const close = () => setOpen(false);

  return (
    <header className="nav" ref={bar} data-open={open}>
      <a className="brand" href="#top" onClick={close}>
        <svg viewBox="12 0 78 78" aria-hidden="true"><path d={SILHOUETTE} /></svg>
        <span>Alankrit Bajoria</span>
      </a>
      <nav id="menu" aria-label="Main">
        {stops.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? "true" : undefined} onClick={close}>{label}</a>
        ))}
        <SoundButton />
        <span className="night" aria-hidden="true"><i /></span>
      </nav>
      <span className="clock" ref={clock} aria-hidden="true">23:00</span>
      <SoundButton />
      <a className="btn primary small" href="#contact" onClick={close}><Btn>Let’s talk</Btn></a>
      <button type="button" className="menu-button" aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
        <i /><i />
      </button>
    </header>
  );
}
