"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { EvaluatedSceneState } from "@/lib/sceneTimeline";
import {
  fbm2D,
  ridgedMultifractal2D,
  type TerrainPBRTextureSet,
} from "./proceduralTextures";

interface ArcticTerrainProps {
  sceneStateRef: React.MutableRefObject<EvaluatedSceneState>;
  terrainTextures: TerrainPBRTextureSet;
  heightmapSrc: string | null;
  isMobile: boolean;
  reducedMotion: boolean;
}

interface RangeConfig {
  id: string;
  zOffset: number;
  width: number;
  depth: number;
  segsX: number;
  segsZ: number;
  baseHeight: number;
  peakHeight: number;
  seedX: number;
  seedZ: number;
  freq: number;
  layerColor: string;
  layerTint: number;
  parallaxFactor: number;
}

const DESKTOP_RANGES: RangeConfig[] = [
  {
    id: "range-near",
    zOffset: -22,
    width: 96,
    depth: 26,
    segsX: 160,
    segsZ: 48,
    baseHeight: -1.4,
    peakHeight: 9.8,
    seedX: 3.1,
    seedZ: -4.2,
    freq: 0.115,
    layerColor: "#6A7287",
    layerTint: 0.2,
    parallaxFactor: 0.56,
  },
  {
    id: "range-mid",
    zOffset: -40,
    width: 128,
    depth: 32,
    segsX: 160,
    segsZ: 44,
    baseHeight: -1.0,
    peakHeight: 15.2,
    seedX: 17.4,
    seedZ: 9.3,
    freq: 0.088,
    layerColor: "#858D9F",
    layerTint: 0.44,
    parallaxFactor: 0.36,
  },
  {
    id: "range-far",
    zOffset: -60,
    width: 164,
    depth: 36,
    segsX: 140,
    segsZ: 36,
    baseHeight: -0.6,
    peakHeight: 21.5,
    seedX: -21.8,
    seedZ: 14.6,
    freq: 0.068,
    layerColor: "#9BA3B6",
    layerTint: 0.66,
    parallaxFactor: 0.2,
  },
  {
    id: "range-horizon",
    zOffset: -84,
    width: 210,
    depth: 40,
    segsX: 120,
    segsZ: 32,
    baseHeight: 0.2,
    peakHeight: 27.0,
    seedX: 41.2,
    seedZ: -19.5,
    freq: 0.052,
    layerColor: "#B0B7C8",
    layerTint: 0.84,
    parallaxFactor: 0.1,
  },
];

const MOBILE_RANGES: RangeConfig[] = [
  {
    id: "range-near-m",
    zOffset: -24,
    width: 84,
    depth: 24,
    segsX: 84,
    segsZ: 28,
    baseHeight: -1.3,
    peakHeight: 11.2,
    seedX: 3.1,
    seedZ: -4.2,
    freq: 0.11,
    layerColor: "#757D92",
    layerTint: 0.28,
    parallaxFactor: 0.5,
  },
  {
    id: "range-far-m",
    zOffset: -52,
    width: 132,
    depth: 32,
    segsX: 76,
    segsZ: 24,
    baseHeight: -0.4,
    peakHeight: 20.5,
    seedX: -19.4,
    seedZ: 12.1,
    freq: 0.072,
    layerColor: "#A0A8BA",
    layerTint: 0.68,
    parallaxFactor: 0.22,
  },
];

interface TerrainMaterialUniforms {
  uOpacity: { value: number };
  uTerrainAlbedoMap: { value: THREE.Texture };
  uTerrainNormalMap: { value: THREE.Texture };
  uTerrainRoughnessMap: { value: THREE.Texture };
  uTerrainAoMap: { value: THREE.Texture };
  uTerrainHeightMap: { value: THREE.Texture };
  uHasTerrainAoMap: { value: number };
  uHasTerrainHeightMap: { value: number };
  uHorizonFogColor: { value: THREE.Color };
  uWindDir: { value: THREE.Vector2 };
  uDetailScales: { value: number };
  uSparkleStrength: { value: number };
}

function createArcticTerrainMaterial(
  textures: TerrainPBRTextureSet,
  isMobile: boolean
): {
  material: THREE.MeshStandardMaterial;
  uniforms: TerrainMaterialUniforms;
} {
  const fallbackDataMap = textures.roughnessMap;
  const uniforms: TerrainMaterialUniforms = {
    uOpacity: { value: 1 },
    uTerrainAlbedoMap: { value: textures.albedoMap },
    uTerrainNormalMap: { value: textures.normalMap },
    uTerrainRoughnessMap: { value: textures.roughnessMap },
    uTerrainAoMap: { value: textures.aoMap ?? fallbackDataMap },
    uTerrainHeightMap: { value: textures.heightMap ?? fallbackDataMap },
    uHasTerrainAoMap: { value: textures.aoMap ? 1 : 0 },
    uHasTerrainHeightMap: { value: textures.heightMap ? 1 : 0 },
    uHorizonFogColor: { value: new THREE.Color("#A9B0C0") },
    uWindDir: { value: new THREE.Vector2(0.86, 0.51).normalize() },
    uDetailScales: { value: isMobile ? 2.0 : 3.0 },
    uSparkleStrength: { value: isMobile ? 0.0 : 1.0 },
  };

  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#FFFFFF"),
    roughness: 1.0,
    metalness: 0.02,
    transparent: true,
    opacity: 1,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTerrainAlbedoMap = uniforms.uTerrainAlbedoMap;
    shader.uniforms.uTerrainNormalMap = uniforms.uTerrainNormalMap;
    shader.uniforms.uTerrainRoughnessMap = uniforms.uTerrainRoughnessMap;
    shader.uniforms.uTerrainAoMap = uniforms.uTerrainAoMap;
    shader.uniforms.uTerrainHeightMap = uniforms.uTerrainHeightMap;
    shader.uniforms.uHasTerrainAoMap = uniforms.uHasTerrainAoMap;
    shader.uniforms.uHasTerrainHeightMap = uniforms.uHasTerrainHeightMap;
    shader.uniforms.uHorizonFogColor = uniforms.uHorizonFogColor;
    shader.uniforms.uWindDir = uniforms.uWindDir;
    shader.uniforms.uDetailScales = uniforms.uDetailScales;
    shader.uniforms.uSparkleStrength = uniforms.uSparkleStrength;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        attribute float aCurvature;
        attribute vec4 aLayerHaze;
        attribute vec4 aTerrainParams;
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNormal;
        varying float vTerrainCurvature;
        varying vec4 vTerrainLayerHaze;
        varying vec4 vTerrainParams;
        `
      )
      .replace(
        "#include <worldpos_vertex>",
        /* glsl */ `
        #include <worldpos_vertex>
        vec4 terrainWp = modelMatrix * vec4(transformed, 1.0);
        vTerrainWorldPos = terrainWp.xyz;
        vTerrainWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        vTerrainCurvature = aCurvature;
        vTerrainLayerHaze = aLayerHaze;
        vTerrainParams = aTerrainParams;
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        uniform sampler2D uTerrainAlbedoMap;
        uniform sampler2D uTerrainNormalMap;
        uniform sampler2D uTerrainRoughnessMap;
        uniform sampler2D uTerrainAoMap;
        uniform sampler2D uTerrainHeightMap;
        uniform float uHasTerrainAoMap;
        uniform float uHasTerrainHeightMap;
        uniform vec3 uHorizonFogColor;
        uniform vec2 uWindDir;
        uniform float uDetailScales;
        uniform float uSparkleStrength;

        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNormal;
        varying float vTerrainCurvature;
        varying vec4 vTerrainLayerHaze;
        varying vec4 vTerrainParams;

        float tHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        vec3 tHash3(float n) {
          return fract(sin(vec3(n, n + 1.0, n + 2.0) * vec3(127.1, 269.5, 419.2)) * 43758.5453123);
        }

        float tNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(tHash(i), tHash(i + vec2(1.0, 0.0)), u.x),
            mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float tFbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * tNoise(p);
            p *= 2.07;
            a *= 0.5;
          }
          return v;
        }

        vec2 rot2D(vec2 v, float c, float s) {
          return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
        }

        vec2 invRot2D(vec2 v, float c, float s) {
          return vec2(c * v.x + s * v.y, -s * v.x + c * v.y);
        }

        // Stochastic 2-tap texture bombing with rotated derivative gradients (zero grid seams or tiling repeats)
        void sampleBombedPlane(
          vec2 uv,
          vec2 ddx,
          vec2 ddy,
          float seedShift,
          out vec3 outAlbedo,
          out vec2 outTanN,
          out float outRough,
          out float outAo,
          out float outH
        ) {
          float k = tFbm(uv * 0.31 + vec2(seedShift, seedShift * 0.63)) * 7.0;
          float idxA = floor(k);
          float idxB = idxA + 1.0;
          float blendF = smoothstep(0.16, 0.84, fract(k));

          vec3 hA = tHash3(idxA * 13.7 + seedShift);
          vec3 hB = tHash3(idxB * 13.7 + seedShift);

          float angA = hA.x * 6.283185307;
          float cA = cos(angA);
          float sA = sin(angA);
          vec2 uvA = rot2D(uv, cA, sA) + hA.yz;
          vec2 ddxA = rot2D(ddx, cA, sA);
          vec2 ddyA = rot2D(ddy, cA, sA);

          float angB = hB.x * 6.283185307;
          float cB = cos(angB);
          float sB = sin(angB);
          vec2 uvB = rot2D(uv, cB, sB) + hB.yz;
          vec2 ddxB = rot2D(ddx, cB, sB);
          vec2 ddyB = rot2D(ddy, cB, sB);

          vec3 albA = texture2DGradEXT(uTerrainAlbedoMap, uvA, ddxA, ddyA).rgb;
          vec3 albB = texture2DGradEXT(uTerrainAlbedoMap, uvB, ddxB, ddyB).rgb;
          outAlbedo = mix(albA, albB, blendF);

          vec2 nA = texture2DGradEXT(uTerrainNormalMap, uvA, ddxA, ddyA).xy * 2.0 - 1.0;
          vec2 nB = texture2DGradEXT(uTerrainNormalMap, uvB, ddxB, ddyB).xy * 2.0 - 1.0;
          nA = invRot2D(nA, cA, sA);
          nB = invRot2D(nB, cB, sB);
          outTanN = mix(nA, nB, blendF);

          float rA = texture2DGradEXT(uTerrainRoughnessMap, uvA, ddxA, ddyA).r;
          float rB = texture2DGradEXT(uTerrainRoughnessMap, uvB, ddxB, ddyB).r;
          outRough = mix(rA, rB, blendF);

          if (uHasTerrainAoMap > 0.5) {
            float aoA = texture2DGradEXT(uTerrainAoMap, uvA, ddxA, ddyA).r;
            float aoB = texture2DGradEXT(uTerrainAoMap, uvB, ddxB, ddyB).r;
            outAo = mix(aoA, aoB, blendF);
          } else {
            outAo = 1.0;
          }

          if (uHasTerrainHeightMap > 0.5) {
            float hTexA = texture2DGradEXT(uTerrainHeightMap, uvA, ddxA, ddyA).r;
            float hTexB = texture2DGradEXT(uTerrainHeightMap, uvB, ddxB, ddyB).r;
            outH = mix(hTexA, hTexB, blendF);
          } else {
            outH = 0.5;
          }
        }

        // Fast rotated detail normal sample paired with explicit derivatives to avoid moire/seams
        vec2 sampleRotatedDetailNormal(vec2 uv, vec2 ddx, vec2 ddy, float cosA, float sinA, vec2 offset) {
          vec2 rUv = rot2D(uv, cosA, sinA) + offset;
          vec2 rDdx = rot2D(ddx, cosA, sinA);
          vec2 rDdy = rot2D(ddy, cosA, sinA);
          vec2 nRaw = texture2DGradEXT(uTerrainNormalMap, rUv, rDdx, rDdy).xy * 2.0 - 1.0;
          return invRot2D(nRaw, cosA, sinA);
        }
        `
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `
        #include <color_fragment>
        // Evaluate screen-space world derivatives once in uniform scope before triplanar branches
        vec3 wpDx = dFdx(vTerrainWorldPos);
        vec3 wpDy = dFdy(vTerrainWorldPos);
        float pixelFootprint = max(length(wpDx), length(wpDy));
        float terrainCamDist = distance(cameraPosition, vTerrainWorldPos);

        vec3 tWorldN = normalize(vTerrainWorldNormal);
        vec3 tAxisSign = vec3(
          tWorldN.x >= 0.0 ? 1.0 : -1.0,
          tWorldN.y >= 0.0 ? 1.0 : -1.0,
          tWorldN.z >= 0.0 ? 1.0 : -1.0
        );

        vec3 tTriW = pow(max(abs(tWorldN) - 0.14, vec3(0.0001)), vec3(4.0));
        tTriW /= (tTriW.x + tTriW.y + tTriW.z);

        const float SCALE_1X = 0.145;
        const float SCALE_4X = 0.58;
        const float SCALE_16X = 2.32;

        vec2 uvX = vec2(vTerrainWorldPos.z * tAxisSign.x, vTerrainWorldPos.y) * SCALE_1X;
        vec2 uvY = vec2(vTerrainWorldPos.x, -vTerrainWorldPos.z * tAxisSign.y) * SCALE_1X;
        vec2 uvZ = vec2(vTerrainWorldPos.x * tAxisSign.z, vTerrainWorldPos.y) * SCALE_1X;

        vec2 ddxX = vec2(wpDx.z * tAxisSign.x, wpDx.y) * SCALE_1X;
        vec2 ddyX = vec2(wpDy.z * tAxisSign.x, wpDy.y) * SCALE_1X;
        vec2 ddxY = vec2(wpDx.x, -wpDx.z * tAxisSign.y) * SCALE_1X;
        vec2 ddyY = vec2(wpDy.x, -wpDy.z * tAxisSign.y) * SCALE_1X;
        vec2 ddxZ = vec2(wpDx.x * tAxisSign.z, wpDx.y) * SCALE_1X;
        vec2 ddyZ = vec2(wpDy.x * tAxisSign.z, wpDy.y) * SCALE_1X;

        // LOD weights from camera distance + screen-space derivative fwidth footprint
        float lod4Weight = uDetailScales > 1.5
          ? (1.0 - smoothstep(26.0, 90.0, terrainCamDist)) *
            (1.0 - smoothstep(0.14, 0.42, pixelFootprint * SCALE_4X))
          : 0.0;
        float lod16Weight = uDetailScales > 2.5
          ? (1.0 - smoothstep(7.0, 22.0, terrainCamDist)) *
            (1.0 - smoothstep(0.14, 0.42, pixelFootprint * SCALE_16X))
          : 0.0;

        vec3 tRockAlbedo = vec3(0.0);
        float tRockRough = 0.0;
        float tRockAo = 0.0;
        float tRockMicroH = 0.0;
        vec3 tNormWorld1x = vec3(0.0);
        vec3 tNormWorld4x = vec3(0.0);
        vec3 tNormWorld16x = vec3(0.0);

        // Rotations for 4x (39 deg) and 16x (74 deg) detail scales
        const float C4 = 0.77714596;
        const float S4 = 0.62932039;
        const float C16 = 0.27563736;
        const float S16 = 0.96126170;

        if (tTriW.x > 0.015) {
          vec3 alb; vec2 n1; float rg; float aoV; float hV;
          sampleBombedPlane(uvX, ddxX, ddyX, 1.7, alb, n1, rg, aoV, hV);
          tRockAlbedo += alb * tTriW.x;
          tRockRough += rg * tTriW.x;
          tRockAo += aoV * tTriW.x;
          tRockMicroH += hV * tTriW.x;
          tNormWorld1x += vec3(0.0, n1.y, n1.x * tAxisSign.x) * tTriW.x;

          if (lod4Weight > 0.02) {
            vec2 n4 = sampleRotatedDetailNormal(uvX * 4.0, ddxX * 4.0, ddyX * 4.0, C4, S4, vec2(0.37, 0.71));
            tNormWorld4x += vec3(0.0, n4.y, n4.x * tAxisSign.x) * tTriW.x;
          }
          if (lod16Weight > 0.02) {
            vec2 n16 = sampleRotatedDetailNormal(uvX * 16.0, ddxX * 16.0, ddyX * 16.0, C16, S16, vec2(0.63, 0.19));
            tNormWorld16x += vec3(0.0, n16.y, n16.x * tAxisSign.x) * tTriW.x;
          }
        }

        if (tTriW.y > 0.015) {
          vec3 alb; vec2 n1; float rg; float aoV; float hV;
          sampleBombedPlane(uvY, ddxY, ddyY, 4.9, alb, n1, rg, aoV, hV);
          tRockAlbedo += alb * tTriW.y;
          tRockRough += rg * tTriW.y;
          tRockAo += aoV * tTriW.y;
          tRockMicroH += hV * tTriW.y;
          tNormWorld1x += vec3(n1.x, 0.0, -n1.y * tAxisSign.y) * tTriW.y;

          if (lod4Weight > 0.02) {
            vec2 n4 = sampleRotatedDetailNormal(uvY * 4.0, ddxY * 4.0, ddyY * 4.0, C4, S4, vec2(0.37, 0.71));
            tNormWorld4x += vec3(n4.x, 0.0, -n4.y * tAxisSign.y) * tTriW.y;
          }
          if (lod16Weight > 0.02) {
            vec2 n16 = sampleRotatedDetailNormal(uvY * 16.0, ddxY * 16.0, ddyY * 16.0, C16, S16, vec2(0.63, 0.19));
            tNormWorld16x += vec3(n16.x, 0.0, -n16.y * tAxisSign.y) * tTriW.y;
          }
        }

        if (tTriW.z > 0.015) {
          vec3 alb; vec2 n1; float rg; float aoV; float hV;
          sampleBombedPlane(uvZ, ddxZ, ddyZ, 8.3, alb, n1, rg, aoV, hV);
          tRockAlbedo += alb * tTriW.z;
          tRockRough += rg * tTriW.z;
          tRockAo += aoV * tTriW.z;
          tRockMicroH += hV * tTriW.z;
          tNormWorld1x += vec3(n1.x * tAxisSign.z, n1.y, 0.0) * tTriW.z;

          if (lod4Weight > 0.02) {
            vec2 n4 = sampleRotatedDetailNormal(uvZ * 4.0, ddxZ * 4.0, ddyZ * 4.0, C4, S4, vec2(0.37, 0.71));
            tNormWorld4x += vec3(n4.x * tAxisSign.z, n4.y, 0.0) * tTriW.z;
          }
          if (lod16Weight > 0.02) {
            vec2 n16 = sampleRotatedDetailNormal(uvZ * 16.0, ddxZ * 16.0, ddyZ * 16.0, C16, S16, vec2(0.63, 0.19));
            tNormWorld16x += vec3(n16.x * tAxisSign.z, n16.y, 0.0) * tTriW.z;
          }
        }

        // Prevailing directional wind streaks across slopes
        vec2 tWindPerp = vec2(-uWindDir.y, uWindDir.x);
        vec2 windCoord = vec2(
          dot(vTerrainWorldPos.xz, uWindDir) * 0.18,
          dot(vTerrainWorldPos.xz, tWindPerp) * 1.05
        );
        float windMacro = tFbm(windCoord + vec2(3.1, -1.7));
        float windFine = tFbm(windCoord * 2.7 + vec2(-4.2, 6.4));
        float tWindStreak = clamp(windMacro * 0.65 + windFine * 0.35, 0.0, 1.0);

        float tSlope = clamp(tWorldN.y, 0.0, 1.0);
        float tHeightFactor = smoothstep(-0.6, 11.5, vTerrainWorldPos.y);
        float tFbmEdge = tFbm(vTerrainWorldPos.xz * 0.34 + tWorldN.xy * 0.85) - 0.5;
        float tFbmFine = tFbm(vTerrainWorldPos.xz * 1.45 - 2.3) - 0.5;
        float tCavitySnow = clamp(vTerrainCurvature, -0.65, 0.85) * 0.24;
        float tSlopeBand = 1.0 - smoothstep(0.68, 0.95, tSlope);
        float tMicroCrackBias = uHasTerrainHeightMap > 0.5
          ? (0.5 - tRockMicroH) * 0.14
          : (0.20 - dot(tRockAlbedo, vec3(0.3, 0.4, 0.3))) * 0.22;

        float rawSnowScore =
          tSlope * 0.86 +
          tHeightFactor * 0.24 +
          tCavitySnow +
          vTerrainParams.x +
          tFbmEdge * 0.26 +
          tFbmFine * 0.09 +
          tMicroCrackBias * tSlopeBand +
          (tWindStreak - 0.46) * 0.23 * tSlopeBand;

        float tSnowAmount = smoothstep(0.55, 0.73, rawSnowScore);

        // Cool grey-blue rocky tone & #E4E8F1 snow with faint glacial blue shadow tint
        vec3 rockTintLow = vec3(0.072, 0.082, 0.118);
        vec3 rockTintHigh = vec3(0.245, 0.270, 0.338);
        vec3 rockVaried = mix(tRockAlbedo * 0.95, mix(rockTintLow, rockTintHigh, clamp(tHeightFactor * 0.6 + tSlope * 0.4, 0.0, 1.0)), 0.18);

        vec3 snowPureLin = vec3(0.776, 0.807, 0.878);   // #E4E8F1
        vec3 snowShadowLin = vec3(0.585, 0.705, 0.885); // faint blue shadow tint
        vec3 snowCol = mix(snowShadowLin, snowPureLin, clamp(0.62 + tWindStreak * 0.28 + tSlope * 0.12, 0.0, 1.0));

        vec3 tSurfaceCol = mix(rockVaried, snowCol, tSnowAmount);

        // Cavity AO crevice darkening from height-field curvature + optional AO map
        float hollowShadow = clamp(1.0 - max(0.0, vTerrainCurvature) * 0.34, 0.68, 1.0);
        float tCavityAo = hollowShadow * mix(1.0, tRockAo, uHasTerrainAoMap);
        tSurfaceCol *= mix(0.84, 1.0, mix(tCavityAo, 1.0, tSnowAmount * 0.45));

        // Atmospheric perspective tint softening distant rock-snow contrast
        float tHaze = vTerrainLayerHaze.a;
        tSurfaceCol = mix(tSurfaceCol, vTerrainLayerHaze.rgb, tHaze * 0.42);
        diffuseColor.rgb = tSurfaceCol;

        // Soft perimeter fade on near ground so edges dissolve seamlessly into fog
        float tEdgeFadeOuter = vTerrainParams.z;
        if (tEdgeFadeOuter > 0.5) {
          float radialDist = length(vTerrainWorldPos.xz);
          float edgeAlpha = 1.0 - smoothstep(tEdgeFadeOuter * 0.55, tEdgeFadeOuter, radialDist);
          diffuseColor.a *= edgeAlpha;
        }

        // Subtle desktop-only crystalline snow sparkle (derivative-clamped to eliminate flicker)
        float tGlintBoost = 0.0;
        if (uSparkleStrength > 0.5 && terrainCamDist < 22.0 && tSnowAmount > 0.25) {
          float sparkleAA = 1.0 - smoothstep(0.018, 0.062, pixelFootprint);
          float sparkleDistFade = 1.0 - smoothstep(7.0, 22.0, terrainCamDist);
          vec3 sCell = floor(vTerrainWorldPos * 16.0);
          vec3 sRand = tHash3(dot(sCell, vec3(19.3, 47.7, 73.1)));
          if (sRand.x > 0.85) {
            vec3 facetN = normalize(tWorldN + (sRand - 0.5) * 0.72);
            vec3 viewDirW = normalize(cameraPosition - vTerrainWorldPos);
            vec3 sunDirW = normalize(vec3(-14.0, 7.5, 6.0));
            vec3 halfVecW = normalize(viewDirW + sunDirW);
            float specAlign = pow(max(dot(facetN, halfVecW), 0.0), 56.0);
            tGlintBoost = specAlign * tSnowAmount * sparkleAA * sparkleDistFade * 0.20 * uSparkleStrength;
          }
        }
        `
      )
      .replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `
        #include <roughnessmap_fragment>
        float rockRough = clamp(tRockRough, 0.85, 0.95);
        float snowRough = clamp(mix(0.56, 0.66, tWindStreak * 0.7 + (tFbmFine + 0.5) * 0.3), 0.54, 0.68);
        roughnessFactor = clamp(mix(rockRough, snowRough, tSnowAmount) - tGlintBoost * 0.65, 0.28, 0.96);
        `
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `
        #include <normal_fragment_maps>
        float distNormalAtten = (1.0 - smoothstep(24.0, 94.0, terrainCamDist) * 0.70) * (1.0 - tHaze * 0.48);
        float rockSnowNormScale = mix(1.42, 0.32, tSnowAmount) * distNormalAtten;

        // Multi-scale blended world normal offset with distance & derivative anti-aliasing
        vec3 combinedDetailWorld =
          tNormWorld1x * 0.72 +
          tNormWorld4x * (0.48 * lod4Weight) +
          tNormWorld16x * (0.34 * lod16Weight);

        // Subtle wind-swept drift grain across snow surfaces
        float windH0 = tNoise(windCoord * 3.4);
        float windHX = tNoise((windCoord + vec2(0.08, 0.0)) * 3.4);
        float windHZ = tNoise((windCoord + vec2(0.0, 0.08)) * 3.4);
        vec3 windPerturb =
          ((windH0 - windHX) * vec3(uWindDir.x, 0.0, uWindDir.y) +
           (windH0 - windHZ) * vec3(tWindPerp.x, 0.0, tWindPerp.y)) *
          0.42;

        vec3 perturbedWorldN = normalize(tWorldN + combinedDetailWorld * rockSnowNormScale + windPerturb * (tSnowAmount * distNormalAtten));
        normal = normalize((viewMatrix * vec4(perturbedWorldN, 0.0)).xyz);
        `
      )
      .replace(
        "#include <aomap_fragment>",
        /* glsl */ `
        #include <aomap_fragment>
        reflectedLight.indirectDiffuse *= mix(tCavityAo, 1.0, tSnowAmount * 0.4);
        reflectedLight.directSpecular += vec3(0.88, 0.95, 1.0) * tGlintBoost;
        `
      )
      .replace(
        "#include <fog_fragment>",
        /* glsl */ `
        #include <fog_fragment>
        float valleyFog = (1.0 - smoothstep(-1.4, 7.2, vTerrainWorldPos.y)) * vTerrainParams.y;
        float aerialLayerFog = tHaze * (0.22 + 0.18 * smoothstep(30.0, 102.0, terrainCamDist));
        float totalAerialFog = clamp(max(valleyFog, aerialLayerFog), 0.0, 0.86);
        #ifdef USE_FOG
          vec3 aerialTarget = mix(fogColor, uHorizonFogColor, 0.45);
        #else
          vec3 aerialTarget = uHorizonFogColor;
        #endif
        gl_FragColor.rgb = mix(gl_FragColor.rgb, aerialTarget, totalAerialFog);
        `
      );
  };

  material.customProgramCacheKey = () =>
    `arctic-terrain-triplanar-v1-${isMobile ? "m" : "d"}`;

  return { material, uniforms };
}

function bakeGridCurvature(
  geom: THREE.PlaneGeometry,
  segsX: number,
  segsZ: number,
  spanX: number,
  spanZ: number,
  scaleFactor: number
) {
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const cols = segsX + 1;
  const rows = segsZ + 1;
  const count = pos.count;
  const curvature = new Float32Array(count);

  const avgStep = Math.max(0.25, (spanX / Math.max(1, segsX) + spanZ / Math.max(1, segsZ)) * 0.5);
  const diagW = Math.SQRT1_2;
  const totalW = 4 + 4 * diagW;

  const getY = (ix: number, iz: number) => {
    const cx = Math.max(0, Math.min(segsX, ix));
    const cz = Math.max(0, Math.min(segsZ, iz));
    return pos.getY(cz * cols + cx);
  };

  for (let iz = 0; iz < rows; iz += 1) {
    for (let ix = 0; ix < cols; ix += 1) {
      const idx = iz * cols + ix;
      const centerY = pos.getY(idx);
      const axial =
        getY(ix - 1, iz) + getY(ix + 1, iz) + getY(ix, iz - 1) + getY(ix, iz + 1);
      const diag =
        (getY(ix - 1, iz - 1) +
          getY(ix + 1, iz - 1) +
          getY(ix - 1, iz + 1) +
          getY(ix + 1, iz + 1)) *
        diagW;
      const meanNeighborY = (axial + diag) / totalW;
      const lap = ((meanNeighborY - centerY) / avgStep) * scaleFactor;
      const compressed = lap / (1.0 + Math.abs(lap) * 0.35);
      curvature[idx] = Math.max(-1, Math.min(1, compressed));
    }
  }

  geom.setAttribute("aCurvature", new THREE.BufferAttribute(curvature, 1));
}

function bakeTerrainMetaAttributes(
  geom: THREE.PlaneGeometry,
  layerColorHex: string,
  hazeAmount: number,
  snowBias: number,
  heightFogStrength: number,
  edgeFadeOuter: number
) {
  const count = geom.attributes.position.count;
  const linearColor = new THREE.Color(layerColorHex);
  const layerHaze = new Float32Array(count * 4);
  const terrainParams = new Float32Array(count * 4);

  for (let i = 0; i < count; i += 1) {
    const i4 = i * 4;
    layerHaze[i4] = linearColor.r;
    layerHaze[i4 + 1] = linearColor.g;
    layerHaze[i4 + 2] = linearColor.b;
    layerHaze[i4 + 3] = hazeAmount;

    terrainParams[i4] = snowBias;
    terrainParams[i4 + 1] = heightFogStrength;
    terrainParams[i4 + 2] = edgeFadeOuter;
    terrainParams[i4 + 3] = 0;
  }

  geom.setAttribute("aLayerHaze", new THREE.BufferAttribute(layerHaze, 4));
  geom.setAttribute("aTerrainParams", new THREE.BufferAttribute(terrainParams, 4));
}

function buildNearTerrainGeometry(
  isMobile: boolean,
  heightmapImage: HTMLImageElement | null
): THREE.PlaneGeometry {
  const segs = isMobile ? 96 : 256;
  const size = 86;
  const geom = new THREE.PlaneGeometry(size, size, segs, segs);
  geom.rotateX(-Math.PI / 2);

  let hmPixels: Uint8ClampedArray | null = null;
  let hmW = 0;
  let hmH = 0;

  if (heightmapImage) {
    const c = document.createElement("canvas");
    hmW = Math.min(256, heightmapImage.width || 256);
    hmH = Math.min(256, heightmapImage.height || 256);
    c.width = hmW;
    c.height = hmH;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(heightmapImage, 0, 0, hmW, hmH);
      hmPixels = ctx.getImageData(0, 0, hmW, hmH).data;
    }
  }

  const pos = geom.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);

    // Low, gently rolling snow drifts (no foreground mountain wall; max height <= ~R base)
    const driftMacro = (fbm2D(x * 0.085 + 2.4, z * 0.085 - 1.7, 4) - 0.5) * 0.52;
    const driftRipple =
      (ridgedMultifractal2D(x * 0.14 - 4.8, z * 0.14 + 3.1, 4) - 0.35) * 0.24;

    // Gentle taper downward at outer back edge so ground merges smoothly under distant mountain fog
    const backTaper =
      z < -16 ? -Math.min(0.95, Math.pow((-z - 16) / 22.0, 1.4) * 0.95) : 0;

    let y = driftMacro + driftRipple + backTaper - 0.12;
    y = Math.max(-1.1, Math.min(0.28, y));

    if (hmPixels && hmW > 0 && hmH > 0) {
      const u = Math.max(0, Math.min(1, x / size + 0.5));
      const v = Math.max(0, Math.min(1, z / size + 0.5));
      const px = Math.min(hmW - 1, Math.floor(u * (hmW - 1)));
      const py = Math.min(hmH - 1, Math.floor(v * (hmH - 1)));
      const hmVal = hmPixels[(py * hmW + px) * 4] / 255;
      const hmOffset = (hmVal - 0.5) * 0.48;
      y = Math.max(-1.1, Math.min(0.28, y * 0.65 + hmOffset));
    }

    // Smooth snow pedestal directly beneath the R monument base (y = 0.08) so it neither floats nor sinks
    const pedestalBlend = Math.exp(-(dist * dist) / 5.5);
    y = y * (1.0 - pedestalBlend) + 0.1 * pedestalBlend;

    pos.setY(i, y);
  }

  geom.computeVertexNormals();
  bakeGridCurvature(geom, segs, segs, size, size, 2.8);
  bakeTerrainMetaAttributes(geom, "#6B7387", 0.08, 0.18, 0.42, 41);
  return geom;
}

function buildRangeGeometry(
  cfg: RangeConfig,
  rangeIndex: number
): THREE.PlaneGeometry {
  const geom = new THREE.PlaneGeometry(
    cfg.width,
    cfg.depth,
    cfg.segsX,
    cfg.segsZ
  );
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    // Strip depth envelope so peaks surge along the spine and drop off cleanly into valley mist
    const zNorm = 1.0 - Math.abs(z / (cfg.depth * 0.5));
    const spineMask = Math.pow(Math.max(0, zNorm), 0.72);

    // Curve the strip gently around the scene horizon
    const arcLift = Math.pow(Math.abs(x) / (cfg.width * 0.5), 1.8) * 3.2;

    const ridge = ridgedMultifractal2D(
      x * cfg.freq + cfg.seedX,
      z * cfg.freq + cfg.seedZ,
      6
    );
    const macroShape = fbm2D(x * cfg.freq * 0.38 - cfg.seedZ, z * cfg.freq * 0.38, 3);

    const y =
      cfg.baseHeight +
      spineMask * (ridge * cfg.peakHeight * (0.65 + macroShape * 0.7) + arcLift);

    pos.setY(i, y);
  }

  geom.computeVertexNormals();
  bakeGridCurvature(geom, cfg.segsX, cfg.segsZ, cfg.width, cfg.depth, 1.75);
  bakeTerrainMetaAttributes(
    geom,
    cfg.layerColor,
    cfg.layerTint,
    rangeIndex === 0 ? 0.02 : -rangeIndex * 0.015,
    0.48 + rangeIndex * 0.1,
    0
  );
  return geom;
}

export function ArcticTerrain({
  sceneStateRef,
  terrainTextures,
  heightmapSrc,
  isMobile,
  reducedMotion,
}: ArcticTerrainProps) {
  const nearGroupRef = useRef<THREE.Group>(null);
  const nearMeshRef = useRef<THREE.Mesh>(null);
  const haloMeshRef = useRef<THREE.Mesh>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const rangeRefs = useRef<Array<THREE.Mesh | null>>([]);
  const [loadedHeightmap, setLoadedHeightmap] = useState<HTMLImageElement | null>(
    null
  );

  // Optional heightmap.png loader (no external downloads)
  useEffect(() => {
    if (!heightmapSrc) return;
    let active = true;
    const img = new window.Image();
    img.onload = () => {
      if (active) setLoadedHeightmap(img);
    };
    img.src = heightmapSrc;
    return () => {
      active = false;
    };
  }, [heightmapSrc]);

  const ranges = isMobile ? MOBILE_RANGES : DESKTOP_RANGES;
  const latestTexturesRef = useRef<TerrainPBRTextureSet>(terrainTextures);
  const materialUniformsRef = useRef<TerrainMaterialUniforms[]>([]);
  const rangeMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const { nearGeo, haloGeo, rangeGeos } = useMemo(() => {
    const nGeo = buildNearTerrainGeometry(isMobile, loadedHeightmap);
    const hGeo = new THREE.CircleGeometry(3.4, 48);
    hGeo.rotateX(-Math.PI / 2);
    const rGeos = ranges.map((cfg, idx) => buildRangeGeometry(cfg, idx));
    return { nearGeo: nGeo, haloGeo: hGeo, rangeGeos: rGeos };
  }, [isMobile, loadedHeightmap, ranges]);

  useEffect(() => {
    latestTexturesRef.current = terrainTextures;
    const fallbackData = terrainTextures.roughnessMap;
    for (const u of materialUniformsRef.current) {
      u.uTerrainAlbedoMap.value = terrainTextures.albedoMap;
      u.uTerrainNormalMap.value = terrainTextures.normalMap;
      u.uTerrainRoughnessMap.value = terrainTextures.roughnessMap;
      u.uTerrainAoMap.value = terrainTextures.aoMap ?? fallbackData;
      u.uTerrainHeightMap.value = terrainTextures.heightMap ?? fallbackData;
      u.uHasTerrainAoMap.value = terrainTextures.aoMap ? 1 : 0;
      u.uHasTerrainHeightMap.value = terrainTextures.heightMap ? 1 : 0;
    }
  }, [terrainTextures]);

  useEffect(() => {
    const nearMesh = nearMeshRef.current;
    const halo = haloMeshRef.current;
    if (!nearMesh || !halo) return;

    const initialTextures = latestTexturesRef.current;
    const nearShader = createArcticTerrainMaterial(initialTextures, isMobile);
    // Single shared material reused across all distant mountain ranges via per-range vertex attributes
    const sharedRangeShader = createArcticTerrainMaterial(initialTextures, isMobile);

    const hMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOpacity: { value: 0.7 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - vec2(0.5)) * 2.0;
          float falloff = pow(max(0.0, 1.0 - d), 2.3);
          vec3 col = mix(vec3(0.72, 0.84, 0.98), vec3(1.0), falloff);
          gl_FragColor = vec4(col, falloff * uOpacity);
        }
      `,
    });

    nearMesh.material = nearShader.material;
    halo.material = hMat;

    for (let idx = 0; idx < ranges.length; idx += 1) {
      const rMesh = rangeRefs.current[idx];
      if (rMesh) {
        rMesh.material = sharedRangeShader.material;
      }
    }

    materialUniformsRef.current = [nearShader.uniforms, sharedRangeShader.uniforms];
    rangeMaterialRef.current = sharedRangeShader.material;

    return () => {
      materialUniformsRef.current = [];
      rangeMaterialRef.current = null;
      nearShader.material.dispose();
      sharedRangeShader.material.dispose();
      hMat.dispose();
    };
  }, [isMobile, ranges]);

  useEffect(() => {
    return () => {
      nearGeo.dispose();
      haloGeo.dispose();
      for (const g of rangeGeos) g.dispose();
    };
  }, [nearGeo, haloGeo, rangeGeos]);

  useFrame((state) => {
    const nearGroup = nearGroupRef.current;
    const nearMesh = nearMeshRef.current;
    const halo = haloMeshRef.current;
    const st = sceneStateRef.current;

    if (nearGroup && nearMesh && halo) {
      const vis = st.terrainVisibility;
      nearGroup.visible = vis > 0.005;
      if (nearGroup.visible) {
        const nMat = nearMesh.material as THREE.MeshStandardMaterial;
        nMat.opacity = vis;
        nMat.depthWrite = vis > 0.94;
        const hMat = halo.material as THREE.ShaderMaterial;
        if (hMat.uniforms?.uOpacity) {
          hMat.uniforms.uOpacity.value =
            (0.45 + st.brickExplosion * 0.35) * vis;
        }
        if (coreLightRef.current) {
          coreLightRef.current.intensity =
            (1.6 + st.brickExplosion * 2.1) * vis;
        }
      }
    }

    // Distant mountain ranges remain visible across scenes with subtle parallax
    const mVis = st.mountainVisibility;
    const rangeMat = rangeMaterialRef.current;
    if (rangeMat) {
      rangeMat.opacity = mVis;
      rangeMat.depthWrite = mVis > 0.92;
    }

    const camX = state.camera.position.x;
    const camZ = state.camera.position.z;

    for (let i = 0; i < ranges.length; i += 1) {
      const rMesh = rangeRefs.current[i];
      if (!rMesh) continue;
      rMesh.visible = mVis > 0.005;
      if (!rMesh.visible) continue;

      const cfg = ranges[i];

      if (!reducedMotion) {
        // Farther layers track camera gently for slow parallax depth
        rMesh.position.x = camX * (1.0 - cfg.parallaxFactor) * 0.42;
        rMesh.position.z =
          cfg.zOffset + (camZ - 10.6) * (1.0 - cfg.parallaxFactor) * 0.35;
      } else {
        rMesh.position.x = 0;
        rMesh.position.z = cfg.zOffset;
      }
    }
  });

  return (
    <>
      <group ref={nearGroupRef}>
        <mesh ref={nearMeshRef} geometry={nearGeo} receiveShadow />
        <mesh ref={haloMeshRef} geometry={haloGeo} position={[0, 0.16, 0]} />
        <pointLight
          ref={coreLightRef}
          position={[0, 1.4, 0.2]}
          color="#CFE4FF"
          intensity={2.4}
          distance={10}
          decay={2}
        />
      </group>

      {ranges.map((cfg, idx) => (
        <mesh
          key={cfg.id}
          ref={(el) => {
            rangeRefs.current[idx] = el;
          }}
          geometry={rangeGeos[idx]}
          position={[0, 0, cfg.zOffset]}
        />
      ))}
    </>
  );
}
