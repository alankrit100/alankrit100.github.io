"use client";
import { useState } from "react";

/** 250 marks collapse to 10: the real 25x reduction in model calls. */
export default function BatchDemo() {
  const [on, setOn] = useState(false);
  return (
    <div className="demo">
      <p className="demo-title">What 25x fewer model calls looks like</p>
      <div className="calls" data-on={on} role="img" aria-label={on ? "10 calls after filtering and batching" : "250 calls before filtering and batching"}>
        {Array.from({ length: 250 }, (_, i) => (
          <i key={i} className={i % 25 === 12 ? "kept" : undefined} style={{ transitionDelay: `${(i % 25) * 14}ms` }} />
        ))}
      </div>
      <div className="demo-foot">
        <span aria-live="polite">{on ? "10 calls. LLM cost down 95%." : "250 calls, one per message."}</span>
        <button type="button" onClick={() => setOn(!on)}>{on ? "Undo" : "Filter and batch"}</button>
      </div>
    </div>
  );
}
