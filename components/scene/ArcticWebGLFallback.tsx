"use client";

import { siGithub, siLinkedin } from "simple-icons";
import { ENVELOPE_SVG_PATH, type ParticleShapeId } from "./proceduralTextures";

interface ArcticWebGLFallbackProps {
  activeShape?: ParticleShapeId;
}

/**
 * Fallback rendered when WebGL is disabled or context is lost.
 * Layered CSS icy gradients + faint dot grid + subtle mountain silhouettes + active logo / outlined "R".
 */
export function ArcticWebGLFallback({
  activeShape = "r",
}: ArcticWebGLFallbackProps) {
  return (
    <div
      data-webgl-fallback="true"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        background:
          "radial-gradient(circle at 50% 42%, rgba(207,228,255,0.42) 0%, rgba(141,147,165,0.5) 45%, rgba(78,84,102,0.96) 100%)",
      }}
    >
      <div className="hud-dot-grid absolute inset-0 opacity-60" />

      {/* Layered snowy mountain silhouette bands */}
      <div
        className="absolute inset-x-0 bottom-0 h-[44%]"
        style={{
          background:
            "linear-gradient(180deg, rgba(185,189,202,0) 0%, rgba(141,147,165,0.48) 38%, rgba(78,84,102,0.9) 100%)",
          clipPath:
            "polygon(0 58%, 22% 32%, 44% 52%, 68% 24%, 88% 46%, 100% 34%, 100% 100%, 0 100%)",
        }}
      />

      {/* Active logo or Monumental outlined R emblem */}
      <div className="absolute inset-0 flex items-center justify-center opacity-50">
        {activeShape === "github" && (
          <svg
            viewBox="0 0 24 24"
            className="h-[min(36vh,260px)] w-auto"
            fill="none"
          >
            <path d={siGithub.path} fill="#E4E8F1" stroke="#CFE4FF" strokeWidth="0.35" />
          </svg>
        )}

        {activeShape === "linkedin" && (
          <svg
            viewBox="0 0 24 24"
            className="h-[min(36vh,260px)] w-auto"
            fill="none"
          >
            <path d={siLinkedin.path} fill="#E4E8F1" stroke="#CFE4FF" strokeWidth="0.35" />
          </svg>
        )}

        {activeShape === "email" && (
          <svg
            viewBox="0 0 24 24"
            className="h-[min(36vh,260px)] w-auto"
            fill="none"
          >
            <path d={ENVELOPE_SVG_PATH} fill="#E4E8F1" stroke="#CFE4FF" strokeWidth="0.35" />
          </svg>
        )}

        {activeShape === "r" && (
          <svg
            viewBox="0 0 260 300"
            className="h-[min(56vh,420px)] w-auto"
            fill="none"
          >
            <path
              d="M54 260V40H148C190 40 216 64 216 104C216 135 198 158 164 166L220 260H174L126 174H92V260H54ZM92 140H142C166 140 179 127 179 105C179 83 166 71 142 71H92V140Z"
              stroke="#CFE4FF"
              strokeWidth="2.5"
            />
            <circle cx="216" cy="44" r="5" fill="#FFF21A" />
            <circle cx="54" cy="260" r="4" fill="#A31C1B" />
          </svg>
        )}
      </div>
    </div>
  );
}
