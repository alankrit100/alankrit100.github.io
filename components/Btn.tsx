const icons = {
  forward: "M5 12h14M13 6l6 6-6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
};

/** Contents of a .btn: a label, and a lit tile that floods the button on hover. */
export default function Btn({ icon = "forward", children }: { icon?: keyof typeof icons; children: React.ReactNode }) {
  const glyph = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[icon]} />
    </svg>
  );
  return (
    <>
      <span className="btn-tile" aria-hidden="true" />
      <span className="btn-label">{children}</span>
      <span className={`btn-icon ${icon}`} aria-hidden="true">{glyph}{glyph}</span>
    </>
  );
}
