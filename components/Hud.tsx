"use client";

const STAGE_META = [
  { code: "00", label: "INTRO // MONUMENT" },
  { code: "01", label: "TRANSITION // SURGE" },
  { code: "02", label: "WORK // CRYSTAL" },
  { code: "03", label: "ABOUT // RING" },
  { code: "04", label: "SKILLS // CORE" },
  { code: "05", label: "FIND ME // PARTICLE R" },
  { code: "06", label: "CONTACT // HORIZON" },
];

interface HudProps {
  activeStageIndex: number;
}

export function Hud({ activeStageIndex }: HudProps) {
  const stage = STAGE_META[activeStageIndex] ?? STAGE_META[0];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      {/* Subtle atmospheric dot-grid overlay */}
      <div className="hud-dot-grid absolute inset-0 opacity-35" />

      {/* Crisp thin HUD frame ticks */}
      <div className="absolute left-3 top-20 h-4 w-4 border-l border-t border-ice-glow/45 sm:left-6" />
      <div className="absolute right-3 top-20 h-4 w-4 border-r border-t border-ice-glow/45 sm:right-6" />
      <div className="absolute bottom-3 left-3 h-4 w-4 border-b border-l border-ice-glow/45 sm:bottom-5 sm:left-6" />
      <div className="absolute bottom-3 right-3 h-4 w-4 border-b border-r border-ice-glow/45 sm:bottom-5 sm:right-6" />

      {/* Bottom-right factual stage index badge (positioned tightly below padded section bottom) */}
      <div className="absolute bottom-3 right-5 hidden items-center gap-2 rounded-hud border border-snow/20 bg-fog-deep/75 px-2.5 py-1 backdrop-blur-sm sm:bottom-5 sm:right-8 lg:flex">
        <span className="h-1.5 w-1.5 rounded-full bg-lemon" />
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-snow">
          {stage.code}
        </span>
        <span className="h-3 w-[1px] bg-snow/25" />
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-snow/85">
          {stage.label}
        </span>
      </div>
    </div>
  );
}
