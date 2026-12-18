"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { ProjectItem } from "@/data/content";
import { isPlaceholder } from "@/lib/placeholders";

interface ProjectDetailsProps {
  project: ProjectItem | null;
  screenshots: string[];
  onClose: () => void;
}

export function ProjectDetails({
  project,
  screenshots,
  onClose,
}: ProjectDetailsProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (project) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      if (!dialog.open) {
        dialog.showModal();
      }
      closeButtonRef.current?.focus();
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    } else if (dialog.open) {
      dialog.close();
      returnFocusRef.current?.focus();
      returnFocusRef.current = null;
    }
  }, [project]);

  const handleBackdropClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onClose();
  };

  const hasValidLink = project ? !isPlaceholder(project.link) : false;

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      onCancel={handleCancel}
      aria-labelledby="project-details-title"
      className="case-dialog m-auto max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto rounded-panel border border-ice-glow/40 bg-fog-deep/95 p-0 text-text-white shadow-2xl backdrop-blur-xl"
    >
      {project && (
        <div className="p-card-pad">
          <div className="flex items-start justify-between gap-4 border-b border-snow/20 pb-5">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-lemon">
                {project.hudCode} {"// CASE STUDY"}
              </span>
              <h3
                id="project-details-title"
                className="mt-1.5 font-display text-xl font-bold tracking-tight text-text-white sm:text-2xl"
              >
                {project.title}
              </h3>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close case study"
              className="shrink-0 rounded-hud border border-snow/35 bg-fog-deep px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.12em] text-text-white transition-colors hover:border-lemon hover:text-lemon"
            >
              [ ESC / CLOSE ]
            </button>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <span className="rounded-hud border border-dashed border-snow/35 px-3 py-1 font-mono text-xs text-snow">
              YEAR: {project.year}
            </span>
            <span className="rounded-hud border border-dashed border-snow/35 px-3 py-1 font-mono text-xs text-snow">
              STATUS: {project.status}
            </span>
          </div>

          <div className="mt-6">
            <h4 className="font-mono text-xs uppercase tracking-[0.16em] text-ice-glow">
              {"////// About"}
            </h4>
            <p className="mt-2 font-mono text-sm leading-relaxed text-text-white sm:text-base">
              {project.description}
            </p>
          </div>

          <div className="mt-6 rounded-hud border border-snow/20 bg-fog-dark/45 p-4">
            <h4 className="font-mono text-xs uppercase tracking-[0.16em] text-lemon">
              {"////// Contribution"}
            </h4>
            <p className="mt-2 border-l-2 border-burgundy pl-3.5 font-mono text-xs leading-relaxed text-snow sm:text-sm">
              {project.contribution}
            </p>
          </div>

          <div className="mt-6">
            <h4 className="font-mono text-xs uppercase tracking-[0.16em] text-ice-glow">
              {"////// Technologies"}
            </h4>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {project.tech.map((item, idx) => (
                <span
                  key={`${project.slug}-modal-tech-${idx}`}
                  className={`rounded-hud px-3 py-1 font-mono text-xs ${
                    isPlaceholder(item)
                      ? "border border-dashed border-snow/40 text-snow/85"
                      : "border border-lemon bg-lemon font-semibold text-[#171717]"
                  }`}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <h4 className="font-mono text-xs uppercase tracking-[0.16em] text-ice-glow">
              {"////// Screenshots"}
            </h4>
            {screenshots.length > 0 ? (
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {screenshots.map((src, idx) => (
                  <figure
                    key={src}
                    className="relative aspect-[16/10] overflow-hidden rounded-hud border border-snow/25 bg-fog-deep"
                  >
                    <Image
                      src={src}
                      alt={`${project.title} screenshot ${idx + 1}`}
                      fill
                      sizes="(max-width: 640px) 100vw, 360px"
                      loading="lazy"
                      className="object-cover"
                    />
                  </figure>
                ))}
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {project.screenshots.map((placeholder, idx) => (
                  <div
                    key={`${project.slug}-ss-${idx}`}
                    className="flex aspect-[16/10] flex-col items-center justify-center rounded-hud border border-dashed border-snow/35 bg-fog-dark/35 p-4 text-center"
                  >
                    <span className="rounded-hud border border-lemon/60 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-lemon">
                      {placeholder}
                    </span>
                    <span className="mt-2 font-mono text-[11px] text-snow/80">
                      public/projects/hero-tracker-{idx + 1}.png
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-snow/20 pt-5">
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-snow/75">
                Project Link
              </span>
              {hasValidLink ? (
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-2 rounded-pill border border-[#171717] bg-lemon px-4 py-2 font-mono text-xs font-semibold text-[#171717]"
                >
                  Open Project →
                </a>
              ) : (
                <span className="mt-1.5 inline-block rounded-hud border border-dashed border-snow/40 px-3 py-1.5 font-mono text-xs text-snow/85">
                  {project.link}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
