"use client";
import { useState } from "react";
import Btn from "./Btn";

export default function CopyEmail({ email }: { email: string }) {
  const [label, setLabel] = useState("Copy email");
  return (
    <button
      type="button"
      className="btn glass"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setLabel("Email copied");
        } catch {
          setLabel(email);
        }
        setTimeout(() => setLabel("Copy email"), 2500);
      }}
    >
      <Btn icon="copy"><span aria-live="polite">{label}</span></Btn>
    </button>
  );
}
