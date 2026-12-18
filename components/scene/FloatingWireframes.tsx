"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { EvaluatedSceneState } from "@/lib/sceneTimeline";
import { mulberry32 } from "./proceduralTextures";

interface FloatingWireframesProps {
  sceneStateRef: React.MutableRefObject<EvaluatedSceneState>;
  isMobile: boolean;
  reducedMotion: boolean;
}

interface PolyItem {
  position: THREE.Vector3;
  rotationSpeed: THREE.Vector3;
  scale: number;
  phase: number;
  label: string;
}

function createNumberSpriteTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 64, 32);
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(228, 232, 241, 0.86)";
    ctx.fillText(text, 32, 16);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function FloatingWireframes({
  sceneStateRef,
  isMobile,
  reducedMotion,
}: FloatingWireframesProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<Array<THREE.LineSegments | null>>([]);
  const spriteMatRefs = useRef<Array<THREE.SpriteMaterial | null>>([]);
  const lineMatRef = useRef<THREE.LineBasicMaterial | null>(null);
  const elapsedRef = useRef(0);

  const { items, edgesGeo, spriteSpecs, lineMat } = useMemo(() => {
    const rand = mulberry32(19042026);
    const count = isMobile ? 14 : 26;
    const baseIco = new THREE.IcosahedronGeometry(1, 0);
    const eGeo = new THREE.EdgesGeometry(baseIco);
    baseIco.dispose();

    const lMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#E4E8F1"),
      transparent: true,
      opacity: 0.34,
    });

    const list: PolyItem[] = [];
    const specs: Array<{
      pos: THREE.Vector3;
      label: string;
      tex: THREE.CanvasTexture;
    }> = [];
    const labels = [
      "01",
      "04",
      "07",
      "12",
      "18",
      "23",
      "31",
      "42",
      "56",
      "64",
      "78",
      "87",
      "94",
      "99",
    ];

    for (let i = 0; i < count; i += 1) {
      const angle = rand() * Math.PI * 2;
      const radius = 3.2 + rand() * 5.8;
      const pos = new THREE.Vector3(
        Math.cos(angle) * radius,
        0.9 + rand() * 4.4,
        Math.sin(angle) * radius * 0.85 - 0.8
      );
      const label = labels[i % labels.length];
      list.push({
        position: pos,
        rotationSpeed: new THREE.Vector3(
          (rand() - 0.5) * 0.25,
          (rand() - 0.5) * 0.3,
          (rand() - 0.5) * 0.2
        ),
        scale: 0.45 + rand() * 0.75,
        phase: rand() * Math.PI * 2,
        label,
      });

      if (i % 2 === 0) {
        specs.push({
          pos: pos.clone().add(new THREE.Vector3(0.45, 0.4, 0)),
          label,
          tex: createNumberSpriteTexture(label),
        });
      }
    }

    return { items: list, edgesGeo: eGeo, spriteSpecs: specs, lineMat: lMat };
  }, [isMobile]);

  useEffect(() => {
    lineMatRef.current = lineMat;
    return () => {
      lineMat.dispose();
      edgesGeo.dispose();
      for (const spec of spriteSpecs) {
        spec.tex.dispose();
      }
    };
  }, [edgesGeo, lineMat, spriteSpecs]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const op = sceneStateRef.current.wireframeOpacity;
    group.visible = op > 0.01;
    if (!group.visible) return;

    if (lineMatRef.current) {
      lineMatRef.current.opacity = 0.34 * op;
    }
    for (const sMat of spriteMatRefs.current) {
      if (sMat) sMat.opacity = 0.7 * op;
    }

    if (reducedMotion) return;
    elapsedRef.current += Math.min(delta, 0.05);
    const t = elapsedRef.current;
    for (let i = 0; i < items.length; i += 1) {
      const m = meshRefs.current[i];
      if (!m) continue;
      const it = items[i];
      m.rotation.x = t * it.rotationSpeed.x + it.phase;
      m.rotation.y = t * it.rotationSpeed.y + it.phase;
      m.position.y = it.position.y + Math.sin(t * 0.7 + it.phase) * 0.16;
    }
  });

  return (
    <group ref={groupRef}>
      {items.map((item, idx) => (
        <lineSegments
          key={idx}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          geometry={edgesGeo}
          material={lineMat}
          position={item.position}
          scale={item.scale}
        />
      ))}
      {spriteSpecs.map((sp, idx) => (
        <sprite
          key={`lbl-${idx}`}
          position={sp.pos}
          scale={[0.55, 0.28, 1]}
        >
          <spriteMaterial
            ref={(el) => {
              spriteMatRefs.current[idx] = el;
            }}
            map={sp.tex}
            transparent
            opacity={0.7}
            depthWrite={false}
          />
        </sprite>
      ))}
    </group>
  );
}
