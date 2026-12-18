"use client";

import { useRef, useState } from "react";
import type { SocialLinkItem } from "@/data/content";
import { isPlaceholder } from "@/lib/placeholders";
import type { ParticleShapeId } from "./scene/proceduralTextures";

interface SocialsProps {
  items: SocialLinkItem[];
  activeShape: ParticleShapeId;
  onChangeShape: (shape: ParticleShapeId) => void;
}

const SHAPE_ANNOUNCEMENT: Record<ParticleShapeId, string> = {
  r: "Showing R",
  github: "Showing GitHub",
  linkedin: "Showing LinkedIn",
  email: "Showing Email",
};

export function Socials({ items, activeShape, onChangeShape }: SocialsProps) {
  const [selectedIndex, setSelectedIndex] = useState(1); // LinkedIn centered by default; particle starts as R
  const touchStartXRef = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);

  const safeIndex =
    items.length > 0
      ? ((selectedIndex % items.length) + items.length) % items.length
      : 0;
  const activeItem = items[safeIndex];

  const selectIndex = (nextIdx: number) => {
    const normalized =
      ((nextIdx % items.length) + items.length) % items.length;
    setSelectedIndex(normalized);
    const nextItem = items[normalized];
    if (nextItem) {
      onChangeShape(nextItem.id);
    }
  };

  const movePrev = () => selectIndex(safeIndex - 1);
  const moveNext = () => selectIndex(safeIndex + 1);

  const isClickableItem = (item: SocialLinkItem) => !isPlaceholder(item.value);

  const getHref = (item: SocialLinkItem): string | null => {
    if (!isClickableItem(item)) return null;
    if (item.id === "email" && !item.value.startsWith("mailto:")) {
      return `mailto:${item.value}`;
    }
    return item.value;
  };

  const openItem = (item: SocialLinkItem) => {
    const href = getHref(item);
    if (!href) return;
    if (item.external) {
      window.open(href, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = href;
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      movePrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveNext();
    } else if (event.key === "Enter" && activeItem) {
      if (isClickableItem(activeItem)) {
        openItem(activeItem);
      }
    }
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    // Only intercept horizontal wheel swipes inside the carousel; never trap vertical scroll
    if (
      Math.abs(event.deltaX) > Math.abs(event.deltaY) &&
      Math.abs(event.deltaX) > 20
    ) {
      const now = Date.now();
      if (now - wheelLockRef.current < 260) return;
      wheelLockRef.current = now;
      if (event.deltaX > 0) moveNext();
      else movePrev();
    }
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const dx = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 40) {
      if (dx > 0) movePrev();
      else moveNext();
    }
  };

  return (
    <section
      id="socials"
      aria-labelledby="socials-heading"
      className="relative mx-auto flex min-h-[100svh] w-full max-w-site flex-col justify-between px-page-x pb-14 pt-28 sm:pb-16 sm:pt-32"
    >
      {/* Screen-reader announcement for particle logo changes */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {SHAPE_ANNOUNCEMENT[activeShape]}
      </div>

      {/* Top HUD label + quick R shape indicator/reset */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="arctic-scrim rounded-hud px-4 py-3">
          <span
            data-section-eyebrow
            className="block font-mono text-[11px] uppercase tracking-[0.18em] text-ice-glow"
          >
            {"// 05 — FIND ME"}
          </span>
          <h2
            id="socials-heading"
            data-section-title
            className="mt-1 font-display text-xl font-extrabold uppercase text-text-white sm:text-2xl"
          >
            FIND ME
          </h2>
        </div>

        <button
          type="button"
          onClick={() => onChangeShape("r")}
          className={`arctic-scrim rounded-hud px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${activeShape === "r"
              ? "border-lemon/80 text-lemon"
              : "text-snow/85 hover:border-lemon hover:text-lemon"
            }`}
        >
          {activeShape === "r" ? "[ R MONOGRAM ]" : "SHOW R"}
        </button>
      </div>

      {/* Mid-viewport open space showcasing the morphing Particle R / Social Logo flanked by HUD brackets */}
      <div
        aria-hidden="true"
        className="pointer-events-none my-auto flex items-center justify-between py-12"
      >
        <div className="h-5 w-8 border-b border-l border-snow/65 sm:w-14" />
        <div className="h-5 w-8 border-b border-r border-snow/65 sm:w-14" />
      </div>

      {/* Bottom Interactive Link Carousel */}
      <div
        role="region"
        aria-label="Social links carousel"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="arctic-scrim mx-auto flex w-full max-w-2xl flex-col items-center gap-3 rounded-panel px-4 py-4 sm:px-6"
      >
        <div className="flex w-full items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={movePrev}
            aria-label="Previous link"
            className="shrink-0 rounded-hud border border-snow/30 bg-fog-deep/80 px-3 py-2 font-mono text-xs text-text-white transition-colors hover:border-lemon hover:text-lemon"
          >
            ←
          </button>

          <ul className="flex flex-1 flex-wrap items-center justify-center gap-3 sm:gap-6">
            {items.map((item, idx) => {
              const isSelected = idx === safeIndex;
              const href = getHref(item);
              const isDashPlaceholder = !href;

              return (
                <li key={item.id}>
                  {isDashPlaceholder ? (
                    isSelected ? (
                      <span
                        aria-disabled="true"
                        className="relative inline-flex cursor-default px-4 py-2 font-mono text-xs text-lemon sm:text-sm"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-0 h-2.5 w-2.5 border-l-2 border-t-2 border-lemon"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute right-0 top-0 h-2.5 w-2.5 border-r-2 border-t-2 border-lemon"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 border-lemon"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 border-lemon"
                        />
                        <span className="rounded-hud border border-dashed border-snow/40 px-2.5 py-0.5">
                          [critheesh@gmail.com]
                        </span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => selectIndex(idx)}
                        className="px-3 py-2 font-mono text-xs text-snow/65 transition-colors hover:text-snow sm:text-sm"
                      >
                        <span className="rounded-hud border border-dashed border-snow/35 px-2.5 py-0.5">
                          [critheesh@gmail.com]
                        </span>
                      </button>
                    )
                  ) : isSelected ? (
                    /* Already-active item opens its URL on click or Enter */
                    <a
                      href={href}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noopener noreferrer" : undefined}
                      className="relative inline-flex items-center gap-1.5 px-5 py-2 font-mono text-xs font-semibold text-lemon transition-opacity hover:opacity-90 sm:text-sm"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-0 h-2.5 w-2.5 border-l-2 border-t-2 border-lemon"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute right-0 top-0 h-2.5 w-2.5 border-r-2 border-t-2 border-lemon"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 border-lemon"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 border-lemon"
                      />
                      <span>{item.label}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  ) : (
                    /* Non-active item changes carousel selection and morphs particles */
                    <button
                      type="button"
                      onClick={() => selectIndex(idx)}
                      className="px-3 py-2 font-mono text-xs text-snow/75 transition-colors hover:text-text-white sm:text-sm"
                    >
                      {item.label}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={moveNext}
            aria-label="Next link"
            className="shrink-0 rounded-hud border border-snow/30 bg-fog-deep/80 px-3 py-2 font-mono text-xs text-text-white transition-colors hover:border-lemon hover:text-lemon"
          >
            →
          </button>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-snow/75">
          {SHAPE_ANNOUNCEMENT[activeShape]} · Arrow keys / Swipe to morph · Enter or click active link to open
        </p>
      </div>
    </section>
  );
}
