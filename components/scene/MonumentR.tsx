"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { EvaluatedSceneState } from "@/lib/sceneTimeline";
import {
  buildMonumentRBricks,
  type IcePBRTextureSet,
} from "./proceduralTextures";

interface MonumentRProps {
  sceneStateRef: React.MutableRefObject<EvaluatedSceneState>;
  pbrTextures: IcePBRTextureSet | null;
  isMobile: boolean;
  reducedMotion: boolean;
  /**
   * Optional future swap path for a licensed GLB monument model (e.g. "/models/monument-r.glb").
   */
  customModelUrl?: string;
}

function cubicInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function OptionalGLBMonument({
  url,
  sceneStateRef,
}: {
  url: string;
  sceneStateRef: React.MutableRefObject<EvaluatedSceneState>;
}) {
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!groupRef.current) return;
    const vis = sceneStateRef.current.monumentVisibility;
    groupRef.current.visible = vis > 0.005;
    groupRef.current.position.y = sceneStateRef.current.brickExplosion * 1.4;
  });

  return (
    <group ref={groupRef} position={[0, 0.12, 0]}>
      <primitive object={gltf.scene} />
    </group>
  );
}

export function MonumentR({
  sceneStateRef,
  pbrTextures,
  isMobile,
  reducedMotion,
  customModelUrl,
}: MonumentRProps) {
  const groupRef = useRef<THREE.Group>(null);
  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const seamInstancedRef = useRef<THREE.InstancedMesh>(null);
  const elapsedRef = useRef(0);
  const scratchRef = useRef<{
    dummy: THREE.Object3D;
    quatSpin: THREE.Quaternion;
    baseQuat: THREE.Quaternion;
  } | null>(null);

  const bricks = useMemo(() => buildMonumentRBricks(isMobile), [isMobile]);

  const { brickGeo, seamGeo, colorHelper } = useMemo(() => {
    // High-segment bevel (4 bevel segments) for crisp ice block silhouette
    const bGeo = new RoundedBoxGeometry(1, 1, 1, 4, 0.15);
    // Thin inner seam-glow core tucked inside gaps so ONLY seams bloom
    const sGeo = new RoundedBoxGeometry(0.92, 0.92, 0.72, 2, 0.08);
    return {
      brickGeo: bGeo,
      seamGeo: sGeo,
      colorHelper: new THREE.Color(),
    };
  }, []);

  useEffect(() => {
    const mesh = instancedRef.current;
    const seamMesh = seamInstancedRef.current;
    if (!mesh || !seamMesh) return;

    const brickMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#9BA3B5"),
      roughness: 0.62,
      metalness: 0.04,
      roughnessMap: pbrTextures?.roughnessMap ?? null,
      normalMap: pbrTextures?.normalMap ?? null,
      normalScale: new THREE.Vector2(1.2, 1.2),
      aoMap: pbrTextures?.aoMap ?? null,
      aoMapIntensity: 0.78,
      clearcoat: 0.3,
      clearcoatRoughness: 0.38,
      sheen: 0.45,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color("#CFE4FF"),
      transparent: true,
      opacity: 1,
    });

    // Seam glow layer uses selective emissive intensity (> 0.9) so Bloom highlights only the inner seams
    const seamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#FFFFFF"),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });

    mesh.material = brickMat;
    seamMesh.material = seamMat;

    const deepStone = new THREE.Color("#8D93A5");
    const lightStone = new THREE.Color("#B9BDCA");
    const burgundy = new THREE.Color("#A31C1B");
    const iceGlow = new THREE.Color("#CFE4FF").multiplyScalar(1.35);

    bricks.forEach((b, i) => {
      const shade = 0.25 + ((Math.sin(b.phase) + 1) * 0.5) * 0.75;
      colorHelper.lerpColors(deepStone, lightStone, shade);
      mesh.setColorAt(i, colorHelper);
      seamMesh.setColorAt(i, b.isAccentBurgundy ? burgundy : iceGlow);
    });

    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (seamMesh.instanceColor) seamMesh.instanceColor.needsUpdate = true;

    return () => {
      brickMat.dispose();
      seamMat.dispose();
    };
  }, [bricks, pbrTextures, colorHelper]);

  useEffect(() => {
    return () => {
      brickGeo.dispose();
      seamGeo.dispose();
    };
  }, [brickGeo, seamGeo]);

  useFrame((_, delta) => {
    if (customModelUrl) return;
    const group = groupRef.current;
    const mesh = instancedRef.current;
    const seamMesh = seamInstancedRef.current;
    if (!group || !mesh || !seamMesh) return;

    const st = sceneStateRef.current;
    const vis = st.monumentVisibility;
    group.visible = vis > 0.005;
    if (!group.visible) return;

    const exp = st.brickExplosion;
    if (!reducedMotion) {
      elapsedRef.current += Math.min(delta, 0.05);
    }
    const t = reducedMotion ? 0 : elapsedRef.current;

    const brickMat = mesh.material as THREE.MeshPhysicalMaterial;
    const seamMat = seamMesh.material as THREE.MeshBasicMaterial;

    brickMat.opacity = vis;
    brickMat.depthWrite = vis > 0.94;
    seamMat.opacity = Math.max(0.18, 0.82 * (1 - exp * 0.45)) * vis;

    if (!scratchRef.current) {
      scratchRef.current = {
        dummy: new THREE.Object3D(),
        quatSpin: new THREE.Quaternion(),
        baseQuat: new THREE.Quaternion(),
      };
    }
    const { dummy, quatSpin, baseQuat } = scratchRef.current;

    for (let i = 0; i < bricks.length; i += 1) {
      const b = bricks[i];
      // Staggered cubic in/out per brick for organic lift & dispersion
      const stagger = ((b.phase / (Math.PI * 2)) % 1) * 0.28;
      const localExp = reducedMotion
        ? exp
        : cubicInOut((exp - stagger) / (1 - stagger));
      const hover = reducedMotion
        ? 0
        : Math.sin(t * 1.05 + b.phase) * 0.035 * localExp;

      dummy.position.set(
        b.basePos.x + b.explodeDir.x * localExp,
        b.basePos.y + b.explodeDir.y * localExp + hover,
        b.basePos.z + b.explodeDir.z * localExp
      );

      baseQuat.setFromEuler(b.baseRot);
      quatSpin.setFromAxisAngle(b.spinAxis, localExp * 1.75);
      dummy.quaternion.copy(baseQuat).multiply(quatSpin);

      const scaleShrink = 1 - localExp * 0.22;
      dummy.scale.set(
        b.scale.x * scaleShrink,
        b.scale.y * scaleShrink,
        b.scale.z * scaleShrink
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Slight offset glow inset behind bricks for luminous ice seams
      dummy.position.z -= 0.04;
      dummy.scale.multiplyScalar(0.96);
      dummy.updateMatrix();
      seamMesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
    seamMesh.instanceMatrix.needsUpdate = true;
  });

  if (customModelUrl) {
    return (
      <Suspense fallback={null}>
        <OptionalGLBMonument url={customModelUrl} sceneStateRef={sceneStateRef} />
      </Suspense>
    );
  }

  return (
    <group ref={groupRef} position={[0, 0.08, 0]}>
      <instancedMesh
        ref={instancedRef}
        args={[brickGeo, undefined, bricks.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={seamInstancedRef}
        args={[seamGeo, undefined, bricks.length]}
        frustumCulled={false}
      />
    </group>
  );
}
