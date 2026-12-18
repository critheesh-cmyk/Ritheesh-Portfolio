"use client";

import { useEffect, useRef, useState } from "react";
import type { NavItem } from "@/data/content";

interface NavbarProps {
  wordmark: string;
  copyrightLine: string;
  items: NavItem[];
  activeSection: string;
  onNavigate: (id: string) => void;
}

export function Navbar({
  wordmark,
  copyrightLine,
  items,
  activeSection,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [indicatorStyle, setIndicatorStyle] = useState<{
    left: number;
    width: number;
  }>({ left: 0, width: 0 });

  const navListRef = useRef<HTMLDivElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const mobileCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const mobileToggleBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let active = true;
    const updateIndicator = () => {
      if (!active) return;
      const container = navListRef.current;
      const activeEl = linkRefs.current[activeSection];
      if (!container || !activeEl) return;
      setIndicatorStyle({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
      });
    };

    updateIndicator();
    if (document.fonts?.ready) {
      document.fonts.ready.then(updateIndicator);
    }
    window.addEventListener("resize", updateIndicator);
    return () => {
      active = false;
      window.removeEventListener("resize", updateIndicator);
    };
  }, [activeSection, items]);

  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    mobileCloseBtnRef.current?.focus();

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        mobileToggleBtnRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [mobileOpen]);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    event.preventDefault();
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between px-page-x pt-4 sm:pt-6">
        {/* Top-left wordmark + copyright comment line matching reference layout */}
        <div
          data-nav-pill
          className="pointer-events-auto rounded-hud bg-fog-deep/65 px-3 py-2 backdrop-blur-md border border-snow/20"
        >
          <a
            href="#home"
            onClick={(e) => handleLinkClick(e, "home")}
            className="type-wordmark block font-extrabold uppercase leading-none text-text-white hud-text-glow"
          >
            {wordmark}
          </a>
          <span className="mt-1.5 block font-mono text-[10px] tracking-[0.12em] text-snow/85">
            {copyrightLine}
          </span>
        </div>

        {/* Desktop compact mono nav with animated Lemon active underline/bracket */}
        <nav
          aria-label="Primary"
          data-nav-pill
          className="pointer-events-auto hidden items-center rounded-hud border border-snow/20 bg-fog-deep/70 px-2 py-1.5 backdrop-blur-md lg:flex"
        >
          <div ref={navListRef} className="relative flex items-center gap-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 h-[2px] bg-lemon transition-[transform,width] duration-300 ease-out"
              style={{
                width: `${indicatorStyle.width}px`,
                transform: `translateX(${indicatorStyle.left}px)`,
                opacity: indicatorStyle.width > 0 ? 1 : 0,
              }}
            />

            {items.map((item) => {
              const isActive = item.id === activeSection;
              return (
                <a
                  key={item.id}
                  ref={(el) => {
                    linkRefs.current[item.id] = el;
                  }}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative whitespace-nowrap rounded-hud px-3 py-1.5 font-mono text-[11px] font-medium tracking-[0.1em] transition-colors ${
                    isActive
                      ? "text-lemon"
                      : "text-snow/85 hover:text-text-white"
                  }`}
                >
                  {isActive ? `[ ${item.label} ]` : item.label}
                </a>
              );
            })}
          </div>
        </nav>

        {/* Mobile menu trigger */}
        <div className="pointer-events-auto lg:hidden" data-nav-pill>
          <button
            ref={mobileToggleBtnRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-overlay"
            className="rounded-hud border border-lemon/80 bg-fog-deep/80 px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-lemon backdrop-blur-md transition-colors hover:bg-lemon hover:text-[#171717]"
          >
            [ MENU ]
          </button>
        </div>
      </header>

      {/* Full-screen mobile menu */}
      {mobileOpen && (
        <div
          id="mobile-navigation-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-fog-deep/95 px-6 py-6 text-text-white backdrop-blur-xl lg:hidden"
        >
          <div className="flex items-center justify-between border-b border-snow/20 pb-4">
            <div>
              <span className="type-wordmark block font-extrabold uppercase text-text-white">
                {wordmark}
              </span>
              <span className="mt-1 block font-mono text-[10px] tracking-[0.14em] text-snow/75">
                {copyrightLine}
              </span>
            </div>
            <button
              ref={mobileCloseBtnRef}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                mobileToggleBtnRef.current?.focus();
              }}
              className="rounded-hud border border-snow/35 px-3.5 py-2 font-mono text-xs uppercase tracking-[0.12em] text-text-white hover:border-lemon hover:text-lemon"
            >
              [ CLOSE ]
            </button>
          </div>

          <ul className="my-auto flex flex-col gap-3">
            {items.map((item, idx) => {
              const isActive = item.id === activeSection;
              return (
                <li key={item.id}>
                  <a
                    href={item.href}
                    onClick={(e) => handleLinkClick(e, item.id)}
                    className="flex items-baseline justify-between border-b border-snow/15 py-3.5"
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono text-xs text-ice-glow">
                        0{idx}
                      </span>
                      <span
                        className={`font-display text-xl font-bold tracking-tight sm:text-2xl ${
                          isActive ? "text-lemon" : "text-text-white"
                        }`}
                      >
                        {item.label}
                      </span>
                    </span>
                    {isActive && (
                      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-lemon">
                        Active
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-between border-t border-snow/20 pt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-snow/75">
            <span>{"////// Navigation"}</span>
            <span>Esc to close</span>
          </div>
        </div>
      )}
    </>
  );
}
