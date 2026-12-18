"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { EvaluatedSceneState } from "@/lib/sceneTimeline";
import {
  fbm2D,
  mulberry32,
  ridgedMultifractal2D,
  type IcePBRTextureSet,
} from "./proceduralTextures";

interface SegmentedIceRingProps {
  sceneStateRef: React.MutableRefObject<EvaluatedSceneState>;
  pbrTextures: IcePBRTextureSet | null;
  isMobile: boolean;
  reducedMotion: boolean;
}

interface ArcSegmentBuild {
  geometry: THREE.BufferGeometry;
  assembledRot: THREE.Euler;
  scatterOffset: THREE.Vector3;
  scatterRot: THREE.Euler;
  scaleJitter: THREE.Vector3;
  stagger: number;
  phase: number;
}

interface InnerFragmentBuild {
  geometry: THREE.BufferGeometry;
  assembledPos: THREE.Vector3;
  assembledRot: THREE.Euler;
  scatterOffset: THREE.Vector3;
  phase: number;
}

function cubicInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/**
 * Creates a hand-chiselled curved arc segment from an extruded Shape with bevelSegments >= 5
 * plus deterministic low-frequency 3D noise displacement for authentic arctic stone-ice edges.
 */
function createChiselledArcGeometry(
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number,
  depth: number,
  bevelSize: number,
  seed: number,
  chiselStrength: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, startAngle, endAngle, false);
  shape.lineTo(
    Math.cos(endAngle) * innerRadius,
    Math.sin(endAngle) * innerRadius
  );
  shape.absarc(0, 0, innerRadius, endAngle, startAngle, true);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 5,
    curveSegments: 28,
    steps: 2,
  });

  // Center along Z
  geom.translate(0, 0, -depth * 0.5);

  const pos = geom.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const n1 = fbm2D(v.x * 0.85 + seed, v.y * 0.85 - seed * 0.5, 3) - 0.5;
    const n2 =
      ridgedMultifractal2D(v.x * 1.1 - seed * 0.3, v.z * 1.4 + seed, 3) - 0.35;
    const radial = Math.hypot(v.x, v.y);
    const radialDirX = radial > 0.001 ? v.x / radial : 0;
    const radialDirY = radial > 0.001 ? v.y / radial : 0;

    v.x += radialDirX * (n1 * chiselStrength + n2 * chiselStrength * 0.45);
    v.y += radialDirY * (n1 * chiselStrength + n2 * chiselStrength * 0.45);
    v.z += n2 * chiselStrength * 0.85;
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geom.computeVertexNormals();
  return geom;
}

export function SegmentedIceRing({
  sceneStateRef,
  pbrTextures,
  isMobile,
  reducedMotion,
}: SegmentedIceRingProps) {
  const rootRef = useRef<THREE.Group>(null);
  const outerGroupRef = useRef<THREE.Group>(null);
  const innerGroupRef = useRef<THREE.Group>(null);
  const outerMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const innerMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const glowTorusRef = useRef<THREE.Mesh>(null);
  const elapsedRef = useRef(0);

  const { outerBuilds, innerBuilds, glowTorusGeo } = useMemo(() => {
    const rand = mulberry32(20261217);
    const outerCount = 10; // 9 to 11 thick curved arc segments
    const outerRIn = 2.02;
    const outerROut = 2.68;
    const gap = 0.048;
    const step = (Math.PI * 2) / outerCount;

    const outerList: ArcSegmentBuild[] = [];
    for (let i = 0; i < outerCount; i += 1) {
      const a0 = i * step + gap * 0.5;
      const a1 = (i + 1) * step - gap * 0.5;
      const midAngle = (a0 + a1) * 0.5;
      const geom = createChiselledArcGeometry(
        outerRIn,
        outerROut,
        a0,
        a1,
        0.46,
        0.045,
        10.0 + i * 7.3,
        0.055
      );

      const radialDir = new THREE.Vector3(
        Math.cos(midAngle),
        Math.sin(midAngle),
        0
      );

      outerList.push({
        geometry: geom,
        assembledRot: new THREE.Euler(
          (rand() - 0.5) * 0.04,
          (rand() - 0.5) * 0.04,
          (rand() - 0.5) * 0.015
        ),
        scatterOffset: radialDir
          .multiplyScalar(2.4 + rand() * 1.4)
          .add(new THREE.Vector3(0, (rand() - 0.5) * 1.1, (rand() - 0.5) * 2.2)),
        scatterRot: new THREE.Euler(
          (rand() - 0.5) * 1.2,
          (rand() - 0.5) * 1.1,
          (rand() - 0.5) * 0.8
        ),
        scaleJitter: new THREE.Vector3(
          0.98 + rand() * 0.05,
          0.98 + rand() * 0.05,
          0.95 + rand() * 0.1
        ),
        stagger: (i / outerCount) * 0.25,
        phase: rand() * Math.PI * 2,
      });
    }

    // Inner broken ring: 6 curved arc fragments of varying lengths + 4 small floating ice blocks
    const innerList: InnerFragmentBuild[] = [];
    const arcSpecs = [
      { rIn: 1.06, rOut: 1.36, start: 0.2, len: 1.25, z: -0.08 },
      { rIn: 1.12, rOut: 1.42, start: 1.85, len: 0.72, z: 0.16 },
      { rIn: 0.82, rOut: 1.08, start: 2.95, len: 1.1, z: 0.24 },
      { rIn: 1.18, rOut: 1.46, start: 4.35, len: 0.56, z: -0.14 },
      { rIn: 0.92, rOut: 1.16, start: 5.15, len: 0.82, z: 0.12 },
      { rIn: 1.24, rOut: 1.5, start: 0.95, len: 0.44, z: 0.34 },
    ];

    arcSpecs.forEach((sp, idx) => {
      const geom = createChiselledArcGeometry(
        sp.rIn,
        sp.rOut,
        sp.start,
        sp.start + sp.len,
        0.28,
        0.036,
        80 + idx * 9.1,
        0.042
      );
      const midA = sp.start + sp.len * 0.5;
      innerList.push({
        geometry: geom,
        assembledPos: new THREE.Vector3(0, 0, sp.z),
        assembledRot: new THREE.Euler(
          (rand() - 0.5) * 0.32,
          (rand() - 0.5) * 0.34,
          0
        ),
        scatterOffset: new THREE.Vector3(
          Math.cos(midA) * 1.9,
          Math.sin(midA) * 1.9,
          (rand() - 0.5) * 1.6
        ),
        phase: idx * 0.9,
      });
    });

    // 4 small floating hand-chiselled ice blocks inside the ring
    const blockCoords: Array<[number, number, number, number]> = [
      [0.48, 0.28, 0.24, 0.34],
      [0.92, -0.34, 0.18, 0.3],
      [-0.44, -0.68, -0.12, 0.26],
      [-0.78, 0.38, 0.28, 0.28],
    ];
    blockCoords.forEach(([bx, by, bz, bs], idx) => {
      const bGeo = new RoundedBoxGeometry(bs, bs * 0.82, bs * 0.86, 4, bs * 0.16);
      const posAttr = bGeo.attributes.position as THREE.BufferAttribute;
      const tmp = new THREE.Vector3();
      for (let k = 0; k < posAttr.count; k += 1) {
        tmp.fromBufferAttribute(posAttr, k);
        const n = fbm2D(tmp.x * 3.0 + idx * 5.0, tmp.y * 3.0, 2) - 0.5;
        tmp.multiplyScalar(1 + n * 0.16);
        posAttr.setXYZ(k, tmp.x, tmp.y, tmp.z);
      }
      bGeo.computeVertexNormals();
      innerList.push({
        geometry: bGeo,
        assembledPos: new THREE.Vector3(bx, by, bz),
        assembledRot: new THREE.Euler(
          rand() * 0.8,
          rand() * 0.8,
          rand() * 0.8
        ),
        scatterOffset: new THREE.Vector3(bx * 2.2, by * 2.2, bz * 2.5),
        phase: 2.0 + idx * 1.1,
      });
    });

    // Thin emissive inner-edge torus hugging ONLY the inside edge of the outer ring
    const gTorus = new THREE.TorusGeometry(
      outerRIn - 0.015,
      0.024,
      16,
      isMobile ? 72 : 128
    );

    return { outerBuilds: outerList, innerBuilds: innerList, glowTorusGeo: gTorus };
  }, [isMobile]);

  useEffect(() => {
    const glowMesh = glowTorusRef.current;
    if (!glowMesh) return;

    const stoneMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#9AA3B5"),
      roughness: 0.6,
      metalness: 0.04,
      roughnessMap: pbrTextures?.roughnessMap ?? null,
      normalMap: pbrTextures?.normalMap ?? null,
      normalScale: new THREE.Vector2(1.2, 1.2),
      aoMap: pbrTextures?.aoMap ?? null,
      aoMapIntensity: 0.82,
      clearcoat: 0.3,
      clearcoatRoughness: 0.38,
      sheen: 0.48,
      sheenColor: new THREE.Color("#CFE4FF"),
      sheenRoughness: 0.6,
      transparent: true,
      opacity: 1,
    });

    // Inner rim glow only (emissive intensity > 0.9 blooms selectively without blowing out faces or center)
    const glowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#CFE4FF"),
      emissive: new THREE.Color("#CFE4FF"),
      emissiveIntensity: 1.45,
      roughness: 0.25,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });

    for (const m of outerMeshRefs.current) {
      if (m) m.material = stoneMat;
    }
    for (const m of innerMeshRefs.current) {
      if (m) m.material = stoneMat;
    }
    glowMesh.material = glowMat;

    return () => {
      stoneMat.dispose();
      glowMat.dispose();
    };
  }, [pbrTextures]);

  useEffect(() => {
    return () => {
      for (const b of outerBuilds) b.geometry.dispose();
      for (const b of innerBuilds) b.geometry.dispose();
      glowTorusGeo.dispose();
    };
  }, [outerBuilds, innerBuilds, glowTorusGeo]);

  useFrame((_, delta) => {
    const root = rootRef.current;
    const outerGroup = outerGroupRef.current;
    const innerGroup = innerGroupRef.current;
    const glowMesh = glowTorusRef.current;
    if (!root || !outerGroup || !innerGroup || !glowMesh) return;

    const st = sceneStateRef.current;
    const vis = st.ringVisibility;
    root.visible = vis > 0.005;
    if (!root.visible) return;

    const firstOuter = outerMeshRefs.current[0];
    if (firstOuter && firstOuter.material instanceof THREE.MeshPhysicalMaterial) {
      firstOuter.material.opacity = vis;
      firstOuter.material.depthWrite = vis > 0.94;
    }

    const gMat = glowMesh.material as THREE.MeshStandardMaterial;
    const assembly = reducedMotion ? 1 : st.ringAssembly;
    gMat.opacity = Math.max(0.0, (assembly * 0.95) * vis);
    gMat.emissiveIntensity = 1.45 * assembly;

    if (!reducedMotion) {
      elapsedRef.current += Math.min(delta, 0.05);
    }
    const t = reducedMotion ? 0 : elapsedRef.current;

    // Slight tilt + slow idle counter-rotation
    root.rotation.set(0.14, -0.08 + Math.sin(t * 0.18) * 0.04, 0);
    outerGroup.rotation.z = t * 0.045;
    innerGroup.rotation.z = -t * 0.085;

    const scatter = 1 - assembly;

    for (let i = 0; i < outerBuilds.length; i += 1) {
      const m = outerMeshRefs.current[i];
      if (!m) continue;
      const b = outerBuilds[i];
      const easedScatter = cubicInOut(
        Math.max(0, Math.min(1, (scatter - b.stagger) / (1 - b.stagger)))
      );

      m.position.set(
        b.scatterOffset.x * easedScatter,
        b.scatterOffset.y * easedScatter,
        b.scatterOffset.z * easedScatter
      );
      m.rotation.set(
        b.assembledRot.x + b.scatterRot.x * easedScatter,
        b.assembledRot.y + b.scatterRot.y * easedScatter,
        b.assembledRot.z + b.scatterRot.z * easedScatter
      );
      m.scale.copy(b.scaleJitter);
    }

    for (let i = 0; i < innerBuilds.length; i += 1) {
      const m = innerMeshRefs.current[i];
      if (!m) continue;
      const b = innerBuilds[i];
      const bob = reducedMotion ? 0 : Math.sin(t * 0.8 + b.phase) * 0.06;
      const easedScatter = cubicInOut(scatter);

      m.position.set(
        b.assembledPos.x + b.scatterOffset.x * easedScatter,
        b.assembledPos.y + b.scatterOffset.y * easedScatter + bob,
        b.assembledPos.z + b.scatterOffset.z * easedScatter
      );
      m.rotation.set(
        b.assembledRot.x + (reducedMotion ? 0 : Math.sin(t * 0.35 + b.phase) * 0.06),
        b.assembledRot.y + (reducedMotion ? 0 : Math.cos(t * 0.3 + b.phase) * 0.06),
        b.assembledRot.z
      );
    }
  });

  return (
    <group ref={rootRef} position={[0, 0.16, 0]}>
      <group ref={outerGroupRef}>
        {outerBuilds.map((b, idx) => (
          <mesh
            key={`outer-${idx}`}
            ref={(el) => {
              outerMeshRefs.current[idx] = el;
            }}
            geometry={b.geometry}
            castShadow
            receiveShadow
          />
        ))}
        <mesh ref={glowTorusRef} geometry={glowTorusGeo} position={[0, 0, 0]} />
      </group>

      <group ref={innerGroupRef}>
        {innerBuilds.map((b, idx) => (
          <mesh
            key={`inner-${idx}`}
            ref={(el) => {
              innerMeshRefs.current[idx] = el;
            }}
            geometry={b.geometry}
            castShadow
            receiveShadow
          />
        ))}
      </group>
    </group>
  );
}
