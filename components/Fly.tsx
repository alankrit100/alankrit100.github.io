"use client";
import { useEffect, useRef, useState } from "react";
import { focus, GATES, type Flight } from "@/lib/focus";
import { sound } from "@/lib/sound";
import Btn from "./Btn";

const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1],
};

/** Hands the visitor the drone for one run through the gates. */
export default function Fly() {
  const dialog = useRef<HTMLDialogElement>(null);
  const held = useRef(new Set<string>());
  const [hits, setHits] = useState(0);
  const [over, setOver] = useState(false);

  const start = () => {
    setHits(0);
    setOver(false);
    held.current.clear();
    const flight: Flight = {
      x: 0, y: 0, kx: 0, ky: 0,
      onGate: (hit) => {
        sound.gate(hit);
        if (hit) setHits((n) => n + 1);
      },
      onEnd: () => setOver(true),
    };
    focus.flight = flight;
    if (!dialog.current!.open) {
      dialog.current!.showModal();
      document.documentElement.dataset.fly = "";
      dispatchEvent(new CustomEvent("story", { detail: true }));
    }
    dialog.current!.focus();
  };
  const stop = () => {
    focus.flight = null;
    delete document.documentElement.dataset.fly;
    dispatchEvent(new CustomEvent("story", { detail: false }));
    dialog.current?.close();
  };
  useEffect(
    () => () => {
      focus.flight = null;
      delete document.documentElement.dataset.fly;
    },
    [],
  );

  const steer = (e: React.PointerEvent) => {
    const f = focus.flight;
    if (!f || over) return;
    // Reaching the edge should not need the very edge of the screen
    f.x = Math.max(-1, Math.min(1, ((e.clientX / innerWidth) * 2 - 1) * 1.35));
    f.y = Math.max(-1, Math.min(1, ((e.clientY / innerHeight) * 2 - 1) * 1.35));
  };
  const key = (e: React.KeyboardEvent, down: boolean) => {
    const name = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!KEYS[name] || !focus.flight) return;
    e.preventDefault();
    held.current[down ? "add" : "delete"](name);
    focus.flight.kx = focus.flight.ky = 0;
    held.current.forEach((k) => {
      focus.flight!.kx += KEYS[k][0];
      focus.flight!.ky += KEYS[k][1];
    });
  };

  return (
    <>
      <button type="button" className="btn glass take" onClick={start}><Btn>Take the controls</Btn></button>
      <dialog
        ref={dialog}
        className="fly-game"
        aria-label="Fly the drone"
        tabIndex={-1}
        data-over={over}
        onPointerMove={steer}
        onPointerDown={steer}
        onKeyDown={(e) => key(e, true)}
        onKeyUp={(e) => key(e, false)}
        onCancel={(e) => (e.preventDefault(), stop())}
      >
        <p className="gates" aria-live="polite"><b>{hits}</b> of {GATES} gates</p>
        {over ? (
          <div className="score">
            <h2>{hits === GATES ? "Every gate. Clean run." : `${hits} of ${GATES} gates`}</h2>
            <div className="actions">
              <button type="button" className="btn primary" onClick={start}><Btn>Fly again</Btn></button>
              <button type="button" className="btn glass" onClick={stop}><Btn icon="down">Back to the site</Btn></button>
            </div>
          </div>
        ) : (
          <>
            <p className="howto"><span className="mouse">Move your mouse or use the arrow keys to fly through the rings</span><span className="touch">Drag to fly through the rings</span></p>
            <button type="button" className="close" onClick={stop}>Land</button>
          </>
        )}
      </dialog>
    </>
  );
}
