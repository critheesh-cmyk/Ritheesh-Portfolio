import * as THREE from "three";

export interface SceneLandmarks {
  home: number;
  transition: number;
  work: number;
  about: number;
  skills: number;
  socials: number;
  contact: number;
}

export const DEFAULT_LANDMARKS: SceneLandmarks = {
  home: 0,
  transition: 0.14,
  work: 0.27,
  about: 0.44,
  skills: 0.61,
  socials: 0.79,
  contact: 0.94,
};

export interface EvaluatedSceneState {
  progress: number;
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fogDensity: number;
  fogColorMix: number;
  terrainVisibility: number;
  mountainVisibility: number;
  monumentVisibility: number;
  wireframeOpacity: number;
  brickExplosion: number;
  softBlurAmount: number;
  crystalVisibility: number;
  ringVisibility: number;
  ringAssembly: number;
  concentricVisibility: number;
  particleRVisibility: number;
  particleMorph: number;
  activeStageIndex: number;
}

export function createInitialSceneState(): EvaluatedSceneState {
  return {
    progress: 0,
    camX: 0.45,
    camY: 2.85,
    camZ: 10.6,
    lookX: -0.25,
    lookY: 0.95,
    lookZ: 0,
    fogDensity: 0.014,
    fogColorMix: 0.26,
    terrainVisibility: 1,
    mountainVisibility: 1,
    monumentVisibility: 1,
    wireframeOpacity: 1,
    brickExplosion: 0,
    softBlurAmount: 0,
    crystalVisibility: 0,
    ringVisibility: 0,
    ringAssembly: 0,
    concentricVisibility: 0,
    particleRVisibility: 0,
    particleMorph: 0,
    activeStageIndex: 0,
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface CameraSplineRig {
  posCurve: THREE.CatmullRomCurve3;
  lookCurve: THREE.CatmullRomCurve3;
  samplePos: THREE.Vector3;
  sampleLook: THREE.Vector3;
}

export function createCameraSplineRig(): CameraSplineRig {
  // Continuous CatmullRom spline waypoints across the 7 narrative scenes
  const posCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.45, 2.75, 10.6), // 0: Hero Monument
      new THREE.Vector3(-0.35, 2.35, 9.2), // 1: Transition dolly
      new THREE.Vector3(0.0, 0.45, 7.8), // 2: Work Crystal
      new THREE.Vector3(0.0, 0.22, 8.2), // 3: About Segmented Ring
      new THREE.Vector3(0.0, 9.8, 0.95), // 4: Skills Top-down Concentric
      new THREE.Vector3(0.0, 2.1, 8.6), // 5: Find Me Particle Logos
      new THREE.Vector3(0.0, 2.85, 12.6), // 6: Contact Horizon Pullback
    ],
    false,
    "centripetal",
    0.45
  );

  const lookCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.25, 0.95, 0.0), // 0: Hero
      new THREE.Vector3(0.0, 1.25, 0.0), // 1: Transition
      new THREE.Vector3(0.0, 0.32, 0.0), // 2: Work
      new THREE.Vector3(0.0, 0.16, 0.0), // 3: About
      new THREE.Vector3(0.0, -0.35, 0.0), // 4: Skills
      new THREE.Vector3(0.0, 1.38, 0.0), // 5: Find Me
      new THREE.Vector3(0.0, 1.72, 0.0), // 6: Contact
    ],
    false,
    "centripetal",
    0.45
  );

  return {
    posCurve,
    lookCurve,
    samplePos: new THREE.Vector3(),
    sampleLook: new THREE.Vector3(),
  };
}

function mapProgressToCurveT(p: number, lm: SceneLandmarks): number {
  const h = lm.home;
  const tr = Math.max(h + 0.04, lm.transition);
  const w = Math.max(tr + 0.04, lm.work);
  const a = Math.max(w + 0.04, lm.about);
  const s = Math.max(a + 0.04, lm.skills);
  const so = Math.max(s + 0.04, lm.socials);
  const c = Math.max(so + 0.04, lm.contact);

  const segs = 6; // 7 points -> 6 spline segments
  if (p <= tr) {
    const local = smoothstep(h, tr, p);
    return (0 + local) / segs;
  }
  if (p <= w) {
    const local = smoothstep(tr, w, p);
    return (1 + local) / segs;
  }
  if (p <= a) {
    const local = smoothstep(w, a, p);
    return (2 + local) / segs;
  }
  if (p <= s) {
    const local = smoothstep(a, s, p);
    return (3 + local) / segs;
  }
  if (p <= so) {
    const local = smoothstep(s, so, p);
    return (4 + local) / segs;
  }
  const local = smoothstep(so, c, p);
  return clamp01((5 + local) / segs);
}

function boundaryBell(p: number, center: number, halfWidth: number): number {
  const d = Math.abs(p - center) / Math.max(0.02, halfWidth);
  return d < 1 ? Math.pow(1 - d * d, 1.8) : 0;
}

/**
 * Pure deterministic function mapping smoothed scroll progress [0..1] + DOM landmarks
 * into continuous CatmullRomCurve3 camera pose, fog density, overlapping crossfades (~15%),
 * brick scatter/assembly, soft boundary blur (no glitch/RGB split), and particle morph.
 */
export function evaluateSceneState(
  rawProgress: number,
  landmarks: SceneLandmarks,
  rig: CameraSplineRig,
  out: EvaluatedSceneState
): EvaluatedSceneState {
  const p = clamp01(rawProgress);
  out.progress = p;

  const h = landmarks.home;
  const tr = Math.max(h + 0.05, landmarks.transition);
  const w = Math.max(tr + 0.05, landmarks.work);
  const a = Math.max(w + 0.05, landmarks.about);
  const s = Math.max(a + 0.05, landmarks.skills);
  const so = Math.max(s + 0.05, landmarks.socials);
  const c = Math.max(so + 0.05, landmarks.contact);

  // Continuous spline camera evaluation (zero pops or cuts)
  const curveU = mapProgressToCurveT(p, landmarks);
  rig.posCurve.getPointAt(curveU, rig.samplePos);
  rig.lookCurve.getPointAt(curveU, rig.sampleLook);

  // Gentle dolly-in/out pulse peaking at scene boundaries
  const bHeroWork = boundaryBell(p, lerp(tr, w, 0.35), (w - h) * 0.34);
  const bWorkAbout = boundaryBell(p, lerp(w, a, 0.5), (a - w) * 0.36);
  const bAboutSkills = boundaryBell(p, lerp(a, s, 0.5), (s - a) * 0.36);
  const bSkillsSocials = boundaryBell(p, lerp(s, so, 0.5), (so - s) * 0.36);
  const boundaryPulse = Math.max(bHeroWork, bWorkAbout, bAboutSkills, bSkillsSocials);

  out.camX = rig.samplePos.x;
  out.camY = rig.samplePos.y;
  out.camZ = rig.samplePos.z - boundaryPulse * 0.38;
  out.lookX = rig.sampleLook.x;
  out.lookY = rig.sampleLook.y;
  out.lookZ = rig.sampleLook.z;

  // Soft optical blur & fog surge peaking smoothly at scene boundaries (no color splitting)
  out.softBlurAmount = clamp01(boundaryPulse * 0.72);

  const tTransToWork = smoothstep(tr, w, p);
  const tSkillsToSocials = smoothstep(s, so, p);
  const tSocialsToContact = smoothstep(so, c, p);

  const baseFog = 0.0135;
  const boundaryFogBoost = boundaryPulse * 0.022;
  const contactFogBoost = tSocialsToContact * 0.026;
  out.fogDensity = baseFog + boundaryFogBoost + contactFogBoost;
  out.fogColorMix = clamp01(
    0.26 + tTransToWork * 0.34 - tSkillsToSocials * 0.22 + tSocialsToContact * 0.3
  );

  // ~15% overlapping crossfade windows across adjacent scenes
  const ovWork = (w - tr) * 0.22;
  const ovAbout = (a - w) * 0.22;
  const ovSkills = (s - a) * 0.22;
  const ovSocials = (so - s) * 0.22;

  // 0/1: Monument bricks lift and disperse smoothly as Work approaches
  out.brickExplosion = smoothstep(h + (tr - h) * 0.2, w - ovWork * 0.2, p);
  out.wireframeOpacity = 1 - smoothstep(tr - ovWork, w + ovWork * 0.3, p);
  out.monumentVisibility = 1 - smoothstep(tr, w + ovWork * 0.5, p);

  // Near snow ground fades smoothly after Transition and returns gently in Contact
  const nearOut = 1 - smoothstep(tr - ovWork * 0.4, w + ovWork * 0.3, p);
  const nearReturn = smoothstep(so + (c - so) * 0.25, c, p) * 0.45;
  out.terrainVisibility = clamp01(Math.max(nearOut, nearReturn));

  // Distant mountain ranges stay visible across all scenes
  const skillsDip = smoothstep(a + (s - a) * 0.5, s, p) * (1 - smoothstep(s, so, p));
  out.mountainVisibility = 1 - skillsDip * 0.35;

  // 2: Work Crystal (~15% overlap into Transition & About)
  const crystalIn = smoothstep(tr + (w - tr) * 0.32 - ovWork, w, p);
  const crystalOut = 1 - smoothstep(w + (a - w) * 0.32, a + ovAbout * 0.6, p);
  out.crystalVisibility = clamp01(crystalIn * crystalOut);

  // 3: About Segmented Ring (~15% overlap + smooth assembly from scattered bricks -> loosen into Skills)
  const ringIn = smoothstep(w + (a - w) * 0.28 - ovAbout, a - (a - w) * 0.1, p);
  const ringOut = 1 - smoothstep(a + (s - a) * 0.35, s + ovSkills * 0.5, p);
  out.ringVisibility = clamp01(ringIn * ringOut);

  // Assembles smoothly as About approaches, holds assembled around `a`, loosens toward `s`
  const assembleIn = smoothstep(w + (a - w) * 0.22, a - (a - w) * 0.12, p);
  const loosenOut = 1 - smoothstep(a + (s - a) * 0.22, s - (s - a) * 0.08, p);
  out.ringAssembly = clamp01(assembleIn * loosenOut);

  // 4 & 5: Concentric platform + Particle Blob -> Particle R/Logos
  const concIn = smoothstep(a + (s - a) * 0.25 - ovSkills, s - (s - a) * 0.08, p);
  const concOut = 1 - smoothstep(so + (c - so) * 0.55, c, p) * 0.62;
  out.concentricVisibility = clamp01(concIn * concOut);

  const partIn = smoothstep(a + (s - a) * 0.28 - ovSkills, s - (s - a) * 0.05, p);
  const partOut = 1 - smoothstep(so + (c - so) * 0.45, c, p) * 0.7;
  out.particleRVisibility = clamp01(partIn * partOut);

  out.particleMorph = smoothstep(s + (so - s) * 0.14 - ovSocials * 0.2, so - (so - s) * 0.08, p);

  // Active stage index for HUD badge
  if (p < lerp(h, tr, 0.55)) out.activeStageIndex = 0;
  else if (p < lerp(tr, w, 0.55)) out.activeStageIndex = 1;
  else if (p < lerp(w, a, 0.55)) out.activeStageIndex = 2;
  else if (p < lerp(a, s, 0.55)) out.activeStageIndex = 3;
  else if (p < lerp(s, so, 0.55)) out.activeStageIndex = 4;
  else if (p < lerp(so, c, 0.55)) out.activeStageIndex = 5;
  else out.activeStageIndex = 6;

  return out;
}
