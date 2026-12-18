"use client";

import type { PortfolioContent } from "@/data/content";
import { isPlaceholder } from "@/lib/placeholders";

interface EducationSkillsProps {
  data: PortfolioContent["educationSkills"];
}

export function EducationSkills({ data }: EducationSkillsProps) {
  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="mx-auto flex min-h-[100svh] w-full max-w-site flex-col justify-center px-page-x pb-24 pt-28 sm:pb-28 sm:pt-32"
    >
      <div
        data-reveal-card
        className="arctic-scrim mb-6 flex flex-wrap items-end justify-between gap-4 rounded-panel p-4 sm:p-5"
      >
        <div>
          <span
            data-section-eyebrow
            className="inline-block font-mono text-[11px] uppercase tracking-[0.18em] text-ice-glow"
          >
            {"// 04 — BACKGROUND & STACK"}
          </span>
          <h2
            id="skills-heading"
            data-section-title
            className="mt-1 font-display text-2xl font-extrabold uppercase tracking-tight text-text-white hud-text-glow sm:text-3xl"
          >
            {data.heading}
          </h2>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-snow/80">
          {"////// Core Foundation"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left HUD stack: Education, Internship, Certifications */}
        <div className="space-y-4 lg:col-span-6">
          {/* Education */}
          <div data-reveal-card className="arctic-scrim rounded-panel p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-ice-glow">
                {"////// "}
                {data.education.subheading}
              </h3>
              <span
                className={`rounded-hud px-2.5 py-0.5 font-mono text-[11px] ${
                  isPlaceholder(data.education.year)
                    ? "border border-dashed border-snow/35 text-snow/85"
                    : "border border-snow/25 text-text-white"
                }`}
              >
                Year: {data.education.year}
              </span>
            </div>
            <p className="mt-2.5 font-display text-base font-bold leading-snug text-text-white sm:text-lg">
              {data.education.degree}
            </p>
            <p className="mt-1 font-mono text-xs text-snow/90 sm:text-sm">
              {data.education.institution}
            </p>
          </div>

          {/* Internship */}
          <div data-reveal-card className="arctic-scrim rounded-panel p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-ice-glow">
                {"////// "}
                {data.internship.subheading}
              </h3>
              <span
                className={`rounded-hud px-2.5 py-0.5 font-mono text-[11px] ${
                  isPlaceholder(data.internship.dates)
                    ? "border border-dashed border-snow/35 text-snow/85"
                    : "border border-snow/25 text-text-white"
                }`}
              >
                Dates: {data.internship.dates}
              </span>
            </div>
            <p className="mt-2.5 font-mono text-xs leading-relaxed text-text-white sm:text-sm">
              {data.internship.role}
            </p>
          </div>

          {/* Certifications */}
          <div data-reveal-card className="arctic-scrim rounded-panel p-4 sm:p-5">
            <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-ice-glow">
              {"////// "}
              {data.certifications.subheading}
            </h3>
            <ul className="mt-2.5 divide-y divide-snow/15">
              {data.certifications.items.map((cert) => (
                <li
                  key={cert}
                  className="flex items-start gap-3 py-2 first:pt-0 last:pb-0"
                >
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-lemon"
                  />
                  <span className="font-mono text-xs text-text-white sm:text-sm">
                    {cert}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right HUD stack: Skills (animated chips, no percentage bars) */}
        <div className="lg:col-span-6">
          <div
            data-reveal-card
            className="arctic-scrim h-full rounded-panel p-4 sm:p-5"
          >
            <div className="flex items-center justify-between border-b border-snow/20 pb-3">
              <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-ice-glow">
                {"////// "}
                {data.skills.subheading}
              </h3>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-snow/75">
                Tooling &amp; Languages
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {data.skills.groups.map((group) => (
                <div
                  key={group.category}
                  className="rounded-hud border border-snow/20 bg-fog-deep/60 p-3.5"
                >
                  <h4 className="font-mono text-[11px] uppercase tracking-[0.16em] text-snow/80">
                    {group.category}
                  </h4>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {group.items.map((skill) => (
                      <span
                        key={skill}
                        data-skill-chip
                        className="inline-flex items-center rounded-hud border border-ice-glow/35 bg-fog-dark/70 px-2.5 py-1 font-mono text-xs font-medium text-text-white transition-colors duration-200 hover:border-lemon hover:bg-lemon hover:text-[#171717]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
