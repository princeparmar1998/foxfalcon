"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Loader2, MousePointerClick } from "lucide-react";
import { resolveAssetUrl } from "@/lib/assets";
import { useStudioStore } from "@/store/use-studio-store";
import {
  buildLayerTexture,
  buildNeckLabelTexture,
  createContactShadowTexture,
  createFabricMaps,
  createGoboTexture,
  createStudioBackdropMaps,
  getFallbackStudioTextures,
} from "@/lib/studio/materials";
import { DEFAULT_NECK_LABEL, type CameraViewPreset, type PrintZoneConfig } from "@/lib/studio/types";

export interface StudioViewportHandle {
  resetCamera: () => void;
  setCameraView: (view: CameraViewPreset) => void;
  captureSnapshot: (
    format: "png" | "jpg" | "webp",
    resolution: "1x" | "2x" | "4k"
  ) => Promise<Blob>;
  captureThumbnail: () => string | null;
  recordAnimationVideo: (
    onProgress: (pct: number) => void
  ) => Promise<{ blob: Blob; ext: "webm" }>;
}

/**
 * Builds a seamless 360-degree photography cyclorama (infinity cove) geometry
 * so front, back, side, and 360 turntable views all sit inside a real studio stage.
 */
function createCycloramaGeometry(): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  const floorY = -1.16;
  const flatRadius = 5.4;
  const curveRadius = 3.2;

  // Center to edge of flat studio floor
  for (let i = 0; i <= 10; i++) {
    points.push(new THREE.Vector2((i / 10) * flatRadius, floorY));
  }
  // Smooth quarter-circle transition from floor up into cove wall
  for (let i = 1; i <= 14; i++) {
    const theta = (i / 14) * (Math.PI / 2);
    const r = flatRadius + Math.sin(theta) * curveRadius;
    const y = floorY + (1 - Math.cos(theta)) * curveRadius;
    points.push(new THREE.Vector2(r, y));
  }
  // Vertical upper wall
  points.push(new THREE.Vector2(flatRadius + curveRadius, floorY + curveRadius + 4.5));

  const geo = new THREE.LatheGeometry(points, 64);
  geo.computeVertexNormals();
  return geo;
}

function applyClothWave(
  mesh: THREE.Mesh,
  time: number,
  amplitude: number
) {
  const rest = mesh.userData.restPositions as Float32Array | undefined;
  const posAttr = mesh.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
  if (!rest || !posAttr) return;

  const arr = posAttr.array as Float32Array;
  for (let i = 0; i < arr.length; i += 3) {
    const rx = rest[i];
    const ry = rest[i + 1];
    const rz = rest[i + 2];
    const heightWeight = THREE.MathUtils.clamp(0.65 - ry * 0.45, 0.15, 1.25);
    const wave1 = Math.sin(ry * 4.5 + time * 3.4 + rx * 2.2);
    const wave2 = Math.cos(rx * 5.2 - time * 2.6 + rz * 3.0);
    arr[i] = rx + wave2 * 0.012 * amplitude * heightWeight;
    arr[i + 1] = ry;
    arr[i + 2] = rz + wave1 * 0.026 * amplitude * heightWeight;
  }
  posAttr.needsUpdate = true;
}

function restoreRestGeometry(mesh: THREE.Mesh) {
  const restPos = mesh.userData.restPositions as Float32Array | undefined;
  const posAttr = mesh.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
  if (restPos && posAttr) {
    (posAttr.array as Float32Array).set(restPos);
    posAttr.needsUpdate = true;
  }
  const restNorm = mesh.userData.restNormals as Float32Array | undefined;
  const normAttr = mesh.geometry.getAttribute("normal") as THREE.BufferAttribute | undefined;
  if (restNorm && normAttr) {
    (normAttr.array as Float32Array).set(restNorm);
    normAttr.needsUpdate = true;
  }
}

export const StudioViewport = forwardRef<
  StudioViewportHandle,
  { clickToPlace?: boolean }
>(function StudioViewport({ clickToPlace = false }, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);

  const activeGarment = useStudioStore((s) => s.activeGarment);
  const garmentColor = useStudioStore((s) => s.garmentColor);
  const fabricType = useStudioStore((s) => s.fabricType);
  const materialConfig = useStudioStore((s) => s.materialConfig);
  const lightingConfig = useStudioStore((s) => s.lightingConfig);
  const backgroundConfig = useStudioStore((s) => s.backgroundConfig);
  const cameraConfig = useStudioStore((s) => s.cameraConfig);
  const animationConfig = useStudioStore((s) => s.animationConfig);
  const layers = useStudioStore((s) => s.layers);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const updateLayer = useStudioStore((s) => s.updateLayer);
  const commitHistory = useStudioStore((s) => s.commitHistory);
  const setAnimationProgress = useStudioStore((s) => s.setAnimationProgress);

  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    garmentRoot: THREE.Group;
    garmentMeshes: THREE.Mesh[];
    garmentUvDensity: number;
    decalGroup: THREE.Group;
    decalMeshes: THREE.Mesh[];
    neckLabelMesh: THREE.Mesh;
    neckAnchorPos: THREE.Vector3;
    knitGroup: THREE.Group;
    clipPlane: THREE.Plane;
    keyLight: THREE.SpotLight;
    fillLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    backdropLight: THREE.SpotLight;
    ambientLight: THREE.AmbientLight;
    hemiLight: THREE.HemisphereLight;
    cycMesh: THREE.Mesh;
    shadowPlaneMesh: THREE.Mesh;
    contactShadowMesh: THREE.Mesh;
    bgImageTex: THREE.Texture | null;
    goboCache: Record<string, THREE.CanvasTexture>;
    animState: {
      elapsed: number;
      isRecording: boolean;
      cameraTween: {
        fromPos: THREE.Vector3;
        toPos: THREE.Vector3;
        fromTarget: THREE.Vector3;
        toTarget: THREE.Vector3;
        progress: number;
      } | null;
    };
  } | null>(null);

  const latestStoreRef = useRef({
    animationConfig,
    isPlaying,
    clickToPlace,
    selectedLayerId,
    layers,
    activeGarment,
  });
  latestStoreRef.current = {
    animationConfig,
    isPlaying,
    clickToPlace,
    selectedLayerId,
    layers,
    activeGarment,
  };

  const applyCameraPreset = (view: CameraViewPreset, immediate = false) => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const dist = 3.55;
    const neckAnchor = ctx.neckAnchorPos || new THREE.Vector3(0, 0.85, -0.2);
    const map: Record<CameraViewPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
      front: { pos: [0, 0.1, dist], target: [0, 0.02, 0] },
      back: { pos: [0, 0.1, -dist], target: [0, 0.02, 0] },
      left: { pos: [-dist, 0.14, 0], target: [0, 0.02, 0] },
      right: { pos: [dist, 0.14, 0], target: [0, 0.02, 0] },
      iso: { pos: [dist * 0.72, 0.55, dist * 0.72], target: [0, 0.02, 0] },
      neck: {
        pos: [0, neckAnchor.y + 0.42, neckAnchor.z + 1.08],
        target: [0, neckAnchor.y - 0.02, neckAnchor.z],
      },
    };
    const cfg = map[view] || map.front;
    const targetPos = new THREE.Vector3(...cfg.pos);
    const targetLook = new THREE.Vector3(...cfg.target);

    if (immediate) {
      ctx.animState.cameraTween = null;
      ctx.camera.position.copy(targetPos);
      ctx.controls.target.copy(targetLook);
      ctx.controls.update();
    } else {
      ctx.animState.cameraTween = {
        fromPos: ctx.camera.position.clone(),
        toPos: targetPos,
        fromTarget: ctx.controls.target.clone(),
        toTarget: targetLook,
        progress: 0,
      };
    }
  };

  // 1. Initialize WebGL Scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 650;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0C0D12");
    scene.fog = new THREE.FogExp2("#0C0D12", 0.045);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.1, 3.55);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.localClippingEnabled = true;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.55;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.45;
    controls.maxDistance = 5.1;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.target.set(0, 0.02, 0);

    // Calibrated studio lighting rig
    const ambientLight = new THREE.AmbientLight("#ffffff", 0.48);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight("#f8fafc", "#1e2028", 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.SpotLight("#fffcf7", 52, 24, Math.PI / 3.4, 0.65, 1.35);
    keyLight.position.set(2.5, 3.4, 3.6);
    keyLight.castShadow = false;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const fillLight = new THREE.DirectionalLight("#e6eeff", 0.72);
    fillLight.position.set(-3.4, 1.5, 2.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight("#fff5e6", 1.35);
    rimLight.position.set(0.4, 2.6, -3.4);
    scene.add(rimLight);

    // Soft studio cyclorama wash light illuminating the backdrop behind the garment
    const backdropLight = new THREE.SpotLight("#ffffff", 28, 18, Math.PI / 2.2, 0.9, 1.2);
    backdropLight.position.set(0, 3.8, 1.2);
    backdropLight.target.position.set(0, 0.4, -5.5);
    scene.add(backdropLight);
    scene.add(backdropLight.target);

    // 360-degree Seamless Curved Photography Cyclorama Stage
    const cycGeo = createCycloramaGeometry();
    const cycMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.BackSide, // LatheGeometry faces inward when viewed from inside the studio
      envMapIntensity: 0.35,
    });
    const cycMesh = new THREE.Mesh(cycGeo, cycMat);
    cycMesh.receiveShadow = false;
    scene.add(cycMesh);

    // Shadow planes kept disabled (studio renders clean garment without backdrop/floor shadows)
    const shadowPlaneGeo = new THREE.PlaneGeometry(14, 14);
    const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0 });
    const shadowPlaneMesh = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlaneMesh.rotation.x = -Math.PI / 2;
    shadowPlaneMesh.position.y = -1.158;
    shadowPlaneMesh.receiveShadow = false;
    shadowPlaneMesh.visible = false;
    scene.add(shadowPlaneMesh);

    const contactTex = createContactShadowTexture();
    const contactGeo = new THREE.PlaneGeometry(2.4, 2.4);
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const contactShadowMesh = new THREE.Mesh(contactGeo, contactMat);
    contactShadowMesh.rotation.x = -Math.PI / 2;
    contactShadowMesh.position.y = -1.155;
    contactShadowMesh.visible = false;
    scene.add(contactShadowMesh);

    const garmentRoot = new THREE.Group();
    const decalGroup = new THREE.Group();
    const knitGroup = new THREE.Group();
    const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);

    // 3D Curved Woven Neck Tag / Label Mesh inside collar
    const neckGeo = new THREE.PlaneGeometry(0.24, 0.15, 10, 4);
    const nPos = neckGeo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < nPos.count; i++) {
      const vx = nPos.getX(i);
      const vy = nPos.getY(i);
      // Slight concave curve to hug collar + gentle drape downward
      nPos.setZ(i, -(vx * vx) * 1.1 - Math.max(0, -vy) * 0.05);
    }
    neckGeo.computeVertexNormals();
    const neckMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
      clippingPlanes: [clipPlane],
    });
    const neckLabelMesh = new THREE.Mesh(neckGeo, neckMat);
    neckLabelMesh.position.set(0, 0.86, -0.2);
    neckLabelMesh.rotation.x = -0.14;
    neckLabelMesh.castShadow = false;

    garmentRoot.add(decalGroup);
    garmentRoot.add(neckLabelMesh);
    garmentRoot.add(knitGroup);
    scene.add(garmentRoot);

    const goboCache: Record<string, THREE.CanvasTexture> = {
      venetian: createGoboTexture("venetian"),
      palm: createGoboTexture("palm"),
    };

    threeRef.current = {
      scene,
      camera,
      renderer,
      controls,
      garmentRoot,
      garmentMeshes: [],
      garmentUvDensity: 0.32,
      decalGroup,
      decalMeshes: [],
      neckLabelMesh,
      neckAnchorPos: new THREE.Vector3(0, 0.86, -0.2),
      knitGroup,
      clipPlane,
      keyLight,
      fillLight,
      rimLight,
      backdropLight,
      ambientLight,
      hemiLight,
      cycMesh,
      shadowPlaneMesh,
      contactShadowMesh,
      bgImageTex: null,
      goboCache,
      animState: { elapsed: 0, isRecording: false, cameraTween: null },
    };

    // Click-to-place raycaster
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerDown = (ev: PointerEvent) => {
      const st = latestStoreRef.current;
      const ctx = threeRef.current;
      if (!ctx || (!st.clickToPlace && !ev.shiftKey)) return;
      if (!st.selectedLayerId || ctx.garmentMeshes.length === 0) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(ctx.garmentMeshes, false);
      if (hits.length === 0) return;

      const localHit = ctx.garmentRoot.worldToLocal(hits[0].point.clone());
      const layer = st.layers.find((l) => l.id === st.selectedLayerId);
      const zones = st.activeGarment?.printZones?.zones || [];
      const zoneCfg = zones.find((z) => z.id === layer?.zone) || zones[0];
      if (!layer || !zoneCfg) return;

      const maxX = zoneCfg.maxOffsetX || 0.25;
      const maxY = zoneCfg.maxOffsetY || 0.28;

      let nx = 0;
      const ny = (localHit.y - zoneCfg.rayOrigin[1]) / maxY;
      if (zoneCfg.id === "back" || zoneCfg.id === "upper_back") {
        nx = -(localHit.x - zoneCfg.rayOrigin[0]) / maxX;
      } else if (zoneCfg.id === "left_sleeve" || zoneCfg.id === "right_sleeve") {
        nx = (localHit.z - zoneCfg.rayOrigin[2]) / maxX;
      } else {
        nx = (localHit.x - zoneCfg.rayOrigin[0]) / maxX;
      }

      commitHistory();
      updateLayer(layer.id, {
        x: THREE.MathUtils.clamp(Number(nx.toFixed(2)), -1, 1),
        y: THREE.MathUtils.clamp(Number(ny.toFixed(2)), -1, 1),
      });
    };

    renderer.domElement.addEventListener("pointerdown", handlePointerDown);

    const applyCoverToBgTexture = (tex: THREE.Texture, viewW: number, viewH: number) => {
      const img = tex.image as { width?: number; height?: number } | undefined;
      if (!img?.width || !img?.height || viewW <= 0 || viewH <= 0) return;
      const imgAspect = img.width / img.height;
      const viewAspect = viewW / viewH;
      if (viewAspect > imgAspect) {
        tex.repeat.set(1, imgAspect / viewAspect);
        tex.offset.set(0, (1 - imgAspect / viewAspect) / 2);
      } else {
        tex.repeat.set(viewAspect / imgAspect, 1);
        tex.offset.set((1 - viewAspect / imgAspect) / 2, 0);
      }
      tex.needsUpdate = true;
    };

    const ro = new ResizeObserver(() => {
      if (!container || !threeRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      threeRef.current.camera.aspect = w / h;
      threeRef.current.camera.updateProjectionMatrix();
      threeRef.current.renderer.setSize(w, h);
      if (threeRef.current.bgImageTex) {
        applyCoverToBgTexture(threeRef.current.bgImageTex, w, h);
      }
    });
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const ctx = threeRef.current;
      if (!ctx) return;
      const st = latestStoreRef.current;
      const anim = st.animationConfig;

      // Smooth cubic ease-out camera glide when clicking Front/Back/Side/Neck presets
      if (ctx.animState.cameraTween) {
        const tw = ctx.animState.cameraTween;
        tw.progress = Math.min(1, tw.progress + dt * 3.2);
        const ease = 1 - Math.pow(1 - tw.progress, 3);
        ctx.camera.position.lerpVectors(tw.fromPos, tw.toPos, ease);
        ctx.controls.target.lerpVectors(tw.fromTarget, tw.toTarget, ease);
        if (tw.progress >= 1) {
          ctx.animState.cameraTween = null;
        }
      }

      if (st.isPlaying && anim.type !== "none") {
        ctx.animState.elapsed += dt * (anim.speed || 1);
        const dur = Math.max(1, anim.duration || 4);
        const progress = (ctx.animState.elapsed % dur) / dur;

        if (!ctx.animState.isRecording) {
          setAnimationProgress(progress);
        }

        if (anim.type === "turn") {
          ctx.garmentRoot.rotation.set(0, progress * Math.PI * 2, 0);
          ctx.garmentRoot.position.set(0, 0, 0);
          ctx.clipPlane.constant = 10;
        } else if (anim.type === "wind") {
          ctx.garmentRoot.rotation.set(0, Math.sin(ctx.animState.elapsed * 0.6) * 0.08, 0);
          ctx.garmentRoot.position.set(0, 0, 0);
          ctx.clipPlane.constant = 10;
          ctx.garmentMeshes.forEach((m) => applyClothWave(m, ctx.animState.elapsed, 1.0));
          ctx.decalMeshes.forEach((m) => applyClothWave(m, ctx.animState.elapsed, 1.0));
        } else if (anim.type === "walk") {
          const cycle = ctx.animState.elapsed * 3.8;
          ctx.garmentRoot.position.set(0, Math.abs(Math.sin(cycle)) * 0.045, 0);
          ctx.garmentRoot.rotation.set(
            Math.sin(cycle) * 0.035,
            Math.sin(cycle * 0.5) * 0.14,
            Math.cos(cycle * 0.5) * 0.03
          );
          ctx.clipPlane.constant = 10;
          ctx.garmentMeshes.forEach((m) => applyClothWave(m, ctx.animState.elapsed, 0.45));
          ctx.decalMeshes.forEach((m) => applyClothWave(m, ctx.animState.elapsed, 0.45));
        } else if (anim.type === "knit") {
          ctx.garmentRoot.rotation.set(0, progress * Math.PI * 0.5, 0);
          ctx.garmentRoot.position.set(0, 0, 0);
          const revealY = -1.2 + progress * 2.5;
          ctx.clipPlane.constant = revealY;
          ctx.knitGroup.visible = true;
          ctx.knitGroup.children.forEach((child) => {
            const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
            if (mat) {
              mat.opacity = progress < 0.92 ? 0.35 : (1 - progress) * 4;
            }
          });
        } else if (anim.type === "custom") {
          ctx.garmentRoot.rotation.set(0, progress * Math.PI * 2, 0);
          ctx.garmentRoot.position.set(0, Math.sin(progress * Math.PI * 2) * 0.03, 0);
          ctx.clipPlane.constant = 10;
          if (anim.cameraOrbit) {
            const r = 3.55;
            camera.position.x = Math.sin(progress * Math.PI * 2) * r;
            camera.position.z = Math.cos(progress * Math.PI * 2) * r;
            camera.lookAt(0, 0.02, 0);
          }
        }
      } else {
        ctx.clipPlane.constant = 10;
        ctx.knitGroup.visible = false;
      }

      ctx.controls.update();
      ctx.renderer.render(ctx.scene, ctx.camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      contactTex.dispose();
      cycGeo.dispose();
      cycMat.dispose();
      neckGeo.dispose();
      neckMat.map?.dispose();
      neckMat.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      if (threeRef.current?.bgImageTex) threeRef.current.bgImageTex.dispose();
      Object.values(goboCache).forEach((t) => t.dispose());
      renderer.dispose();
      threeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Load GLB Garment Model when activeGarment changes
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx || !activeGarment) return;

    let cancelled = false;
    setModelLoading(true);
    setModelError(null);

    ctx.garmentMeshes.forEach((m) => {
      ctx.garmentRoot.remove(m);
      m.geometry.dispose();
    });
    ctx.garmentMeshes = [];

    ctx.knitGroup.children.slice().forEach((c) => {
      ctx.knitGroup.remove(c);
      (c as THREE.Mesh).geometry?.dispose();
    });

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/draco/");
    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);
    const modelSrc = resolveAssetUrl(activeGarment.modelUrl);
    loader.load(
      modelSrc.includes("?") ? modelSrc : `${modelSrc}?v=draco2`,
      (gltf) => {
        if (cancelled || !threeRef.current) return;

        const root = gltf.scene;
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        const targetHeight = 2.15;
        const uniformScale = size.y > 0 ? targetHeight / size.y : 1;
        const mult = activeGarment.printZones?.scaleMultiplier || [1, 1, 1];

        const bakedMeshes: THREE.Mesh[] = [];
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const srcMesh = obj as THREE.Mesh;
            const srcMat = srcMesh.material as THREE.MeshStandardMaterial | undefined;
            const geo = srcMesh.geometry.clone();

            srcMesh.updateWorldMatrix(true, false);
            geo.applyMatrix4(srcMesh.matrixWorld);
            geo.translate(-center.x, -center.y, -center.z);
            geo.scale(
              uniformScale * mult[0],
              uniformScale * mult[1],
              uniformScale * mult[2]
            );

            // CRITICAL: Preserve smooth normals exported by Marvelous Designer / CLO3D in hoodie.glb!
            // Calling computeVertexNormals() on unwelded UV seams makes garments look polygonal/faceted.
            if (!geo.getAttribute("normal")) {
              geo.computeVertexNormals();
            }

            const isTrim = srcMesh.name.toLowerCase().includes("button");
            const hasBakedNormal = Boolean(srcMat?.normalMap) && !isTrim;
            const { flatNormal, whiteTex } = getFallbackStudioTextures();
            const fabricUniforms = {
              uDetailNormalMap: { value: flatNormal as THREE.Texture },
              uDetailRepeat: { value: 32.0 },
              uDetailNormalScale: { value: 1.0 },
              uUseWashMap: { value: 0.0 },
              uWashMap: { value: whiteTex as THREE.Texture },
              uWashUvScale: { value: 0.04 },
            };

            const mat = new THREE.MeshPhysicalMaterial({
              color: isTrim
                ? new THREE.Color("#E6DAC6")
                : new THREE.Color(useStudioStore.getState().garmentColor),
              roughness: isTrim ? 0.34 : useStudioStore.getState().materialConfig.roughness,
              metalness: 0.0,
              sheen: isTrim ? 0.05 : Math.max(0.2, useStudioStore.getState().materialConfig.sheen),
              sheenRoughness: 0.72,
              sheenColor: new THREE.Color("#ffffff"),
              envMapIntensity: isTrim ? 0.75 : 0.48,
              side: isTrim ? THREE.FrontSide : THREE.DoubleSide,
              clippingPlanes: [ctx.clipPlane],
              clipShadows: true,
              ...(hasBakedNormal ? { normalMap: srcMat!.normalMap } : {}),
            });

            if (!isTrim) {
              mat.userData.fabricUniforms = fabricUniforms;
              mat.customProgramCacheKey = () =>
                hasBakedNormal ? "garment-pbr-baked-v1" : "garment-pbr-v1";
              mat.onBeforeCompile = (shader) => {
                Object.assign(shader.uniforms, mat.userData.fabricUniforms);
                shader.fragmentShader = shader.fragmentShader
                  .replace(
                    "#include <common>",
                    `#include <common>
uniform sampler2D uDetailNormalMap;
uniform float uDetailRepeat;
uniform float uDetailNormalScale;
uniform float uUseWashMap;
uniform sampler2D uWashMap;
uniform float uWashUvScale;`
                  )
                  .replace(
                    "#include <map_fragment>",
                    `#include <map_fragment>
#ifdef USE_MAP
if (uUseWashMap > 0.5) {
  diffuseColor.rgb *= texture2D(uWashMap, vMapUv * uWashUvScale).rgb;
}
#endif`
                  );

                if (hasBakedNormal) {
                  shader.fragmentShader = shader.fragmentShader.replace(
                    "#include <normal_fragment_maps>",
                    `#ifdef USE_NORMALMAP_TANGENTSPACE
  vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
  #if defined( USE_PACKED_NORMALMAP )
    mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
  #endif
  mapN.xy *= normalScale;
  vec3 detailN = texture2D( uDetailNormalMap, vNormalMapUv * uDetailRepeat ).xyz * 2.0 - 1.0;
  detailN.xy *= uDetailNormalScale;
  mapN = normalize( vec3( mapN.xy + detailN.xy, mapN.z ) );
  normal = normalize( tbn * mapN );
#endif`
                  );
                }
              };
            }

            // Compute median UV-to-world density so weave scale stays physically uniform across all GLBs
            let meshUvDensity = 0.32;
            const posForUv = geo.getAttribute("position") as THREE.BufferAttribute | undefined;
            const uvForDensity = geo.getAttribute("uv") as THREE.BufferAttribute | undefined;
            const idxForUv = geo.getIndex();
            if (posForUv && uvForDensity && !isTrim) {
              const ratios: number[] = [];
              const triCount = idxForUv ? Math.floor(idxForUv.count / 3) : Math.floor(posForUv.count / 3);
              const step = Math.max(1, Math.floor(triCount / 180));
              for (let t = 0; t < triCount; t += step) {
                const i0 = idxForUv ? idxForUv.getX(t * 3) : t * 3;
                const i1 = idxForUv ? idxForUv.getX(t * 3 + 1) : t * 3 + 1;
                const dp = Math.hypot(
                  posForUv.getX(i1) - posForUv.getX(i0),
                  posForUv.getY(i1) - posForUv.getY(i0),
                  posForUv.getZ(i1) - posForUv.getZ(i0)
                );
                const duv = Math.hypot(
                  uvForDensity.getX(i1) - uvForDensity.getX(i0),
                  uvForDensity.getY(i1) - uvForDensity.getY(i0)
                );
                if (dp > 1e-5 && duv > 1e-5) ratios.push(duv / dp);
              }
              if (ratios.length > 0) {
                ratios.sort((a, b) => a - b);
                meshUvDensity = THREE.MathUtils.clamp(ratios[Math.floor(ratios.length / 2)], 0.12, 4.0);
              }
            }

            const cleanMesh = new THREE.Mesh(geo, mat);
            cleanMesh.userData.isTrim = isTrim;
            cleanMesh.userData.uvDensity = meshUvDensity;
            cleanMesh.castShadow = false;
            cleanMesh.receiveShadow = true;

            // Preserve any baked normal/AO maps shipped inside the GLB (e.g., tshirt.glb folds & weave)
            if (srcMat?.normalMap) {
              cleanMesh.userData.bakedNormalMap = srcMat.normalMap;
              cleanMesh.userData.bakedNormalScale = srcMat.normalScale?.clone() || new THREE.Vector2(1.4, 1.4);
            }
            if (srcMat?.aoMap) {
              cleanMesh.userData.bakedAoMap = srcMat.aoMap;
            }

            const posAttr = geo.getAttribute("position");
            if (posAttr) {
              cleanMesh.userData.restPositions = new Float32Array(posAttr.array as Float32Array);
            }
            const normAttr = geo.getAttribute("normal");
            if (normAttr) {
              cleanMesh.userData.restNormals = new Float32Array(normAttr.array as Float32Array);
            }

            ctx.garmentRoot.add(cleanMesh);
            bakedMeshes.push(cleanMesh);

            const knitMat = new THREE.MeshBasicMaterial({
              color: "#38bdf8",
              wireframe: true,
              transparent: true,
              opacity: 0.3,
            });
            const knitMesh = new THREE.Mesh(geo, knitMat);
            knitMesh.scale.setScalar(1.003);
            ctx.knitGroup.add(knitMesh);
          }
        });

        ctx.knitGroup.visible = false;
        ctx.garmentMeshes = bakedMeshes;
        const bodyDensities = bakedMeshes
          .filter((m) => !m.userData.isTrim && typeof m.userData.uvDensity === "number")
          .map((m) => m.userData.uvDensity as number)
          .sort((a, b) => a - b);
        ctx.garmentUvDensity =
          bodyDensities.length > 0 ? bodyDensities[Math.floor(bodyDensities.length / 2)] : 0.32;

        // Auto-detect inner back-neck collar position across ALL garment models (T-Shirt, Hoodie, Henley, custom GLBs)
        const isHoodie = activeGarment.modelUrl.toLowerCase().includes("hoodie");
        let neckY = isHoodie ? 0.63 : 0.85;
        let neckZ = isHoodie ? -0.17 : -0.2;

        if (!isHoodie) {
          let sumY = 0;
          let maxZ = -Infinity;
          let count = 0;
          for (const m of bakedMeshes) {
            if (m.userData.isTrim) continue;
            const posAttr = m.geometry.getAttribute("position") as THREE.BufferAttribute;
            for (let i = 0; i < posAttr.count; i++) {
              const vx = posAttr.getX(i);
              const vy = posAttr.getY(i);
              const vz = posAttr.getZ(i);
              if (Math.abs(vx) < 0.12 && vy > 0.72 && vy < 1.02 && vz < -0.05) {
                sumY += vy;
                if (vz > maxZ) maxZ = vz;
                count++;
              }
            }
          }
          if (count > 0) {
            neckY = Math.min(0.92, (sumY / count) - 0.06);
            neckZ = Math.min(-0.1, maxZ + 0.05);
          }
        }
        ctx.neckAnchorPos.set(0, neckY, neckZ);
        ctx.neckLabelMesh.position.set(0, neckY, neckZ);

        setModelLoading(false);
        syncMaterials();
        syncDecals();
      },
      undefined,
      (err) => {
        if (cancelled) return;
        console.error("GLB load error:", err);
        setModelError("Failed to load 3D garment model.");
        setModelLoading(false);
      }
    );

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGarment?.id, activeGarment?.modelUrl]);

  // 3. Sync Garment Color & Realistic Physical Textile Material
  const syncMaterials = () => {
    const ctx = threeRef.current;
    if (!ctx || ctx.garmentMeshes.length === 0) return;

    const maps = createFabricMaps(fabricType, materialConfig.washIntensity);
    const { flatNormal, whiteTex } = getFallbackStudioTextures();
    const uvDensity = ctx.garmentUvDensity || 0.32;
    const repeatVal = THREE.MathUtils.clamp(maps.tileUnitsPerWorld / uvDensity, 4, 85);

    maps.normalMap.repeat.set(repeatVal, repeatVal);
    maps.roughnessMap.repeat.set(repeatVal, repeatVal);
    maps.albedoMap.repeat.set(repeatVal, repeatVal);

    const isHoodie = activeGarment?.modelUrl?.includes("hoodie");
    const wrinkleMult =
      materialConfig.wrinkles === "strong"
        ? 1.5
        : materialConfig.wrinkles === "none"
          ? 0.38
          : 1.0;

    // Weave relief depth scales cleanly with both material preset bumpScale and user slider
    const weaveStrength = THREE.MathUtils.clamp((materialConfig.bumpScale || 0.025) * 44, 0.35, 3.2);
    const foldStrength = THREE.MathUtils.clamp(1.15 * wrinkleMult, 0.25, 2.2);

    ctx.garmentMeshes.forEach((mesh) => {
      if (mesh.userData.isTrim) return;
      const mat = mesh.material as THREE.MeshPhysicalMaterial;
      const baseCol = new THREE.Color(garmentColor);
      mat.color.copy(baseCol);
      mat.roughness = THREE.MathUtils.clamp(materialConfig.roughness, 0.45, 1.0);

      // Authentic textile sheen per fabric type (e.g. bright velvety halo on Fleece, directional sheen on Twill)
      const targetSheen = Math.max(
        maps.sheenAmount,
        materialConfig.sheen + (isHoodie ? 0.14 : 0.04)
      );
      mat.sheen = THREE.MathUtils.clamp(targetSheen, 0.1, 0.95);
      mat.sheenRoughness = maps.sheenRoughness;
      mat.sheenColor
        .copy(baseCol)
        .lerp(new THREE.Color("#ffffff"), fabricType === "fleece" ? 0.56 : 0.42);

      const bakedNormal = mesh.userData.bakedNormalMap as THREE.Texture | undefined;
      const bakedAo = mesh.userData.bakedAoMap as THREE.Texture | undefined;

      if (bakedNormal) {
        // Keep baked cloth folds in normalMap AND overlay high-res tiled weave via UDN shader hook
        mat.normalMap = bakedNormal;
        const bScale = (mesh.userData.bakedNormalScale as THREE.Vector2) || new THREE.Vector2(1.4, 1.4);
        mat.normalScale.set(bScale.x * foldStrength, bScale.y * foldStrength);
      } else {
        // Use high-res tiled physical weave normalMap directly
        mat.normalMap = maps.normalMap;
        const nonBakedScale = weaveStrength * (0.78 + wrinkleMult * 0.22);
        mat.normalScale.set(nonBakedScale, nonBakedScale);
      }

      if (bakedAo) {
        mat.aoMap = bakedAo;
        mat.aoMapIntensity = materialConfig.wrinkles === "strong" ? 1.0 : materialConfig.wrinkles === "none" ? 0.45 : 0.85;
      }

      mat.roughnessMap = maps.roughnessMap;
      mat.map = maps.albedoMap;

      if (mat.userData.fabricUniforms) {
        mat.userData.fabricUniforms.uDetailNormalMap.value = bakedNormal ? maps.normalMap : flatNormal;
        mat.userData.fabricUniforms.uDetailRepeat.value = repeatVal;
        mat.userData.fabricUniforms.uDetailNormalScale.value = weaveStrength * 0.92;
        mat.userData.fabricUniforms.uUseWashMap.value = maps.washMap ? 1.0 : 0.0;
        mat.userData.fabricUniforms.uWashMap.value = maps.washMap || whiteTex;
        mat.userData.fabricUniforms.uWashUvScale.value = 1.35 / repeatVal;
      }

      mat.needsUpdate = true;
    });
  };

  useEffect(() => {
    syncMaterials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [garmentColor, fabricType, materialConfig, activeGarment?.id]);

  // 4b. Sync 3D Woven Neck Tag / Label Texture & Visibility
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const cfg = materialConfig.neckLabel || DEFAULT_NECK_LABEL;
    ctx.neckLabelMesh.visible = cfg.enabled !== false;
    if (!ctx.neckLabelMesh.visible) return;

    let cancelled = false;
    buildNeckLabelTexture(cfg).then((tex) => {
      if (cancelled || !threeRef.current) {
        tex.dispose();
        return;
      }
      const mat = threeRef.current.neckLabelMesh.material as THREE.MeshStandardMaterial;
      if (mat.map) mat.map.dispose();
      mat.map = tex;
      mat.needsUpdate = true;
    });

    return () => {
      cancelled = true;
    };
  }, [materialConfig.neckLabel, activeGarment?.id]);

  // 4. Atomic, Queued 3D Decal Sync (zero flicker during fast drag/resize)
  const decalSyncRef = useRef<{ running: boolean; queued: boolean }>({
    running: false,
    queued: false,
  });

  const syncDecals = async () => {
    const ctx = threeRef.current;
    if (!ctx) return;

    if (decalSyncRef.current.running) {
      decalSyncRef.current.queued = true;
      return;
    }

    decalSyncRef.current.running = true;
    try {
      const printableMeshes = ctx.garmentMeshes.filter((m) => !m.userData.isTrim);
      if (printableMeshes.length === 0) {
        ctx.decalMeshes.forEach((d) => {
          ctx.decalGroup.remove(d);
          d.geometry.dispose();
          const mat = d.material as THREE.MeshStandardMaterial;
          mat.map?.dispose();
          mat.dispose();
        });
        ctx.decalMeshes = [];
        return;
      }

      const st = latestStoreRef.current;
      const zones: PrintZoneConfig[] = st.activeGarment?.printZones?.zones || [];
      const sorted = [...st.layers]
        .filter((l) => l.visible)
        .sort((a, b) => a.zIndex - b.zIndex);

      const raycaster = new THREE.Raycaster();
      const nextDecalMeshes: THREE.Mesh[] = [];

      for (const layer of sorted) {
        try {
          const { texture, aspect } = await buildLayerTexture(layer);
          const zoneCfg = zones.find((z) => z.id === layer.zone) || zones[0];
          if (!zoneCfg) {
            texture.dispose();
            continue;
          }

          const maxX = zoneCfg.maxOffsetX || 0.25;
          const maxY = zoneCfg.maxOffsetY || 0.28;
          const origin = new THREE.Vector3(...zoneCfg.rayOrigin);
          const dir = new THREE.Vector3(...zoneCfg.rayDir).normalize();
          const outwardDir = dir.clone().negate().normalize();

          // Compute exact local tangent rightAxis & upAxis perpendicular to outwardDir
          // so moving X/Y on angled sleeves slides accurately along the sleeve surface!
          const worldUp = new THREE.Vector3(0, 1, 0);
          const rightAxis = new THREE.Vector3().crossVectors(worldUp, outwardDir);
          if (rightAxis.lengthSq() < 0.001) {
            rightAxis.set(1, 0, 0);
          } else {
            rightAxis.normalize();
          }
          const upAxis = new THREE.Vector3().crossVectors(outwardDir, rightAxis).normalize();

          origin.addScaledVector(rightAxis, layer.x * maxX);
          origin.addScaledVector(upAxis, layer.y * maxY);

          ctx.garmentRoot.updateMatrixWorld(true);
          const worldOrigin = origin.clone().applyMatrix4(ctx.garmentRoot.matrixWorld);
          const worldDir = dir.clone().transformDirection(ctx.garmentRoot.matrixWorld).normalize();

          raycaster.set(worldOrigin, worldDir);
          let hits = raycaster.intersectObjects(printableMeshes, false);

          if (hits.length === 0) {
            const fallbackOrigin = new THREE.Vector3(...zoneCfg.rayOrigin).applyMatrix4(
              ctx.garmentRoot.matrixWorld
            );
            raycaster.set(fallbackOrigin, worldDir);
            hits = raycaster.intersectObjects(printableMeshes, false);
          }

          if (hits.length === 0) {
            texture.dispose();
            continue;
          }

          const hit = hits[0];
          const localPoint = ctx.garmentRoot.worldToLocal(hit.point.clone());

          const dummy = new THREE.Object3D();
          dummy.position.copy(localPoint);
          dummy.lookAt(localPoint.clone().add(outwardDir));
          dummy.rotateZ((-layer.rotation * Math.PI) / 180);

          const baseSize = Math.max(0.08, layer.scale) * 1.45;
          const sizeVec = new THREE.Vector3(
            baseSize * (aspect >= 1 ? 1 : aspect),
            baseSize * (aspect >= 1 ? 1 / aspect : 1),
            0.32
          );

          const finish = layer.finish || "none";
          const decalMat = new THREE.MeshStandardMaterial({
            map: texture,
            transparent: true,
            alphaTest: 0.02,
            depthTest: true,
            depthWrite: false,
            side: THREE.FrontSide,
            polygonOffset: true,
            polygonOffsetFactor: -12 - layer.zIndex * 2,
            polygonOffsetUnits: -12,
            roughness: finish === "embroidery" ? 0.42 : finish === "puff" ? 0.58 : 0.72,
            metalness: finish === "embroidery" ? 0.08 : 0.0,
            clippingPlanes: [ctx.clipPlane],
          });

          const lift = (finish === "puff" ? 0.0052 : 0.0032) + layer.zIndex * 0.0006;
          let attachedAny = false;

          for (const targetMesh of printableMeshes) {
            const decalGeo = new DecalGeometry(targetMesh, localPoint, dummy.rotation, sizeVec);
            const posAttr = decalGeo.getAttribute("position") as THREE.BufferAttribute | undefined;
            const normAttr = decalGeo.getAttribute("normal") as THREE.BufferAttribute | undefined;

            if (!posAttr || posAttr.count === 0) {
              decalGeo.dispose();
              continue;
            }

            if (normAttr) {
              const pArr = posAttr.array as Float32Array;
              const nArr = normAttr.array as Float32Array;
              const keptPositions: number[] = [];
              const keptNormals: number[] = [];
              const uvAttr = decalGeo.getAttribute("uv") as THREE.BufferAttribute | undefined;
              const uArr = uvAttr?.array as Float32Array | undefined;
              const keptUvs: number[] = [];

              for (let i = 0; i < posAttr.count; i += 3) {
                const i3 = i * 3;
                const nx = (nArr[i3] + nArr[i3 + 3] + nArr[i3 + 6]) / 3;
                const ny = (nArr[i3 + 1] + nArr[i3 + 4] + nArr[i3 + 7]) / 3;
                const nz = (nArr[i3 + 2] + nArr[i3 + 5] + nArr[i3 + 8]) / 3;
                const dot = nx * outwardDir.x + ny * outwardDir.y + nz * outwardDir.z;
                if (dot < 0.08) continue;

                for (let v = 0; v < 3; v++) {
                  const vi3 = (i + v) * 3;
                  const vx = nArr[vi3];
                  const vy = nArr[vi3 + 1];
                  const vz = nArr[vi3 + 2];
                  keptPositions.push(
                    pArr[vi3] + vx * lift,
                    pArr[vi3 + 1] + vy * lift,
                    pArr[vi3 + 2] + vz * lift
                  );
                  keptNormals.push(vx, vy, vz);
                  if (uArr) {
                    const vi2 = (i + v) * 2;
                    keptUvs.push(uArr[vi2], uArr[vi2 + 1]);
                  }
                }
              }

              if (keptPositions.length === 0) {
                decalGeo.dispose();
                continue;
              }

              decalGeo.setAttribute("position", new THREE.Float32BufferAttribute(keptPositions, 3));
              decalGeo.setAttribute("normal", new THREE.Float32BufferAttribute(keptNormals, 3));
              if (keptUvs.length > 0) {
                decalGeo.setAttribute("uv", new THREE.Float32BufferAttribute(keptUvs, 2));
              }
            }

            const finalPos = decalGeo.getAttribute("position") as THREE.BufferAttribute;
            const decalMesh = new THREE.Mesh(decalGeo, decalMat);
            decalMesh.userData.restPositions = new Float32Array(finalPos.array as Float32Array);
            decalMesh.renderOrder = 2 + layer.zIndex;

            nextDecalMeshes.push(decalMesh);
            attachedAny = true;
          }

          if (!attachedAny) {
            texture.dispose();
            decalMat.dispose();
          }
        } catch (err) {
          console.error("Failed to build decal for layer:", layer.name, err);
        }
      }

      // Atomic swap in a single tick so old decals never flicker out before new ones are ready
      ctx.decalMeshes.forEach((d) => {
        ctx.decalGroup.remove(d);
        d.geometry.dispose();
        const mat = d.material as THREE.MeshStandardMaterial;
        mat.map?.dispose();
        mat.dispose();
      });
      nextDecalMeshes.forEach((d) => ctx.decalGroup.add(d));
      ctx.decalMeshes = nextDecalMeshes;
    } finally {
      decalSyncRef.current.running = false;
      if (decalSyncRef.current.queued) {
        decalSyncRef.current.queued = false;
        requestAnimationFrame(() => syncDecals());
      }
    }
  };

  useEffect(() => {
    syncDecals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers, activeGarment?.id]);

  // 5. Sync Realistic Cyclorama Backdrop, Image Backdrops & Lighting Presets
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    let cancelled = false;

    if (backgroundConfig.preset === "image" && backgroundConfig.customImageUrl) {
      ctx.cycMesh.visible = false;
      ctx.shadowPlaneMesh.visible = false;
      ctx.scene.fog = null;
      ctx.contactShadowMesh.visible = false;

      const loader = new THREE.TextureLoader();
      loader.load(backgroundConfig.customImageUrl, (tex) => {
        if (cancelled || !threeRef.current) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        const container = containerRef.current;
        const vw = container?.clientWidth || 900;
        const vh = container?.clientHeight || 650;
        const img = tex.image as { width?: number; height?: number } | undefined;
        if (img?.width && img?.height) {
          const imgAspect = img.width / img.height;
          const viewAspect = vw / vh;
          if (viewAspect > imgAspect) {
            tex.repeat.set(1, imgAspect / viewAspect);
            tex.offset.set(0, (1 - imgAspect / viewAspect) / 2);
          } else {
            tex.repeat.set(viewAspect / imgAspect, 1);
            tex.offset.set((1 - viewAspect / imgAspect) / 2, 0);
          }
        }
        if (threeRef.current.bgImageTex) threeRef.current.bgImageTex.dispose();
        threeRef.current.bgImageTex = tex;
        threeRef.current.scene.background = tex;
      });
    } else {
      ctx.cycMesh.visible = true;
      ctx.shadowPlaneMesh.visible = false;
      if (ctx.bgImageTex) {
        ctx.bgImageTex.dispose();
        ctx.bgImageTex = null;
      }

      const { map, normalMap, roughness, skyColor } = createStudioBackdropMaps(
        backgroundConfig.preset,
        backgroundConfig.customColor
      );

      ctx.scene.background = new THREE.Color(skyColor);
      ctx.scene.fog = new THREE.FogExp2(skyColor, 0.04);

      const cycMat = ctx.cycMesh.material as THREE.MeshStandardMaterial;
      if (cycMat.map) cycMat.map.dispose();
      if (cycMat.normalMap) cycMat.normalMap.dispose();
      cycMat.map = map;
      cycMat.normalMap = normalMap;
      cycMat.normalScale.set(0.65, 0.65);
      cycMat.roughness = roughness;
      cycMat.needsUpdate = true;

      const isLightStage =
        backgroundConfig.preset === "studio-white" ||
        backgroundConfig.preset === "studio-beige" ||
        backgroundConfig.preset === "minimal";

      ctx.contactShadowMesh.visible = false;
      ctx.backdropLight.intensity = isLightStage ? 22 : 34;
    }

    const { preset, intensity, ambientIntensity, exposure, shadowSoftness } = lightingConfig;
    ctx.renderer.toneMappingExposure = exposure;
    ctx.ambientLight.intensity = ambientIntensity * 0.72;
    ctx.keyLight.penumbra = THREE.MathUtils.clamp(shadowSoftness, 0.15, 1);
    ctx.keyLight.map = null;

    if (preset === "softbox") {
      ctx.keyLight.color.set("#fffcf7");
      ctx.keyLight.intensity = 52 * intensity;
      ctx.keyLight.position.set(2.5, 3.4, 3.6);
      ctx.fillLight.intensity = 0.78 * intensity;
      ctx.rimLight.intensity = 1.25 * intensity;
    } else if (preset === "window") {
      ctx.keyLight.color.set("#fff3df");
      ctx.keyLight.intensity = 65 * intensity;
      ctx.keyLight.position.set(3.8, 2.5, 2.2);
      ctx.fillLight.intensity = 0.5 * intensity;
      ctx.rimLight.intensity = 1.0 * intensity;
    } else if (preset === "venetian") {
      ctx.keyLight.color.set("#ffecd2");
      ctx.keyLight.intensity = 96 * intensity;
      ctx.keyLight.position.set(2.8, 2.6, 3.3);
      ctx.keyLight.map = ctx.goboCache.venetian;
      ctx.fillLight.intensity = 0.32 * intensity;
      ctx.rimLight.intensity = 1.05 * intensity;
    } else if (preset === "palm") {
      ctx.keyLight.color.set("#fff4dc");
      ctx.keyLight.intensity = 98 * intensity;
      ctx.keyLight.position.set(2.5, 3.1, 3.3);
      ctx.keyLight.map = ctx.goboCache.palm;
      ctx.fillLight.intensity = 0.38 * intensity;
      ctx.rimLight.intensity = 1.0 * intensity;
    } else if (preset === "daylight") {
      ctx.keyLight.color.set("#f8fbff");
      ctx.keyLight.intensity = 58 * intensity;
      ctx.keyLight.position.set(1.5, 4.4, 2.8);
      ctx.fillLight.intensity = 1.05 * intensity;
      ctx.rimLight.intensity = 1.1 * intensity;
    } else if (preset === "dramatic") {
      ctx.keyLight.color.set("#ffffff");
      ctx.keyLight.intensity = 78 * intensity;
      ctx.keyLight.position.set(-2.6, 2.3, 2.5);
      ctx.fillLight.intensity = 0.18 * intensity;
      ctx.rimLight.intensity = 2.4 * intensity;
    }

    return () => {
      cancelled = true;
    };
  }, [lightingConfig, backgroundConfig]);

  // 6. Sync Camera Presets & AutoRotate
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    ctx.camera.fov = cameraConfig.fov;
    ctx.camera.updateProjectionMatrix();
    ctx.controls.autoRotate = cameraConfig.autoRotate;
    ctx.controls.autoRotateSpeed = 2.2;
  }, [cameraConfig.fov, cameraConfig.autoRotate]);

  useEffect(() => {
    applyCameraPreset(cameraConfig.view);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraConfig.view]);

  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    if (!isPlaying || animationConfig.type === "none") {
      ctx.garmentRoot.rotation.set(0, 0, 0);
      ctx.garmentRoot.position.set(0, 0, 0);
      ctx.clipPlane.constant = 10;
      ctx.knitGroup.visible = false;
      ctx.garmentMeshes.forEach(restoreRestGeometry);
      ctx.decalMeshes.forEach(restoreRestGeometry);
    }
  }, [isPlaying, animationConfig.type]);

  // 7. Imperative handle for Camera Reset, Photo Snapshot, Thumbnail, Video Recording
  useImperativeHandle(ref, () => ({
    resetCamera: () => applyCameraPreset("front"),
    setCameraView: (view) => applyCameraPreset(view),
    captureThumbnail: () => {
      const ctx = threeRef.current;
      if (!ctx) return null;
      ctx.renderer.render(ctx.scene, ctx.camera);
      return ctx.renderer.domElement.toDataURL("image/jpeg", 0.78);
    },
    captureSnapshot: async (format, resolution) => {
      const ctx = threeRef.current;
      if (!ctx) throw new Error("3D Viewport not ready");

      const container = containerRef.current;
      const origW = container?.clientWidth || 1200;
      const origH = container?.clientHeight || 800;

      let targetW = origW;
      let targetH = origH;
      if (resolution === "2x") {
        targetW = 2048;
        targetH = Math.round((2048 * origH) / origW);
      } else if (resolution === "4k") {
        targetW = 3840;
        targetH = Math.round((3840 * origH) / origW);
      }

      ctx.renderer.setSize(targetW, targetH, false);
      ctx.camera.aspect = targetW / targetH;
      ctx.camera.updateProjectionMatrix();
      ctx.renderer.render(ctx.scene, ctx.camera);

      const mime =
        format === "jpg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";

      const blob = await new Promise<Blob>((resolve, reject) => {
        ctx.renderer.domElement.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Failed to encode image"))),
          mime,
          0.95
        );
      });

      ctx.renderer.setSize(origW, origH, false);
      ctx.camera.aspect = origW / origH;
      ctx.camera.updateProjectionMatrix();
      ctx.renderer.render(ctx.scene, ctx.camera);

      return blob;
    },
    recordAnimationVideo: async (onProgress) => {
      const ctx = threeRef.current;
      if (!ctx) throw new Error("3D Viewport not ready");

      const anim = latestStoreRef.current.animationConfig;
      const activeType = anim.type === "none" ? "turn" : anim.type;
      if (anim.type === "none") {
        useStudioStore.getState().updateAnimationConfig({ type: "turn" });
      }
      useStudioStore.getState().setIsPlaying(true);

      const fps = anim.fps || 30;
      const durationMs = Math.max(1500, (anim.duration || 4) * 1000);
      const canvas = ctx.renderer.domElement;

      if (typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
        throw new Error("Video recording is not supported in this browser.");
      }

      const stream = canvas.captureStream(fps);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 6_000_000,
      });

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      ctx.animState.elapsed = 0;
      ctx.animState.isRecording = true;

      const recorded = await new Promise<Blob>((resolve, reject) => {
        recorder.onerror = (err) => reject(err);
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));

        recorder.start(100);
        const startTime = performance.now();
        const timer = window.setInterval(() => {
          const pct = Math.min(100, Math.round(((performance.now() - startTime) / durationMs) * 100));
          onProgress(pct);
          if (performance.now() - startTime >= durationMs) {
            window.clearInterval(timer);
            if (recorder.state !== "inactive") recorder.stop();
          }
        }, 80);
      });

      ctx.animState.isRecording = false;
      if (activeType !== anim.type) {
        useStudioStore.getState().updateAnimationConfig({ type: anim.type });
      }

      return { blob: recorded, ext: "webm" };
    },
  }));

  return (
    <div className="relative w-full h-full min-h-[520px] select-none overflow-hidden rounded-2xl border border-border bg-[#0C0D12]">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {modelLoading && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center gap-3 z-20 text-white">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="text-xs font-bold uppercase tracking-widest">
            Loading 3D Garment Mesh...
          </span>
        </div>
      )}

      {modelError && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-6 z-20 text-red-400 text-sm font-bold">
          {modelError}
        </div>
      )}

      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1.5 text-[11px] text-white/75">
        <MousePointerClick className="w-3.5 h-3.5 text-primary" />
        <span>
          Drag to orbit • Scroll to zoom •{" "}
          {clickToPlace ? (
            <strong className="text-primary">Click garment to place selected artwork</strong>
          ) : (
            <span>Hold Shift + Click garment to reposition artwork</span>
          )}
        </span>
      </div>
    </div>
  );
});
