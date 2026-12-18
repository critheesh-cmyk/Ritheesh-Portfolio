"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { EvaluatedSceneState } from "@/lib/sceneTimeline";
import type { IcePBRTextureSet } from "./proceduralTextures";

interface ConcentricPlatformProps {
  sceneStateRef: React.MutableRefObject<EvaluatedSceneState>;
  pbrTextures: IcePBRTextureSet | null;
}

export function ConcentricPlatform({
  sceneStateRef,
  pbrTextures,
}: ConcentricPlatformProps) {
  const groupRef = useRef<THREE.Group>(null);
  const discRef = useRef<THREE.Mesh>(null);
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);

  const { discGeo, ringGeos } = useMemo(() => {
    const dGeo = new THREE.CylinderGeometry(8.5, 8.8, 0.4, 64);
    const radii = [1.5, 2.35, 3.25, 4.2, 5.25];
    const rGeos = radii.map(
      (r) => new THREE.TorusGeometry(r, r > 4.8 ? 0.045 : 0.02, 12, 96)
    );
    return { discGeo: dGeo, ringGeos: rGeos };
  }, []);

  useEffect(() => {
    const disc = discRef.current;
    if (!disc) return;

    const discMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#7E8699"),
      roughness: 0.75,
      metalness: 0.06,
      roughnessMap: pbrTextures?.roughnessMap ?? null,
      normalMap: pbrTextures?.normalMap ?? null,
      normalScale: new THREE.Vector2(1.0, 1.0),
      aoMap: pbrTextures?.aoMap ?? null,
      aoMapIntensity: 0.7,
      clearcoat: 0.18,
      clearcoatRoughness: 0.5,
      transparent: true,
      opacity: 1,
    });

    const rimMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#CFE4FF"),
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });

    disc.material = discMat;
    for (const rMesh of ringRefs.current) {
      if (rMesh) rMesh.material = rimMat;
    }

    return () => {
      discMat.dispose();
      rimMat.dispose();
    };
  }, [pbrTextures]);

  useEffect(() => {
    return () => {
      discGeo.dispose();
      for (const g of ringGeos) g.dispose();
    };
  }, [discGeo, ringGeos]);

  useFrame(() => {
    const group = groupRef.current;
    const disc = discRef.current;
    const firstRing = ringRefs.current[0];
    if (!group || !disc || !firstRing) return;

    const vis = sceneStateRef.current.concentricVisibility;
    group.visible = vis > 0.005;
    if (!group.visible) return;

    const dMat = disc.material as THREE.MeshPhysicalMaterial;
    dMat.opacity = vis;
    dMat.depthWrite = vis > 0.92;
    (firstRing.material as THREE.MeshBasicMaterial).opacity = 0.55 * vis;
  });

  return (
    <group ref={groupRef} position={[0, -0.35, 0]}>
      <mesh ref={discRef} geometry={discGeo} position={[0, -0.2, 0]} />
      {ringGeos.map((geo, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            ringRefs.current[idx] = el;
          }}
          geometry={geo}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.02, 0]}
        />
      ))}
    </group>
  );
}
