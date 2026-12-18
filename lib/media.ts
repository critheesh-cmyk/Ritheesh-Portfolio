import fs from "node:fs";
import path from "node:path";
import { portfolioContent } from "@/data/content";
import { isPlaceholder } from "./placeholders";

export interface IceTexturePaths {
  normalSrc: string | null;
  roughnessSrc: string | null;
  aoSrc: string | null;
}

export interface TerrainTexturePaths {
  albedoSrc: string | null;
  normalSrc: string | null;
  roughnessSrc: string | null;
  aoSrc: string | null;
  heightSrc: string | null;
}

export interface ResolvedMedia {
  photoSrc: string | null;
  heightmapSrc: string | null;
  iceTextures: IceTexturePaths;
  terrainTextures: TerrainTexturePaths;
  projectScreenshots: Record<string, string[]>;
}

const PUBLIC_DIR = path.join(process.cwd(), "public");

function findFirstAsset(dir: string, baseName: string): string | null {
  const exts = [".png", ".jpg", ".jpeg", ".webp"];
  for (const ext of exts) {
    const candidate = path.join(dir, `${baseName}${ext}`);
    if (fs.existsSync(candidate)) {
      return `/${path.relative(PUBLIC_DIR, candidate).replace(/\\/g, "/")}`;
    }
  }
  return null;
}

function findFirstAnyAsset(dir: string, baseNames: string[]): string | null {
  for (const baseName of baseNames) {
    const match = findFirstAsset(dir, baseName);
    if (match) return match;
  }
  return null;
}

export function resolvePublicMedia(): ResolvedMedia {
  let photoSrc = findFirstAsset(PUBLIC_DIR, "ritheesh");

  if (!photoSrc && !isPlaceholder(portfolioContent.person.photo)) {
    photoSrc = portfolioContent.person.photo;
  }

  const heightmapCandidate = path.join(PUBLIC_DIR, "terrain", "heightmap.png");
  const heightmapSrc = fs.existsSync(heightmapCandidate)
    ? "/terrain/heightmap.png"
    : null;

  const texturesDir = path.join(PUBLIC_DIR, "textures");
  const iceTextures: IceTexturePaths = {
    normalSrc: findFirstAsset(texturesDir, "ice-normal"),
    roughnessSrc: findFirstAsset(texturesDir, "ice-roughness"),
    aoSrc: findFirstAsset(texturesDir, "ice-ao"),
  };

  const terrainTexturesDir = path.join(texturesDir, "terrain");
  const terrainTextures: TerrainTexturePaths = {
    albedoSrc: findFirstAnyAsset(terrainTexturesDir, [
      "albedo",
      "color",
      "colour",
      "basecolor",
      "base_color",
      "diffuse",
    ]),
    normalSrc: findFirstAnyAsset(terrainTexturesDir, ["normal", "nor", "nrm"]),
    roughnessSrc: findFirstAnyAsset(terrainTexturesDir, ["roughness", "rough", "rgh"]),
    aoSrc: findFirstAnyAsset(terrainTexturesDir, ["ao", "occlusion", "cavity"]),
    heightSrc: findFirstAnyAsset(terrainTexturesDir, [
      "height",
      "disp",
      "displacement",
    ]),
  };

  const projectScreenshots: Record<string, string[]> = {};

  for (const project of portfolioContent.projects) {
    const discovered: string[] = [];

    if (project.slug === "hero-workshop-service-tracker") {
      for (let i = 1; i <= 8; i += 1) {
        const filename = `hero-tracker-${i}.png`;
        const fullPath = path.join(PUBLIC_DIR, "projects", filename);
        if (fs.existsSync(fullPath)) {
          discovered.push(`/projects/${filename}`);
        }
      }
    }

    if (discovered.length > 0) {
      projectScreenshots[project.slug] = discovered;
    } else {
      const explicitValid = project.screenshots.filter((src) => !isPlaceholder(src));
      projectScreenshots[project.slug] = explicitValid;
    }
  }

  return {
    photoSrc,
    heightmapSrc,
    iceTextures,
    terrainTextures,
    projectScreenshots,
  };
}
