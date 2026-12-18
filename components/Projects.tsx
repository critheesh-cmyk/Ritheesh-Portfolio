"use client";

import { useRef, useState } from "react";
import type { ProjectItem } from "@/data/content";
import { ProjectDetails } from "./ProjectDetails";

interface ProjectsProps {
  projects: ProjectItem[];
  activeProjectIndex: number;
  onChangeActiveProject: (index: number) => void;
  projectScreenshots: Record<string, string[]>;
}

export function Projects({
  projects,
  activeProjectIndex,
  onChangeActiveProject,
  projectScreenshots,
}: ProjectsProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );
  const touchStartXRef = useRef<number | null>(null);

  const safeIndex =
    projects.length > 0 ? activeProjectIndex % projects.length : 0;
  const activeProject = projects[safeIndex];
  const hasMultiple = projects.length > 1;

  const cyclePrev = () => {
    if (!hasMultiple) return;
    onChangeActiveProject(
      (safeIndex - 1 + projects.length) % projects.length
    );
  };

  const cycleNext = () => {
    if (!hasMultiple) return;
    onChangeActiveProject((safeIndex + 1) % projects.length);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (!hasMultiple) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      cyclePrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      cycleNext();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (!hasMultiple || touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const dx = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 45) {
      if (dx > 0) cyclePrev();
      else cycleNext();
    }
  };

  const selectedScreenshots = selectedProject
    ? projectScreenshots[selectedProject.slug] ?? []
    : [];

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative mx-auto flex min-h-[100svh] w-full max-w-site flex-col justify-between px-page-x pb-14 pt-28 sm:pb-16 sm:pt-32"
    >
      {/* Top HUD Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="arctic-scrim rounded-hud px-4 py-3">
          <span
            data-section-eyebrow
            className="block font-mono text-[11px] uppercase tracking-[0.18em] text-ice-glow"
          >
            {"// 02 — SELECTED WORK"}
          </span>
          <h2
            id="work-heading"
            data-section-title
            className="type-section-title mt-1 font-extrabold uppercase text-text-white"
          >
            WORK
          </h2>
        </div>

        {/* Project switcher controls (supports >1 projects cleanly) */}
        <div className="arctic-scrim flex items-center gap-2 rounded-hud px-3 py-2">
          <button
            type="button"
            onClick={cyclePrev}
            disabled={!hasMultiple}
            aria-label="Previous project"
            className="rounded-hud border border-snow/25 px-2.5 py-1 font-mono text-xs text-text-white transition-colors enabled:hover:border-lemon enabled:hover:text-lemon disabled:cursor-not-allowed disabled:opacity-40"
          >
            ←
          </button>
          <span className="px-2 font-mono text-[11px] tracking-[0.14em] text-snow">
            {String(safeIndex + 1).padStart(2, "0")} /{" "}
            {String(projects.length).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={cycleNext}
            disabled={!hasMultiple}
            aria-label="Next project"
            className="rounded-hud border border-snow/25 px-2.5 py-1 font-mono text-xs text-text-white transition-colors enabled:hover:border-lemon enabled:hover:text-lemon disabled:cursor-not-allowed disabled:opacity-40"
          >
            →
          </button>
        </div>
      </div>

      {/* Central Ice Crystal HUD Callouts matching reference 11.57.39 AM.png */}
      {activeProject && (
        <div className="relative my-auto grid grid-cols-1 items-center gap-8 py-8 md:grid-cols-12">
          {/* Top-left HUD leader label pointing to the central floating ice crystal */}
          <div className="md:col-span-4 md:self-start">
            <div
              data-reveal-card
              className="arctic-scrim relative rounded-hud p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold tracking-[0.14em] text-lemon">
                  {activeProject.hudCode}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ice-glow">
                  {"// CASE"}
                </span>
              </div>
              <h3 className="mt-2 font-display text-lg font-bold leading-snug text-text-white sm:text-xl">
                {activeProject.title}
              </h3>
              <p className="mt-2 font-mono text-xs leading-relaxed text-snow/90">
                {activeProject.description}
              </p>

              {/* Diagonal HUD leader line on desktop */}
              <svg
                aria-hidden="true"
                viewBox="0 0 120 48"
                className="pointer-events-none mt-2 hidden h-10 w-28 text-ice-glow/85 md:ml-auto md:block"
                fill="none"
              >
                <polyline
                  points="4,8 78,8 114,44"
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
                <circle cx="114" cy="44" r="2.5" fill="#FFF21A" />
              </svg>
            </div>
          </div>

          {/* Center transparent hit target directly over the 3D Ice Crystal */}
          <div className="flex items-center justify-center md:col-span-4">
            <button
              type="button"
              onClick={() => setSelectedProject(activeProject)}
              aria-label={`Explore ${activeProject.title} case study`}
              className="group relative flex h-56 w-56 flex-col items-center justify-center rounded-full border border-ice-glow/30 bg-fog-deep/15 backdrop-blur-[1px] transition-all duration-300 hover:border-lemon hover:bg-fog-deep/35 sm:h-72 sm:w-72"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -left-1.5 -top-1.5 h-3 w-3 border-l-2 border-t-2 border-ice-glow/80 transition-colors group-hover:border-lemon"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-1.5 -top-1.5 h-3 w-3 border-r-2 border-t-2 border-ice-glow/80 transition-colors group-hover:border-lemon"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-3 w-3 border-b-2 border-l-2 border-ice-glow/80 transition-colors group-hover:border-lemon"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-3 w-3 border-b-2 border-r-2 border-ice-glow/80 transition-colors group-hover:border-lemon"
              />

              <span className="mt-auto mb-4 rounded-hud border border-snow/30 bg-fog-deep/85 px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-text-white transition-colors group-hover:border-lemon group-hover:bg-lemon group-hover:text-[#171717]">
                CLICK TO EXPLORE
              </span>
            </button>
          </div>

          {/* Bottom-right HUD metadata & CTA */}
          <div className="md:col-span-4 md:self-end">
            <div
              data-reveal-card
              className="arctic-scrim rounded-hud p-4 text-left md:text-right"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 md:justify-end">
                <span className="rounded-hud border border-dashed border-snow/35 px-2.5 py-1 font-mono text-[11px] text-snow">
                  YEAR: {activeProject.year}
                </span>
                <span className="rounded-hud border border-dashed border-snow/35 px-2.5 py-1 font-mono text-[11px] text-snow">
                  STATUS: {activeProject.status}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 md:justify-end">
                {activeProject.tech.map((t, i) => (
                  <span
                    key={`${activeProject.slug}-t-${i}`}
                    className="rounded-hud border border-dashed border-ice-glow/40 px-2 py-0.5 font-mono text-[10px] text-ice-glow"
                  >
                    TECH: {t}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSelectedProject(activeProject)}
                className="mt-4 inline-flex items-center gap-2 border-b-2 border-lemon pb-1 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-lemon transition-opacity hover:opacity-85"
              >
                <span>CLICK TO EXPLORE</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real accessible list of project buttons in the DOM */}
      <div className="mt-4">
        <span className="mb-2 block font-mono text-[10px] uppercase tracking-[0.18em] text-snow/75">
          {"////// Project Index"}
        </span>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <li key={project.slug}>
                <button
                  type="button"
                  onClick={() => {
                    onChangeActiveProject(idx);
                    setSelectedProject(project);
                  }}
                  className={`arctic-scrim flex w-full items-center justify-between gap-3 rounded-hud px-4 py-3 text-left transition-colors ${
                    isCurrent
                      ? "border-lemon/80"
                      : "hover:border-ice-glow/60"
                  }`}
                >
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-lemon">
                      {project.hudCode}
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-semibold text-text-white sm:text-sm">
                      {project.title}
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs text-ice-glow"
                  >
                    ↗
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <ProjectDetails
        project={selectedProject}
        screenshots={selectedScreenshots}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  );
}
