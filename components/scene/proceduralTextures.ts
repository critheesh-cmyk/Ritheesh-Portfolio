import * as THREE from "three";
import { siGithub, siLinkedin } from "simple-icons";

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2D(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i += 1) {
    value += amp * valueNoise2D(x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return value;
}

/**
 * Ridged multifractal noise (Musgrave-style 5-6 octaves with weight feedback)
 * + domain warping for razor-sharp alpine ridges, couloirs, and carved glacial peaks.
 */
export function ridgedMultifractal2D(
  x: number,
  y: number,
  octaves = 6,
  lacunarity = 2.12,
  gain = 0.52
): number {
  // Domain warp coordinates using smooth FBM so ridgelines bend naturally
  const wx = fbm2D(x * 0.45 + 4.1, y * 0.45 - 2.8, 3) - 0.5;
  const wy = fbm2D(x * 0.45 - 7.3, y * 0.45 + 5.9, 3) - 0.5;
  const px = x + wx * 1.45;
  const py = y + wy * 1.45;

  let sum = 0;
  let freq = 1.0;
  let amp = 0.55;
  let weight = 1.0;

  for (let i = 0; i < octaves; i += 1) {
    const n = valueNoise2D(px * freq, py * freq);
    // Crease signal: 1 - |2n - 1|, squared to sharpen ridges
    let signal = 1.0 - Math.abs(n * 2.0 - 1.0);
    signal = signal * signal;
    signal *= weight;
    weight = Math.max(0.0, Math.min(1.0, signal * 1.9));
    sum += signal * amp;
    freq *= lacunarity;
    amp *= gain;
  }

  return sum;
}

export interface IcePBRTextureSet {
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  aoMap: THREE.Texture;
  dispose: () => void;
}

const tileableFbmCommon = /* glsl */ `
  varying vec2 vUv;

  float pHash(vec2 p, float period) {
    vec2 wp = mod(mod(p, period) + period, period);
    return fract(sin(dot(wp, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float pNoise(vec2 uv, float period) {
    vec2 p = uv * period;
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = pHash(i, period);
    float b = pHash(i + vec2(1.0, 0.0), period);
    float c = pHash(i + vec2(0.0, 1.0), period);
    float d = pHash(i + vec2(1.0, 1.0), period);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float iceHeight(vec2 uv) {
    // 6-octave seamlessly tileable ice / carved glacial stone heightfield
    float n = 0.0;
    float amp = 0.45;
    float period = 6.0;
    for (int i = 0; i < 6; i++) {
      float v = pNoise(uv, period);
      // Mix smooth pitted ice with sharper ridged fracture lines
      float ridge = 1.0 - abs(v * 2.0 - 1.0);
      n += mix(v, ridge * ridge, 0.42) * amp;
      period *= 2.0;
      amp *= 0.52;
    }
    // Fine ice vein fractures
    float crackA = 1.0 - abs(pNoise(uv + vec2(0.17, 0.31), 14.0) * 2.0 - 1.0);
    float crackB = 1.0 - abs(pNoise(uv * 1.0 + vec2(0.61, 0.13), 28.0) * 2.0 - 1.0);
    float grooves = pow(crackA, 6.0) * 0.16 + pow(crackB, 7.0) * 0.1;
    return clamp(n - grooves, 0.0, 1.0);
  }
`;

const pbrQuadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const pbrNormalFragment = /* glsl */ `
  uniform float uTexel;
  uniform float uStrength;
  ${tileableFbmCommon}

  void main() {
    float hL = iceHeight(vUv - vec2(uTexel, 0.0));
    float hR = iceHeight(vUv + vec2(uTexel, 0.0));
    float hD = iceHeight(vUv - vec2(0.0, uTexel));
    float hU = iceHeight(vUv + vec2(0.0, uTexel));

    vec3 n = normalize(vec3((hL - hR) * uStrength, (hD - hU) * uStrength, 1.0));
    gl_FragColor = vec4(n * 0.5 + 0.5, 1.0);
  }
`;

const pbrRoughnessFragment = /* glsl */ `
  ${tileableFbmCommon}

  void main() {
    float h = iceHeight(vUv);
    float grain = pNoise(vUv, 96.0);
    // Roughness map: polished exposed edges (~0.45) to frosted snow pockets (~0.88)
    float rough = clamp(0.46 + (1.0 - h) * 0.34 + grain * 0.1, 0.35, 0.94);
    gl_FragColor = vec4(vec3(rough), 1.0);
  }
`;

const pbrAoFragment = /* glsl */ `
  uniform float uTexel;
  ${tileableFbmCommon}

  void main() {
    float c = iceHeight(vUv);
    float avg = 0.0;
    float r = uTexel * 3.0;
    avg += iceHeight(vUv + vec2( r,  0.0));
    avg += iceHeight(vUv + vec2(-r,  0.0));
    avg += iceHeight(vUv + vec2( 0.0,  r));
    avg += iceHeight(vUv + vec2( 0.0, -r));
    avg *= 0.25;
    // Cavity AO darkening in recessed seams and grooves
    float cavity = clamp(0.62 + c * 0.42 - max(0.0, avg - c) * 1.85, 0.32, 1.0);
    gl_FragColor = vec4(vec3(cavity), 1.0);
  }
`;

/**
 * Generates high-resolution tileable PBR data maps (normal, roughness, cavity AO)
 * once at startup via a fast GPU render-to-texture pass (2048px desktop, 1024px mobile).
 */
export function generateIcePBRTextures(
  gl: THREE.WebGLRenderer,
  size: number
): IcePBRTextureSet {
  const maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy() || 1);
  const makeTarget = () => {
    const rt = new THREE.WebGLRenderTarget(size, size, {
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: true,
      depthBuffer: false,
      stencilBuffer: false,
      type: THREE.UnsignedByteType,
    });
    rt.texture.colorSpace = THREE.NoColorSpace;
    rt.texture.anisotropy = maxAniso;
    rt.texture.repeat.set(1.5, 1.5);
    return rt;
  };

  const normalRT = makeTarget();
  const roughRT = makeTarget();
  const aoRT = makeTarget();

  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(quadGeo);
  scene.add(mesh);

  const normalMat = new THREE.ShaderMaterial({
    vertexShader: pbrQuadVertex,
    fragmentShader: pbrNormalFragment,
    uniforms: {
      uTexel: { value: 1.5 / size },
      uStrength: { value: 6.5 },
    },
    depthTest: false,
    depthWrite: false,
  });

  const roughMat = new THREE.ShaderMaterial({
    vertexShader: pbrQuadVertex,
    fragmentShader: pbrRoughnessFragment,
    depthTest: false,
    depthWrite: false,
  });

  const aoMat = new THREE.ShaderMaterial({
    vertexShader: pbrQuadVertex,
    fragmentShader: pbrAoFragment,
    uniforms: {
      uTexel: { value: 1.5 / size },
    },
    depthTest: false,
    depthWrite: false,
  });

  const prevTarget = gl.getRenderTarget();

  mesh.material = normalMat;
  gl.setRenderTarget(normalRT);
  gl.render(scene, cam);

  mesh.material = roughMat;
  gl.setRenderTarget(roughRT);
  gl.render(scene, cam);

  mesh.material = aoMat;
  gl.setRenderTarget(aoRT);
  gl.render(scene, cam);

  gl.setRenderTarget(prevTarget);

  quadGeo.dispose();
  normalMat.dispose();
  roughMat.dispose();
  aoMat.dispose();

  return {
    normalMap: normalRT.texture,
    roughnessMap: roughRT.texture,
    aoMap: aoRT.texture,
    dispose: () => {
      normalRT.dispose();
      roughRT.dispose();
      aoRT.dispose();
    },
  };
}

export interface TerrainPBRTextureSet {
  albedoMap: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  aoMap: THREE.Texture | null;
  heightMap: THREE.Texture | null;
  dispose: () => void;
}

const terrainRockCommon = /* glsl */ `
  ${tileableFbmCommon}

  // Integer-sheared 2x2 periodic lookup so skewed fracture bands wrap seamlessly mod 1.0
  float pRidge(vec2 uv, float period) {
    float n = pNoise(uv, period);
    float r = 1.0 - abs(n * 2.0 - 1.0);
    return r * r;
  }

  // Layered craggy arctic rock relief heightfield (strata + coarse cracks + fine mineral grit)
  vec3 terrainRockFields(vec2 uv) {
    const float TAU = 6.28318530718;

    // Warp coordinates periodically for irregular geological strata
    float wX = (pNoise(uv + vec2(0.13, 0.29), 4.0) - 0.5) * 0.14;
    float wY = (pNoise(uv + vec2(0.71, 0.43), 4.0) - 0.5) * 0.14;
    vec2 wUv = uv + vec2(wX, wY);

    // Oblique layered slate strata (integer matrix shear preserves tileability)
    float strataPhase = wUv.y * 5.0 + wUv.x * 2.0 + sin((wUv.x + wUv.y) * TAU * 2.0) * 0.12;
    float strataBroad = 0.5 + 0.5 * sin(strataPhase * TAU);
    float strataFine = pRidge(vec2(wUv.x + wUv.y, wUv.y * 2.0 - wUv.x), 8.0);
    float strata = strataBroad * 0.55 + strataFine * 0.45;

    // Coarse & medium ridged rock cracks / tectonic joints across 4 integer periods
    float c1 = pRidge(wUv, 6.0);
    float c2 = pRidge(vec2(wUv.x + wUv.y, wUv.y - wUv.x) + vec2(0.23, 0.41), 12.0);
    float c3 = pRidge(wUv + vec2(0.61, 0.17), 24.0);
    float ridgedFbm = c1 * 0.48 + c2 * 0.34 + c3 * 0.24;

    // Deep angular fracture crevices (sharp linear cracks)
    float crackMain = pow(1.0 - abs(pNoise(vec2(wUv.x * 2.0 + wUv.y, wUv.y), 8.0) * 2.0 - 1.0), 6.0);
    float crackCross = pow(1.0 - abs(pNoise(vec2(wUv.x, wUv.y * 2.0 - wUv.x) + 0.37, 16.0) * 2.0 - 1.0), 7.0);
    float cracks = clamp(crackMain * 0.72 + crackCross * 0.58, 0.0, 1.0);

    // Mottling & fine crystalline rock grit
    float mottle = pNoise(uv + vec2(0.31, 0.67), 10.0) * 0.65 + pNoise(uv + 0.11, 20.0) * 0.35;
    float gritMed = pNoise(uv + vec2(0.19, 0.83), 48.0);
    float gritFine = pNoise(uv + vec2(0.53, 0.27), 96.0);
    float gritMicro = pNoise(uv + vec2(0.79, 0.41), 192.0);
    float fineGrit = gritMed * 0.46 + gritFine * 0.34 + gritMicro * 0.20;

    float heightVal = clamp(
      ridgedFbm * 0.48 +
      strata * 0.24 +
      fineGrit * 0.28 -
      cracks * 0.28,
      0.0,
      1.0
    );

    return vec3(heightVal, cracks, mix(mottle, fineGrit, 0.55));
  }
`;

const terrainAlbedoFragment = /* glsl */ `
  ${terrainRockCommon}

  void main() {
    vec3 fields = terrainRockFields(vUv);
    float h = fields.x;
    float cracks = fields.y;
    float mottle = fields.z;

    // Linear rocky palette anchored in cool dark grey-blue (#4E5466 to #8D93A5)
    vec3 fissureDark = vec3(0.038, 0.045, 0.068);
    vec3 basaltSlate = vec3(0.076, 0.088, 0.124); // ~#4E5466 linear
    vec3 weatheredRock = vec3(0.150, 0.168, 0.222);
    vec3 ridgeQuartz = vec3(0.248, 0.274, 0.342); // ~#8D93A5 linear

    vec3 col = mix(basaltSlate, weatheredRock, smoothstep(0.22, 0.72, h));
    col = mix(col, ridgeQuartz, smoothstep(0.68, 0.96, h) * 0.65);
    col *= mix(0.84, 1.14, mottle);
    col = mix(col, fissureDark, clamp(cracks * 0.85, 0.0, 0.85));

    // Subtle cool mineral speckles along fractured micro-grains
    float speck = smoothstep(0.76, 0.93, pNoise(vUv + 0.17, 160.0));
    col = mix(col, vec3(0.28, 0.32, 0.40), speck * 0.28);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

const terrainNormalFragment = /* glsl */ `
  uniform float uTexel;
  uniform float uStrength;
  ${terrainRockCommon}

  void main() {
    float hL = terrainRockFields(vUv - vec2(uTexel, 0.0)).x;
    float hR = terrainRockFields(vUv + vec2(uTexel, 0.0)).x;
    float hD = terrainRockFields(vUv - vec2(0.0, uTexel)).x;
    float hU = terrainRockFields(vUv + vec2(0.0, uTexel)).x;

    vec3 n = normalize(vec3((hL - hR) * uStrength, (hD - hU) * uStrength, 1.0));
    gl_FragColor = vec4(n * 0.5 + 0.5, 1.0);
  }
`;

const terrainRoughnessFragment = /* glsl */ `
  ${terrainRockCommon}

  void main() {
    vec3 fields = terrainRockFields(vUv);
    float h = fields.x;
    float cracks = fields.y;
    float mottle = fields.z;
    // Matte rock roughness in 0.85..0.96 range (even rougher inside dusty cracks)
    float rough = clamp(0.86 + (1.0 - h) * 0.05 + cracks * 0.05 + (mottle - 0.5) * 0.04, 0.83, 0.97);
    gl_FragColor = vec4(vec3(rough), 1.0);
  }
`;

/**
 * Generates high-resolution seamless rock PBR maps (albedo sRGB, layered ridged-fbm normal,
 * and roughness) once at startup (2048px desktop, 1024px mobile) and frees temp objects immediately.
 */
export function generateTerrainPBRTextures(
  gl: THREE.WebGLRenderer,
  size: number
): TerrainPBRTextureSet {
  const maxAniso = gl.capabilities.getMaxAnisotropy() || 1;
  const makeTarget = (colorSpace: THREE.ColorSpace) => {
    const rt = new THREE.WebGLRenderTarget(size, size, {
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: true,
      depthBuffer: false,
      stencilBuffer: false,
      type: THREE.UnsignedByteType,
    });
    // Render albedo as LinearSRGBColorSpace (RGBA8, universally FBO-renderable & mipmap-safe in WebGL2)
    // and data maps as NoColorSpace; external files loaded via TextureLoader use SRGBColorSpace/NoColorSpace.
    rt.texture.colorSpace = colorSpace;
    rt.texture.anisotropy = maxAniso;
    return rt;
  };

  const albedoRT = makeTarget(THREE.LinearSRGBColorSpace);
  const normalRT = makeTarget(THREE.NoColorSpace);
  const roughRT = makeTarget(THREE.NoColorSpace);

  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(quadGeo);
  scene.add(mesh);

  const albedoMat = new THREE.ShaderMaterial({
    vertexShader: pbrQuadVertex,
    fragmentShader: terrainAlbedoFragment,
    depthTest: false,
    depthWrite: false,
  });

  const normalMat = new THREE.ShaderMaterial({
    vertexShader: pbrQuadVertex,
    fragmentShader: terrainNormalFragment,
    uniforms: {
      uTexel: { value: 1.35 / size },
      uStrength: { value: 8.8 },
    },
    depthTest: false,
    depthWrite: false,
  });

  const roughMat = new THREE.ShaderMaterial({
    vertexShader: pbrQuadVertex,
    fragmentShader: terrainRoughnessFragment,
    depthTest: false,
    depthWrite: false,
  });

  const prevTarget = gl.getRenderTarget();

  mesh.material = albedoMat;
  gl.setRenderTarget(albedoRT);
  gl.render(scene, cam);

  mesh.material = normalMat;
  gl.setRenderTarget(normalRT);
  gl.render(scene, cam);

  mesh.material = roughMat;
  gl.setRenderTarget(roughRT);
  gl.render(scene, cam);

  gl.setRenderTarget(prevTarget);

  quadGeo.dispose();
  albedoMat.dispose();
  normalMat.dispose();
  roughMat.dispose();

  return {
    albedoMap: albedoRT.texture,
    normalMap: normalRT.texture,
    roughnessMap: roughRT.texture,
    aoMap: null,
    heightMap: null,
    dispose: () => {
      albedoRT.dispose();
      normalRT.dispose();
      roughRT.dispose();
    },
  };
}

/**
 * Procedural seamless snow & frosted stone bump texture (512x512).
 */
export function createSnowBumpTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const u = (x / size) * 8.0;
        const v = (y / size) * 8.0;
        const coarse = fbm2D(u, v, 4);
        const micro = hash2D(x * 1.7, y * 1.7) * 0.22;
        const ridge = ridgedMultifractal2D(u * 0.85, v * 0.85, 4) * 0.55;
        const lum = Math.max(
          0,
          Math.min(255, Math.floor((coarse * 0.55 + ridge * 0.33 + micro * 0.12) * 255))
        );
        const idx = (y * size + x) * 4;
        data[idx] = lum;
        data[idx + 1] = lum;
        data[idx + 2] = lum;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  return tex;
}

export interface MonumentBrickData {
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  scale: THREE.Vector3;
  explodeDir: THREE.Vector3;
  spinAxis: THREE.Vector3;
  isAccentBurgundy: boolean;
  phase: number;
}

/**
 * Coarse-grid sample of an offscreen canvas-drawn "R" to assemble an ice-brick monument.
 */
export function buildMonumentRBricks(isMobile: boolean): MonumentBrickData[] {
  const rand = mulberry32(20260711);
  const cols = isMobile ? 16 : 22;
  const rows = isMobile ? 20 : 28;
  const depthLayers = 2;

  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  const filledCells: Array<{ gx: number; gy: number }> = [];

  if (ctx) {
    ctx.clearRect(0, 0, cols, rows);
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${Math.round(rows * 0.92)}px "Unbounded", "Arial Black", sans-serif`;
    ctx.fillText("R", cols / 2, rows / 2 + rows * 0.04);

    const img = ctx.getImageData(0, 0, cols, rows).data;
    for (let gy = 0; gy < rows; gy += 1) {
      for (let gx = 0; gx < cols; gx += 1) {
        if (img[(gy * cols + gx) * 4 + 3] > 95) {
          filledCells.push({ gx, gy });
        }
      }
    }
  }

  if (filledCells.length < 30) {
    filledCells.length = 0;
    for (let gy = 1; gy < rows - 1; gy += 1) {
      for (let gx = 3; gx < cols - 3; gx += 1) {
        const nx = (gx - 3) / (cols - 7);
        const ny = (gy - 1) / (rows - 3);
        const inStem = nx < 0.28;
        const inBowl =
          ny < 0.54 && nx >= 0.28 && (ny < 0.17 || ny > 0.37 || nx > 0.72);
        const inLeg =
          ny >= 0.5 && Math.abs(nx - (0.28 + (ny - 0.5) * 1.3)) < 0.22;
        if (inStem || inBowl || inLeg) {
          filledCells.push({ gx, gy });
        }
      }
    }
  }

  const bricks: MonumentBrickData[] = [];
  const totalWidth = 3.2;
  const totalHeight = 3.85;
  const cellW = totalWidth / cols;
  const cellH = totalHeight / rows;

  for (const cell of filledCells) {
    for (let layer = 0; layer < depthLayers; layer += 1) {
      if (layer === 1 && rand() < 0.26) continue;

      const x =
        (cell.gx - cols / 2 + 0.5) * cellW + (rand() - 0.5) * cellW * 0.18;
      const y =
        (rows - 1 - cell.gy + 0.5) * cellH -
        0.04 +
        (rand() - 0.5) * cellH * 0.14;
      const z = (layer === 0 ? 0.22 : -0.22) + (rand() - 0.5) * 0.11;

      const basePos = new THREE.Vector3(x, y, z);
      const baseRot = new THREE.Euler(
        (rand() - 0.5) * 0.1,
        (rand() - 0.5) * 0.14,
        (rand() - 0.5) * 0.08
      );

      const sx = cellW * (1.02 + rand() * 0.22);
      const sy = cellH * (0.96 + rand() * 0.18);
      const sz = 0.34 + rand() * 0.16;

      const explodeDir = new THREE.Vector3(
        x * (0.9 + rand() * 0.7) + (rand() - 0.5) * 1.4,
        0.85 + y * 0.55 + rand() * 1.8,
        z * 2.1 + (rand() - 0.5) * 1.8
      )
        .normalize()
        .multiplyScalar(2.6 + rand() * 3.4);

      const spinAxis = new THREE.Vector3(
        rand() - 0.5,
        rand() - 0.5,
        rand() - 0.5
      ).normalize();

      bricks.push({
        basePos,
        baseRot,
        scale: new THREE.Vector3(sx, sy, sz),
        explodeDir,
        spinAxis,
        isAccentBurgundy: rand() > 0.965,
        phase: rand() * Math.PI * 2,
      });
    }
  }

  return bricks;
}

export type ParticleShapeId = "r" | "github" | "linkedin" | "email";

/**
 * Simple envelope SVG path designed in a 24x24 viewBox (crisp envelope frame + flap).
 */
export const ENVELOPE_SVG_PATH =
  "M2.5 5.5C2.5 4.67 3.17 4 4 4H20C20.83 4 21.5 4.67 21.5 5.5V18.5C21.5 19.33 20.83 20 20 20H4C3.17 20 2.5 19.33 2.5 18.5V5.5ZM4.6 6.2L12 11.75L19.4 6.2H4.6ZM19.5 8.45L12.6 13.62C12.24 13.89 11.76 13.89 11.4 13.62L4.5 8.45V18H19.5V8.45Z";

export interface ParticleMorphBuffers {
  blobPositions: Float32Array;
  rPositions: Float32Array;
  githubPositions: Float32Array;
  linkedinPositions: Float32Array;
  emailPositions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  phases: Float32Array;
}

const sampledCache = new Map<string, Float32Array>();

function sampleCanvasPixelsToTarget(
  cacheKey: string,
  totalPoints: number,
  drawShape: (ctx: CanvasRenderingContext2D, size: number) => void,
  seed: number
): Float32Array {
  const fullKey = `${cacheKey}:${totalPoints}`;
  const cached = sampledCache.get(fullKey);
  if (cached) return cached;

  const rand = mulberry32(seed);
  const size = 256;
  const offscreen = document.createElement("canvas");
  offscreen.width = size;
  offscreen.height = size;
  const ctx = offscreen.getContext("2d", { willReadFrequently: true });

  const out = new Float32Array(totalPoints * 3);
  const mainCount = Math.round(totalPoints * 0.92);
  const opaque: Array<[number, number]> = [];

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    drawShape(ctx, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (data[(y * size + x) * 4 + 3] > 95) {
          opaque.push([x, y]);
        }
      }
    }
  }

  // Uniform resampling with replacement + micro jitter & z-depth for consistent 3D volume
  if (opaque.length > 0) {
    for (let i = 0; i < mainCount; i += 1) {
      const pick = opaque[Math.floor(rand() * opaque.length)];
      const nx = (pick[0] + (rand() - 0.5) * 1.15 - size / 2) / 96;
      const ny = -(pick[1] + (rand() - 0.5) * 1.15 - size / 2) / 96;
      out[i * 3] = nx * 1.65;
      out[i * 3 + 1] = ny * 1.65 + 1.5;
      out[i * 3 + 2] = (rand() - 0.5) * 0.42;
    }
  } else {
    // Analytical fallback ring
    for (let i = 0; i < mainCount; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = 0.7 + rand() * 0.55;
      out[i * 3] = Math.cos(a) * r;
      out[i * 3 + 1] = Math.sin(a) * r + 1.5;
      out[i * 3 + 2] = (rand() - 0.5) * 0.35;
    }
  }

  // Sparse orbital ambient dust around the emblem
  for (let i = mainCount; i < totalPoints; i += 1) {
    const angle = rand() * Math.PI * 2;
    const rad = 1.9 + rand() * 1.1;
    out[i * 3] = Math.cos(angle) * rad;
    out[i * 3 + 1] = 0.15 + rand() * 2.75;
    out[i * 3 + 2] = Math.sin(angle) * rad;
  }

  sampledCache.set(fullKey, out);
  return out;
}

function drawSvgPathCentered(
  ctx: CanvasRenderingContext2D,
  svgPath: string,
  canvasSize: number,
  targetSpan = 186
) {
  const scale = targetSpan / 24;
  const offset = (canvasSize - targetSpan) / 2;
  ctx.save();
  ctx.translate(offset, offset);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#FFFFFF";
  const path2d = new Path2D(svgPath);
  ctx.fill(path2d);
  ctx.restore();
}

/**
 * Generates paired GPU morph targets (Blob -> R / GitHub / LinkedIn / Email)
 * using simple-icons CC0 SVG paths (GitHub, LinkedIn) and a custom SVG path (Email).
 */
export function buildMorphingLogoParticles(
  totalPoints: number
): ParticleMorphBuffers {
  const rand = mulberry32(20260809);
  const blobPositions = new Float32Array(totalPoints * 3);
  const colors = new Float32Array(totalPoints * 3);
  const sizes = new Float32Array(totalPoints);
  const phases = new Float32Array(totalPoints);

  const snow = new THREE.Color("#E4E8F1");
  const iceGlow = new THREE.Color("#CFE4FF");
  const frostSlate = new THREE.Color("#9BB0CC");
  const lemon = new THREE.Color("#FFF21A");
  const burgundy = new THREE.Color("#A31C1B");

  for (let i = 0; i < totalPoints; i += 1) {
    const u = rand() * Math.PI * 2;
    const v = Math.acos(2 * rand() - 1);
    const rBase = Math.pow(rand(), 0.45) * 1.15;
    const lump = 0.78 + 0.36 * Math.sin(u * 3.0) * Math.cos(v * 2.0);
    blobPositions[i * 3] = Math.sin(v) * Math.cos(u) * rBase * lump;
    blobPositions[i * 3 + 1] = Math.cos(v) * rBase * 0.72 + 0.42;
    blobPositions[i * 3 + 2] = Math.sin(v) * Math.sin(u) * rBase * lump;

    const cPick = rand();
    let color = snow;
    let ptSize = 3.2 + rand() * 2.4;
    if (cPick > 0.97) {
      color = burgundy;
      ptSize = 4.8 + rand() * 2.6;
    } else if (cPick > 0.91) {
      color = lemon;
      ptSize = 5.0 + rand() * 2.8;
    } else if (cPick > 0.58) {
      color = iceGlow;
      ptSize = 3.6 + rand() * 2.6;
    } else if (cPick > 0.34) {
      color = frostSlate;
    }

    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
    sizes[i] = ptSize;
    phases[i] = rand() * Math.PI * 2;
  }

  const rPositions = sampleCanvasPixelsToTarget(
    "shape:r",
    totalPoints,
    (ctx, size) => {
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '800 198px "Unbounded", "Arial Black", sans-serif';
      ctx.fillText("R", size / 2, size / 2 + 5);
    },
    1001
  );

  const githubPositions = sampleCanvasPixelsToTarget(
    "shape:github",
    totalPoints,
    (ctx, size) => drawSvgPathCentered(ctx, siGithub.path, size, 184),
    2002
  );

  const linkedinPositions = sampleCanvasPixelsToTarget(
    "shape:linkedin",
    totalPoints,
    (ctx, size) => drawSvgPathCentered(ctx, siLinkedin.path, size, 176),
    3003
  );

  const emailPositions = sampleCanvasPixelsToTarget(
    "shape:email",
    totalPoints,
    (ctx, size) => drawSvgPathCentered(ctx, ENVELOPE_SVG_PATH, size, 192),
    4004
  );

  return {
    blobPositions,
    rPositions,
    githubPositions,
    linkedinPositions,
    emailPositions,
    colors,
    sizes,
    phases,
  };
}
