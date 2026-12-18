"use client";

import Image from "next/image";
import type { PortfolioContent } from "@/data/content";

interface AboutProps {
  about: PortfolioContent["about"];
  photoPlaceholder: string;
  photoSrc: string | null;
}

export function About({ about, photoPlaceholder, photoSrc }: AboutProps) {
  const words = about.paragraph.split(" ");

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="mx-auto flex min-h-[100svh] w-full max-w-site flex-col justify-center px-page-x pb-24 pt-28 sm:pb-28 sm:pt-32"
    >
      {/* Mobile showcase spacer so the 3D Segmented Ice Ring sits unobstructed above stacked cards */}
      <div aria-hidden="true" className="h-[42svh] shrink-0 lg:hidden" />

      <div className="grid w-full grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-4">
        {/* Compact Photo / Placeholder left (leaves center clear for Segmented Ice Ring) */}
        <div className="lg:col-span-3">
          <div
            data-about-frame
            data-reveal-card
            className="arctic-scrim relative mx-auto aspect-[4/5] w-full max-w-[230px] overflow-hidden rounded-panel lg:mx-0"
          >
            {photoSrc ? (
              <Image
                src={photoSrc}
                alt="Portrait of Ritheesh"
                fill
                sizes="(max-width: 1024px) 230px, 230px"
                className="object-cover object-[center_18%]"
                data-about-inner
              />
            ) : (
              <div
                data-about-inner
                className="flex h-full w-full flex-col justify-between border border-dashed border-snow/35 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ice-glow">
                    {"// PORTRAIT"}
                  </span>
                  <span className="rounded-hud border border-lemon/70 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-lemon">
                    {photoPlaceholder}
                  </span>
                </div>

                <div className="my-auto flex flex-col items-center justify-center text-center">
                  <span
                    aria-hidden="true"
                    className="flex h-16 w-16 items-center justify-center rounded-full border border-ice-glow/40 font-display text-2xl font-extrabold text-ice-glow/65"
                  >
                    R
                  </span>
                  <p className="mt-3 font-mono text-[11px] leading-relaxed text-snow/90">
                    Add <code className="rounded bg-fog-deep px-1 py-0.5 text-ice-glow">public/ritheesh.jpg</code>
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-snow/20 pt-2.5 font-mono text-[9px] uppercase tracking-[0.14em] text-snow/70">
                  <span>4 : 5 Frame</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-burgundy" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Open central stage for the 3D Segmented Ice Ring on desktop */}
        <div
          aria-hidden="true"
          className="hidden min-h-[340px] lg:col-span-6 lg:block"
        />

        {/* Compact Editorial About text card right */}
        <div className="lg:col-span-3">
          <div
            data-reveal-card
            className="arctic-scrim rounded-panel p-5"
          >
            <span
              data-section-eyebrow
              className="inline-block font-mono text-[10px] uppercase tracking-[0.18em] text-ice-glow"
            >
              {"// 03 — ABOUT"}
            </span>
            <h2
              id="about-heading"
              data-section-title
              className="mt-1.5 font-display text-xl font-extrabold uppercase tracking-tight text-text-white hud-text-glow sm:text-2xl"
            >
              {about.heading}
            </h2>

            <p
              data-about-paragraph
              className="mt-4 font-mono text-xs leading-relaxed text-text-white sm:text-[13px] sm:leading-relaxed"
            >
              {words.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  data-about-word
                  className="inline-block"
                >
                  {word}
                  {idx < words.length - 1 ? "\u00A0" : ""}
                </span>
              ))}
            </p>

            <div className="mt-5 inline-flex flex-wrap items-center gap-2.5 rounded-hud border border-dashed border-snow/35 bg-fog-deep/70 px-3 py-2">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-sm bg-lemon"
              />
              <span className="font-mono text-[11px] text-snow">
                {about.currentlyLearning}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
