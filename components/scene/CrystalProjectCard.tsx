"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { EvaluatedSceneState } from "@/lib/sceneTimeline";
import type { ProjectItem } from "@/data/content";
import { fbm2D, type IcePBRTextureSet } from "./proceduralTextures";

interface CrystalProjectCardProps {
  sceneStateRef: React.MutableRefObject<EvaluatedSceneState>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  pbrTextures: IcePBRTextureSet | null;
  project: ProjectItem;
  isMobile: boolean;
  reducedMotion: boolean;
}

function buildCrystalGeometry(): THREE.BufferGeometry {
  const geom = new THREE.IcosahedronGeometry(1.42, 3);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    // Elongate crystal vertically into a faceted arctic shard
    const n1 = fbm2D(dir.x * 2.4 + 3.1, dir.y * 2.4 - 1.7, 3);
    const n2 = fbm2D(dir.z * 3.8 - 5.2, dir.y * 2.1 + 2.4, 2);
    const ridge = Math.abs(n1 - 0.5) * 0.68 + (n2 - 0.5) * 0.32;
    const scale = 0.86 + ridge;
    v.x *= scale * 0.82;
    v.y *= scale * 1.24;
    v.z *= scale * 0.72;
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geom.computeVertexNormals();
  return geom;
}

function createInnerCardTexture(project: ProjectItem): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 640);
    grad.addColorStop(0, "#1C2332");
    grad.addColorStop(0.55, "#2E384D");
    grad.addColorStop(1, "#181E2B");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 640);

    // Subtle crisp icy frame
    ctx.strokeStyle = "#CFE4FF";
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 472, 600);

    // Top HUD index
    ctx.fillStyle = "#FFF21A";
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(project.hudCode, 46, 74);

    // Geometric vehicle service tracker emblem
    ctx.strokeStyle = "rgba(207, 228, 255, 0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 235, 76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#FFF21A";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 235, 56, -Math.PI * 0.65, Math.PI * 0.45);
    ctx.stroke();

    ctx.fillStyle = "#A31C1B";
    ctx.beginPath();
    ctx.arc(256, 235, 11, 0, Math.PI * 2);
    ctx.fill();

    // Project Title
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 34px "Unbounded", sans-serif';
    const words = project.title.split(" ");
    let line = "";
    let y = 390;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > 420 && line) {
        ctx.fillText(line, 46, y);
        line = word;
        y += 46;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 46, y);

    // Bottom divider
    ctx.strokeStyle = "rgba(228, 232, 241, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(46, 540);
    ctx.lineTo(466, 540);
    ctx.stroke();

    ctx.fillStyle = "#CFE4FF";
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillText(`YEAR // ${project.year}`, 46, 582);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function CrystalProjectCard({
  sceneStateRef,
  pointerRef,
  pbrTextures,
  project,
  isMobile,
  reducedMotion,
}: CrystalProjectCardProps) {
  const groupRef = useRef<THREE.Group>(null);
  const crystalMeshRef = useRef<THREE.Mesh>(null);
  const innerCardRef = useRef<THREE.Mesh>(null);
  const wireMeshRef = useRef<THREE.LineSegments>(null);
  const elapsedRef = useRef(0);

  const { crystalGeo, wireGeo, cardGeo } = useMemo(() => {
    const cGeo = buildCrystalGeometry();
    const wGeo = new THREE.EdgesGeometry(cGeo, 24);
    const kGeo = new THREE.BoxGeometry(1.12, 1.42, 0.06);
    return { crystalGeo: cGeo, wireGeo: wGeo, cardGeo: kGeo };
  }, []);

  useEffect(() => {
    const crystal = crystalMeshRef.current;
    const card = innerCardRef.current;
    const wire = wireMeshRef.current;
    if (!crystal || !card || !wire) return;

    const cardTex = createInnerCardTexture(project);
    const cardMat = new THREE.MeshStandardMaterial({
      map: cardTex,
      roughness: 0.38,
      metalness: 0.15,
      emissive: new THREE.Color("#CFE4FF"),
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 1,
    });

    const crystalMat = isMobile
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color("#CFE4FF"),
          roughness: 0.24,
          metalness: 0.12,
          normalMap: pbrTextures?.normalMap ?? null,
          normalScale: new THREE.Vector2(0.85, 0.85),
          transparent: true,
          opacity: 0.56,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: new THREE.Color("#DCEBFF"),
          transmission: 0.86,
          thickness: 1.45,
          roughness: 0.18,
          roughnessMap: pbrTextures?.roughnessMap ?? null,
          ior: 1.42,
          clearcoat: 0.6,
          clearcoatRoughness: 0.18,
          normalMap: pbrTextures?.normalMap ?? null,
          normalScale: new THREE.Vector2(0.85, 0.85),
          attenuationColor: new THREE.Color("#8D93A5"),
          attenuationDistance: 2.2,
          transparent: true,
          opacity: 0.96,
        });

    const wireMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#E4E8F1"),
      transparent: true,
      opacity: 0.28,
    });

    crystal.material = crystalMat;
    card.material = cardMat;
    wire.material = wireMat;

    return () => {
      cardTex.dispose();
      cardMat.dispose();
      crystalMat.dispose();
      wireMat.dispose();
    };
  }, [pbrTextures, isMobile, project]);

  useEffect(() => {
    return () => {
      crystalGeo.dispose();
      wireGeo.dispose();
      cardGeo.dispose();
    };
  }, [crystalGeo, wireGeo, cardGeo]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    const crystal = crystalMeshRef.current;
    const card = innerCardRef.current;
    const wire = wireMeshRef.current;
    if (!group || !crystal || !card || !wire) return;

    const vis = sceneStateRef.current.crystalVisibility;
    group.visible = vis > 0.005;
    if (!group.visible) return;

    const s = 0.82 + vis * 0.18;
    group.scale.setScalar(s);

    const cMat = crystal.material as THREE.MeshStandardMaterial;
    const kMat = card.material as THREE.MeshStandardMaterial;
    const wMat = wire.material as THREE.LineBasicMaterial;
    cMat.opacity = (isMobile ? 0.54 : 0.96) * vis;
    kMat.opacity = vis;
    kMat.depthWrite = vis > 0.92;
    wMat.opacity = 0.26 * vis;

    if (reducedMotion) {
      group.rotation.set(0.06, -0.14, 0);
      group.position.set(0, 0.28, 0);
      return;
    }

    elapsedRef.current += Math.min(delta, 0.05);
    const t = elapsedRef.current;
    const targetRotY = -0.15 + pointerRef.current.x * 0.36 + Math.sin(t * 0.45) * 0.14;
    const targetRotX = 0.06 - pointerRef.current.y * 0.24 + Math.cos(t * 0.35) * 0.06;

    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, targetRotY, 0.08);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetRotX, 0.08);
    group.position.y = 0.28 + Math.sin(t * 0.95) * 0.11;
    card.rotation.y = Math.sin(t * 0.5) * 0.08;
  });

  return (
    <group ref={groupRef} position={[0, 0.28, 0]}>
      <mesh ref={innerCardRef} geometry={cardGeo} />
      <mesh ref={crystalMeshRef} geometry={crystalGeo} />
      <lineSegments ref={wireMeshRef} geometry={wireGeo} />
    </group>
  );
}
