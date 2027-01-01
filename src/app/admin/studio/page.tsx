"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  ChevronDown,
  Copy,
  Crosshair,
  Download,
  Film,
  FolderOpen,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Shirt,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StudioViewport, type StudioViewportHandle } from "@/components/admin/studio/StudioViewport";
import { PatternEditorWidget } from "@/components/admin/studio/PatternEditorWidget";
import { GarmentThumb } from "@/components/admin/studio/GarmentThumb";
import { useStudioStore } from "@/store/use-studio-store";
import { studioApi } from "@/lib/api";
import { showToast } from "@/lib/toast";
import {
  AnimationTypeId,
  BackgroundPresetId,
  CameraViewPreset,
  DEMO_BACKGROUNDS,
  GARMENT_COLOR_PRESETS,
  LightingPresetId,
  PrintZoneId,
  StudioGarmentDTO,
  StudioProjectDTO,
} from "@/lib/studio/types";
import { cn } from "@/lib/utils";

type DockTool = "design" | "look" | "motion" | "camera" | "fabric" | "export";
type TopPopover = "projects" | "garments" | null;

const LIGHTING_OPTIONS: { id: LightingPresetId; label: string; desc: string }[] = [
  { id: "window", label: "Window Light", desc: "Soft editorial directional light" },
  { id: "softbox", label: "Softbox Studio", desc: "Balanced commercial studio" },
  { id: "venetian", label: "Venetian Blinds", desc: "Striped shadow gobo" },
  { id: "palm", label: "Palm Leaves", desc: "Organic botanical shadow" },
  { id: "daylight", label: "Natural Daylight", desc: "Crisp neutral daylight" },
  { id: "dramatic", label: "Dramatic Rim", desc: "High-contrast edge light" },
];

const BACKGROUND_OPTIONS: { id: BackgroundPresetId; label: string; swatch: string }[] = [
  { id: "studio-grey", label: "Soft Grey", swatch: "#5C616B" },
  { id: "studio-white", label: "White", swatch: "#F4F4F6" },
  { id: "studio-beige", label: "Beige", swatch: "#E4DCCF" },
  { id: "concrete", label: "Concrete", swatch: "#6E7075" },
  { id: "studio-dark", label: "Dark", swatch: "#14161D" },
  { id: "minimal", label: "Minimal", swatch: "#FAFAFA" },
  { id: "custom", label: "Color", swatch: "#FF8000" },
];

const ANIMATION_OPTIONS: { id: AnimationTypeId; label: string; desc: string }[] = [
  { id: "none", label: "Static", desc: "Still pose for crisp photos" },
  { id: "turn", label: "360° Turn", desc: "Smooth turntable spin" },
  { id: "wind", label: "Wind", desc: "Natural fabric breeze wave" },
  { id: "walk", label: "Walk", desc: "Stride & garment sway" },
  { id: "knit", label: "Knit Reveal", desc: "Thread construction reveal" },
  { id: "custom", label: "Custom", desc: "Garment spin + camera orbit" },
];

export default function AdminStudioPage() {
  const viewportRef = useRef<StudioViewportHandle>(null);
  const artworkInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const [activeDock, setActiveDock] = useState<DockTool | null>("design");
  const [showPatternWidget, setShowPatternWidget] = useState(true);
  const [topPopover, setTopPopover] = useState<TopPopover>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clickToPlace, setClickToPlace] = useState(false);

  // Catalog & server lists
  const [garmentSearch, setGarmentSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [artworks, setArtworks] = useState<any[]>([]);
  const [uploadedBgs, setUploadedBgs] = useState<{ name: string; url: string }[]>([]);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [projects, setProjects] = useState<StudioProjectDTO[]>([]);
  const [exportsList, setExportsList] = useState<any[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  // Action states
  const [uploadingArtwork, setUploadingArtwork] = useState(false);
  const [showMoreFabricOpts, setShowMoreFabricOpts] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [exportingImage, setExportingImage] = useState(false);
  const [exportingVideo, setExportingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [photoFormat, setPhotoFormat] = useState<"png" | "jpg" | "webp">("png");
  const [photoResolution, setPhotoResolution] = useState<"1x" | "2x" | "4k">("2x");

  // Upload custom GLB modal
  const [showGlbModal, setShowGlbModal] = useState(false);
  const [glbName, setGlbName] = useState("");
  const [glbCategory, setGlbCategory] = useState("T-Shirts");
  const [glbGender, setGlbGender] = useState("UNISEX");
  const [glbFile, setGlbFile] = useState<File | null>(null);
  const [uploadingGlb, setUploadingGlb] = useState(false);

  const {
    projectId,
    projectName,
    garments,
    activeGarment,
    garmentColor,
    fabricType,
    materialConfig,
    lightingConfig,
    backgroundConfig,
    cameraConfig,
    animationConfig,
    layers,
    isPlaying,
    animationProgress,
    isDirty,
    setGarments,
    selectGarment,
    setProjectMeta,
    setGarmentColor,
    setFabricType,
    updateMaterialConfig,
    updateLightingConfig,
    updateBackgroundConfig,
    updateCameraConfig,
    updateAnimationConfig,
    setIsPlaying,
    addLayer,
    undo,
    redo,
    loadProject,
    markSaved,
  } = useStudioStore();

  const availableZones = activeGarment?.printZones?.zones || [];

  useEffect(() => {
    async function init() {
      try {
        setLoadingInit(true);
        const [gList, aList, bgList, pList, eList] = await Promise.all([
          studioApi.getGarments(),
          studioApi.getArtworks(),
          studioApi.getBackgrounds(),
          studioApi.getProjects(),
          studioApi.getExports(),
        ]);
        const garmentsArr = Array.isArray(gList) ? gList : [];
        setGarments(garmentsArr);
        setArtworks(Array.isArray(aList) ? aList : []);
        setUploadedBgs(Array.isArray(bgList) ? bgList : []);
        setProjects(Array.isArray(pList) ? pList : []);
        setExportsList(Array.isArray(eList) ? eList : []);

        // If opened from /admin/stock?stockGroupId=..., auto-select its first linked 3D model
        if (typeof window !== "undefined") {
          const sgId = new URLSearchParams(window.location.search).get("stockGroupId");
          if (sgId) {
            fetch("/api/admin/stock-groups", { cache: "no-store" })
              .then((r) => (r.ok ? r.json() : null))
              .then((data) => {
                const grp = data?.groups?.find((g: any) => g.id === sgId);
                if (grp && Array.isArray(grp.studioGarmentIds) && grp.studioGarmentIds.length > 0) {
                  const matched = garmentsArr.find((g: StudioGarmentDTO) =>
                    grp.studioGarmentIds.includes(g.id)
                  );
                  if (matched) {
                    useStudioStore.getState().selectGarment(matched);
                    showToast.success(`Loaded "${matched.name}" for stock batch "${grp.name}"`);
                  }
                }
              })
              .catch(() => {});
          }
        }
      } catch (err) {
        showToast.error("Failed to initialize 3D Studio", err);
      } finally {
        setLoadingInit(false);
      }
    }
    init();
  }, [setGarments]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  const handleUploadArtworks = async (files: File[], explicitZone?: PrintZoneId) => {
    if (!files || files.length === 0) return;
    const autoSequence: PrintZoneId[] = ["full_front", "back", "left_sleeve", "right_sleeve"];
    try {
      setUploadingArtwork(true);
      let placedCount = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const res = await studioApi.uploadFile(file, "artwork");
        if (res?.asset) {
          setArtworks((prev) => [res.asset, ...prev]);
          const zone: PrintZoneId = explicitZone || autoSequence[i % autoSequence.length];
          const matchedZone = availableZones.find((z) => z.id === zone);
          const defaultScale = matchedZone?.defaultScale || (zone === "back" || zone === "full_front" ? 0.36 : 0.22);

          addLayer({
            id: `layer-${Date.now()}-${i}`,
            assetId: res.asset.id,
            name: res.asset.name.replace(/\.[^/.]+$/, ""),
            fileUrl: res.asset.fileUrl,
            mimeType: res.asset.mimeType,
            zone,
            x: 0,
            y: 0,
            scale: defaultScale,
            rotation: 0,
            opacity: 1,
            flipX: false,
            flipY: false,
            visible: true,
            finish: "none",
          });
          placedCount++;
        }
      }

      if (placedCount > 0) {
        setShowPatternWidget(true);
        showToast.success(
          placedCount > 1
            ? `${placedCount} designs uploaded & placed on Front / Back!`
            : "Design uploaded & mapped to 3D garment!"
        );
      }
    } catch (err: any) {
      showToast.error(err?.response?.data?.error || "Artwork upload failed", err);
    } finally {
      setUploadingArtwork(false);
    }
  };

  const handleAddExistingArtwork = (asset: any, explicitZone?: PrintZoneId) => {
    const defaultZone = explicitZone || ((availableZones[0]?.id || "full_front") as PrintZoneId);
    const matchedZone = availableZones.find((z) => z.id === defaultZone);
    const defaultScale = matchedZone?.defaultScale || 0.32;
    addLayer({
      id: `layer-${Date.now()}`,
      assetId: asset.id,
      name: asset.name.replace(/\.[^/.]+$/, ""),
      fileUrl: asset.fileUrl,
      mimeType: asset.mimeType,
      zone: defaultZone,
      x: 0,
      y: 0,
      scale: defaultScale,
      rotation: 0,
      opacity: 1,
      flipX: false,
      flipY: false,
      visible: true,
      finish: "none",
    });
    showToast.success(`Added "${asset.name}"`);
  };

  const handleUploadBackground = async (file: File) => {
    try {
      setUploadingBg(true);
      const res = await studioApi.uploadFile(file, "background");
      if (res?.url) {
        const entry = { name: file.name, url: res.url };
        setUploadedBgs((prev) => [entry, ...prev]);
        updateBackgroundConfig({ preset: "image", customImageUrl: res.url });
        showToast.success("Background applied!");
      }
    } catch (err: any) {
      showToast.error(err?.response?.data?.error || "Background upload failed", err);
    } finally {
      setUploadingBg(false);
    }
  };

  const ensureProjectSaved = async (): Promise<string> => {
    if (!activeGarment) throw new Error("No garment selected");
    const thumb = viewportRef.current?.captureThumbnail() || undefined;
    const payload = {
      name: projectName.trim() || "Untitled",
      garmentId: activeGarment.id,
      garmentColor,
      fabricType,
      materialConfig,
      lightingConfig,
      backgroundConfig,
      cameraConfig,
      animationConfig,
      thumbnailUrl: thumb,
      layers: layers.map((l, idx) => ({
        assetId: l.assetId,
        name: l.name,
        zone: l.zone,
        x: l.x,
        y: l.y,
        scale: l.scale,
        rotation: l.rotation,
        opacity: l.opacity,
        flipX: l.flipX,
        flipY: l.flipY,
        zIndex: idx,
        visible: l.visible,
      })),
    };

    if (projectId) {
      const updated = await studioApi.updateProject(projectId, payload);
      markSaved(updated.id, updated.name);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      return updated.id;
    } else {
      const created = await studioApi.createProject(payload);
      markSaved(created.id, created.name);
      setProjects((prev) => [created, ...prev]);
      return created.id;
    }
  };

  const handleSaveProject = async () => {
    try {
      setSavingProject(true);
      await ensureProjectSaved();
      showToast.success("Project saved!");
    } catch (err) {
      showToast.error("Failed to save project", err);
    } finally {
      setSavingProject(false);
    }
  };

  const handleNewProject = () => {
    if (!activeGarment) return;
    setProjectMeta(null, "Untitled");
    selectGarment(activeGarment, false);
    setTopPopover(null);
    showToast.success("Started new design");
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportPhoto = async () => {
    if (!viewportRef.current) return;
    try {
      setExportingImage(true);
      const blob = await viewportRef.current.captureSnapshot(photoFormat, photoResolution);
      const safeName = (projectName || "garment").replace(/[^a-z0-9_-]/gi, "_").toLowerCase();
      const filename = `${safeName}-${cameraConfig.view}-${photoResolution}.${photoFormat}`;

      triggerDownload(blob, filename);

      const savedId = await ensureProjectSaved();
      const uploaded = await studioApi.uploadFile(blob, "export", filename);
      const record = await studioApi.recordExport({
        projectId: savedId,
        type: "IMAGE",
        format: photoFormat,
        resolution: photoResolution,
        fileUrl: uploaded.url,
      });
      setExportsList((prev) => [{ ...record, project: { name: projectName } }, ...prev]);
      showToast.success(`Downloaded ${photoFormat.toUpperCase()} (${photoResolution})!`);
    } catch (err) {
      showToast.error("Photo export failed", err);
    } finally {
      setExportingImage(false);
    }
  };

  const handleExportVideo = async () => {
    if (!viewportRef.current) return;
    try {
      setExportingVideo(true);
      setVideoProgress(0);
      const { blob, ext } = await viewportRef.current.recordAnimationVideo((pct) =>
        setVideoProgress(pct)
      );
      const safeName = (projectName || "garment").replace(/[^a-z0-9_-]/gi, "_").toLowerCase();
      const filename = `${safeName}-${animationConfig.type || "turn"}.${ext}`;

      triggerDownload(blob, filename);

      const savedId = await ensureProjectSaved();
      const uploaded = await studioApi.uploadFile(blob, "export", filename);
      const record = await studioApi.recordExport({
        projectId: savedId,
        type: "VIDEO",
        format: ext,
        resolution: `${animationConfig.fps}fps`,
        fileUrl: uploaded.url,
      });
      setExportsList((prev) => [{ ...record, project: { name: projectName } }, ...prev]);
      showToast.success("Animated WebM video downloaded!");
    } catch (err: any) {
      showToast.error(err?.message || "Video export failed", err);
    } finally {
      setExportingVideo(false);
      setVideoProgress(0);
    }
  };

  const handleUploadCustomGlb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!glbName.trim() || !glbFile) {
      showToast.error("Please provide a garment name and .GLB file");
      return;
    }
    try {
      setUploadingGlb(true);
      const up = await studioApi.uploadFile(glbFile, "model");
      const created: StudioGarmentDTO = await studioApi.createGarment({
        name: glbName.trim(),
        category: glbCategory,
        gender: glbGender,
        modelUrl: up.url,
      });
      setGarments([...garments, created]);
      selectGarment(created, true);
      setShowGlbModal(false);
      setGlbName("");
      setGlbFile(null);
      showToast.success(`3D Model "${created.name}" added!`);
    } catch (err: any) {
      showToast.error(err?.response?.data?.error || "Failed to add 3D model", err);
    } finally {
      setUploadingGlb(false);
    }
  };

  const filteredGarments = garments.filter((g) => {
    const matchSearch =
      g.name.toLowerCase().includes(garmentSearch.toLowerCase()) ||
      g.category.toLowerCase().includes(garmentSearch.toLowerCase());
    const matchGender = genderFilter === "ALL" || g.gender === genderFilter;
    return matchSearch && matchGender;
  });

  const handleDockClick = (tool: DockTool) => {
    if (tool === "design") {
      setShowPatternWidget((v) => !v);
      setActiveDock((prev) => (prev === "design" && showPatternWidget ? null : "design"));
    } else {
      setActiveDock((prev) => (prev === tool ? null : tool));
    }
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[#0E0E12]",
        isFullscreen
          ? "fixed inset-0 z-[100] h-screen w-screen"
          : "h-[calc(100vh-6.2rem)] min-h-[640px] rounded-2xl border border-border shadow-xl"
      )}
    >
      {/* Hidden artwork & background inputs */}
      <input
        ref={artworkInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length > 0) handleUploadArtworks(files);
          e.target.value = "";
        }}
      />
      <input
        ref={bgInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadBackground(f);
          e.target.value = "";
        }}
      />

      {/* FULL-BLEED 3D STAGE */}
      <div className="absolute inset-0">
        <StudioViewport ref={viewportRef} clickToPlace={clickToPlace} />
      </div>

      {/* FLOATING LEFT VERTICAL DOCK */}
      <div className="absolute left-4 top-4 z-30 flex items-start gap-3">
        <div className="w-[74px] rounded-2xl border border-border/80 bg-card/95 backdrop-blur-xl shadow-2xl p-1.5 flex flex-col gap-1">
          {(
            [
              { id: "design", label: "Design", icon: Sparkles },
              { id: "look", label: "Look", icon: Palette },
              { id: "motion", label: "Motion", icon: Video },
              { id: "camera", label: "Camera", icon: Camera },
              { id: "fabric", label: "Fabric", icon: Layers },
              { id: "export", label: "Export", icon: Download },
            ] as const
          ).map((item) => {
            const isSelected =
              item.id === "design" ? showPatternWidget : activeDock === item.id;
            const isExportBtn = item.id === "export";

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleDockClick(item.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-xl text-[11px] font-bold transition-all",
                  isExportBtn
                    ? isSelected
                      ? "bg-indigo-600 text-white shadow-md"
                      : "bg-indigo-600/90 hover:bg-indigo-600 text-white mt-1"
                    : isSelected
                      ? "bg-foreground text-background shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                )}
              >
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* FLOATING CONTEXT DRAWER (for Look / Motion / Camera / Fabric / Export) */}
        <AnimatePresence mode="wait">
          {activeDock && activeDock !== "design" && (
            <motion.div
              key={activeDock}
              initial={{ opacity: 0, x: -12, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -12, scale: 0.98 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="w-[290px] max-h-[calc(100vh-9rem)] overflow-y-auto rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 text-zinc-900 dark:text-zinc-100 backdrop-blur-xl shadow-2xl p-4 space-y-4"
            >
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="text-xs font-black uppercase tracking-widest">
                {activeDock === "look" && "Color & Backdrop"}
                {activeDock === "motion" && "3D Motion"}
                {activeDock === "camera" && "Camera & Lighting"}
                {activeDock === "fabric" && "Fabric & Texture"}
                {activeDock === "export" && "Export Studio"}
              </span>
              <button
                type="button"
                onClick={() => setActiveDock(null)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* LOOK: COLOR + BACKGROUNDS (PRESETS + DEMO + UPLOAD) */}
            {activeDock === "look" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Garment Color
                  </Label>
                  <div className="grid grid-cols-4 gap-2">
                    {GARMENT_COLOR_PRESETS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setGarmentColor(c.hex)}
                        title={c.name}
                        className={cn(
                          "h-8 rounded-lg border-2 transition-transform",
                          garmentColor.toLowerCase() === c.hex.toLowerCase()
                            ? "border-primary scale-105 shadow"
                            : "border-border hover:scale-105"
                        )}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={/^#[0-9A-Fa-f]{6}$/.test(garmentColor) ? garmentColor : "#111114"}
                      onChange={(e) => setGarmentColor(e.target.value, false)}
                      className="w-9 h-8 rounded border border-border bg-transparent cursor-pointer shrink-0"
                    />
                    <Input
                      value={garmentColor}
                      onChange={(e) => setGarmentColor(e.target.value, false)}
                      className="h-8 font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-border">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Studio Backdrop
                  </Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BACKGROUND_OPTIONS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => updateBackgroundConfig({ preset: bg.id })}
                        className={cn(
                          "flex items-center gap-2 p-1.5 rounded-lg border text-[11px] font-bold transition-all",
                          backgroundConfig.preset === bg.id
                            ? "border-primary bg-primary/10"
                            : "border-border bg-muted/20 hover:border-primary/40"
                        )}
                      >
                        <span
                          className="w-4 h-4 rounded border border-border shrink-0"
                          style={{ backgroundColor: bg.swatch }}
                        />
                        <span className="truncate">{bg.label}</span>
                      </button>
                    ))}
                  </div>
                  {backgroundConfig.preset === "custom" && (
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={backgroundConfig.customColor}
                        onChange={(e) => updateBackgroundConfig({ customColor: e.target.value })}
                        className="w-9 h-8 rounded border border-border bg-transparent cursor-pointer"
                      />
                      <Input
                        value={backgroundConfig.customColor}
                        onChange={(e) => updateBackgroundConfig({ customColor: e.target.value })}
                        className="h-8 font-mono text-xs"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-border">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Demo Scenes
                  </Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DEMO_BACKGROUNDS.map((demo) => {
                      const active =
                        backgroundConfig.preset === "image" &&
                        backgroundConfig.customImageUrl === demo.url;
                      return (
                        <button
                          key={demo.id}
                          type="button"
                          onClick={() =>
                            updateBackgroundConfig({ preset: "image", customImageUrl: demo.url })
                          }
                          className={cn(
                            "rounded-lg border overflow-hidden text-left transition-all",
                            active ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/40"
                          )}
                        >
                          <img src={demo.url} alt={demo.label} className="w-full h-11 object-cover" />
                          <div className="px-2 py-1 text-[10px] font-bold truncate">{demo.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-border">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full h-8 text-xs font-bold"
                    disabled={uploadingBg}
                    onClick={() => bgInputRef.current?.click()}
                  >
                    {uploadingBg ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    {uploadingBg ? "Uploading..." : "Upload Background"}
                  </Button>
                  {uploadedBgs.length > 0 && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {uploadedBgs.map((bg) => (
                        <button
                          key={bg.url}
                          type="button"
                          onClick={() =>
                            updateBackgroundConfig({ preset: "image", customImageUrl: bg.url })
                          }
                          className={cn(
                            "aspect-video rounded-lg border overflow-hidden",
                            backgroundConfig.preset === "image" &&
                              backgroundConfig.customImageUrl === bg.url
                              ? "border-primary ring-1 ring-primary"
                              : "border-border"
                          )}
                        >
                          <img src={bg.url} alt={bg.name} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MOTION */}
            {activeDock === "motion" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-1.5">
                  {ANIMATION_OPTIONS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => updateAnimationConfig({ type: a.id })}
                      className={cn(
                        "p-2 rounded-lg border text-left transition-all",
                        animationConfig.type === a.id
                          ? "border-primary bg-primary/10"
                          : "border-border bg-muted/20 hover:border-primary/40"
                      )}
                    >
                      <div className="text-xs font-bold">{a.label}</div>
                      <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">
                        {a.desc}
                      </div>
                    </button>
                  ))}
                </div>
                <SliderControl
                  label="Duration (s)"
                  value={animationConfig.duration}
                  min={2}
                  max={10}
                  step={0.5}
                  onChange={(v) => updateAnimationConfig({ duration: v })}
                />
                <SliderControl
                  label="Speed"
                  value={animationConfig.speed}
                  min={0.4}
                  max={2.5}
                  step={0.1}
                  onChange={(v) => updateAnimationConfig({ speed: v })}
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {[24, 30, 60].map((fps) => (
                    <button
                      key={fps}
                      type="button"
                      onClick={() => updateAnimationConfig({ fps })}
                      className={cn(
                        "py-1.5 rounded border text-xs font-bold",
                        animationConfig.fps === fps
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted/20 border-border text-muted-foreground"
                      )}
                    >
                      {fps} FPS
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* CAMERA & LIGHTING */}
            {activeDock === "camera" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Angle Presets
                  </Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["front", "back", "left", "right", "neck", "iso"] as CameraViewPreset[]).map((view) => (
                      <button
                        key={view}
                        type="button"
                        onClick={() => {
                          updateCameraConfig({ view });
                          viewportRef.current?.setCameraView(view);
                        }}
                        className={cn(
                          "py-1.5 rounded-lg border text-[11px] font-bold uppercase",
                          cameraConfig.view === view
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-muted/20 border-border text-muted-foreground"
                        )}
                      >
                        {view}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => viewportRef.current?.resetCamera()}
                      className="py-1.5 rounded-lg border border-border bg-muted/20 text-[11px] font-bold uppercase hover:border-primary/50"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <Button
                      size="sm"
                      variant={cameraConfig.autoRotate ? "default" : "outline"}
                      className="flex-1 h-8 text-xs font-bold"
                      onClick={() => updateCameraConfig({ autoRotate: !cameraConfig.autoRotate })}
                    >
                      <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Auto-Rotate
                    </Button>
                    <Button
                      size="sm"
                      variant={clickToPlace ? "default" : "outline"}
                      className="flex-1 h-8 text-xs font-bold"
                      onClick={() => setClickToPlace((v) => !v)}
                    >
                      <Crosshair className="w-3.5 h-3.5 mr-1.5" /> Click Place
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-border">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Lighting Presets
                  </Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {LIGHTING_OPTIONS.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => updateLightingConfig({ preset: l.id })}
                        className={cn(
                          "p-2 rounded-lg border text-left transition-all",
                          lightingConfig.preset === l.id
                            ? "border-primary bg-primary/10"
                            : "border-border bg-muted/20 hover:border-primary/40"
                        )}
                      >
                        <div className="text-[11px] font-bold">{l.label}</div>
                      </button>
                    ))}
                  </div>
                  <SliderControl
                    label="Light Intensity"
                    value={lightingConfig.intensity}
                    min={0.4}
                    max={2.4}
                    step={0.05}
                    onChange={(v) => updateLightingConfig({ intensity: v })}
                  />
                  <SliderControl
                    label="Exposure"
                    value={lightingConfig.exposure}
                    min={0.5}
                    max={1.8}
                    step={0.05}
                    onChange={(v) => updateLightingConfig({ exposure: v })}
                  />
                  <SliderControl
                    label="Focal FOV"
                    value={cameraConfig.fov}
                    min={22}
                    max={60}
                    step={1}
                    onChange={(v) => updateCameraConfig({ fov: v })}
                  />
                </div>
              </div>
            )}

            {/* FABRIC */}
            {activeDock === "fabric" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-bold text-muted-foreground">Material</Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "cotton-jersey", label: "Cotton jersey", sub: "220 GSM Fine Knit" },
                      { id: "heavyweight-cotton", label: "Heavyweight", sub: "320 GSM Slub Knit" },
                      { id: "fleece", label: "Fleece", sub: "450 GSM Brushed Pile" },
                      { id: "twill", label: "Twill", sub: "340 GSM 2/2 Diagonal" },
                      { id: "french-terry", label: "French Terry", sub: "400 GSM Loopback" },
                      { id: "ribbed", label: "Ribbed Knit", sub: "260 GSM 1x1 Ribs" },
                      { id: "waffle-knit", label: "Honeycomb Waffle", sub: "300 GSM Thermal Knit", span: true },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFabricType(f.id as any)}
                        className={cn(
                          "py-1.5 px-2.5 rounded-lg border text-left transition-all",
                          (f as { span?: boolean }).span && "col-span-2",
                          fabricType === f.id
                            ? "bg-foreground text-background border-foreground shadow-sm"
                            : "border-border bg-muted/20 hover:border-foreground/40 text-foreground"
                        )}
                      >
                        <div className="text-xs font-bold leading-tight">{f.label}</div>
                        <div
                          className={cn(
                            "text-[9px] font-medium leading-tight mt-0.5",
                            fabricType === f.id ? "text-background/75" : "text-muted-foreground"
                          )}
                        >
                          {f.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-bold text-muted-foreground">Wrinkles</Label>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl border border-border bg-muted/20">
                    {(["none", "subtle", "strong"] as const).map((w) => {
                      const active = (materialConfig.wrinkles || "subtle") === w;
                      return (
                        <button
                          key={w}
                          type="button"
                          onClick={() => updateMaterialConfig({ wrinkles: w })}
                          className={cn(
                            "py-1.5 rounded-lg text-xs font-bold capitalize transition-all",
                            active
                              ? "bg-foreground text-background shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {w}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <Label className="text-[11px] font-bold text-muted-foreground">Wash</Label>
                  <select
                    value={
                      fabricType === "vintage-wash" || fabricType === "acid-wash"
                        ? fabricType
                        : "none"
                    }
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === "none") {
                        setFabricType("cotton-jersey");
                      } else {
                        setFabricType(v as any);
                      }
                    }}
                    className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs font-semibold"
                  >
                    <option value="none">None</option>
                    <option value="vintage-wash">Vintage Wash</option>
                    <option value="acid-wash">Acid Wash</option>
                  </select>
                </div>

                <div className="pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setShowMoreFabricOpts((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-bold text-muted-foreground hover:text-foreground py-1"
                  >
                    <span>More options</span>
                    <ChevronDown
                      className={cn("w-4 h-4 transition-transform", showMoreFabricOpts && "rotate-180")}
                    />
                  </button>
                  {showMoreFabricOpts && (
                    <div className="space-y-3 pt-2">
                      <SliderControl
                        label="Roughness"
                        value={materialConfig.roughness}
                        min={0.2}
                        max={1}
                        step={0.02}
                        onChange={(v) => updateMaterialConfig({ roughness: v })}
                      />
                      <SliderControl
                        label="Weave Depth"
                        value={materialConfig.bumpScale}
                        min={0}
                        max={0.08}
                        step={0.002}
                        onChange={(v) => updateMaterialConfig({ bumpScale: v })}
                      />
                      <SliderControl
                        label="Fabric Sheen"
                        value={materialConfig.sheen}
                        min={0}
                        max={0.6}
                        step={0.02}
                        onChange={(v) => updateMaterialConfig({ sheen: v })}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* EXPORT */}
            {activeDock === "export" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Product Photo Export
                  </Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["png", "jpg", "webp"] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setPhotoFormat(fmt)}
                        className={cn(
                          "py-1.5 rounded border text-xs font-bold uppercase",
                          photoFormat === fmt
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-muted/20 border-border text-muted-foreground"
                        )}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "1x", label: "Standard" },
                        { id: "2x", label: "High 2K" },
                        { id: "4k", label: "Ultra 4K" },
                      ] as const
                    ).map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => setPhotoResolution(res.id)}
                        className={cn(
                          "py-1.5 rounded border text-[11px] font-bold",
                          photoResolution === res.id
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-muted/20 border-border text-muted-foreground"
                        )}
                      >
                        {res.label}
                      </button>
                    ))}
                  </div>
                  <Button
                    className="w-full h-9 font-bold text-xs"
                    onClick={handleExportPhoto}
                    disabled={exportingImage}
                  >
                    {exportingImage ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    Download Photo ({photoFormat.toUpperCase()})
                  </Button>
                </div>

                <div className="space-y-2 pt-3 border-t border-border">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Animated Video Export
                  </Label>
                  <Button
                    variant="secondary"
                    className="w-full h-9 font-bold text-xs"
                    onClick={handleExportVideo}
                    disabled={exportingVideo}
                  >
                    {exportingVideo ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                        Recording {videoProgress}%
                      </>
                    ) : (
                      <>
                        <Film className="w-3.5 h-3.5 mr-1.5" />
                        Download Video (WebM)
                      </>
                    )}
                  </Button>
                </div>

                {exportsList.length > 0 && (
                  <div className="space-y-1.5 pt-3 border-t border-border">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Recent Exports ({exportsList.length})
                    </Label>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {exportsList.slice(0, 6).map((ex) => (
                        <div
                          key={ex.id}
                          className="flex items-center justify-between p-1.5 rounded-lg border border-border bg-muted/20 text-[11px]"
                        >
                          <span className="truncate font-semibold">
                            {ex.project?.name || "Render"} • {ex.format.toUpperCase()}
                          </span>
                          <a href={ex.fileUrl} download className="p-1 hover:text-primary">
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FLOATING TOP-RIGHT BAR: PROJECT / SAVE / GARMENT / FULLSCREEN */}
      <div className="absolute right-4 top-4 z-30 flex flex-col items-end gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Project Switcher */}
          <button
            type="button"
            onClick={() => setTopPopover((p) => (p === "projects" ? null : "projects"))}
            className="h-9 px-3 rounded-xl border border-border/80 bg-card/95 backdrop-blur-xl shadow-lg flex items-center gap-2 text-xs font-bold hover:border-primary/50 transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="max-w-[120px] truncate">{projectName || "Untitled"}</span>
            {isDirty && <span className="w-2 h-2 rounded-full bg-amber-500" title="Unsaved changes" />}
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
          </button>

          {/* Save */}
          <Button
            size="sm"
            variant="outline"
            onClick={handleSaveProject}
            disabled={savingProject}
            className="h-9 rounded-xl border-border/80 bg-card/95 backdrop-blur-xl shadow-lg text-xs font-bold"
          >
            {savingProject ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5 mr-1.5" />
            )}
            Save
          </Button>

          {/* Garment Switcher */}
          <button
            type="button"
            onClick={() => setTopPopover((p) => (p === "garments" ? null : "garments"))}
            className={cn(
              "h-9 pl-2 pr-3 rounded-xl border backdrop-blur-xl shadow-lg flex items-center gap-2 text-xs font-bold transition-all",
              topPopover === "garments"
                ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-zinc-950"
                : "border-border/80 bg-card/95 hover:border-primary/50"
            )}
          >
            <GarmentThumb garment={activeGarment} size="sm" />
            <span className="max-w-[150px] truncate">
              {activeGarment?.name || "Select Garment"}
            </span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 opacity-70 transition-transform",
                topPopover === "garments" && "rotate-180"
              )}
            />
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="h-9 w-9 rounded-xl border border-border/80 bg-card/95 backdrop-blur-xl shadow-lg flex items-center justify-center hover:border-primary/50 transition-colors"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>

        {/* PROJECTS POPOVER */}
        {topPopover === "projects" && (
          <div className="w-[310px] rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest">Projects</span>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="outline" className="h-7 text-[11px] font-bold" onClick={handleNewProject}>
                  <Plus className="w-3 h-3 mr-1" /> New
                </Button>
                <button
                  type="button"
                  onClick={() => setTopPopover(null)}
                  className="p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <Input
              value={projectName}
              onChange={(e) => setProjectMeta(projectId, e.target.value)}
              placeholder="Project Name..."
              className="h-8 text-xs font-bold"
            />
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {projects.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No saved projects yet.</p>
              ) : (
                projects.map((p) => (
                  <div
                    key={p.id}
                    className={cn(
                      "flex items-center justify-between gap-2 p-2 rounded-xl border bg-muted/20",
                      projectId === p.id ? "border-primary" : "border-border"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        loadProject(p);
                        setTopPopover(null);
                        showToast.success(`Loaded "${p.name}"`);
                      }}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="text-xs font-bold truncate">{p.name}</div>
                      <div className="text-[10px] text-muted-foreground truncate">
                        {p.garment?.name} • {p.layers?.length || 0} layers
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const dup = await studioApi.duplicateProject(p.id);
                        setProjects((prev) => [dup, ...prev]);
                        showToast.success("Duplicated");
                      }}
                      className="p-1 text-muted-foreground hover:text-foreground"
                      title="Duplicate"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(`Delete "${p.name}"?`)) return;
                        await studioApi.deleteProject(p.id);
                        setProjects((prev) => prev.filter((item) => item.id !== p.id));
                        if (projectId === p.id) setProjectMeta(null, "Untitled");
                        showToast.success("Deleted");
                      }}
                      className="p-1 text-destructive"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* GARMENT SELECTOR POPOVER (Switch garment 3-column grid matching Studio layout) */}
        {topPopover === "garments" && (
          <div className="w-[360px] sm:w-[396px] rounded-2xl border border-border/90 bg-card/98 backdrop-blur-xl shadow-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold tracking-tight">Switch garment</span>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setTopPopover(null);
                    setShowGlbModal(true);
                  }}
                  className="h-7 px-2.5 rounded-lg text-[11px] font-bold"
                >
                  <Upload className="w-3 h-3 mr-1" /> GLB
                </Button>
                <button
                  type="button"
                  onClick={() => setTopPopover(null)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search garments..."
                  value={garmentSearch}
                  onChange={(e) => setGarmentSearch(e.target.value)}
                  className="h-8 pl-8 text-xs rounded-xl"
                />
              </div>
            </div>

            <div className="flex gap-1">
              {[
                { id: "ALL", label: "All" },
                { id: "MEN", label: "Men" },
                { id: "WOMEN", label: "Women" },
                { id: "UNISEX", label: "Unisex" },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenderFilter(g.id)}
                  className={cn(
                    "flex-1 py-1 rounded-lg text-[11px] font-bold border transition-all",
                    genderFilter === g.id
                      ? "bg-foreground text-background border-foreground"
                      : "bg-muted/20 border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {loadingInit ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : filteredGarments.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                No matching garments found.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-x-3 gap-y-3.5 max-h-[380px] overflow-y-auto pr-1 pt-0.5">
                {filteredGarments.map((g) => {
                  const active = activeGarment?.id === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        selectGarment(g, true);
                        setTopPopover(null);
                      }}
                      className="group flex flex-col items-center text-center focus:outline-none"
                    >
                      <div
                        className={cn(
                          "w-full aspect-square rounded-xl p-0.5 transition-all",
                          active
                            ? "ring-2 ring-zinc-950 dark:ring-white shadow-md"
                            : "ring-1 ring-border/70 group-hover:ring-zinc-400 dark:group-hover:ring-zinc-500"
                        )}
                      >
                        <GarmentThumb garment={g} size="md" />
                      </div>
                      <span
                        className={cn(
                          "mt-1.5 text-[11px] leading-tight line-clamp-2 px-0.5",
                          active ? "font-bold text-foreground" : "font-medium text-muted-foreground group-hover:text-foreground"
                        )}
                      >
                        {g.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* FLOATING BOTTOM-CENTER ANIMATION BAR (only when animation active) */}
      {animationConfig.type !== "none" && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 rounded-full border border-border/80 bg-card/95 backdrop-blur-xl shadow-xl px-4 py-1.5 flex items-center gap-3 min-w-[260px]">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-1 rounded-full bg-primary text-primary-foreground"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <span className="text-[11px] font-bold uppercase">{animationConfig.type}</span>
          <div className="w-28 h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-75"
              style={{ width: `${Math.round(animationProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* FLOATING BOTTOM-RIGHT 2D GARMENT PATTERN EDITOR */}
      <AnimatePresence>
        {showPatternWidget && (
          <div className="absolute right-4 bottom-4 z-30">
            <PatternEditorWidget
              artworks={artworks}
              uploadingArtwork={uploadingArtwork}
              onUploadClick={() => artworkInputRef.current?.click()}
              onUploadFiles={(files, zone) => handleUploadArtworks(files, zone)}
              onAddExistingArtwork={(asset, zone) => handleAddExistingArtwork(asset, zone)}
              onClose={() => {
                setShowPatternWidget(false);
                if (activeDock === "design") setActiveDock(null);
              }}
            />
          </div>
        )}
      </AnimatePresence>

      {/* UPLOAD CUSTOM GLB MODAL */}
      <Dialog open={showGlbModal} onOpenChange={setShowGlbModal}>
        <DialogContent className="sm:max-w-[440px] bg-background border-border">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase">Upload 3D Garment (.GLB)</DialogTitle>
            <DialogDescription>
              Add a custom GLB/GLTF garment mesh with UV coordinates to the Admin Studio library.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUploadCustomGlb} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Garment Name *</Label>
              <Input
                value={glbName}
                onChange={(e) => setGlbName(e.target.value)}
                placeholder="e.g. Heavyweight Zip Hoodie"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Input value={glbCategory} onChange={(e) => setGlbCategory(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Gender</Label>
                <select
                  value={glbGender}
                  onChange={(e) => setGlbGender(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="MEN">MEN</option>
                  <option value="WOMEN">WOMEN</option>
                  <option value="UNISEX">UNISEX</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>3D Model File (.glb / .gltf) *</Label>
              <Input
                type="file"
                accept=".glb,.gltf"
                onChange={(e) => setGlbFile(e.target.files?.[0] || null)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowGlbModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={uploadingGlb} className="font-bold">
                {uploadingGlb && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Upload & Add
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-muted-foreground">{label}</span>
        <span className="font-mono font-bold text-foreground">
          {Number(value).toFixed(step >= 1 ? 0 : 2)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-primary cursor-pointer"
      />
    </div>
  );
}
