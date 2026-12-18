"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor, Preload } from "@react-three/drei";
import * as THREE from "three";
import type { ProjectItem } from "@/data/content";
import type { IceTexturePaths, TerrainTexturePaths } from "@/lib/media";
import type { SceneLandmarks } from "@/lib/sceneTimeline";
import { isWebGLAvailable } from "@/lib/webgl";
import type { ParticleShapeId } from "./proceduralTextures";
import { ArcticWebGLFallback } from "./ArcticWebGLFallback";
import { ArcticWorld } from "./ArcticWorld";

function subscribeMediaQuery(query: string, cb: () => void) {
  const mq = window.matchMedia(query);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => subscribeMediaQuery(query, cb),
    () => window.matchMedia(query).matches,
    () => false
  );
}

function useTabVisibility(): boolean {
  return useSyncExternalStore(
    (cb) => {
      document.addEventListener("visibilitychange", cb);
      return () => document.removeEventListener("visibilitychange", cb);
    },
    () => document.visibilityState === "visible",
    () => true
  );
}

class WebGLErrorBoundary extends React.Component<
  { children: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export interface SceneCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
  landmarksRef: React.MutableRefObject<SceneLandmarks>;
  activeProject: ProjectItem;
  activeLogoShape: ParticleShapeId;
  heightmapSrc: string | null;
  iceTextures: IceTexturePaths;
  terrainTextures: TerrainTexturePaths;
  onStageChange?: (stageIdx: number) => void;
}

export function SceneCanvas({
  scrollProgressRef,
  landmarksRef,
  activeProject,
  activeLogoShape,
  heightmapSrc,
  iceTextures,
  terrainTextures,
  onStageChange,
}: SceneCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [webglFailed, setWebglFailed] = useState<boolean>(
    () => !isWebGLAvailable()
  );
  const isMobile = useMediaQuery("(max-width: 767px)");
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isTabVisible = useTabVisibility();
  const [isInView, setIsInView] = useState(true);

  const [desktopDpr, setDesktopDpr] = useState<number>(() =>
    typeof window !== "undefined"
      ? Math.min(window.devicePixelRatio || 1, 2)
      : 1.5
  );

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsInView(entries[0].isIntersecting);
      },
      { threshold: 0.02 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  if (webglFailed) {
    return <ArcticWebGLFallback activeShape={activeLogoShape} />;
  }

  const active = isInView && isTabVisible;
  const frameloop = active ? (reducedMotion ? "demand" : "always") : "never";
  const effectiveDpr = isMobile ? 1.25 : desktopDpr;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-screen w-screen overflow-hidden"
    >
      <WebGLErrorBoundary onError={() => setWebglFailed(true)}>
        <Canvas
          dpr={effectiveDpr}
          shadows
          frameloop={frameloop}
          camera={{ fov: 44, near: 0.1, far: 220, position: [0.45, 2.75, 10.6] }}
          gl={{
            // Single MSAA path: EffectComposer multisampling handles MSAA when active; canvas handles it when reducedMotion skips EffectComposer
            antialias: reducedMotion,
            alpha: false,
            powerPreference: "high-performance",
          }}
          style={{ width: "100%", height: "100%", pointerEvents: "none" }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 0.9;
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.shadowMap.enabled = true;
            gl.shadowMap.type = THREE.PCFShadowMap;
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setWebglFailed(true);
            });
          }}
        >
          {!isMobile && !reducedMotion && (
            <PerformanceMonitor
              bounds={() => [50, 60]}
              onDecline={() =>
                setDesktopDpr((prev) => Math.max(1, Number((prev - 0.25).toFixed(2))))
              }
              onIncline={() =>
                setDesktopDpr((prev) => {
                  const maxDpr =
                    typeof window !== "undefined"
                      ? Math.min(window.devicePixelRatio || 1, 2)
                      : 2;
                  return Math.min(maxDpr, Number((prev + 0.25).toFixed(2)));
                })
              }
            />
          )}

          <ArcticWorld
            scrollProgressRef={scrollProgressRef}
            landmarksRef={landmarksRef}
            pointerRef={pointerRef}
            activeProject={activeProject}
            activeLogoShape={activeLogoShape}
            heightmapSrc={heightmapSrc}
            iceTextures={iceTextures}
            terrainTextures={terrainTextures}
            isMobile={isMobile}
            reducedMotion={reducedMotion}
            onStageChange={onStageChange}
          />

          <Preload all />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
