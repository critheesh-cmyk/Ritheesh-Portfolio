"use client";

interface FooterProps {
  name: string;
  year: string;
  onBackToTop: () => void;
}

export function Footer({ name, year, onBackToTop }: FooterProps) {
  return (
    <footer
      data-footer
      className="mx-auto w-full max-w-site px-page-x pb-10 pt-2"
    >
      <div className="arctic-scrim flex flex-col items-start justify-between gap-4 rounded-panel px-5 py-4 sm:flex-row sm:items-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-snow/85">
          {"// © "}
          {year} {name}
        </p>

        <button
          type="button"
          onClick={onBackToTop}
          className="rounded-hud border border-snow/30 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-text-white transition-colors hover:border-lemon hover:text-lemon"
        >
          Back to top ↑
        </button>
      </div>
    </footer>
  );
}
