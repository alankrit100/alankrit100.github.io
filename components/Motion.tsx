"use client";
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/** Smooth scrolling and scroll-linked reveals. Content is fully visible without it. */
export default function Motion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({ anchors: true, lerp: 0.12 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Hold the page still while a crew story is open
    const onStory = (e: Event) => ((e as CustomEvent<boolean>).detail ? lenis.stop() : lenis.start());
    addEventListener("story", onStory);
    // A link can open a story before this runs
    if (document.documentElement.dataset.story) lenis.stop();

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-lines]").forEach((el) => {
        gsap.from(el.querySelectorAll(".line > span"), {
          yPercent: 105,
          duration: 1,
          stagger: 0.09,
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });
      gsap.utils.toArray<HTMLElement>(".words").forEach((el) => {
        gsap.fromTo(
          el.querySelectorAll("span"),
          { opacity: 0.28 },
          { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 50%", scrub: true } },
        );
      });
      gsap.fromTo(
        ".track-fill",
        { scaleY: 0 },
        { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".roles", start: "top 60%", end: "bottom 60%", scrub: true } },
      );
      document.documentElement.classList.add("motion");
    });

    return () => {
      removeEventListener("story", onStory);
      ctx.revert();
      document.documentElement.classList.remove("motion");
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
  return null;
}
