"use client";
import { useSyncExternalStore } from "react";
import { sound } from "@/lib/sound";

export default function SoundButton() {
  const on = useSyncExternalStore(sound.subscribe, sound.isOn, () => false);
  return (
    <button type="button" className="sound" aria-pressed={on} aria-label="Sound" title={on ? "Turn sound off" : "Turn sound on"} onClick={sound.toggle}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
        {on ? <path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
      </svg>
      <span aria-hidden="true">{on ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
