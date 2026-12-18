"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { EvaluatedSceneState } from "@/lib/sceneTimeline";
import {
  buildMorphingLogoParticles,
  type ParticleShapeId,
} from "./proceduralTextures";

interface ParticleMorphRProps {
  sceneStateRef: React.MutableRefObject<EvaluatedSceneState>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  activeShape: ParticleShapeId;
  isMobile: boolean;
  reducedMotion: boolean;
}

const SHAPE_TO_INDEX: Record<ParticleShapeId, number> = {
  r: 0,
  github: 1,
  linkedin: 2,
  email: 3,
};

const vertexShader = /* glsl */ `
  attribute vec3 aTargetR;
  attribute vec3 aTargetGithub;
  attribute vec3 aTargetLinkedin;
  attribute vec3 aTargetEmail;
  attribute float aSize;
  attribute float aPhase;

  uniform float uStageMorph;
  uniform float uLogoMorph;
  uniform float uFromIdx;
  uniform float uToIdx;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReduced;
  uniform float uResponsiveScale;
  uniform vec2 uPointer;
  uniform float uOpacity;

  varying vec3 vColor;
  varying float vAlpha;

  vec3 pickLogoTarget(float idx) {
    if (idx < 0.5) return aTargetR;
    if (idx < 1.5) return aTargetGithub;
    if (idx < 2.5) return aTargetLinkedin;
    return aTargetEmail;
  }

  void main() {
    vColor = color;
    float motion = 1.0 - uReduced;

    vec3 fromPos = pickLogoTarget(uFromIdx);
    vec3 toPos = pickLogoTarget(uToIdx);

    // Cubic ease-in-out on uLogoMorph (0..1 over ~0.9s)
    float t = clamp(uLogoMorph, 0.0, 1.0);
    float eased = t < 0.5
      ? 4.0 * t * t * t
      : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;

    vec3 logoPos = mix(fromPos, toPos, eased);

    // Slight swirl and scatter peaking in the middle of the morph
    if (motion > 0.01 && t > 0.001 && t < 0.999) {
      float bell = sin(t * 3.14159265);
      float swirlAngle = bell * (1.2 + fract(aPhase) * 1.4);
      vec2 centerOffset = logoPos.xy - vec2(0.0, 1.5);
      float c = cos(swirlAngle);
      float s = sin(swirlAngle);
      vec2 rotated = mat2(c, -s, s, c) * centerOffset;
      vec2 radial = length(centerOffset) > 0.001
        ? normalize(centerOffset)
        : vec2(cos(aPhase), sin(aPhase));
      logoPos.xy = vec2(0.0, 1.5) + rotated + radial * bell * (0.28 + 0.36 * fract(aPhase * 2.7));
      logoPos.z += sin(aPhase * 5.0) * bell * 0.52;
    }

    logoPos.xy = (logoPos.xy - vec2(0.0, 1.5)) * uResponsiveScale + vec2(0.0, 1.5);
    logoPos.z *= uResponsiveScale;

    // Stage morph: turbulent center blob (uStageMorph=0) -> Find Me logo (uStageMorph=1)
    vec3 pos = mix(position, logoPos, uStageMorph);

    // Gentle floating drift
    float amp = mix(0.1, 0.024, uStageMorph) * motion;
    pos.x += sin(uTime * 1.1 + aPhase) * amp;
    pos.y += cos(uTime * 0.92 + aPhase * 1.2) * amp;
    pos.z += sin(uTime * 0.8 + aPhase * 0.8) * amp;

    // Local cursor repulsion when standing in Find Me
    if (uStageMorph > 0.35 && motion > 0.01) {
      vec2 worldPtr = uPointer * vec2(2.6, 2.0) + vec2(0.0, 1.5);
      vec2 diff = pos.xy - worldPtr;
      float d = length(diff);
      float rad = 0.82;
      if (d < rad) {
        float push = pow(1.0 - d / rad, 2.0) * 0.42 * uStageMorph;
        vec2 dir = d > 0.001 ? diff / d : vec2(0.0, 1.0);
        pos.xy += dir * push;
        pos.z += push * 0.55;
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float ptSize = aSize * uPixelRatio * (6.2 / max(-mvPos.z, 1.0));
    gl_PointSize = clamp(ptSize, 1.6, 12.5);

    float depthFade = clamp(1.0 - (-mvPos.z / 20.0), 0.42, 0.98);
    vAlpha = depthFade * uOpacity;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float alpha = (1.0 - smoothstep(0.24, 0.5, d)) * vAlpha;
    gl_FragColor = vec4(vColor, alpha);
    #include <colorspace_fragment>
  }
`;

export function ParticleMorphR({
  sceneStateRef,
  pointerRef,
  activeShape,
  isMobile,
  reducedMotion,
}: ParticleMorphRProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const { gl, size, invalidate } = useThree();
  const pointCount = isMobile ? 3500 : 10000;

  // Imperative morph transition state (zero React re-renders per frame)
  const fromIdxRef = useRef<number>(SHAPE_TO_INDEX[activeShape]);
  const toIdxRef = useRef<number>(SHAPE_TO_INDEX[activeShape]);
  const morphAnimRef = useRef<number>(1);
  const crossfadeAlphaRef = useRef<number>(1);
  const prevShapeRef = useRef<ParticleShapeId>(activeShape);

  const geometry = useMemo(() => {
    const buffers = buildMorphingLogoParticles(pointCount);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      "position",
      new THREE.BufferAttribute(buffers.blobPositions, 3)
    );
    geom.setAttribute(
      "aTargetR",
      new THREE.BufferAttribute(buffers.rPositions, 3)
    );
    geom.setAttribute(
      "aTargetGithub",
      new THREE.BufferAttribute(buffers.githubPositions, 3)
    );
    geom.setAttribute(
      "aTargetLinkedin",
      new THREE.BufferAttribute(buffers.linkedinPositions, 3)
    );
    geom.setAttribute(
      "aTargetEmail",
      new THREE.BufferAttribute(buffers.emailPositions, 3)
    );
    geom.setAttribute("color", new THREE.BufferAttribute(buffers.colors, 3));
    geom.setAttribute("aSize", new THREE.BufferAttribute(buffers.sizes, 1));
    geom.setAttribute("aPhase", new THREE.BufferAttribute(buffers.phases, 1));
    geom.computeBoundingSphere();
    return geom;
  }, [pointCount]);

  useEffect(() => {
    const pts = pointsRef.current;
    if (!pts) return;

    const initialIdx = SHAPE_TO_INDEX[prevShapeRef.current];
    const mat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uStageMorph: { value: 0 },
        uLogoMorph: { value: 1 },
        uFromIdx: { value: initialIdx },
        uToIdx: { value: initialIdx },
        uTime: { value: 0 },
        uPixelRatio: { value: gl.getPixelRatio() },
        uReduced: { value: reducedMotion ? 1 : 0 },
        uResponsiveScale: { value: 1 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uOpacity: { value: 0 },
      },
    });

    pts.material = mat;
    return () => {
      mat.dispose();
    };
  }, [gl, reducedMotion]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  // Trigger smooth 0.9s GPU morph when activeShape changes (or instant crossfade under reducedMotion)
  useEffect(() => {
    if (prevShapeRef.current === activeShape) return;
    prevShapeRef.current = activeShape;

    const nextIdx = SHAPE_TO_INDEX[activeShape];
    if (reducedMotion) {
      fromIdxRef.current = nextIdx;
      toIdxRef.current = nextIdx;
      morphAnimRef.current = 1;
      crossfadeAlphaRef.current = 0.28;
      invalidate();
      return;
    }

    fromIdxRef.current = toIdxRef.current;
    toIdxRef.current = nextIdx;
    morphAnimRef.current = 0;
  }, [activeShape, reducedMotion, invalidate]);

  useFrame((_, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const mat = pts.material as THREE.ShaderMaterial;
    if (!mat?.uniforms) return;

    const st = sceneStateRef.current;
    const vis = st.particleRVisibility;
    pts.visible = vis > 0.01;
    if (!pts.visible) return;

    const dt = Math.min(delta, 0.05);

    if (reducedMotion) {
      if (crossfadeAlphaRef.current < 1) {
        crossfadeAlphaRef.current = Math.min(1, crossfadeAlphaRef.current + dt * 4.2);
        invalidate();
      }
      mat.uniforms.uLogoMorph.value = 1;
      mat.uniforms.uOpacity.value = vis * crossfadeAlphaRef.current;
    } else {
      if (morphAnimRef.current < 1) {
        // ~0.9s smooth morph duration
        morphAnimRef.current = Math.min(1, morphAnimRef.current + dt / 0.9);
      }
      mat.uniforms.uLogoMorph.value = morphAnimRef.current;
      mat.uniforms.uOpacity.value = vis;
      mat.uniforms.uTime.value += dt;
    }

    mat.uniforms.uFromIdx.value = fromIdxRef.current;
    mat.uniforms.uToIdx.value = toIdxRef.current;
    mat.uniforms.uStageMorph.value = st.particleMorph;
    mat.uniforms.uPixelRatio.value = gl.getPixelRatio();

    const aspect = size.width / Math.max(size.height, 1);
    mat.uniforms.uResponsiveScale.value = aspect < 0.8 ? 0.78 : 1.0;

    if (!reducedMotion) {
      mat.uniforms.uPointer.value.x = THREE.MathUtils.lerp(
        mat.uniforms.uPointer.value.x,
        pointerRef.current.x,
        0.1
      );
      mat.uniforms.uPointer.value.y = THREE.MathUtils.lerp(
        mat.uniforms.uPointer.value.y,
        pointerRef.current.y,
        0.1
      );

      // Face the camera squarely with only subtle parallax tilt so logos stay readable
      pts.rotation.y = THREE.MathUtils.lerp(
        pts.rotation.y,
        pointerRef.current.x * 0.14,
        0.07
      );
      pts.rotation.x = THREE.MathUtils.lerp(
        pts.rotation.x,
        -pointerRef.current.y * 0.08,
        0.07
      );
    } else {
      pts.rotation.set(0, 0, 0);
    }
  });

  return <points ref={pointsRef} geometry={geometry} frustumCulled={false} />;
}
