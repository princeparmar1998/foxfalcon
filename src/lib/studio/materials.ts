import * as THREE from "three";
import type { ArtworkLayerState, BackgroundPresetId, FabricTypeId, StudioNeckLabelConfig } from "./types";

function fract(v: number): number {
  return v - Math.floor(v);
}

/** Deterministic periodic 2D hash in [0, 1) */
function hash2(ix: number, iy: number, period: number, seed = 1): number {
  const px = ((ix % period) + period) % period;
  const py = ((iy % period) + period) % period;
  return fract(Math.sin(px * 127.1 + py * 311.7 + seed * 74.7) * 43758.5453123);
}

/** Smooth seamless tileable value noise on [0, 1) x [0, 1) with integer lattice frequency */
function tileNoise(u: number, v: number, freq: number, seed = 1): number {
  const x = u * freq;
  const y = v * freq;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const n00 = hash2(ix, iy, freq, seed);
  const n10 = hash2(ix + 1, iy, freq, seed);
  const n01 = hash2(ix, iy + 1, freq, seed);
  const n11 = hash2(ix + 1, iy + 1, freq, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/** Converts a grayscale height canvas into a true tangent-space RGB Normal Map. */
function heightBufferToNormalTexture(
  heightBuf: Float32Array,
  size: number,
  strength: number
): THREE.CanvasTexture {
  const nCanvas = document.createElement("canvas");
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext("2d")!;
  const out = nCtx.createImageData(size, size);

  const sample = (x: number, y: number) => {
    const cx = ((x % size) + size) % size;
    const cy = ((y % size) + size) % size;
    return heightBuf[cy * size + cx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(dX * dX + dY * dY + nz * nz);

      const idx = (y * size + x) * 4;
      out.data[idx] = Math.round(((-dX * invLen) * 0.5 + 0.5) * 255);
      out.data[idx + 1] = Math.round(((-dY * invLen) * 0.5 + 0.5) * 255);
      out.data[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      out.data[idx + 3] = 255;
    }
  }

  nCtx.putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(nCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Converts a grayscale height canvas into a true tangent-space RGB Normal Map. */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext("2d")!.getImageData(0, 0, w, h).data;
  const buf = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    buf[i] = src[i * 4] / 255;
  }
  const tex = heightBufferToNormalTexture(buf, w, strength);
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export interface FabricPbrMaps {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  albedoMap: THREE.CanvasTexture;
  washMap: THREE.CanvasTexture | null;
  tileUnitsPerWorld: number;
  normalStrength: number;
  sheenAmount: number;
  sheenRoughness: number;
}

const fabricMapsCache = new Map<string, FabricPbrMaps>();

let fallbackFlatNormal: THREE.DataTexture | null = null;
let fallbackWhiteTex: THREE.DataTexture | null = null;

export function getFallbackStudioTextures(): {
  flatNormal: THREE.DataTexture;
  whiteTex: THREE.DataTexture;
} {
  if (!fallbackFlatNormal) {
    fallbackFlatNormal = new THREE.DataTexture(
      new Uint8Array([128, 128, 255, 255]),
      1,
      1,
      THREE.RGBAFormat
    );
    fallbackFlatNormal.needsUpdate = true;
  }
  if (!fallbackWhiteTex) {
    fallbackWhiteTex = new THREE.DataTexture(
      new Uint8Array([255, 255, 255, 255]),
      1,
      1,
      THREE.RGBAFormat
    );
    fallbackWhiteTex.needsUpdate = true;
  }
  return { flatNormal: fallbackFlatNormal, whiteTex: fallbackWhiteTex };
}

/**
 * Generates realistic 512x512 seamless physical textile maps:
 * - normalMap: crisp interlocking V-knit loops / 2x2 diagonal twill / cellular terry / vertical ribs / brushed fleece pile
 * - albedoMap: yarn crest vs valley ambient occlusion & organic fiber slub contrast
 * - roughnessMap: physically differentiated yarn-crown vs crevice roughness
 * - washMap: optional enzyme/mineral wash patina
 */
export function createFabricMaps(fabric: FabricTypeId, washIntensity = 0): FabricPbrMaps {
  const qWash = Math.round(Math.max(0, washIntensity) * 20);
  const cacheKey = `${fabric}|${qWash}`;
  const cached = fabricMapsCache.get(cacheKey);
  if (cached) return cached;

  const size = 512;
  const total = size * size;
  const heightBuf = new Float32Array(total);
  const aoBuf = new Float32Array(total);
  const roughBuf = new Float32Array(total);

  let tileUnitsPerWorld = 10.5;
  let normalStrength = 2.2;
  let sheenAmount = 0.25;
  let sheenRoughness = 0.78;

  if (fabric === "ribbed") {
    tileUnitsPerWorld = 7.5;
    normalStrength = 3.2;
    sheenAmount = 0.36;
    sheenRoughness = 0.62;
    const ribs = 16;
    const courses = 28;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      const vC = fract(v * courses);
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const ribPhase = fract(u * ribs);
        // Rounded raised rib vs recessed purl valley
        const ribWave = Math.cos(ribPhase * Math.PI * 2) * 0.5 + 0.5;
        const ribRidge = Math.pow(ribWave, 0.75);
        // Fine V-stitch courses running up each rib
        const legOff = Math.abs(ribPhase - 0.5) * 2.0;
        const vCourse = 0.5 + 0.5 * Math.cos((vC + legOff * 0.55) * Math.PI * 2);
        const micro = tileNoise(u, v, 64, 11) * 0.08;
        const h = THREE.MathUtils.clamp(ribRidge * 0.72 + vCourse * (0.14 + 0.16 * ribRidge) + micro, 0, 1);

        const idx = y * size + x;
        heightBuf[idx] = h;
        // Deep shadow channel between ribs
        aoBuf[idx] = THREE.MathUtils.clamp(0.73 + ribRidge * 0.22 + vCourse * 0.05 + micro * 0.2, 0.68, 1.0);
        roughBuf[idx] = THREE.MathUtils.clamp(0.95 - ribRidge * 0.22 + (1 - vCourse) * 0.04, 0.65, 1.0);
      }
    }
  } else if (fabric === "waffle-knit") {
    // Deep recessed 300 GSM Honeycomb Waffle Knit (staggered hexagonal pits & raised knit ridges)
    tileUnitsPerWorld = 7.2;
    normalStrength = 3.4;
    sheenAmount = 0.32;
    sheenRoughness = 0.72;
    const cols = 12;
    const rows = 14; // rows must be even for vertical staggered tiling
    for (let y = 0; y < size; y++) {
      const v = y / size;
      const py = v * rows;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const px = u * cols;

        // Nearest staggered hexagonal cell center (check 3x3 neighborhood toroidally)
        let d1 = 99;
        let d2 = 99;
        const baseR = Math.floor(py);
        const baseC = Math.floor(px);
        for (let dr = -1; dr <= 1; dr++) {
          const rr = baseR + dr;
          const shift = (((rr % 2) + 2) % 2) * 0.5;
          for (let dc = -1; dc <= 1; dc++) {
            const cc = baseC + dc + shift;
            const dx = px - cc;
            const dy = (py - (rr + 0.5)) * 1.05;
            const dist = Math.hypot(dx, dy);
            if (dist < d1) {
              d2 = d1;
              d1 = dist;
            } else if (dist < d2) {
              d2 = dist;
            }
          }
        }

        // Edge distance (d2 - d1 -> 0 at cell wall, positive inside honeycomb pit)
        const wallFactor = THREE.MathUtils.clamp(1.0 - (d2 - d1) * 2.15, 0, 1);
        const ridge = Math.pow(wallFactor, 0.72);
        // Knit rib stitch notch along the raised honeycomb walls
        const stitchMod = 0.5 + 0.5 * Math.sin((u * 48 + v * 28) * Math.PI * 2);
        const micro = tileNoise(u, v, 72, 81) * 0.08;
        const h = THREE.MathUtils.clamp(0.1 + ridge * 0.76 + ridge * stitchMod * 0.1 + micro, 0, 1);

        const idx = y * size + x;
        heightBuf[idx] = h;
        // Deep shadow inside honeycomb pits, bright yarn tops on raised walls
        aoBuf[idx] = THREE.MathUtils.clamp(0.66 + ridge * 0.31 + stitchMod * 0.03 * ridge, 0.62, 1.0);
        roughBuf[idx] = THREE.MathUtils.clamp(0.97 - ridge * 0.23 + micro * 0.15, 0.68, 1.0);
      }
    }
  } else if (fabric === "twill") {
    // 2/2 diagonal cavalry twill weave
    tileUnitsPerWorld = 10.5;
    normalStrength = 2.6;
    sheenAmount = 0.38;
    sheenRoughness = 0.44;
    const threads = 48; // 48x48 threads per tile -> 12 diagonal twill cycles
    for (let y = 0; y < size; y++) {
      const v = y / size;
      const gy = v * threads;
      const iy = Math.floor(gy);
      const fy = gy - iy;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const gx = u * threads;
        const ix = Math.floor(gx);
        const fx = gx - ix;

        // 2/2 diagonal step
        const diagPhase = (((ix + iy) % 4) + 4) % 4;
        const isWarpOver = diagPhase < 2;

        // Cylindrical yarn cross-section across thread width + weave crimp along float
        const warpCross = Math.sin(fx * Math.PI);
        const weftCross = Math.sin(fy * Math.PI);
        const diagRidge = 0.5 + 0.5 * Math.sin(((gx + gy) / 4) * Math.PI * 2);

        const yarnBody = isWarpOver
          ? warpCross * (0.76 + 0.24 * Math.sin((fy + (diagPhase === 0 ? 0 : 1)) * Math.PI * 0.5))
          : weftCross * (0.76 + 0.24 * Math.sin((fx + (diagPhase === 2 ? 0 : 1)) * Math.PI * 0.5));

        const fiberNoise = tileNoise(u, v, 96, 23) * 0.09;
        const h = THREE.MathUtils.clamp(yarnBody * 0.78 + diagRidge * 0.14 + fiberNoise, 0, 1);

        const idx = y * size + x;
        heightBuf[idx] = h;
        aoBuf[idx] = THREE.MathUtils.clamp(0.84 + yarnBody * 0.14 + diagRidge * 0.03 - fiberNoise * 0.2, 0.78, 1.0);
        // Smooth combed twill tops reflect light along diagonal crests
        roughBuf[idx] = THREE.MathUtils.clamp(0.88 - yarnBody * 0.30 + fiberNoise * 0.4, 0.52, 0.96);
      }
    }
  } else if (fabric === "fleece") {
    // Plush napped brushed fleece: soft organic fiber tufts & cloudy lofted pile (no rigid grid)
    tileUnitsPerWorld = 9.0;
    normalStrength = 2.15;
    sheenAmount = 0.76;
    sheenRoughness = 0.88;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const nLow = tileNoise(u, v, 10, 31);
        const nMid = tileNoise(u + nLow * 0.04, v - nLow * 0.03, 24, 32);
        const nFine = tileNoise(u, v, 56, 33);
        const nMicro = tileNoise(u, v, 128, 34);
        // Soft fluffy clumps
        const loft = nLow * 0.34 + nMid * 0.34 + nFine * 0.22 + nMicro * 0.10;
        const h = THREE.MathUtils.clamp(loft, 0, 1);

        const idx = y * size + x;
        heightBuf[idx] = h;
        aoBuf[idx] = THREE.MathUtils.clamp(0.81 + loft * 0.19, 0.76, 1.0);
        roughBuf[idx] = THREE.MathUtils.clamp(0.99 - nFine * 0.08, 0.88, 1.0);
      }
    }
    // Paint subtle multi-directional brushed fiber strokes onto height/ao smoothly
    for (let i = 0; i < 650; i++) {
      const sx = hash2(i, 1, 1024, 41) * size;
      const sy = hash2(i, 2, 1024, 42) * size;
      const angle = hash2(i, 3, 1024, 43) * Math.PI * 2;
      const len = 5 + hash2(i, 4, 1024, 44) * 9;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      for (let t = 0; t <= len; t++) {
        const px = ((Math.round(sx + ca * t) % size) + size) % size;
        const py = ((Math.round(sy + sa * t) % size) + size) % size;
        const w = Math.sin((t / len) * Math.PI);
        const idx = py * size + px;
        heightBuf[idx] = THREE.MathUtils.clamp(heightBuf[idx] + w * 0.16, 0, 1);
        aoBuf[idx] = THREE.MathUtils.clamp(aoBuf[idx] + w * 0.05, 0.76, 1.0);
      }
    }
  } else if (fabric === "french-terry") {
    // Structured 400 GSM honeycomb / cellular loopback French terry
    tileUnitsPerWorld = 8.5;
    normalStrength = 2.75;
    sheenAmount = 0.42;
    sheenRoughness = 0.74;
    const cols = 14;
    const rows = 18;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      const ry = v * rows;
      const iy = Math.floor(ry);
      const fy = ry - iy;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const rx = u * cols + (iy % 2 === 0 ? 0.5 : 0.0);
        const fx = fract(rx);
        // Rounded cellular dome + underlying horizontal sinker loop groove
        const dx = (fx - 0.5) * 2.0;
        const dy = (fy - 0.5) * 2.0;
        const cellDist = Math.sqrt(dx * dx + dy * dy);
        const cellDome = THREE.MathUtils.clamp(1 - cellDist * cellDist * 0.78, 0, 1);
        const ridgeBand = 0.5 + 0.5 * Math.cos(fy * Math.PI * 2);
        const slub = tileNoise(u, v, 48, 51) * 0.12 + tileNoise(u, v, 16, 52) * 0.08;
        const h = THREE.MathUtils.clamp(cellDome * 0.65 + ridgeBand * 0.18 + slub, 0, 1);

        const idx = y * size + x;
        heightBuf[idx] = h;
        aoBuf[idx] = THREE.MathUtils.clamp(0.79 + cellDome * 0.18 + slub * 0.25, 0.74, 1.0);
        roughBuf[idx] = THREE.MathUtils.clamp(0.96 - cellDome * 0.16 + slub * 0.1, 0.76, 1.0);
      }
    }
  } else {
    // Cotton Jersey (fine 220 GSM) vs Heavyweight / Washed Cotton (chunkier 320 GSM carded slub)
    const isHeavy = fabric !== "cotton-jersey";
    tileUnitsPerWorld = isHeavy ? 8.8 : 11.8;
    normalStrength = isHeavy ? 2.65 : 1.95;
    sheenAmount = isHeavy ? 0.18 : 0.24;
    sheenRoughness = isHeavy ? 0.84 : 0.78;

    const wales = isHeavy ? 12 : 18;
    const courses = isHeavy ? 16 : 24;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      const cv = fract(v * courses);
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const wu = fract(u * wales);
        // Classic jersey V-stitch: two mirrored diagonal knit legs per wale
        const halfU = wu < 0.5 ? wu * 2 : (1 - wu) * 2;
        const loopPhase = fract(cv + (wu < 0.5 ? wu : 1 - wu) * 0.85);
        const legShape = Math.sin(halfU * Math.PI) * (0.45 + 0.55 * Math.sin(loopPhase * Math.PI));
        // Carded yarn slub streaks (stronger vertical & horizontal yarn thickness variations in heavyweight cotton)
        const slubV = tileNoise(u * 1.0, v * 0.25, isHeavy ? 18 : 28, 61);
        const slubH = tileNoise(u * 0.25, v * 1.0, isHeavy ? 16 : 24, 62);
        const fiberGrain = tileNoise(u, v, isHeavy ? 64 : 96, 63);
        const slubMix = isHeavy
          ? (slubV * 0.55 + slubH * 0.45) * 0.26 + fiberGrain * 0.1
          : (slubV * 0.5 + slubH * 0.5) * 0.1 + fiberGrain * 0.06;

        const h = THREE.MathUtils.clamp(legShape * 0.68 + slubMix, 0, 1);
        const idx = y * size + x;
        heightBuf[idx] = h;
        const aoDepth = isHeavy ? 0.16 : 0.09;
        aoBuf[idx] = THREE.MathUtils.clamp(1.0 - aoDepth + legShape * (aoDepth * 0.85) + (slubV - 0.5) * (isHeavy ? 0.08 : 0.03), 0.78, 1.0);
        roughBuf[idx] = THREE.MathUtils.clamp((isHeavy ? 0.96 : 0.91) - legShape * 0.11 + fiberGrain * 0.05, 0.74, 1.0);
      }
    }
  }

  const normalMap = heightBufferToNormalTexture(heightBuf, size, normalStrength);

  // Build Albedo Micro-AO Canvas
  const aCanvas = document.createElement("canvas");
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext("2d")!;
  const aImg = aCtx.createImageData(size, size);

  // Build Roughness Canvas
  const rCanvas = document.createElement("canvas");
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d")!;
  const rImg = rCtx.createImageData(size, size);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const lum = Math.round(aoBuf[i] * 255);
    aImg.data[p] = lum;
    aImg.data[p + 1] = lum;
    aImg.data[p + 2] = lum;
    aImg.data[p + 3] = 255;

    const rLum = Math.round(roughBuf[i] * 255);
    rImg.data[p] = rLum;
    rImg.data[p + 1] = rLum;
    rImg.data[p + 2] = rLum;
    rImg.data[p + 3] = 255;
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(aCanvas);
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 8;

  // Macro Vintage / Acid wash patina texture (seamless RepeatWrapping)
  let washMap: THREE.CanvasTexture | null = null;
  if (fabric === "vintage-wash" || fabric === "acid-wash" || washIntensity > 0.05) {
    const wSize = 512;
    const wCanvas = document.createElement("canvas");
    wCanvas.width = wSize;
    wCanvas.height = wSize;
    const wCtx = wCanvas.getContext("2d")!;
    const wImg = wCtx.createImageData(wSize, wSize);
    const isAcid = fabric === "acid-wash";
    const contrast = isAcid ? 0.44 : Math.max(0.24, washIntensity * 0.45);

    for (let y = 0; y < wSize; y++) {
      const v = y / wSize;
      for (let x = 0; x < wSize; x++) {
        const u = x / wSize;
        const n1 = tileNoise(u, v, 3, 71);
        const n2 = tileNoise(u, v, 7, 72);
        const n3 = tileNoise(u, v, 16, 73);
        const cloud = n1 * 0.48 + n2 * 0.34 + n3 * 0.18;
        const blotch = isAcid
          ? cloud > 0.56
            ? 1.0
            : Math.max(1 - contrast, 0.58 + cloud * 0.6)
          : 1.0 - contrast * (1 - cloud);
        const lum = Math.round(THREE.MathUtils.clamp(blotch, 0.5, 1.0) * 255);
        const idx = (y * wSize + x) * 4;
        wImg.data[idx] = lum;
        wImg.data[idx + 1] = lum;
        wImg.data[idx + 2] = lum;
        wImg.data[idx + 3] = 255;
      }
    }
    wCtx.putImageData(wImg, 0, 0);
    washMap = new THREE.CanvasTexture(wCanvas);
    washMap.wrapS = THREE.RepeatWrapping;
    washMap.wrapT = THREE.RepeatWrapping;
    washMap.colorSpace = THREE.SRGBColorSpace;
  }

  const result: FabricPbrMaps = {
    normalMap,
    roughnessMap,
    albedoMap,
    washMap,
    tileUnitsPerWorld,
    normalStrength,
    sheenAmount,
    sheenRoughness,
  };
  fabricMapsCache.set(cacheKey, result);
  return result;
}

/**
 * Generates realistic photography cyclorama backdrop diffuse + normal maps.
 */
export function createStudioBackdropMaps(
  preset: BackgroundPresetId,
  customColor: string
): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughness: number;
  skyColor: string;
} {
  const size = 1024;
  const diffCanvas = document.createElement("canvas");
  diffCanvas.width = size;
  diffCanvas.height = size;
  const ctx = diffCanvas.getContext("2d")!;

  const hCanvas = document.createElement("canvas");
  hCanvas.width = 512;
  hCanvas.height = 512;
  const hCtx = hCanvas.getContext("2d")!;
  hCtx.fillStyle = "#808080";
  hCtx.fillRect(0, 0, 512, 512);

  let centerCol = "#1C1E26";
  let edgeCol = "#0A0B0E";
  let skyColor = "#0C0D12";
  let roughness = 0.78;
  let bumpStrength = 0.6;
  let plasterNoise = 0;

  switch (preset) {
    case "studio-white":
      centerCol = "#FAFAFC";
      edgeCol = "#D8DCE3";
      skyColor = "#EAECEF";
      roughness = 0.72;
      bumpStrength = 0.25;
      plasterNoise = 8;
      break;
    case "studio-grey":
      centerCol = "#5C616B";
      edgeCol = "#2B2E35";
      skyColor = "#3A3D45";
      roughness = 0.76;
      bumpStrength = 0.45;
      plasterNoise = 14;
      break;
    case "studio-beige":
      centerCol = "#EDE5D8";
      edgeCol = "#C8B8A2";
      skyColor = "#DDD2C2";
      roughness = 0.85;
      bumpStrength = 0.9;
      plasterNoise = 28;
      break;
    case "concrete":
      centerCol = "#83868B";
      edgeCol = "#4B4E54";
      skyColor = "#5E6167";
      roughness = 0.88;
      bumpStrength = 1.65;
      plasterNoise = 45;
      break;
    case "minimal":
      centerCol = "#F6F5F1";
      edgeCol = "#E2DFD7";
      skyColor = "#EEEDE8";
      roughness = 0.75;
      bumpStrength = 0.3;
      plasterNoise = 10;
      break;
    case "custom": {
      const base = new THREE.Color(customColor || "#181920");
      const darker = base.clone().multiplyScalar(0.55);
      centerCol = `#${base.getHexString()}`;
      edgeCol = `#${darker.getHexString()}`;
      skyColor = edgeCol;
      roughness = 0.78;
      bumpStrength = 0.45;
      plasterNoise = 12;
      break;
    }
    case "studio-dark":
    default:
      centerCol = "#20222B";
      edgeCol = "#090A0D";
      skyColor = "#0C0D12";
      roughness = 0.72;
      bumpStrength = 0.45;
      plasterNoise = 12;
      break;
  }

  // Soft studio spotlight vignette on curved wall & floor
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.46, size * 0.06, size * 0.5, size * 0.5, size * 0.68);
  grad.addColorStop(0, centerCol);
  grad.addColorStop(1, edgeCol);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Organic plaster / concrete / seamless paper micro-texture
  if (plasterNoise > 0) {
    const patches = preset === "concrete" ? 180 : 80;
    for (let i = 0; i < patches; i++) {
      const px = ((Math.sin(i * 31.7) * 0.5 + 0.5) * size);
      const py = ((Math.cos(i * 19.3) * 0.5 + 0.5) * size);
      const pr = 40 + ((i * 23) % 140);
      const light = i % 2 === 0;
      const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
      const alpha = (plasterNoise / 255) * 0.45;
      g.addColorStop(0, light ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

      // Mirror onto height canvas for normal map
      const hx = (px / size) * 512;
      const hy = (py / size) * 512;
      const hr = (pr / size) * 512;
      const hg = hCtx.createRadialGradient(hx, hy, 2, hx, hy, hr);
      hg.addColorStop(0, light ? "rgba(215,215,215,0.45)" : "rgba(55,55,55,0.45)");
      hg.addColorStop(1, "rgba(128,128,128,0)");
      hCtx.fillStyle = hg;
      hCtx.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
    }
  }

  // Fine surface grain
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  const grainAmp = preset === "concrete" ? 12 : 4;
  for (let i = 0; i < d.length; i += 4) {
    const g = (((Math.sin(i * 0.017) * 43758.5453) % 1 + 1) % 1 - 0.5) * grainAmp;
    d[i] = Math.max(0, Math.min(255, d[i] + g));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + g));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + g));
  }
  ctx.putImageData(imgData, 0, 0);

  const map = new THREE.CanvasTexture(diffCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const normalMap = heightCanvasToNormalTexture(hCanvas, bumpStrength, 2, 2);

  return { map, normalMap, roughness, skyColor };
}

/**
 * Generates a soft radial contact shadow texture for grounding garments on the studio floor.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(0,0,0,0.58)");
  grad.addColorStop(0.45, "rgba(0,0,0,0.28)");
  grad.addColorStop(0.8, "rgba(0,0,0,0.06)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Generates procedural shadow gobo textures for Venetian Blinds or Palm Leaves lighting presets.
 */
export function createGoboTexture(preset: "venetian" | "palm"): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#08080A";
  ctx.fillRect(0, 0, size, size);

  if (preset === "venetian") {
    ctx.fillStyle = "#FFFFFF";
    for (let y = 30; y < size - 30; y += 44) {
      ctx.save();
      ctx.translate(size / 2, y);
      ctx.rotate(-0.18);
      ctx.fillRect(-size, -12, size * 2, 24);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#101012";
    for (let frond = 0; frond < 3; frond++) {
      ctx.save();
      ctx.translate(60 + frond * 140, 460);
      ctx.rotate(-0.6 + frond * 0.25);
      ctx.fillRect(-4, -440, 8, 440);
      for (let i = 40; i < 410; i += 24) {
        ctx.beginPath();
        ctx.ellipse(-55, -i, 62, 7, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(55, -i + 6, 62, 7, 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadCachedImage(url: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = (err) => {
      imageCache.delete(url);
      reject(err);
    };
    el.src = url;
  });

  imageCache.set(url, promise);
  return promise;
}

/**
 * Loads an uploaded image/SVG into a crisp Three.js CanvasTexture WITHOUT altering or redrawing
 * the original artwork, while applying exact layer flipX/flipY/opacity transforms.
 */
export async function buildLayerTexture(layer: ArtworkLayerState): Promise<{
  texture: THREE.CanvasTexture;
  aspect: number;
}> {
  const img = await loadCachedImage(layer.fileUrl);

  const naturalW = img.naturalWidth || 1024;
  const naturalH = img.naturalHeight || 1024;
  const aspect = naturalW / naturalH;

  const maxDim = 2048;
  const scaleDown = Math.min(1, maxDim / Math.max(naturalW, naturalH));
  const w = Math.max(64, Math.round(naturalW * scaleDown));
  const h = Math.max(64, Math.round(naturalH * scaleDown));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
  ctx.translate(layer.flipX ? w : 0, layer.flipY ? h : 0);
  ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
  ctx.drawImage(img, 0, 0, w, h);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  return { texture, aspect };
}

/**
 * Renders a crisp woven fabric Neck Label / Brand Tag texture (1024 x 640)
 * combining optional uploaded logo image, brand name, size badge, and care text.
 */
export async function buildNeckLabelTexture(
  cfg: StudioNeckLabelConfig
): Promise<THREE.CanvasTexture> {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Woven tag base background
  ctx.fillStyle = cfg.bgColor || "#F4F3EF";
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal woven twill texture
  ctx.fillStyle = "rgba(0,0,0,0.035)";
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }

  // Top & side stitched border
  ctx.strokeStyle = cfg.textColor || "#141418";
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(22, 22, w - 44, h - 44);
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Top fold seam shadow
  const foldGrad = ctx.createLinearGradient(0, 0, 0, 75);
  foldGrad.addColorStop(0, "rgba(0,0,0,0.16)");
  foldGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = foldGrad;
  ctx.fillRect(0, 0, w, 75);

  const ink = cfg.textColor || "#141418";
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  let textY = 230;
  if (cfg.logoUrl) {
    try {
      const img = await loadCachedImage(cfg.logoUrl);
      const maxLogoW = 540;
      const maxLogoH = 220;
      const ratio = Math.min(maxLogoW / (img.naturalWidth || 200), maxLogoH / (img.naturalHeight || 200));
      const dw = (img.naturalWidth || 200) * ratio;
      const dh = (img.naturalHeight || 200) * ratio;
      ctx.drawImage(img, (w - dw) / 2, 110 + (maxLogoH - dh) / 2, dw, dh);
      textY = 395;
    } catch {
      // Fallback to text if logo fails
    }
  }

  if (cfg.brandName?.trim()) {
    ctx.font = cfg.logoUrl
      ? "800 54px Inter, Arial, sans-serif"
      : "900 96px Inter, Arial, sans-serif";
    ctx.fillText(cfg.brandName.trim().toUpperCase(), w / 2, textY);
  }

  if (cfg.sizeText?.trim()) {
    const sy = cfg.logoUrl ? 485 : 375;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.strokeRect(w / 2 - 58, sy - 42, 116, 84);
    ctx.font = "900 52px Inter, Arial, sans-serif";
    ctx.fillText(cfg.sizeText.trim().toUpperCase(), w / 2, sy + 2);
  }

  if (cfg.careText?.trim()) {
    ctx.globalAlpha = 0.72;
    ctx.font = "700 28px Inter, Arial, sans-serif";
    ctx.fillText(cfg.careText.trim().toUpperCase(), w / 2, 568);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
