"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mulberry32 } from "./proceduralTextures";

interface SnowParticlesProps {
  isMobile: boolean;
  reducedMotion: boolean;
}

const snowVertex = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReduced;

  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float motion = 1.0 - uReduced;
    pos.y = mod(pos.y - uTime * 0.26 * motion + 6.0, 14.0) - 2.0;
    pos.x += sin(uTime * 0.45 + aPhase) * 0.35 * motion;
    pos.z += cos(uTime * 0.38 + aPhase) * 0.35 * motion;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aSize * uPixelRatio * (6.5 / max(-mvPos.z, 1.0)), 1.0, 6.0);
    vAlpha = clamp(1.0 - (-mvPos.z / 24.0), 0.12, 0.68);
  }
`;

const snowFragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float a = (1.0 - smoothstep(0.18, 0.5, d)) * vAlpha;
    gl_FragColor = vec4(0.92, 0.95, 1.0, a);
  }
`;

export function SnowParticles({ isMobile, reducedMotion }: SnowParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const rand = mulberry32(9911);
    const count = isMobile ? 420 : 1100;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (rand() - 0.5) * 26;
      positions[i * 3 + 1] = rand() * 14 - 2;
      positions[i * 3 + 2] = (rand() - 0.5) * 26;
      sizes[i] = 1.6 + rand() * 2.6;
      phases[i] = rand() * Math.PI * 2;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geom.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    return geom;
  }, [isMobile]);

  useEffect(() => {
    const pts = pointsRef.current;
    if (!pts) return;

    const mat = new THREE.ShaderMaterial({
      vertexShader: snowVertex,
      fragmentShader: snowFragment,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: isMobile ? 1.25 : 1.5 },
        uReduced: { value: reducedMotion ? 1 : 0 },
      },
    });

    pts.material = mat;
    return () => {
      mat.dispose();
    };
  }, [isMobile, reducedMotion]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const pts = pointsRef.current;
    if (!pts) return;
    const mat = pts.material as THREE.ShaderMaterial;
    if (mat?.uniforms?.uTime) {
      mat.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  return <points ref={pointsRef} geometry={geometry} frustumCulled={false} />;
}
