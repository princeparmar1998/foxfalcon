"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Sparkles, Box } from "lucide-react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useTheme } from "next-themes";
import { resolveAssetUrl } from "@/lib/assets";

const EASE_LUXE = [0.16, 1, 0.3, 1] as const;

type HeroMode = "threads" | "solid";

// Exact straight (de-rotated) 3-piece geometric Knightos "K" logo polygons (viewBox 240x110)
const LOGO_POLYGONS: Array<Array<[number, number]>> = [
  // Piece 1: Straight vertical left pillar with balanced parallel gap above chevron
  [
    [40, 26],
    [80, 6],
    [80, 68],
    [40, 90],
  ],
  // Piece 2: Upper-right diagonal blade with flat horizontal top & bottom edges
  [
    [85, 47],
    [143, 6],
    [187, 6],
    [124, 47],
  ],
  // Piece 3: Symmetrical lower chevron with balanced gap below Piece 1 & Piece 2
  [
    [40, 98.5],
    [124, 51],
    [206, 98.5],
    [164, 98.5],
    [124, 72.5],
    [84, 98.5],
  ],
];

function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.58, "rgba(255,255,255,0.96)");
  g.addColorStop(0.84, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the extruded 3D geometric Knightos "K" logo meshes from LOGO_POLYGONS
 * centered around (0, 0, 0).
 */
function buildKnightosLogoMeshes(): THREE.Mesh[] {
  const scale = 0.0145;
  const cx = 123;
  const cy = 54;
  const depth = 0.28;
  const meshes: THREE.Mesh[] = [];

  for (const pts of LOGO_POLYGONS) {
    const shape = new THREE.Shape();
    pts.forEach(([x, y], idx) => {
      const sx = (x - cx) * scale;
      const sy = -(y - cy) * scale; // flip SVG Y into Three.js Y-up
      if (idx === 0) shape.moveTo(sx, sy);
      else shape.lineTo(sx, sy);
    });
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -depth / 2);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: "#111114",
      emissive: "#000000",
      emissiveIntensity: 0.0,
      roughness: 0.24,
      metalness: 0.72,
      transparent: true,
      opacity: 0.0,
      visible: false,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.updateMatrixWorld(true);
    meshes.push(mesh);
  }

  return meshes;
}

/**
 * Area-weighted surface sampling across the 3D extruded Knightos "K" logo
 * producing crisp edges and rich Golden -> Rose-Mauve -> Dusty Purple vertex colors.
 */
function sampleLogoSurfacePoints(
  meshes: THREE.Mesh[],
  targetCount: number
): { target: Float32Array; scatter: Float32Array; colors: Float32Array; seeds: Float32Array } {
  const triangles: Array<{ a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; area: number }> = [];
  let totalArea = 0;

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const cross = new THREE.Vector3();

  for (const mesh of meshes) {
    const geo = mesh.geometry;
    const pos = geo.getAttribute("position");
    if (!pos) continue;
    const idx = geo.getIndex();
    const triCount = idx ? idx.count / 3 : pos.count / 3;

    for (let t = 0; t < triCount; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

      vA.fromBufferAttribute(pos, i0);
      vB.fromBufferAttribute(pos, i1);
      vC.fromBufferAttribute(pos, i2);

      e1.subVectors(vB, vA);
      e2.subVectors(vC, vA);
      const area = cross.crossVectors(e1, e2).length() * 0.5;
      if (area > 1e-8) {
        triangles.push({ a: vA.clone(), b: vB.clone(), c: vC.clone(), area });
        totalArea += area;
      }
    }
  }

  const target = new Float32Array(targetCount * 3);
  const scatter = new Float32Array(targetCount * 3);
  const colors = new Float32Array(targetCount * 3);
  const seeds = new Float32Array(targetCount);

  if (triangles.length === 0 || totalArea <= 0) {
    return { target, scatter, colors, seeds };
  }

  const cdf = new Float64Array(triangles.length);
  let acc = 0;
  for (let i = 0; i < triangles.length; i++) {
    acc += triangles[i].area / totalArea;
    cdf[i] = acc;
  }

  const cInk = new THREE.Color("#0A0A0D");
  const cCharcoal = new THREE.Color("#1E1E24");
  const cGraphite = new THREE.Color("#3D3D47");
  const cSilver = new THREE.Color("#6B6B78");
  const temp = new THREE.Color();

  for (let i = 0; i < targetCount; i++) {
    const r = Math.random();
    let lo = 0;
    let hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const tri = triangles[lo];

    let u = Math.random();
    let v = Math.random();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;

    const px = tri.a.x * w + tri.b.x * u + tri.c.x * v;
    const py = tri.a.y * w + tri.b.y * u + tri.c.y * v;
    const pz = tri.a.z * w + tri.b.z * u + tri.c.z * v;

    target[i * 3] = px;
    target[i * 3 + 1] = py;
    target[i * 3 + 2] = pz;

    // Initial scattered swirl cloud position for assembly reveal
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.6 + Math.random() * 2.8;
    scatter[i * 3] = Math.cos(angle) * radius;
    scatter[i * 3 + 1] = py + (Math.random() - 0.5) * 2.4;
    scatter[i * 3 + 2] = Math.sin(angle) * radius * 0.7;

    // Luxury monochrome ink gradient: jet black -> charcoal -> subtle graphite highlight
    const tGrad = THREE.MathUtils.clamp((1.05 - py) * 0.44 + (px + 1.6) * 0.12, 0, 1);
    const sparkle = Math.random();
    if (sparkle < 0.06) {
      temp.copy(cSilver);
    } else if (tGrad < 0.5) {
      temp.copy(cInk).lerp(cCharcoal, tGrad / 0.5);
    } else {
      temp.copy(cCharcoal).lerp(cGraphite, (tGrad - 0.5) / 0.5);
    }

    colors[i * 3] = temp.r;
    colors[i * 3 + 1] = temp.g;
    colors[i * 3 + 2] = temp.b;
    seeds[i] = Math.random() * Math.PI * 2;
  }

  return { target, scatter, colors, seeds };
}

export function ForumStyleHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const bgVideoRef = useRef<HTMLVideoElement>(null);
  const waterCanvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const isDarkRef = useRef(false);
  const modeRef = useRef<HeroMode>("threads");
  const [heroMode, setHeroMode] = useState<HeroMode>("threads");
  const [modelReady, setModelReady] = useState(false);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    modeRef.current = heroMode;
  }, [heroMode]);

  // Smooth liquid/watery ripple effect following mouse movement
  useEffect(() => {
    const canvas = waterCanvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastSpawn = 0;
    let lastX = -999;
    let lastY = -999;

    const ripples: Array<{
      x: number;
      y: number;
      r: number;
      maxR: number;
      alpha: number;
      speed: number;
      hue: "purple" | "gold";
    }> = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const onMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        return;
      }
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const now = performance.now();
      const moved = Math.hypot(x - lastX, y - lastY);

      if (now - lastSpawn > 32 && moved > 6) {
        lastSpawn = now;
        lastX = x;
        lastY = y;
        const speedBoost = Math.min(1.6, moved / 28);
        ripples.push({
          x,
          y,
          r: 8,
          maxR: 95 + speedBoost * 90,
          alpha: 0.42,
          speed: 2.1 + speedBoost * 1.4,
          hue: Math.random() < 0.35 ? "gold" : "purple",
        });
        if (ripples.length > 38) ripples.shift();
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });

    const render = () => {
      rafId = requestAnimationFrame(render);
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += rp.speed;
        rp.speed *= 0.985;
        const progress = rp.r / rp.maxR;
        const fade = Math.max(0, (1 - progress) * (1 - progress)) * rp.alpha;

        if (progress >= 1 || fade <= 0.005) {
          ripples.splice(i, 1);
          continue;
        }

        const outerRgb = rp.hue === "gold" ? "110, 110, 125" : "45, 45, 55";
        const innerRgb = rp.hue === "gold" ? "160, 160, 175" : "80, 80, 95";

        const grad = ctx.createRadialGradient(rp.x, rp.y, rp.r * 0.62, rp.x, rp.y, rp.r);
        grad.addColorStop(0, `rgba(${outerRgb}, 0)`);
        grad.addColorStop(0.55, `rgba(${outerRgb}, ${(fade * 0.24).toFixed(3)})`);
        grad.addColorStop(0.82, `rgba(${innerRgb}, ${(fade * 0.55).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${outerRgb}, 0)`);

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(1.2, 6 * (1 - progress));
        ctx.stroke();

        if (rp.r > 22) {
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r * 0.74, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${innerRgb}, ${(fade * 0.34).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    };
    render();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  // Ensure native seamless ping-pong loop plays smoothly on mobile & desktop
  useEffect(() => {
    const v = bgVideoRef.current;
    if (!v) return;
    v.playbackRate = 1.0; // slow-mo forward + natural return is baked right into the MP4!
    v.play().catch(() => {});
  }, []);

  // Three.js 3D Particle Knightos "K" Logo Scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let frameId = 0;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2("#FFFFFF", 0.04);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    const initAspect = width / Math.max(height, 1);
    camera.position.set(
      0,
      0.1,
      initAspect < 1 ? Math.max(5.6, Math.min(10.8, 4.9 / Math.max(initAspect, 0.42))) : 5.6
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    const keyLight = new THREE.DirectionalLight("#FFF4E4", 2.4);
    keyLight.position.set(3.5, 4.2, 4.5);
    scene.add(keyLight);

    const rimPurple = new THREE.DirectionalLight("#E5E5EC", 2.2);
    rimPurple.position.set(-4.2, 1.8, -2.5);
    scene.add(rimPurple);

    const rimGold = new THREE.DirectionalLight("#FFFFFF", 2.0);
    rimGold.position.set(3.2, 2.5, -3.5);
    scene.add(rimGold);

    // Real overhead electric-blue spotlight casting blue highlights from KNIGHTOS navbar onto the 3D K
    const blueRayLight = new THREE.DirectionalLight("#5CB8FF", 3.8);
    blueRayLight.position.set(0.2, 4.8, 1.8);
    scene.add(blueRayLight);

    const bluePointLight = new THREE.PointLight("#7CC8FF", 5.5, 9, 1.5);
    bluePointLight.position.set(0.25, 2.1, 1.4);
    scene.add(bluePointLight);

    scene.add(new THREE.AmbientLight("#FFFFFF", 1.1));

    // Subtle floating charcoal dust motes across the clean white gallery space
    const glowTex = createSoftGlowTexture();
    const dustCount = 420;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 14;
      dustPos[i * 3 + 1] = (Math.random() - 0.4) * 7.5;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.055,
      map: glowTex,
      color: "#222228",
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // Minimal subtle shadow ring below floating emblem
    const ringGeo = new THREE.RingGeometry(1.05, 1.09, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: "#111114",
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.55;
    scene.add(ring);

    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // Build instant 3D geometric Knightos "K" logo (zero network wait!)
    const solidMeshes = buildKnightosLogoMeshes();
    const solidMaterials: THREE.MeshStandardMaterial[] = [];
    for (const m of solidMeshes) {
      solidMaterials.push(m.material as THREE.MeshStandardMaterial);
      heroGroup.add(m);
    }

    const sampleCount = 30000;
    const sampled = sampleLogoSurfacePoints(solidMeshes, sampleCount);
    const current = new Float32Array(sampled.scatter);
    const baseColors = new Float32Array(sampled.colors);
    const vel = new Float32Array(sampleCount * 3);
    const heat = new Float32Array(sampleCount);

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(current, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(sampled.colors), 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.048,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      fog: false,
      depthWrite: false,
      blending: THREE.NormalBlending,
      sizeAttenuation: true,
    });

    const particlePoints = new THREE.Points(pGeo, particleMat);
    heroGroup.add(particlePoints);

    // Soft faint floor reflection shadow below
    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.y = -2.55;
    mirrorGroup.scale.set(1, -0.42, 1);
    const mirrorMat = new THREE.PointsMaterial({
      size: 0.046,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const mirrorPts = new THREE.Points(pGeo, mirrorMat);
    mirrorGroup.add(mirrorPts);
    heroGroup.add(mirrorGroup);

    const loadTimeStart = performance.now();
    setModelReady(true);

    // Interactive pointer parallax + directional brush physics
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
    const ndc = new THREE.Vector2(99, 99);
    const raycaster = new THREE.Raycaster();
    const hitWorld = new THREE.Vector3();
    const hitLocal = new THREE.Vector3();
    const planeNormal = new THREE.Vector3(0, 0, 1);
    const logoPlane = new THREE.Plane(planeNormal, 0);
    const worldCenter = new THREE.Vector3();
    const invHeroMatrix = new THREE.Matrix4();
    const prevHitLocal = new THREE.Vector3();
    let hadPrevHit = false;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointer.tx = nx;
      pointer.ty = -ny;
      ndc.set(nx, ny);
      pointer.inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
    };
    const onPointerLeave = () => {
      pointer.inside = false;
      ndc.set(99, 99);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const aspect = w / Math.max(h, 1);
      camera.aspect = aspect;
      camera.position.z =
        aspect < 1 ? Math.max(5.6, Math.min(10.8, 4.9 / Math.max(aspect, 0.42))) : 5.6;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const clock = new THREE.Clock();
    const animate = () => {
      if (cancelled) return;
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      pointer.x += (pointer.tx - pointer.x) * 0.055;
      pointer.y += (pointer.ty - pointer.y) * 0.055;

      // 60fps steady parallax only (fixed scale 1.045 — zero beat zoom-in/zoom-out!)
      const bx = -pointer.x * 14;
      const by = -pointer.y * 9;
      if (bgVideoRef.current) {
        bgVideoRef.current.style.transform = `translate3d(${bx.toFixed(2)}px, ${by.toFixed(2)}px, 0) scale(1.045)`;
      }

      const isNarrow = (container.clientWidth || 1024) < 768;
      const baseX = isNarrow ? 0 : 0.35;
      const baseY = isNarrow ? 0.38 : 0.16;
      heroGroup.position.x = baseX + pointer.x * 0.12;
      heroGroup.position.y = baseY + Math.sin(t * 1.15) * 0.06 - pointer.y * 0.06;
      heroGroup.rotation.y = Math.sin(t * 0.5) * 0.32 + pointer.x * 0.42;
      heroGroup.rotation.x = pointer.y * 0.12;

      camera.position.x = pointer.x * 0.22;
      camera.position.y = 0.12 - pointer.y * 0.12;
      camera.lookAt(baseX * 0.35, 0.05, 0);

      dustPoints.rotation.y = t * 0.025;
      ring.material.opacity = 0.2 + Math.sin(t * 1.8) * 0.08;

      const isSolid = modeRef.current === "solid";
      particleMat.opacity += ((isSolid ? 0.18 : 1.0) - particleMat.opacity) * 0.08;
      for (const sm of solidMaterials) {
        const targetOp = isSolid ? 1.0 : 0.0;
        sm.opacity += (targetOp - sm.opacity) * 0.1;
        sm.visible = sm.opacity > 0.01;
      }

      // Assembly + Directional Silk-Brush + Molten Gold Hover Trail
      const elapsed = (performance.now() - loadTimeStart) / 1000;
      const p = Math.min(1, elapsed / 1.45);
      const ease = 1 - Math.pow(1 - p, 3);
      const posAttr = pGeo.getAttribute("position") as THREE.BufferAttribute;
      const colAttr = pGeo.getAttribute("color") as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const cArr = colAttr.array as Float32Array;

      let hasHit = false;
      let mvx = 0;
      let mvy = 0;
      if (pointer.inside && ease > 0.7 && !isSolid) {
        heroGroup.updateMatrixWorld(true);
        heroGroup.getWorldPosition(worldCenter);
        planeNormal.set(0, 0, 1).applyQuaternion(heroGroup.quaternion).normalize();
        logoPlane.setFromNormalAndCoplanarPoint(planeNormal, worldCenter);
        raycaster.setFromCamera(ndc, camera);
        if (raycaster.ray.intersectPlane(logoPlane, hitWorld)) {
          invHeroMatrix.copy(heroGroup.matrixWorld).invert();
          hitLocal.copy(hitWorld).applyMatrix4(invHeroMatrix);
          hasHit = true;
          if (hadPrevHit) {
            mvx = THREE.MathUtils.clamp(hitLocal.x - prevHitLocal.x, -0.18, 0.18);
            mvy = THREE.MathUtils.clamp(hitLocal.y - prevHitLocal.y, -0.18, 0.18);
          }
          prevHitLocal.copy(hitLocal);
          hadPrevHit = true;
        }
      } else {
        hadPrevHit = false;
      }

      const brushRadius = 0.44;
      const brushRadiusSq = brushRadius * brushRadius;
      const spring = 0.11;
      const damping = 0.8;
      const moveSpeed = Math.hypot(mvx, mvy);

      for (let i = 0; i < sampleCount; i++) {
        const i3 = i * 3;
        const drift = Math.sin(t * 1.5 + sampled.seeds[i]) * (0.004 + (1 - ease) * 0.05);
        const homeX = sampled.scatter[i3] + (sampled.target[i3] - sampled.scatter[i3]) * ease + drift;
        const homeY =
          sampled.scatter[i3 + 1] +
          (sampled.target[i3 + 1] - sampled.scatter[i3 + 1]) * ease +
          Math.cos(t * 1.25 + sampled.seeds[i]) * 0.004;
        const homeZ =
          sampled.scatter[i3 + 2] +
          (sampled.target[i3 + 2] - sampled.scatter[i3 + 2]) * ease +
          Math.sin(t * 1.1 + sampled.seeds[i] * 0.7) * 0.005;

        if (ease < 0.7) {
          arr[i3] = homeX;
          arr[i3 + 1] = homeY;
          arr[i3 + 2] = homeZ;
          continue;
        }

        let x = arr[i3];
        let y = arr[i3 + 1];
        let z = arr[i3 + 2];
        let vx = vel[i3];
        let vy = vel[i3 + 1];
        let vz = vel[i3 + 2];

        let h = heat[i] * 0.92;
        if (hasHit) {
          const dx = x - hitLocal.x;
          const dy = y - hitLocal.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < brushRadiusSq) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / brushRadius;
            h = Math.min(1, h + falloff * 0.45);
            if (moveSpeed > 0.0005) {
              const push = falloff * falloff * 0.85;
              vx += mvx * push;
              vy += mvy * push;
              vz += moveSpeed * falloff * 0.18 * Math.sin(sampled.seeds[i] + t * 3.0);
            }
          }
        }
        heat[i] = h;

        const br = baseColors[i3];
        const bg = baseColors[i3 + 1];
        const bb = baseColors[i3 + 2];
        if (isDarkRef.current) {
          // Dark Charcoal theme: crisp silver-platinum particles with subtle icy-blue tint
          const inv = 1 - Math.min(0.75, br);
          cArr[i3] = Math.min(1, inv * 0.92 + 0.08 * h);
          cArr[i3 + 1] = Math.min(1, inv * 0.95 + 0.1 * h);
          cArr[i3 + 2] = Math.min(1, inv * 1.04 + 0.14 * h);
        } else {
          // Light theme: deep pure jet-black ink (no white/gray washout circle)
          cArr[i3] = br * (1 - h * 0.65);
          cArr[i3 + 1] = bg * (1 - h * 0.65);
          cArr[i3 + 2] = bb * (1 - h * 0.65);
        }

        vx = (vx + (homeX - x) * spring) * damping;
        vy = (vy + (homeY - y) * spring) * damping;
        vz = (vz + (homeZ - z) * spring) * damping;

        x += vx;
        y += vy;
        z += vz;

        arr[i3] = x;
        arr[i3 + 1] = y;
        arr[i3 + 2] = z;
        vel[i3] = vx;
        vel[i3 + 1] = vy;
        vel[i3 + 2] = vz;
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      solidMeshes.forEach((m) => m.geometry.dispose());
      solidMaterials.forEach((mat) => mat.dispose());
      pGeo.dispose();
      particleMat.dispose();
      mirrorMat.dispose();
      glowTex.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      id="knightos-hero"
      className="relative w-full h-[calc(100svh-82px)] sm:h-[88vh] min-h-[540px] max-h-[820px] overflow-hidden flex items-end bg-white dark:bg-[#141417]"
    >
      {/* Native seamless ping-pong breeze video (forward -> natural slow return -> forward, zero crossfade needed) */}
      <div className="pointer-events-none absolute inset-0 z-0 opacity-100 dark:opacity-[0.82]">
        <video
          ref={bgVideoRef}
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload="auto"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-[50%_46%] scale-[1.045] contrast-[1.06] saturate-[1.08] brightness-[1.0] dark:contrast-[1.08] dark:saturate-[0.88] dark:brightness-[0.88] will-change-transform"
        >
          <source src={resolveAssetUrl("/videos/hero-rack-breeze-loop.mp4")} type="video/mp4" />
        </video>
      </div>
      {/* Light mode ultra-light white veil (lets real breeze video shine clearly) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 dark:hidden"
        style={{
          background:
            "radial-gradient(ellipse at 54% 46%, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.08) 60%, rgba(250,248,245,0.16) 100%)",
        }}
      />
      {/* Dark mode balanced charcoal velvet veil (keeps video clearly visible & moody) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 hidden dark:block"
        style={{
          background:
            "radial-gradient(ellipse at 54% 46%, rgba(20,20,24,0.28) 0%, rgba(16,16,20,0.56) 60%, rgba(12,12,15,0.78) 100%)",
        }}
      />

      {/* Interactive Liquid Water Ripple Canvas on Mouse Move */}
      <canvas
        ref={waterCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      />

      {/* Subtle Bottom Fade for Crisp Text Readability (stays BEHIND the 3D logo) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-white/38 via-white/5 to-transparent dark:from-[#141417]/90 dark:via-[#141417]/30 dark:to-transparent"
      />

      {/* Volumetric Blue Light Ray descending from KNIGHTOS in the navbar onto the 3D K emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-[3] h-[82%] w-[68vw] max-w-[920px]"
        style={{
          background:
            "conic-gradient(from 180deg at 50% 0%, transparent 152deg, rgba(56,152,255,0.16) 166deg, rgba(110,196,255,0.42) 180deg, rgba(56,152,255,0.16) 194deg, transparent 208deg)",
          filter: "blur(14px)",
          mixBlendMode: "screen",
        }}
      />
      {/* Crisp central blue beam core originating right under KNIGHTOS */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-[3] h-[68%] w-[260px] sm:w-[340px]"
        style={{
          background:
            "linear-gradient(180deg, rgba(102,192,255,0.52) 0%, rgba(72,168,255,0.22) 45%, rgba(56,152,255,0) 100%)",
          clipPath: "polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)",
          filter: "blur(18px)",
        }}
      />
      {/* Bright blue horizon bloom along top seam connecting seamlessly with navbar glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 z-[4] h-24 w-[420px] sm:w-[560px] rounded-full bg-[#4FA8FF]/45 blur-[36px]"
      />

      {/* Interactive 3D Black Particle Knightos "K" Logo Canvas — ON TOP with icy-blue top rim glow */}
      <div
        ref={containerRef}
        className="absolute inset-0 z-[5] w-full h-full"
        style={{
          filter:
            "drop-shadow(0 -8px 18px rgba(72,168,255,0.52)) drop-shadow(0 0 12px rgba(255,255,255,0.55))",
        }}
      />
      {/* Soft icy-blue light kiss over the upper K surface so the ray visibly lands on it */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[6%] left-[52%] -translate-x-1/2 z-[6] h-[36%] w-[340px] sm:w-[460px] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at 50% 35%, rgba(120,204,255,0.34) 0%, rgba(56,152,255,0.12) 48%, transparent 78%)",
          filter: "blur(16px)",
          mixBlendMode: "screen",
        }}
      />

      {/* Minimal Eyebrow Top-Left */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.15, ease: EASE_LUXE }}
        className="pointer-events-none absolute top-5 sm:top-8 left-4 sm:left-[5%] z-10 max-w-[260px] sm:max-w-xs"
      >
        <p className="text-[9.5px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] sm:tracking-[0.28em] text-neutral-700 dark:text-neutral-300 leading-relaxed">
          Knightos • Heavyweight Streetwear
          <br />
          Crafted Essentials &amp; Limited Drops
        </p>
      </motion.div>

      {/* Main Editorial Headline + Actions */}
      <div className="relative z-10 w-full px-4 sm:px-[5%] pb-8 sm:pb-12 md:pb-16 flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6">
        <div className="space-y-1.5 sm:space-y-2 max-w-3xl">
          <div className="overflow-hidden">
            <motion.p
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.1, ease: EASE_LUXE }}
              className="font-serif italic text-xl sm:text-3xl md:text-4xl text-neutral-600 dark:text-sky-200/90 tracking-wide"
            >
              Where
            </motion.p>
          </div>
          <div className="overflow-hidden">
            <motion.h1
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{ duration: 0.9, delay: 0.2, ease: EASE_LUXE }}
              className="font-montserrat font-black text-[32px] sm:text-6xl md:text-7xl text-[#0D0D10] dark:text-white uppercase tracking-tighter leading-[0.95]"
            >
              Crafted Fabric
              <br />
              Meets Street Culture
            </motion.h1>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.35, ease: EASE_LUXE }}
          className="flex flex-row flex-wrap items-center gap-2.5 sm:gap-3 shrink-0"
        >
          <button
            type="button"
            onClick={() => setHeroMode((m) => (m === "threads" ? "solid" : "threads"))}
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-black/15 dark:border-white/20 bg-black/5 dark:bg-white/10 backdrop-blur-md px-3.5 sm:px-4 py-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] text-neutral-900 dark:text-white transition hover:bg-black/10 dark:hover:bg-white/20 whitespace-nowrap"
            title="Switch between particle emblem and solid 3D emblem"
          >
            {heroMode === "threads" ? (
              <>
                <Box className="w-3.5 h-3.5 text-neutral-800 dark:text-sky-200" />
                <span>3D Emblem</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-neutral-800 dark:text-sky-200" />
                <span>Particles</span>
              </>
            )}
          </button>

          <Link
            href="/shop"
            className="group relative inline-flex items-center gap-2 sm:gap-2.5 overflow-hidden rounded-full bg-[#111114] hover:bg-[#27272E] dark:bg-white dark:hover:bg-neutral-200 px-5 sm:px-8 py-3 sm:py-3.5 text-[11px] sm:text-sm font-black uppercase tracking-[0.16em] sm:tracking-[0.22em] text-white dark:text-[#111114] shadow-lg transition-all duration-300 hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
            />
            <span className="relative z-10">Shop Now</span>
            <ArrowUpRight className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </motion.div>
      </div>

      {!modelReady && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-10 text-[10px] font-mono uppercase tracking-[0.3em] text-neutral-500">
          Loading Emblem...
        </div>
      )}
    </section>
  );
}
