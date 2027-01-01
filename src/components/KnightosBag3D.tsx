"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

function createBagFaceTexture(withLogo: boolean): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  // Matte luxury off-white paper base with gentle studio gradient
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, "#FAFAFA");
  grad.addColorStop(0.55, "#F5F5F3");
  grad.addColorStop(1, "#E8E8E4");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle top fold shadow inside upper rim
  const topShadow = ctx.createLinearGradient(0, 0, 0, 90);
  topShadow.addColorStop(0, "rgba(0,0,0,0.06)");
  topShadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 0, size, 90);

  // Subtle micro paper fiber grain
  ctx.fillStyle = "rgba(0,0,0,0.012)";
  for (let i = 0; i < 4200; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * size;
    const y = (Math.sin(i * 78.233) * 0.5 + 0.5) * size;
    ctx.fillRect(x, y, 2, 2);
  }

  if (withLogo) {
    // Soft ribbon handle contact hint near top edge
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.fillRect(size * 0.31, 46, 28, 12);
    ctx.fillRect(size * 0.66, 46, 28, 12);

    // Crisp bold centered black KNIGHTOS wordmark matching reference bag
    ctx.fillStyle = "#141416";
    ctx.font = "900 132px Inter, Arial, Helvetica, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("KNIGHTOS", size / 2, size * 0.54);
  } else {
    // Vertical gusset fold crease line down the middle of side panels
    const crease = ctx.createLinearGradient(size * 0.42, 0, size * 0.58, 0);
    crease.addColorStop(0, "rgba(0,0,0,0)");
    crease.addColorStop(0.5, "rgba(0,0,0,0.12)");
    crease.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = crease;
    ctx.fillRect(size * 0.42, 0, size * 0.16, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createRibbonHandleGeometry(drapeOut: number): THREE.TubeGeometry {
  // Smooth arch handle attached inside the top edge and draping slightly forward/back
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.80, drapeOut * 0.08),
    new THREE.Vector3(-0.30, 0.52, drapeOut * 0.25),
    new THREE.Vector3(-0.18, 0.28, drapeOut * 0.32),
    new THREE.Vector3(0.0, 0.22, drapeOut * 0.34),
    new THREE.Vector3(0.18, 0.28, drapeOut * 0.32),
    new THREE.Vector3(0.30, 0.52, drapeOut * 0.25),
    new THREE.Vector3(0.34, 0.80, drapeOut * 0.08),
  ]);
  return new THREE.TubeGeometry(curve, 32, 0.038, 8, false);
}

/**
 * 3D rotating white KNIGHTOS luxury paper shopping bag rendered transparently via Three.js.
 */
export function KnightosBag3D({ className = "" }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 176;
    const height = container.clientHeight || 176;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 30);
    camera.position.set(0, 0.65, 4.35);
    camera.lookAt(0, -0.02, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    // Balanced studio lighting for clean matte white paper depth
    const ambient = new THREE.AmbientLight("#ffffff", 0.9);
    scene.add(ambient);

    const key = new THREE.DirectionalLight("#fffcf5", 1.35);
    key.position.set(3.2, 4.2, 3.8);
    scene.add(key);

    const fill = new THREE.DirectionalLight("#e2e8f0", 0.75);
    fill.position.set(-3.5, 2.0, 2.2);
    scene.add(fill);

    const rim = new THREE.DirectionalLight("#ffffff", 0.95);
    rim.position.set(0.2, 2.8, -3.6);
    scene.add(rim);

    // Build bag group
    const bagGroup = new THREE.Group();
    scene.add(bagGroup);

    const frontTex = createBagFaceTexture(true);
    const sideTex = createBagFaceTexture(false);

    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      roughness: 0.72,
      metalness: 0.0,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      map: sideTex,
      roughness: 0.78,
      metalness: 0.0,
    });
    const plainPaperMat = new THREE.MeshStandardMaterial({
      color: "#F2F2EF",
      roughness: 0.82,
      metalness: 0.0,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: "#CECED0",
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.BackSide,
    });
    const handleMat = new THREE.MeshStandardMaterial({
      color: "#FCFCFA",
      roughness: 0.64,
      metalness: 0.0,
    });

    // Tapered luxury shopping bag body with slight inward side gusset curve
    const bagGeo = new THREE.BoxGeometry(1.56, 1.72, 0.56, 6, 8, 4);
    const pos = bagGeo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      // Slight taper inward from bottom to top
      const t = (vy + 0.86) / 1.72; // 0 bottom -> 1 top
      const taperZ = 1 - t * 0.24;
      const taperX = 1 - t * 0.05;
      // Subtle side gusset pinch inward near z=0 on left & right walls
      const isSide = Math.abs(vx) > 0.72;
      const pinchX = isSide ? Math.sign(vx) * -0.055 * (1 - Math.abs(vz / 0.28)) * t : 0;
      pos.setXYZ(i, vx * taperX + pinchX, vy, vz * taperZ);
    }
    bagGeo.computeVertexNormals();

    const bodyMaterials = [
      sideMat,       // +X right
      sideMat,       // -X left
      innerMat,      // +Y open top look
      plainPaperMat, // -Y bottom
      frontMat,      // +Z front (KNIGHTOS)
      frontMat,      // -Z back (KNIGHTOS)
    ];
    const bagBody = new THREE.Mesh(bagGeo, bodyMaterials);
    bagGroup.add(bagBody);

    // Subtle dark cavity strip inside the open top mouth
    const cavityGeo = new THREE.PlaneGeometry(1.42, 0.36);
    const cavityMat = new THREE.MeshStandardMaterial({
      color: "#B4B5BA",
      roughness: 0.95,
    });
    const cavity = new THREE.Mesh(cavityGeo, cavityMat);
    cavity.rotation.x = -Math.PI / 2;
    cavity.position.y = 0.84;
    bagGroup.add(cavity);

    // Front & back flattened white grosgrain ribbon handles
    const handleGeoF = createRibbonHandleGeometry(0.68);
    handleGeoF.scale(1, 1, 0.42);
    const handleFront = new THREE.Mesh(handleGeoF, handleMat);
    handleFront.position.set(0, 0.02, 0.22);
    bagGroup.add(handleFront);

    const handleGeoB = createRibbonHandleGeometry(-0.68);
    handleGeoB.scale(1, 1, 0.42);
    const handleBack = new THREE.Mesh(handleGeoB, handleMat);
    handleBack.position.set(0, 0.02, -0.22);
    bagGroup.add(handleBack);

    // Soft radial ground shadow directly underneath the bag (scales & fades with bounce)
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext("2d")!;
    const sGrad = sCtx.createRadialGradient(128, 128, 14, 128, 128, 118);
    sGrad.addColorStop(0, "rgba(0,0,0,0.42)");
    sGrad.addColorStop(0.5, "rgba(0,0,0,0.16)");
    sGrad.addColorStop(1, "rgba(0,0,0,0)");
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(2.15, 1.35);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -1.04;
    scene.add(shadowMesh);

    // Start at the classic 3/4 boutique angle matching reference photo
    bagGroup.rotation.y = -0.38;

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 176;
      const h = container.clientHeight || 176;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;
    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      bagGroup.rotation.y += dt * 0.65; // smooth 360° turntable rotation
      // Subtle bouncy floating motion + micro sway
      const bounce = Math.pow(Math.abs(Math.sin(elapsed * 2.0)), 0.8);
      bagGroup.position.y = bounce * 0.14 - 0.02;
      bagGroup.rotation.z = Math.sin(elapsed * 1.4) * 0.022;
      // Ground shadow reacts smoothly to bounce height
      const shScale = 1.0 - bounce * 0.22;
      shadowMesh.scale.set(shScale, shScale, 1);
      shadowMat.opacity = 0.85 - bounce * 0.35;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      bagGeo.dispose();
      cavityGeo.dispose();
      cavityMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      handleGeoF.dispose();
      handleGeoB.dispose();
      frontTex.dispose();
      sideTex.dispose();
      frontMat.dispose();
      sideMat.dispose();
      plainPaperMat.dispose();
      innerMat.dispose();
      handleMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={className}
      aria-label="Knightos 3D rotating luxury shopping bag"
    />
  );
}
