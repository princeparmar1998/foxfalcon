"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { resolveAssetUrl } from "@/lib/assets";
import { Loader2 } from "lucide-react";

function createKnightosCrestMesh(): THREE.Group {
  const group = new THREE.Group();

  // Geometric brushed-steel Knightos shield outline (lightweight, high-luxury depth)
  const outer = new THREE.Shape();
  outer.moveTo(0, 1.38);
  outer.lineTo(1.02, 0.96);
  outer.quadraticCurveTo(1.06, -0.25, 0, -1.32);
  outer.quadraticCurveTo(-1.06, -0.25, -1.02, 0.96);
  outer.closePath();

  const innerHole = new THREE.Path();
  innerHole.moveTo(0, 1.24);
  innerHole.lineTo(0.89, 0.86);
  innerHole.quadraticCurveTo(0.92, -0.2, 0, -1.17);
  innerHole.quadraticCurveTo(-0.92, -0.2, -0.89, 0.86);
  innerHole.closePath();
  outer.holes.push(innerHole);

  const shieldGeo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  shieldGeo.center();

  const steelMat = new THREE.MeshStandardMaterial({
    color: "#c8ccd4",
    metalness: 0.92,
    roughness: 0.24,
    transparent: true,
    opacity: 0.42,
  });

  const shieldMesh = new THREE.Mesh(shieldGeo, steelMat);
  group.add(shieldMesh);

  // Thin glowing copper halo ring behind the crest
  const ringGeo = new THREE.TorusGeometry(1.52, 0.012, 12, 96);
  const ringMat = new THREE.MeshStandardMaterial({
    color: "#d97736",
    emissive: "#b45309",
    emissiveIntensity: 0.35,
    metalness: 0.85,
    roughness: 0.25,
    transparent: true,
    opacity: 0.5,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.z = -0.1;
  group.add(ringMesh);

  group.position.set(0, 0.05, -0.78);
  return group;
}

export function KnightosHero3D({
  modelUrl,
  garmentColor,
}: {
  modelUrl: string;
  garmentColor: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const targetColorRef = useRef(new THREE.Color(garmentColor));
  const currentColorRef = useRef(new THREE.Color(garmentColor));
  const garmentMatsRef = useRef<THREE.MeshPhysicalMaterial[]>([]);

  useEffect(() => {
    targetColorRef.current.set(garmentColor);
  }, [garmentColor]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    setLoading(true);
    garmentMatsRef.current = [];

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.12, 3.65);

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
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // Dramatic luxury streetwear studio lighting
    const ambient = new THREE.AmbientLight("#ffffff", 0.55);
    scene.add(ambient);

    const key = new THREE.DirectionalLight("#fffaf0", 2.1);
    key.position.set(3.0, 3.5, 4.0);
    scene.add(key);

    const fill = new THREE.DirectionalLight("#c7d2fe", 0.9);
    fill.position.set(-3.5, 1.2, 2.5);
    scene.add(fill);

    const rim = new THREE.DirectionalLight("#f59e0b", 1.5);
    rim.position.set(1.2, 2.2, -3.5);
    scene.add(rim);

    const crestGroup = createKnightosCrestMesh();
    scene.add(crestGroup);

    const garmentRoot = new THREE.Group();
    scene.add(garmentRoot);

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/draco/");
    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);
    const modelSrc = resolveAssetUrl(modelUrl);
    loader.load(
      modelSrc.includes("?") ? modelSrc : `${modelSrc}?v=draco2`,
      (gltf) => {
        if (cancelled) return;
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const targetHeight = 2.08;
        const scale = size.y > 0 ? targetHeight / size.y : 1;

        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const src = obj as THREE.Mesh;
            const srcMat = src.material as THREE.MeshStandardMaterial | undefined;
            const geo = src.geometry.clone();
            src.updateWorldMatrix(true, false);
            geo.applyMatrix4(src.matrixWorld);
            geo.translate(-center.x, -center.y, -center.z);
            geo.scale(scale, scale, scale);
            if (!geo.getAttribute("normal")) geo.computeVertexNormals();

            const mat = new THREE.MeshPhysicalMaterial({
              color: currentColorRef.current.clone(),
              roughness: modelUrl.includes("hoodie") ? 0.9 : 0.84,
              metalness: 0.0,
              sheen: modelUrl.includes("hoodie") ? 0.55 : 0.3,
              sheenRoughness: 0.78,
              sheenColor: new THREE.Color("#e5e7eb"),
              envMapIntensity: 0.55,
              side: THREE.DoubleSide,
              ...(srcMat?.normalMap ? { normalMap: srcMat.normalMap, normalScale: new THREE.Vector2(1.1, 1.1) } : {}),
              ...(srcMat?.aoMap ? { aoMap: srcMat.aoMap, aoMapIntensity: 0.7 } : {}),
            });

            garmentMatsRef.current.push(mat);
            const mesh = new THREE.Mesh(geo, mat);
            garmentRoot.add(mesh);
          }
        });

        setLoading(false);
      },
      undefined,
      () => {
        if (!cancelled) setLoading(false);
      }
    );

    // Interactive pointer drag & gentle mouse tilt
    let dragging = false;
    let lastX = 0;
    let dragVelocity = 0;
    let pointerX = 0;
    let pointerY = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      dragVelocity = 0;
    };
    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      if (dragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        garmentRoot.rotation.y += dx * 0.011;
        dragVelocity = dx * 0.008;
      }
    };
    const onUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 520;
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

      if (!dragging) {
        garmentRoot.rotation.y += dt * 0.42 + dragVelocity;
        dragVelocity *= 0.92;
      }
      garmentRoot.position.y = Math.sin(elapsed * 1.4) * 0.045;
      garmentRoot.rotation.x += (pointerY * 0.08 - garmentRoot.rotation.x) * 0.06;

      // Subtle counter-rotation for metallic Knightos crest behind garment
      crestGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.25 + pointerX * 0.14;
      crestGroup.rotation.z = elapsed * 0.04;

      // Smooth garment color transition
      currentColorRef.current.lerp(targetColorRef.current, 0.1);
      for (const m of garmentMatsRef.current) {
        m.color.copy(currentColorRef.current);
        m.sheenColor.copy(currentColorRef.current).lerp(new THREE.Color("#ffffff"), 0.45);
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      garmentRoot.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      crestGroup.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelUrl]);

  return (
    <div className="relative w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing select-none">
      <div ref={containerRef} className="w-full h-full" aria-label="Interactive 3D Knightos garment" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/80 text-xs font-bold">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
            <span>Loading 3D Drop...</span>
          </div>
        </div>
      )}
    </div>
  );
}
