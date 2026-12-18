"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface ArcticSkyProps {
  reducedMotion: boolean;
}

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const skyFragment = /* glsl */ `
  varying vec3 vDir;

  void main() {
    float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 fogMid = vec3(0.553, 0.576, 0.647);    // #8D93A5
    vec3 fogLight = vec3(0.725, 0.741, 0.792);  // #B9BDCA
    vec3 horizonGlow = vec3(0.84, 0.89, 0.96);  // faint bright icy horizon glow

    // Vertical gradient from fog-light near horizon to fog-mid overhead
    float skyRamp = smoothstep(0.42, 0.95, h);
    vec3 col = mix(fogLight, fogMid, skyRamp);

    // Subtle luminous band right above the mountain horizon
    float horizonBand = exp(-pow((vDir.y - 0.06) * 7.5, 2.0));
    col = mix(col, horizonGlow, horizonBand * 0.42);

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function ArcticSky({ reducedMotion }: ArcticSkyProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.SphereGeometry(140, 32, 24), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const mat = new THREE.ShaderMaterial({
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    mesh.material = mat;
    return () => {
      mat.dispose();
    };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    if (reducedMotion || !meshRef.current) return;
    meshRef.current.position.x = state.camera.position.x;
    meshRef.current.position.z = state.camera.position.z;
  });

  return <mesh ref={meshRef} geometry={geometry} frustumCulled={false} />;
}
