"use client";

interface HeroProps {
  introBlurb: string;
  headlineLines: [string, string];
  subheadline: string;
  ctaLabel: string;
  onCtaClick: () => void;
}

export function Hero({
  introBlurb,
  headlineLines,
  subheadline,
  ctaLabel,
  onCtaClick,
}: HeroProps) {
  return (
    <section
      id="home"
      aria-label="Hero"
      className="relative mx-auto flex min-h-[100svh] w-full max-w-site flex-col justify-between px-page-x pb-8 pt-24 sm:pb-10 sm:pt-28"
    >
      {/* Desktop top-right "////// About" blurb */}
      <div className="hidden justify-end md:flex">
        <aside
          data-hero-blurb
          className="arctic-scrim-hero max-w-xs rounded-panel p-4"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ice-glow hud-text-glow">
            {"////// About"}
          </p>
          <p className="mt-1.5 font-mono text-xs leading-relaxed text-text-white hud-text-glow">
            {introBlurb}
          </p>
        </aside>
      </div>

      {/* Mobile open viewport window keeping the 3D "R" monument completely visible above the text */}
      <div aria-hidden="true" className="h-[38svh] shrink-0 md:hidden" />

      {/* Bottom-left compact Hero block on desktop; cleanly below the R on mobile */}
      <div className="mt-auto flex flex-col gap-4">
        <div data-hero-block className="max-w-lg">
          <div className="arctic-scrim-hero rounded-panel p-4 sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-burgundy"
              />
              <span
                data-hero-label
                className="font-mono text-[10px] uppercase tracking-[0.18em] text-ice-glow hud-text-glow"
              >
                {"// 00 — PORTFOLIO 2026"}
              </span>
            </div>

            <h1 className="type-hero font-extrabold uppercase text-text-white hud-text-glow">
              {headlineLines.map((line, index) => (
                <span key={index} className="block overflow-hidden">
                  <span data-hero-line className="block">
                    {line}
                  </span>
                </span>
              ))}
            </h1>

            <p
              data-hero-sub
              className="mt-3 font-mono text-xs leading-relaxed text-text-white/95 hud-text-glow sm:text-[13px]"
            >
              {subheadline}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href="#work"
                data-hero-cta
                data-magnetic
                onClick={(e) => {
                  e.preventDefault();
                  onCtaClick();
                }}
                className="group inline-flex items-center gap-2.5 rounded-pill border border-[#171717] bg-lemon px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#171717] shadow-lg transition-transform duration-200 hover:-translate-y-0.5"
              >
                <span>{ctaLabel}</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-y-0.5"
                >
                  ↓
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Mobile "////// About" blurb below the hero card so nothing covers the R */}
        <aside
          data-hero-blurb
          className="arctic-scrim-hero rounded-panel p-4 md:hidden"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ice-glow hud-text-glow">
            {"////// About"}
          </p>
          <p className="mt-1.5 font-mono text-xs leading-relaxed text-text-white hud-text-glow">
            {introBlurb}
          </p>
        </aside>

        {/* Bottom-left scroll indicator */}
        <div className="flex items-end justify-between">
          <a
            href="#work"
            onClick={(e) => {
              e.preventDefault();
              onCtaClick();
            }}
            className="inline-flex items-center gap-3 rounded-hud border border-snow/20 bg-fog-deep/65 px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-text-white backdrop-blur-sm transition-colors hover:text-lemon"
          >
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-[1px] bg-lemon"
            />
            <span>Scroll to explore</span>
          </a>
        </div>
      </div>
    </section>
  );
}
