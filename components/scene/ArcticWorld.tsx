"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { EffectComposer, Bloom, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import * as THREE from "three";
import type { ProjectItem } from "@/data/content";
import type { IceTexturePaths, TerrainTexturePaths } from "@/lib/media";
import {
  createCameraSplineRig,
  createInitialSceneState,
  evaluateSceneState,
  type SceneLandmarks,
} from "@/lib/sceneTimeline";
import {
  generateIcePBRTextures,
  generateTerrainPBRTextures,
  type IcePBRTextureSet,
  type ParticleShapeId,
  type TerrainPBRTextureSet,
} from "./proceduralTextures";
import { ArcticSky } from "./ArcticSky";
import { ArcticTerrain } from "./ArcticTerrain";
import { MonumentR } from "./MonumentR";
import { FloatingWireframes } from "./FloatingWireframes";
import { SnowParticles } from "./SnowParticles";
import { CrystalProjectCard } from "./CrystalProjectCard";
import { SegmentedIceRing } from "./SegmentedIceRing";
import { ConcentricPlatform } from "./ConcentricPlatform";
import { ParticleMorphR } from "./ParticleMorphR";
import {
  SoftTransition,
  type SoftTransitionEffectImpl,
} from "./SoftTransitionEffect";

interface ArcticWorldProps {
  scrollProgressRef: React.MutableRefObject<number>;
  landmarksRef: React.MutableRefObject<SceneLandmarks>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  activeProject: ProjectItem;
  activeLogoShape: ParticleShapeId;
  heightmapSrc: string | null;
  iceTextures: IceTexturePaths;
  terrainTextures: TerrainTexturePaths;
  isMobile: boolean;
  reducedMotion: boolean;
  onStageChange?: (stageIdx: number) => void;
}

export function ArcticWorld({
  scrollProgressRef,
  landmarksRef,
  pointerRef,
  activeProject,
  activeLogoShape,
  heightmapSrc,
  iceTextures,
  terrainTextures,
  isMobile,
  reducedMotion,
  onStageChange,
}: ArcticWorldProps) {
  const { camera, scene, gl, size, invalidate } = useThree();
  const fogRef = useRef<THREE.FogExp2>(null);
  const bgColorRef = useRef<THREE.Color>(null);
  const dampedProgressRef = useRef(0);
  const sceneStateRef = useRef(createInitialSceneState());
  const softBlurRef = useRef<SoftTransitionEffectImpl | null>(null);
  const lastReportedStageRef = useRef<number>(-1);
  const elapsedRef = useRef(0);

  const splineRig = useMemo(() => createCameraSplineRig(), []);
  const lookTargetVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const bgFogMid = useMemo(() => new THREE.Color("#8D93A5"), []);
  const bgFogLight = useMemo(() => new THREE.Color("#B9BDCA"), []);
  const bgFogDark = useMemo(() => new THREE.Color("#4E5466"), []);
  const activeBgColor = useMemo(() => new THREE.Color("#8D93A5"), []);

  // Generate 2048x2048 (desktop) or 1024x1024 (mobile) seamless PBR ice and terrain maps once up front
  const proceduralPbr = useMemo(
    () => generateIcePBRTextures(gl, isMobile ? 1024 : 2048),
    [gl, isMobile]
  );

  const proceduralTerrainPbr = useMemo(
    () => generateTerrainPBRTextures(gl, isMobile ? 1024 : 2048),
    [gl, isMobile]
  );

  const [overrideMaps, setOverrideMaps] = useState<Partial<IcePBRTextureSet>>({});
  const [overrideTerrainMaps, setOverrideTerrainMaps] = useState<
    Partial<TerrainPBRTextureSet>
  >({});

  // Optional user-supplied textures in public/textures/ice-*
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy() || 1);
    const loaded: THREE.Texture[] = [];
    let cancelled = false;

    const loadMap = (
      src: string | null,
      key: "normalMap" | "roughnessMap" | "aoMap"
    ) => {
      if (!src) return;
      loader.load(src, (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = maxAniso;
        tex.colorSpace = THREE.NoColorSpace;
        tex.needsUpdate = true;
        loaded.push(tex);
        setOverrideMaps((prev) => ({ ...prev, [key]: tex }));
      });
    };

    loadMap(iceTextures.normalSrc, "normalMap");
    loadMap(iceTextures.roughnessSrc, "roughnessMap");
    loadMap(iceTextures.aoSrc, "aoMap");

    return () => {
      cancelled = true;
      for (const tex of loaded) tex.dispose();
    };
  }, [gl, iceTextures.normalSrc, iceTextures.roughnessSrc, iceTextures.aoSrc]);

  // Optional user-supplied terrain maps in public/textures/terrain/
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    const maxAniso = gl.capabilities.getMaxAnisotropy() || 1;
    const loaded: THREE.Texture[] = [];
    let cancelled = false;

    const loadTerrainMap = (
      src: string | null,
      key: "albedoMap" | "normalMap" | "roughnessMap" | "aoMap" | "heightMap",
      colorSpace: THREE.ColorSpace
    ) => {
      if (!src) return;
      loader.load(src, (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = maxAniso;
        tex.colorSpace = colorSpace;
        tex.needsUpdate = true;
        loaded.push(tex);
        setOverrideTerrainMaps((prev) => ({ ...prev, [key]: tex }));
      });
    };

    loadTerrainMap(terrainTextures.albedoSrc, "albedoMap", THREE.SRGBColorSpace);
    loadTerrainMap(terrainTextures.normalSrc, "normalMap", THREE.NoColorSpace);
    loadTerrainMap(terrainTextures.roughnessSrc, "roughnessMap", THREE.NoColorSpace);
    loadTerrainMap(terrainTextures.aoSrc, "aoMap", THREE.NoColorSpace);
    loadTerrainMap(terrainTextures.heightSrc, "heightMap", THREE.NoColorSpace);

    return () => {
      cancelled = true;
      for (const tex of loaded) tex.dispose();
    };
  }, [
    gl,
    terrainTextures.albedoSrc,
    terrainTextures.normalSrc,
    terrainTextures.roughnessSrc,
    terrainTextures.aoSrc,
    terrainTextures.heightSrc,
  ]);

  const activePbrTextures = useMemo<IcePBRTextureSet>(
    () => ({
      normalMap: overrideMaps.normalMap ?? proceduralPbr.normalMap,
      roughnessMap: overrideMaps.roughnessMap ?? proceduralPbr.roughnessMap,
      aoMap: overrideMaps.aoMap ?? proceduralPbr.aoMap,
      dispose: proceduralPbr.dispose,
    }),
    [overrideMaps, proceduralPbr]
  );

  const activeTerrainTextures = useMemo<TerrainPBRTextureSet>(
    () => ({
      albedoMap: overrideTerrainMaps.albedoMap ?? proceduralTerrainPbr.albedoMap,
      normalMap: overrideTerrainMaps.normalMap ?? proceduralTerrainPbr.normalMap,
      roughnessMap:
        overrideTerrainMaps.roughnessMap ?? proceduralTerrainPbr.roughnessMap,
      aoMap: overrideTerrainMaps.aoMap ?? proceduralTerrainPbr.aoMap,
      heightMap: overrideTerrainMaps.heightMap ?? proceduralTerrainPbr.heightMap,
      dispose: proceduralTerrainPbr.dispose,
    }),
    [overrideTerrainMaps, proceduralTerrainPbr]
  );

  // Dispose procedural textures on unmount and precompile shaders on load to avoid scroll hitches
  useEffect(() => {
    dampedProgressRef.current = scrollProgressRef.current;
    const raf = requestAnimationFrame(() => {
      try {
        gl.compile(scene, camera);
      } catch {
        // Ignore non-fatal compile pre-warm issues
      }
    });

    return () => {
      cancelAnimationFrame(raf);
      proceduralPbr.dispose();
      proceduralTerrainPbr.dispose();
    };
  }, [proceduralPbr, proceduralTerrainPbr, gl, scene, camera, scrollProgressRef]);

  useEffect(() => {
    if (reducedMotion) {
      dampedProgressRef.current = scrollProgressRef.current;
      evaluateSceneState(
        dampedProgressRef.current,
        landmarksRef.current,
        splineRig,
        sceneStateRef.current
      );
      invalidate();
    }
  }, [reducedMotion, scrollProgressRef, landmarksRef, splineRig, invalidate]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const targetP = scrollProgressRef.current;

    if (reducedMotion) {
      dampedProgressRef.current = targetP;
    } else {
      // Smooth exponential damping (lambda = 5.0)
      dampedProgressRef.current = THREE.MathUtils.damp(
        dampedProgressRef.current,
        targetP,
        5.0,
        dt
      );
    }

    const st = evaluateSceneState(
      dampedProgressRef.current,
      landmarksRef.current,
      splineRig,
      sceneStateRef.current
    );

    if (st.activeStageIndex !== lastReportedStageRef.current) {
      lastReportedStageRef.current = st.activeStageIndex;
      onStageChange?.(st.activeStageIndex);
    }

    const ptrX = reducedMotion ? 0 : pointerRef.current.x * 0.22;
    const ptrY = reducedMotion ? 0 : pointerRef.current.y * 0.12;

    const aspect = size.width / Math.max(size.height, 1);
    const portraitZBoost = aspect < 0.78 ? (0.78 - aspect) * 6.2 : 0;

    camera.position.set(st.camX + ptrX, st.camY + ptrY, st.camZ + portraitZBoost);
    lookTargetVec.set(st.lookX, st.lookY, st.lookZ);
    camera.lookAt(lookTargetVec);

    if (st.fogColorMix < 0.5) {
      activeBgColor.lerpColors(bgFogDark, bgFogMid, st.fogColorMix * 2.0);
    } else {
      activeBgColor.lerpColors(bgFogMid, bgFogLight, (st.fogColorMix - 0.5) * 2.0);
    }

    if (bgColorRef.current) {
      bgColorRef.current.copy(activeBgColor);
    }
    if (fogRef.current) {
      fogRef.current.color.copy(activeBgColor);
      fogRef.current.density = st.fogDensity;
    }

    if (softBlurRef.current) {
      const uBlur = softBlurRef.current.uniforms.get("uBlur");
      if (uBlur) uBlur.value = reducedMotion ? 0 : st.softBlurAmount;
    }
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={["#8D93A5"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#8D93A5", 0.0135]} />

      <ArcticSky reducedMotion={reducedMotion} />

      {/* Hemisphere fill + cool-white low-angle shadow key light + soft blue rim light */}
      <hemisphereLight
        color="#DCE6F5"
        groundColor="#4E5466"
        intensity={0.82}
      />
      <directionalLight
        position={[-14, 7.5, 6]}
        intensity={2.2}
        color="#F4F8FF"
        castShadow={!isMobile}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={42}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[11, 4.5, -9]}
        intensity={0.78}
        color="#9CC4FF"
      />

      {/* Procedural environment map (no external HDR downloads) */}
      <Environment resolution={isMobile ? 128 : 256} frames={1}>
        <Lightformer
          form="ring"
          intensity={2.2}
          color="#CFE4FF"
          position={[0, 6, 4]}
          scale={[7, 7, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#FFFFFF"
          position={[-7, 3, 1]}
          scale={[5, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#6A7287"
          position={[6, -4, 3]}
          scale={[7, 4, 1]}
        />
      </Environment>

      {/* Soft grounding contact shadows under Monument R */}
      {!isMobile && (
        <ContactShadows
          position={[0, 0.085, 0]}
          opacity={0.34}
          scale={11}
          blur={2.4}
          far={4.2}
          resolution={256}
          frames={1}
          color="#2C3242"
        />
      )}

      <ArcticTerrain
        sceneStateRef={sceneStateRef}
        terrainTextures={activeTerrainTextures}
        heightmapSrc={heightmapSrc}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      <MonumentR
        sceneStateRef={sceneStateRef}
        pbrTextures={activePbrTextures}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      <FloatingWireframes
        sceneStateRef={sceneStateRef}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      <SnowParticles isMobile={isMobile} reducedMotion={reducedMotion} />

      <CrystalProjectCard
        sceneStateRef={sceneStateRef}
        pointerRef={pointerRef}
        pbrTextures={activePbrTextures}
        project={activeProject}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      <SegmentedIceRing
        sceneStateRef={sceneStateRef}
        pbrTextures={activePbrTextures}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      <ConcentricPlatform
        sceneStateRef={sceneStateRef}
        pbrTextures={activePbrTextures}
      />

      <ParticleMorphR
        sceneStateRef={sceneStateRef}
        pointerRef={pointerRef}
        activeShape={activeLogoShape}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      {!reducedMotion &&
        (isMobile ? (
          <EffectComposer multisampling={0}>
            <Bloom
              intensity={0.28}
              luminanceThreshold={0.92}
              luminanceSmoothing={0.25}
              mipmapBlur
            />
            <SoftTransition ref={softBlurRef} />
          </EffectComposer>
        ) : (
          <EffectComposer multisampling={4}>
            <Bloom
              intensity={0.35}
              luminanceThreshold={0.9}
              luminanceSmoothing={0.24}
              mipmapBlur
            />
            <SoftTransition ref={softBlurRef} />
            <Noise
              blendFunction={BlendFunction.SOFT_LIGHT}
              opacity={0.032}
            />
            <Vignette offset={0.36} darkness={0.28} />
          </EffectComposer>
        ))}
    </>
  );
}
