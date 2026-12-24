"use client";
import { useEffect, useState } from "react";
import { reducedMotion, useSeen } from "./useSeen";

const question = "Hi, where is my order? It was picked up on Monday.";
const reply = "It’s in transit and due tomorrow. I’ll message you when it’s out for delivery.";
const steps = [
  ["Search", "By meaning and by keyword, together"],
  ["Rerank", "Best matches move to the top"],
  ["Draft", "Written with the conversation so far"],
  ["Check", "Unsupported claims are caught"],
];

/** Milliseconds from the start: question types, steps light up, dots, reply types. */
const ASKED = 1100;
const STEP = 480;
const DOTS = ASKED + 300 + steps.length * STEP;
const REPLY = DOTS + 800;
const END = REPLY + 1500;

/** The untyped part stays in place but invisible, so nothing jumps and screen readers get the whole text. */
function Typed({ text, progress }: { text: string; progress: number }) {
  const n = Math.round(text.length * Math.min(Math.max(progress, 0), 1));
  return (
    <>
      {text.slice(0, n)}
      <span className="untyped" data-caret={n > 0 && n < text.length}>{text.slice(n)}</span>
    </>
  );
}

export default function ChatDemo() {
  const [ref, seen] = useSeen<HTMLDivElement>();
  const [ms, setMs] = useState(0);
  const [run, setRun] = useState(0);
  const done = ms >= END;

  useEffect(() => {
    if (!seen) return;
    if (reducedMotion()) return setMs(END);
    const start = performance.now();
    setMs(0);
    const id = setInterval(() => {
      const t = performance.now() - start;
      setMs(t);
      if (t >= END) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [seen, run]);

  return (
    <div className="demo" ref={ref}>
      <p className="demo-title">How one question gets answered</p>
      <p className="bubble in"><Typed text={question} progress={ms / ASKED} /></p>
      <ol className="steps">
        {steps.map(([name, what], i) => (
          <li key={name} data-on={ms > ASKED + 300 + i * STEP}><b>{name}</b><span>{what}</span></li>
        ))}
      </ol>
      <p className="bubble out" data-on={ms > DOTS}>
        {ms > DOTS && ms < REPLY && <span className="dots" aria-hidden="true"><i /><i /><i /></span>}
        <Typed text={reply} progress={(ms - REPLY) / (END - REPLY)} />
      </p>
      <div className="demo-foot">
        <span>Example conversation.</span>
        <button type="button" className="text-button" onClick={() => setRun(run + 1)} disabled={!done}>Replay</button>
      </div>
    </div>
  );
}
