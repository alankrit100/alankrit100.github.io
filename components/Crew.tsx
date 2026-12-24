"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Btn from "./Btn";
import { letter, site, stories, type Chapter, type StoryId } from "@/lib/content";
import { focus } from "@/lib/focus";
import Particles from "./Particles";
import { sound } from "@/lib/sound";
import { reducedMotion } from "./useSeen";

type Pick = { chapters: Chapter[]; at: number; go: (i: number) => void };

const Tabs = ({ chapters, at, go }: Pick) => (
  <div className="chapters" role="group" aria-label="Choose a project">
    {chapters.map((c, i) => (
      <button key={c.tab} type="button" aria-pressed={i === at} onClick={() => go(i)}>{c.tab}</button>
    ))}
  </div>
);

const Link = ({ link }: { link: Chapter["link"] }) => (link ? <p className="links"><a href={link[1]}>{link[0]}</a></p> : null);

/** The laptop opens and becomes the screen. */
function Laptop({ chapters, at, go }: Pick) {
  return (
    <div className="laptop">
      <div className="lid">
        <div className="screen">
          <div className="files">
            <p aria-hidden="true">projects</p>
            <Tabs chapters={chapters} at={at} go={go} />
          </div>
          {chapters.map((c, i) => (
            <article key={c.tab} className="file" hidden={i !== at}>
              <p className="prompt" aria-hidden="true"><span style={{ "--n": c.tab.length + 7 } as React.CSSProperties}>$ open {c.tab}</span></p>
              <h3>{c.title}</h3>
              <p className="where">{c.where}</p>
              <p>{c.text}</p>
              <ol className="flow" aria-label="How it works">
                {c.flow!.map((f, k) => <li key={f} style={{ "--k": k } as React.CSSProperties}>{f}</li>)}
              </ol>
              <p className="tools">{c.tools}</p>
              <Link link={c.link} />
            </article>
          ))}
        </div>
      </div>
      <div className="base" aria-hidden="true"><i /></div>
    </div>
  );
}

/** Papers fly out of the briefcase; the chosen one comes to the front. */
function Briefcase({ chapters, at, go }: Pick) {
  return (
    <div className="deals">
      <div className="papers">
        {chapters.map((c, i) => {
          // Always two papers on each side, whichever one is in front
          const n = chapters.length;
          const d = ((i - at + n + 2) % n) - 2;
          return (
            <div key={c.tab} className="fly" style={{ "--i": i, "--d": d, "--far": Math.abs(d), zIndex: 10 - Math.abs(d) } as React.CSSProperties}>
              <article className="paper" data-on={d === 0} aria-hidden={d !== 0} onClick={d ? () => go(i) : undefined}>
                <p className="where">{c.where}</p>
                <h3>{c.title}</h3>
                {c.names && <ul>{c.names.map((n, k) => <li key={n} style={{ "--k": k } as React.CSSProperties}>{n}</li>)}</ul>}
                <p>{c.text}</p>
                <span className="stamp" aria-hidden="true">{c.names ? "Signed" : "Closed"}</span>
              </article>
            </div>
          );
        })}
      </div>
      <Tabs chapters={chapters} at={at} go={go} />
      <div className="briefcase" aria-hidden="true"><i className="case-lid" /><i className="case-body" /></div>
    </div>
  );
}

/** Dots carry the picture, words sit beside it. */
function Field({ id, chapters, at, go, live }: Pick & { id: StoryId; live: boolean }) {
  return (
    <div className="field">
      {live && <Particles kind={id === "marketing" ? "sound" : "orders"} chapter={at} words={chapters[at].shout} />}
      {id === "marketing" ? (
        <svg className="tool horn" viewBox="66 0 76 72" aria-hidden="true"><path d="M74 38 92 34 131 10 137 66 94 50 75 47Z" /><path d="M94 46 98 64" fill="none" strokeWidth="7" strokeLinecap="round" /></svg>
      ) : (
        <svg className="tool clip" viewBox="0 0 44 66" aria-hidden="true"><path d="M2 8h40v56H2zM14 2h16v9H14z" /></svg>
      )}
      <div className="field-text">
        {chapters.map((c, i) => (
          <article key={c.tab} hidden={i !== at}>
            <p className="where">{c.where}</p>
            <h3>{c.title}</h3>
            <p>{c.text}</p>
          </article>
        ))}
        <Tabs chapters={chapters} at={at} go={go} />
      </div>
    </div>
  );
}

/** Milliseconds until the letter has finished writing itself. */
const WRITTEN = 7000;

/** The letter writes itself, word by word, then signs off. Scrolling on past the end flies back to the site. */
function Letter({ live, onward }: { live: boolean; onward: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!live) return;
    const el = box.current!;
    const page = el.closest("dialog")!;
    const opened = performance.now();
    let pull = 0;
    let armed = false;
    let last = 0;
    let settle = 0;
    let from = 0;

    const atEnd = () => el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
    const set = (v: number) => {
      pull = Math.max(0, Math.min(1, v));
      el.style.setProperty("--pull", pull.toFixed(3));
      if (pull === 1) {
        armed = false;
        onward();
      }
    };
    /** Only a gesture that starts at the end of a finished letter counts, so leftover momentum never leaves. */
    const arm = () => {
      armed = atEnd();
      if (!armed || el.dataset.done || performance.now() - opened > WRITTEN) return;
      el.dataset.done = "true";
      armed = false;
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      if (e.timeStamp - last > 200) arm();
      last = e.timeStamp;
      if (!armed) return;
      set(pull + (e.deltaY * (e.deltaMode ? 32 : 1)) / 420);
      clearTimeout(settle);
      settle = window.setTimeout(() => pull < 1 && set(0), 900);
    };
    const down = (e: TouchEvent) => {
      from = e.touches[0].clientY;
      arm();
    };
    const move = (e: TouchEvent) => armed && set((from - e.touches[0].clientY) / 170);
    const up = () => armed && set(0);

    page.addEventListener("wheel", wheel, { passive: true });
    page.addEventListener("touchstart", down, { passive: true });
    page.addEventListener("touchmove", move, { passive: true });
    page.addEventListener("touchend", up);
    page.addEventListener("touchcancel", up);
    return () => {
      clearTimeout(settle);
      page.removeEventListener("wheel", wheel);
      page.removeEventListener("touchstart", down);
      page.removeEventListener("touchmove", move);
      page.removeEventListener("touchend", up);
      page.removeEventListener("touchcancel", up);
    };
  }, [live, onward]);

  // Start clean the next time it opens
  useEffect(() => {
    const el = box.current!;
    if (!live) return;
    el.scrollTop = 0;
    el.style.removeProperty("--pull");
    delete el.dataset.done;
  }, [live]);

  let word = 0;
  const words = (text: string) =>
    text.split(/(?<=\s)/).map((w, i) => (
      <span key={i} style={{ "--w": word++ } as React.CSSProperties}>{w}</span>
    ));
  return (
    <div className="letter-scroll" ref={box}>
      <article className="letter">
        <h3>Hi, I’m Alankrit.</h3>
        <div className="letter-text">
          {letter.map((text) => (
            <p key={text}>
              {text.split("*").map((part, i) => (i % 2 ? <strong key={i}>{words(part)}</strong> : words(part)))}
            </p>
          ))}
        </div>
        <div className="signoff">
          <p className="signature">
            <span>Alankrit Bajoria</span>
            <svg viewBox="0 0 300 34" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
              <path pathLength="1" d="M292 7C215 5 95 12 22 23c-16 3-13 8 4 6 62-8 128-13 196-11" />
            </svg>
          </p>
          <div className="bye">
            <a className="btn glass" href={`mailto:${site.email}`}><Btn>Write back</Btn></a>
            <p className="onward">or keep scrolling to go back</p>
          </div>
        </div>
      </article>
    </div>
  );
}

/** Empty space around the content; clicking it closes the story. */
const isEmpty = (t: EventTarget) => !(t as Element).closest("button, a, article, footer, .laptop, .chapters, .field-text");

/** The names above the line-up, and the story each one opens. */
export default function Crew() {
  const dialog = useRef<HTMLDialogElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);
  const [role, setRole] = useState<StoryId | null>(null);
  const [at, setAt] = useState(0);
  const [leaving, setLeaving] = useState<boolean | "fly">(false);
  /** true when the reader scrolled out of the letter, which gets the longer exit */
  const flying = useRef(false);

  const people = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  /** true when opening the story added a step to the browser history */
  const pushed = useRef(false);

  const show = useCallback((id: StoryId, fromUrl = false) => {
    if (!fromUrl) {
      const open = dialog.current!.open;
      history[open ? "replaceState" : "pushState"](null, "", `#${stories.find((s) => s.id === id)!.slug}`);
      if (!open) pushed.current = true;
    }
    setCopied(false);
    sound.whoosh();
    clearTimeout(timer.current);
    focus.role = id;
    focus.hover = null;
    setRole(id);
    setAt(0);
    setLeaving(false);
    document.documentElement.dataset.story = id;
    if (dialog.current!.open) return;
    dialog.current!.showModal();
    dispatchEvent(new CustomEvent("story", { detail: true }));
    timer.current = window.setTimeout(() => (focus.covered = true), 1200);
  }, []);

  const leave = useCallback(() => {
    clearTimeout(timer.current);
    focus.role = null;
    focus.covered = false;
    const fly = flying.current;
    flying.current = false;
    setLeaving(fly ? "fly" : true);
    // Flying out keeps the page locked to the end, or the same flick would scroll it
    if (fly) document.documentElement.dataset.story = "out";
    else delete document.documentElement.dataset.story;
    timer.current = window.setTimeout(
      () => {
        delete document.documentElement.dataset.story;
        dialog.current?.close();
        dispatchEvent(new CustomEvent("story", { detail: false }));
        setRole(null);
        setLeaving(false);
      },
      reducedMotion() ? 0 : fly ? 1150 : 420,
    );
  }, []);

  /** Closing goes back one step if we added it, so the browser's back button and Close do the same thing. */
  const hide = useCallback(() => {
    if (pushed.current) return history.back();
    history.replaceState(null, "", location.pathname + location.search);
    leave();
  }, [leave]);

  const flyOut = useCallback(() => {
    flying.current = true;
    sound.whoosh();
    hide();
  }, [hide]);

  useEffect(() => {
    const read = () => {
      const id = stories.find((s) => `#${s.slug}` === location.hash)?.id;
      if (id) show(id, true);
      else if (dialog.current?.open) {
        pushed.current = false;
        leave();
      }
    };
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, [show, leave]);

  useEffect(() => {
    const row = people.current;
    const tab = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && tab) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2 });
  }, [role]);

  // The stamp lands with a thud
  const first = useRef(true);
  useEffect(() => {
    if (role !== "sales") return void (first.current = true);
    const id = setTimeout(sound.stamp, first.current ? 2050 : 650);
    first.current = false;
    return () => clearTimeout(id);
  }, [role, at]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      focus.role = focus.hover = null;
      focus.covered = false;
      delete document.documentElement.dataset.story;
    },
    [],
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const count = stories.find((s) => s.id === role)?.chapters.length ?? 0;
    if (step && count) setAt((i) => (i + step + count) % count);
  };

  return (
    <>
      <div className="tags" role="group" aria-label="Pick someone to see their work">
        {stories.map((s) => (
          <button
            key={s.id}
            type="button"
            data-crew={s.id}
            aria-haspopup="dialog"
            onClick={() => show(s.id)}
            onPointerEnter={() => (focus.hover = s.id)}
            onPointerLeave={() => (focus.hover = null)}
            onFocus={() => (focus.hover = s.id)}
            onBlur={() => (focus.hover = null)}
          >
            {s.name}
          </button>
        ))}
      </div>

      <dialog
        ref={dialog}
        className="story"
        data-role={role ?? undefined}
        data-leaving={leaving}
        aria-labelledby="story-h"
        data-lenis-prevent
        onCancel={(e) => (e.preventDefault(), hide())}
        onKeyDown={onKeyDown}
        onClick={(e) => isEmpty(e.target) && !getSelection()?.toString() && hide()}
        onPointerMove={(e) => {
          const el = hint.current!;
          el.style.translate = `${e.clientX}px ${e.clientY}px`;
          el.dataset.on = String(e.pointerType === "mouse" && isEmpty(e.target));
        }}
        onPointerLeave={() => (hint.current!.dataset.on = "false")}
      >
        <header>
          <h2 id="story-h">{stories.find((s) => s.id === role)?.line ?? "The crew"}</h2>
          <button type="button" className="copy-link" onClick={copy} aria-live="polite">{copied ? "Link copied" : "Copy link"}</button>
        </header>
        {stories.map((s) => {
          const on = s.id === role;
          const pick = { chapters: s.chapters, at: on ? at : 0, go: setAt };
          return (
            <section key={s.id} className="stage" aria-label={s.name} hidden={!on}>
              {s.id === "me" ? <Letter live={on && !leaving} onward={flyOut} /> : s.id === "engineering" ? <Laptop {...pick} /> : s.id === "sales" ? <Briefcase {...pick} /> : <Field {...pick} id={s.id} live={on} />}
            </section>
          );
        })}
        <footer role="group" aria-label="Switch person">
          <div className="people" ref={people}>
          {stories.map((s) => (
            <button key={s.id} type="button" aria-pressed={s.id === role} onClick={() => show(s.id)}>{s.name}</button>
          ))}
          </div>
          <button type="button" className="close" onClick={hide}><span>Close</span><i aria-hidden="true" /></button>
        </footer>
        <span ref={hint} className="close-hint" aria-hidden="true">Click to close</span>
      </dialog>
    </>
  );
}
