"use client";

import type { PortfolioContent } from "@/data/content";
import { formatEmailPlaceholder } from "@/lib/placeholders";

interface ContactProps {
  contact: PortfolioContent["contact"];
  links: PortfolioContent["links"];
}

export function Contact({ contact, links }: ContactProps) {
  const emailInfo = formatEmailPlaceholder(links.email);
  const primaryHref = emailInfo.href ?? links.linkedin;
  const primaryLabel = emailInfo.href ? "Send an Email" : contact.ctaLabel;
  const primaryExternal = !emailInfo.href;

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="mx-auto flex min-h-[100svh] w-full max-w-site flex-col justify-center px-page-x py-section-y"
    >
      <div className="arctic-scrim rounded-panel p-6 sm:p-10">
        <span
          data-section-eyebrow
          className="inline-block font-mono text-xs uppercase tracking-[0.18em] text-ice-glow"
        >
          {"// 06 — CONTACT"}
        </span>

        <h2
          id="contact-heading"
          className="type-contact-title mt-4 font-extrabold uppercase text-text-white hud-text-glow"
        >
          {contact.headingLines.map((line, idx) => (
            <span key={idx} className="block overflow-hidden">
              <span data-contact-line className="block">
                {line}
              </span>
            </span>
          ))}
        </h2>

        <div className="mt-8 flex flex-col justify-between gap-8 border-t border-snow/20 pt-8 lg:flex-row lg:items-end">
          <div className="space-y-4">
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-[0.16em] text-snow/75">
                Email
              </span>
              {emailInfo.href ? (
                <a
                  href={emailInfo.href}
                  className="mt-1.5 inline-block font-mono text-base font-medium text-lemon underline decoration-lemon/70 underline-offset-4 hover:opacity-90"
                >
                  {emailInfo.display}
                </a>
              ) : (
                <span className="mt-1.5 inline-flex items-center gap-2 rounded-hud border border-dashed border-snow/40 bg-fog-deep/65 px-4 py-2 font-mono text-xs text-snow/90 sm:text-sm">
                  {emailInfo.display}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-hud border border-snow/30 bg-fog-deep/65 px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] text-text-white transition-colors hover:border-lemon hover:text-lemon"
              >
                LinkedIn ↗
              </a>
              <a
                href={links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-hud border border-snow/30 bg-fog-deep/65 px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] text-text-white transition-colors hover:border-lemon hover:text-lemon"
              >
                GitHub ↗
              </a>
            </div>
          </div>

          <a
            href={primaryHref}
            target={primaryExternal ? "_blank" : undefined}
            rel={primaryExternal ? "noopener noreferrer" : undefined}
            data-magnetic
            className="group inline-flex w-fit items-center gap-3 rounded-pill border border-[#171717] bg-lemon px-7 py-4 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#171717] shadow-lg transition-transform duration-200 hover:-translate-y-0.5 sm:text-sm"
          >
            <span>{primaryLabel}</span>
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            >
              ↗
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
