import * as THREE from "three";
import type { ArtworkLayerState, BackgroundPresetId, FabricTypeId } from "./types";

/**
 * Converts a grayscale height canvas into a true tangent-space RGB Normal Map.
 */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext("2d")!;
  const src = hCtx.getImageData(0, 0, w, h).data;

  const nCanvas = document.createElement("canvas");
  nCanvas.width = w;
  nCanvas.height = h;
  const nCtx = nCanvas.getContext("2d")!;
  const out = nCtx.createImageData(w, h);

  const sample = (x: number, y: number) => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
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

      const idx = (y * w + x) * 4;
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
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Creates tileable procedural fabric normal, roughness, and tonal wash maps.
 */
export function createFabricMaps(fabric: FabricTypeId, washIntensity = 0): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  colorVariationMap: THREE.CanvasTexture | null;
} {
  const size = 256;

  // 1. Height map for weave / knit / fleece / twill / ribbed
  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext("2d")!;

  hCtx.fillStyle = "#808080";
  hCtx.fillRect(0, 0, size, size);

  if (fabric === "ribbed") {
    for (let x = 0; x < size; x += 8) {
      const grad = hCtx.createLinearGradient(x, 0, x + 8, 0);
      grad.addColorStop(0, "#323232");
      grad.addColorStop(0.5, "#E5E5E5");
      grad.addColorStop(1, "#323232");
      hCtx.fillStyle = grad;
      hCtx.fillRect(x, 0, 8, size);
    }
  } else if (fabric === "twill") {
    hCtx.strokeStyle = "#C8C8C8";
    hCtx.lineWidth = 2.5;
    for (let i = -size; i < size * 2; i += 6) {
      hCtx.beginPath();
      hCtx.moveTo(i, 0);
      hCtx.lineTo(i + size, size);
      hCtx.stroke();
    }
  } else if (fabric === "french-terry" || fabric === "fleece") {
    // Plush loopback / brushed fleece micro-loops + soft knit grain
    const step = fabric === "fleece" ? 4 : 3;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const n1 = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1;
        const n2 = Math.sin(x * 0.45) * Math.cos(y * 0.55) * 0.5 + 0.5;
        const v = Math.floor(75 + (n1 * 0.65 + n2 * 0.35) * (fabric === "fleece" ? 155 : 130));
        hCtx.fillStyle = `rgb(${v},${v},${v})`;
        hCtx.fillRect(x, y, step, step);
      }
    }
  } else {
    // Fine cotton jersey / heavyweight cotton knit V-stitch pattern
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const stitch = ((x + y) % 8 === 0 ? 1 : -1) * 26;
        const noise = (((Math.sin(x * 19.1 + y * 47.3) * 19432.1) % 1 + 1) % 1) * 48;
        const v = Math.max(20, Math.min(240, Math.floor(110 + stitch + noise)));
        hCtx.fillStyle = `rgb(${v},${v},${v})`;
        hCtx.fillRect(x, y, 3, 3);
      }
    }
  }

  const repeat = fabric === "ribbed" ? 12 : fabric === "fleece" ? 14 : 18;
  const normalStrength =
    fabric === "fleece" || fabric === "french-terry"
      ? 2.4
      : fabric === "ribbed"
        ? 3.0
        : 1.8;

  const normalMap = heightCanvasToNormalTexture(heightCanvas, normalStrength, repeat, repeat);

  // 2. Roughness subtle micro-variation
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d")!;
  rCtx.fillStyle = "#E0E0E0";
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1400; i++) {
    const rx = (i * 73) % size;
    const ry = (i * 137) % size;
    const shade = 195 + ((i * 29) % 55);
    rCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    rCtx.fillRect(rx, ry, 4, 4);
  }
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 8);

  // 3. Vintage / Acid wash tonal variation map
  let colorVariationMap: THREE.CanvasTexture | null = null;
  if (fabric === "vintage-wash" || fabric === "acid-wash" || washIntensity > 0.05) {
    const wCanvas = document.createElement("canvas");
    wCanvas.width = 512;
    wCanvas.height = 512;
    const wCtx = wCanvas.getContext("2d")!;
    wCtx.fillStyle = "#FFFFFF";
    wCtx.fillRect(0, 0, 512, 512);

    const strength = fabric === "acid-wash" ? 0.38 : Math.max(0.18, washIntensity * 0.42);
    const blobs = fabric === "acid-wash" ? 110 : 50;
    for (let i = 0; i < blobs; i++) {
      const cx = (Math.sin(i * 17.3) * 0.5 + 0.5) * 512;
      const cy = (Math.cos(i * 23.7) * 0.5 + 0.5) * 512;
      const r = 30 + ((i * 19) % 95);
      const g = wCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
      const dark = Math.floor(255 * (1 - strength));
      g.addColorStop(0, `rgba(${dark},${dark},${dark},0.55)`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      wCtx.fillStyle = g;
      wCtx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    colorVariationMap = new THREE.CanvasTexture(wCanvas);
    colorVariationMap.colorSpace = THREE.SRGBColorSpace;
  }

  return { normalMap, roughnessMap, colorVariationMap };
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

/**
 * Loads an uploaded image/SVG into a crisp Three.js CanvasTexture WITHOUT altering or redrawing
 * the original artwork, while applying exact layer flipX/flipY/opacity transforms.
 */
export async function buildLayerTexture(layer: ArtworkLayerState): Promise<{
  texture: THREE.CanvasTexture;
  aspect: number;
}> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = (err) => reject(err);
    el.src = layer.fileUrl;
  });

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
