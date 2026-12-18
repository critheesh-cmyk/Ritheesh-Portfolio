"use client";

export function TransitionBand() {
  return (
    <section
      id="transition"
      aria-label="Atmospheric Transition"
      className="mx-auto flex min-h-[55svh] w-full max-w-site items-center justify-between px-page-x py-16"
    >
      <div className="arctic-scrim inline-flex items-center gap-3 rounded-hud px-4 py-2.5">
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full bg-ice-glow"
        />
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-snow">
          {"// 01 — ENTERING WORK ARCHIVE"}
        </span>
      </div>
    </section>
  );
}
