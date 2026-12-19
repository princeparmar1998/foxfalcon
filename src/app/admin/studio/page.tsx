"use client";

import { useEffect, useRef, useState } from "react";
import {
  Box,
  Camera,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  FlipHorizontal,
  FlipVertical,
  FolderOpen,
  ImagePlus,
  Layers,
  Loader2,
  Move,
  Palette,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Shirt,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  Upload,
  Wind,
  ArrowUp,
  ArrowDown,
  Crosshair,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
import { useStudioStore } from "@/store/use-studio-store";
import { studioApi } from "@/lib/api";
import { showToast } from "@/lib/toast";
import {
  AnimationTypeId,
  BackgroundPresetId,
  CameraViewPreset,
  FABRIC_PRESETS,
  GARMENT_COLOR_PRESETS,
  LightingPresetId,
  PrintZoneId,
  StudioGarmentDTO,
  StudioProjectDTO,
} from "@/lib/studio/types";
import { cn } from "@/lib/utils";

type LeftTab = "garments" | "layers" | "projects" | "exports";
type RightTab = "garment" | "artwork" | "studio" | "animate";

const LIGHTING_OPTIONS: { id: LightingPresetId; label: string; desc: string }[] = [
  { id: "softbox", label: "Softbox Studio", desc: "Balanced commercial key & fill" },
  { id: "window", label: "Window Light", desc: "Warm directional side sunlight" },
  { id: "venetian", label: "Venetian Blinds", desc: "Editorial striped shadow gobo" },
  { id: "palm", label: "Palm Leaves", desc: "Tropical botanical shadow cast" },
  { id: "daylight", label: "Natural Daylight", desc: "Crisp high-noon outdoor tone" },
  { id: "dramatic", label: "Dramatic Rim", desc: "High-contrast streetwear rim light" },
];

const BACKGROUND_OPTIONS: { id: BackgroundPresetId; label: string; swatch: string }[] = [
  { id: "studio-dark", label: "Dark Studio", swatch: "#0E0E12" },
  { id: "studio-white", label: "White Studio", swatch: "#F4F4F6" },
  { id: "studio-grey", label: "Grey Studio", swatch: "#3B3E45" },
  { id: "studio-beige", label: "Beige Studio", swatch: "#E4DCCF" },
  { id: "concrete", label: "Concrete", swatch: "#6E7075" },
  { id: "minimal", label: "Minimal", swatch: "#FAFAFA" },
  { id: "custom", label: "Custom", swatch: "#FF8000" },
];

const ANIMATION_OPTIONS: { id: AnimationTypeId; label: string; desc: string }[] = [
  { id: "none", label: "Static Pose", desc: "No motion — best for crisp photo stills" },
  { id: "turn", label: "360° Turn", desc: "Smooth turntable spin showing all angles" },
  { id: "wind", label: "Wind Cloth", desc: "Natural multi-wave fabric breeze simulation" },
  { id: "walk", label: "Walk Motion", desc: "Simulated wearer stride & fabric sway" },
  { id: "knit", label: "Knit Reveal", desc: "Progressive thread-to-garment construction" },
  { id: "custom", label: "Custom Orbit", desc: "Combined garment rotation & camera orbit" },
];

export default function AdminStudioPage() {
  const viewportRef = useRef<StudioViewportHandle>(null);
  const artworkInputRef = useRef<HTMLInputElement>(null);

  const [leftTab, setLeftTab] = useState<LeftTab>("garments");
  const [rightTab, setRightTab] = useState<RightTab>("garment");
  const [clickToPlace, setClickToPlace] = useState(false);

  // Catalog & server lists
  const [garmentSearch, setGarmentSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [artworks, setArtworks] = useState<any[]>([]);
  const [projects, setProjects] = useState<StudioProjectDTO[]>([]);
  const [exportsList, setExportsList] = useState<any[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  // Action states
  const [uploadingArtwork, setUploadingArtwork] = useState(false);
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

  // Store state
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
    selectedLayerId,
    isPlaying,
    animationProgress,
    past,
    future,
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
    updateLayer,
    removeLayer,
    duplicateLayer,
    moveLayerOrder,
    selectLayer,
    commitHistory,
    undo,
    redo,
    loadProject,
    markSaved,
  } = useStudioStore();

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) || null;
  const availableZones = activeGarment?.printZones?.zones || [];

  // Load garments, artworks, projects, exports
  useEffect(() => {
    async function init() {
      try {
        setLoadingInit(true);
        const [gList, aList, pList, eList] = await Promise.all([
          studioApi.getGarments(),
          studioApi.getArtworks(),
          studioApi.getProjects(),
          studioApi.getExports(),
        ]);
        setGarments(Array.isArray(gList) ? gList : []);
        setArtworks(Array.isArray(aList) ? aList : []);
        setProjects(Array.isArray(pList) ? pList : []);
        setExportsList(Array.isArray(eList) ? eList : []);
      } catch (err) {
        showToast.error("Failed to initialize 3D Studio", err);
      } finally {
        setLoadingInit(false);
      }
    }
    init();
  }, [setGarments]);

  // Keyboard shortcuts for Undo / Redo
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

  const handleUploadArtwork = async (file: File) => {
    try {
      setUploadingArtwork(true);
      const res = await studioApi.uploadFile(file, "artwork");
      if (res?.asset) {
        setArtworks((prev) => [res.asset, ...prev]);
        const defaultZone = (availableZones[0]?.id || "front_chest") as PrintZoneId;
        const defaultScale = availableZones[0]?.defaultScale || 0.25;
        addLayer({
          id: `layer-${Date.now()}`,
          assetId: res.asset.id,
          name: res.asset.name.replace(/\.[^/.]+$/, ""),
          fileUrl: res.asset.fileUrl,
          mimeType: res.asset.mimeType,
          zone: defaultZone,
          x: 0,
          y: 0,
          scale: defaultScale,
          rotation: 0,
          opacity: 1,
          flipX: false,
          flipY: false,
          visible: true,
        });
        setLeftTab("layers");
        setRightTab("artwork");
        showToast.success("Artwork uploaded and placed on 3D garment!");
      }
    } catch (err: any) {
      showToast.error(err?.response?.data?.error || "Artwork upload failed", err);
    } finally {
      setUploadingArtwork(false);
    }
  };

  const handleAddExistingArtwork = (asset: any) => {
    const defaultZone = (availableZones[0]?.id || "front_chest") as PrintZoneId;
    const defaultScale = availableZones[0]?.defaultScale || 0.25;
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
    });
    setRightTab("artwork");
    showToast.success(`Added "${asset.name}" to garment`);
  };

  const ensureProjectSaved = async (): Promise<string> => {
    if (!activeGarment) throw new Error("No garment selected");
    const thumb = viewportRef.current?.captureThumbnail() || undefined;
    const payload = {
      name: projectName.trim() || "Untitled Design",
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
      showToast.success("Studio project saved!");
    } catch (err) {
      showToast.error("Failed to save project", err);
    } finally {
      setSavingProject(false);
    }
  };

  const handleNewProject = () => {
    if (!activeGarment) return;
    setProjectMeta(null, "New Streetwear Drop");
    selectGarment(activeGarment, false);
    showToast.success("Started a fresh project");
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

      // Persist export in DB & storage
      const savedId = await ensureProjectSaved();
      const uploaded = await studioApi.uploadFile(blob, "export", filename);
      const record = await studioApi.recordExport({
        projectId: savedId,
        type: "IMAGE",
        format: photoFormat,
        resolution: photoResolution,
        fileUrl: uploaded.url,
      });
      setExportsList((prev) => [
        { ...record, project: { name: projectName } },
        ...prev,
      ]);
      showToast.success(`High-res ${photoFormat.toUpperCase()} downloaded & saved!`);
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
      setExportsList((prev) => [
        { ...record, project: { name: projectName } },
        ...prev,
      ]);
      showToast.success("Animated 3D video downloaded & saved!");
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
      showToast.success(`3D Garment "${created.name}" added to library!`);
    } catch (err: any) {
      showToast.error(err?.response?.data?.error || "Failed to add 3D garment", err);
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

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-7rem)] min-h-[700px]">
      {/* TOP TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Box className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-2">
            <Input
              value={projectName}
              onChange={(e) => setProjectMeta(projectId, e.target.value)}
              className="h-8 w-52 sm:w-64 font-bold bg-muted/40 border-border text-sm"
              aria-label="Project Name"
            />
            {isDirty && (
              <Badge variant="outline" className="text-[10px] border-amber-500/50 text-amber-500">
                Unsaved
              </Badge>
            )}
          </div>
        </div>

        {/* Camera Quick Views */}
        <div className="hidden xl:flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border">
          {(["front", "back", "left", "right", "iso"] as CameraViewPreset[]).map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => {
                updateCameraConfig({ view });
                viewportRef.current?.setCameraView(view);
              }}
              className={cn(
                "px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all",
                cameraConfig.view === view
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {view}
            </button>
          ))}
        </div>

        {/* Toolbar Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            onClick={undo}
            disabled={past.length === 0}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={redo}
            disabled={future.length === 0}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </Button>

          <Button
            size="sm"
            variant={clickToPlace ? "default" : "outline"}
            onClick={() => setClickToPlace((v) => !v)}
            title="Click directly on 3D garment to place selected artwork"
            className="text-xs font-bold"
          >
            <Crosshair className="w-3.5 h-3.5 mr-1.5" />
            Place Mode
          </Button>

          <Button size="sm" variant="outline" onClick={handleNewProject} className="text-xs font-bold">
            <Plus className="w-3.5 h-3.5 mr-1" /> New
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleSaveProject}
            disabled={savingProject}
            className="text-xs font-bold"
          >
            {savingProject ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5 mr-1.5" />
            )}
            Save
          </Button>

          <Button
            size="sm"
            onClick={handleExportPhoto}
            disabled={exportingImage}
            className="text-xs font-bold bg-primary hover:bg-primary/90"
          >
            {exportingImage ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5 mr-1.5" />
            )}
            Export Photo
          </Button>

          <Button
            size="sm"
            variant="secondary"
            onClick={handleExportVideo}
            disabled={exportingVideo}
            className="text-xs font-bold"
          >
            {exportingVideo ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                {videoProgress}%
              </>
            ) : (
              <>
                <Film className="w-3.5 h-3.5 mr-1.5" />
                Export Video
              </>
            )}
          </Button>
        </div>
      </div>

      {/* MAIN 3-PANEL STUDIO WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        {/* LEFT PANEL */}
        <Card className="lg:col-span-3 flex flex-col border-border bg-card overflow-hidden min-h-0">
          <div className="grid grid-cols-4 border-b border-border bg-muted/30">
            {(
              [
                { id: "garments", label: "Models", icon: Shirt },
                { id: "layers", label: "Artwork", icon: Layers },
                { id: "projects", label: "Saved", icon: FolderOpen },
                { id: "exports", label: "Exports", icon: Download },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLeftTab(t.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors",
                  leftTab === t.id
                    ? "border-primary text-primary bg-background/60"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {/* GARMENTS LIBRARY TAB */}
            {leftTab === "garments" && (
              <>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search garments..."
                      value={garmentSearch}
                      onChange={(e) => setGarmentSearch(e.target.value)}
                      className="h-8 pl-8 text-xs bg-muted/30"
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowGlbModal(true)}
                    className="h-8 px-2.5 text-[11px] font-bold"
                    title="Upload custom GLB garment"
                  >
                    <Upload className="w-3.5 h-3.5 mr-1" /> GLB
                  </Button>
                </div>

                <div className="flex gap-1">
                  {["ALL", "MEN", "WOMEN", "UNISEX"].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGenderFilter(g)}
                      className={cn(
                        "flex-1 py-1 rounded text-[10px] font-bold uppercase border transition-colors",
                        genderFilter === g
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted/20 border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {g}
                    </button>
                  ))}
                </div>

                {loadingInit ? (
                  <div className="py-10 flex justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredGarments.map((g) => {
                      const active = activeGarment?.id === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => selectGarment(g, true)}
                          className={cn(
                            "w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2",
                            active
                              ? "border-primary bg-primary/10 shadow-sm"
                              : "border-border bg-muted/20 hover:border-primary/40"
                          )}
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-xs truncate">{g.name}</div>
                            <div className="text-[10px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                              <span>{g.gender}</span>
                              <span>•</span>
                              <span>{g.category}</span>
                            </div>
                          </div>
                          <Badge variant={active ? "default" : "outline"} className="text-[9px] shrink-0">
                            3D GLB
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* ARTWORK & LAYERS TAB */}
            {leftTab === "layers" && (
              <>
                <div
                  onClick={() => artworkInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleUploadArtwork(f);
                  }}
                  className="border-2 border-dashed border-border hover:border-primary/60 rounded-xl p-4 text-center cursor-pointer transition-colors bg-muted/10"
                >
                  <input
                    ref={artworkInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadArtwork(f);
                      e.target.value = "";
                    }}
                  />
                  {uploadingArtwork ? (
                    <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mb-1" />
                  ) : (
                    <ImagePlus className="w-6 h-6 text-primary mx-auto mb-1" />
                  )}
                  <p className="text-xs font-bold">
                    {uploadingArtwork ? "Uploading original artwork..." : "Upload Artwork"}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    PNG, JPG, SVG, WebP • Exact pixel mapping
                  </p>
                </div>

                {/* Active Layers Stack */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Active Layers ({layers.length})
                    </span>
                  </div>

                  {layers.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">
                      No artwork placed yet. Upload a design above.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {[...layers].reverse().map((layer) => {
                        const selected = layer.id === selectedLayerId;
                        return (
                          <div
                            key={layer.id}
                            onClick={() => {
                              selectLayer(layer.id);
                              setRightTab("artwork");
                            }}
                            className={cn(
                              "flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all",
                              selected
                                ? "border-primary bg-primary/10"
                                : "border-border bg-muted/20 hover:border-primary/40"
                            )}
                          >
                            <img
                              src={layer.fileUrl}
                              alt={layer.name}
                              className="w-9 h-9 rounded object-contain bg-black/40 border border-border shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">{layer.name}</div>
                              <div className="text-[10px] text-muted-foreground uppercase">
                                {layer.zone.replace("_", " ")}
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  commitHistory();
                                  updateLayer(layer.id, { visible: !layer.visible });
                                }}
                                className="p-1 text-muted-foreground hover:text-foreground"
                                title="Toggle Visibility"
                              >
                                {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveLayerOrder(layer.id, "up");
                                }}
                                className="p-1 text-muted-foreground hover:text-foreground"
                                title="Bring Forward"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveLayerOrder(layer.id, "down");
                                }}
                                className="p-1 text-muted-foreground hover:text-foreground"
                                title="Send Backward"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  duplicateLayer(layer.id);
                                }}
                                className="p-1 text-muted-foreground hover:text-foreground"
                                title="Duplicate"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeLayer(layer.id);
                                }}
                                className="p-1 text-destructive hover:opacity-80"
                                title="Delete Layer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Uploaded Asset Library */}
                {artworks.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border">
                    <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block">
                      Uploaded Library
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {artworks.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => handleAddExistingArtwork(a)}
                          className="group relative aspect-square rounded-lg border border-border bg-black/40 overflow-hidden hover:border-primary transition-colors p-1"
                          title={`Place ${a.name}`}
                        >
                          <img
                            src={a.fileUrl}
                            alt={a.name}
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* SAVED PROJECTS TAB */}
            {leftTab === "projects" && (
              <div className="space-y-2">
                {projects.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-8">
                    No saved projects yet. Click Save in the toolbar to store your design.
                  </p>
                ) : (
                  projects.map((p) => (
                    <div
                      key={p.id}
                      className={cn(
                        "p-2.5 rounded-xl border bg-muted/20 space-y-2",
                        projectId === p.id ? "border-primary bg-primary/5" : "border-border"
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        {p.thumbnailUrl ? (
                          <img
                            src={p.thumbnailUrl}
                            alt={p.name}
                            className="w-12 h-12 rounded-lg object-cover border border-border shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center shrink-0">
                            <Shirt className="w-5 h-5 text-muted-foreground" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">{p.name}</div>
                          <div className="text-[10px] text-muted-foreground truncate">
                            {p.garment?.name || "Garment"} • {p.layers?.length || 0} layers
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-7 text-[11px] font-bold"
                          onClick={() => {
                            loadProject(p);
                            showToast.success(`Loaded "${p.name}"`);
                          }}
                        >
                          Open
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2"
                          title="Duplicate Project"
                          onClick={async () => {
                            try {
                              const dup = await studioApi.duplicateProject(p.id);
                              setProjects((prev) => [dup, ...prev]);
                              showToast.success("Project duplicated");
                            } catch (err) {
                              showToast.error("Failed to duplicate", err);
                            }
                          }}
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-7 px-2"
                          title="Delete Project"
                          onClick={async () => {
                            if (!confirm(`Delete project "${p.name}"?`)) return;
                            try {
                              await studioApi.deleteProject(p.id);
                              setProjects((prev) => prev.filter((item) => item.id !== p.id));
                              if (projectId === p.id) setProjectMeta(null, "Untitled Design");
                              showToast.success("Project deleted");
                            } catch (err) {
                              showToast.error("Failed to delete", err);
                            }
                          }}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* EXPORTS HISTORY TAB */}
            {leftTab === "exports" && (
              <div className="space-y-2">
                {exportsList.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-8">
                    No exports yet. Use Export Photo or Export Video in the toolbar.
                  </p>
                ) : (
                  exportsList.map((ex) => (
                    <div
                      key={ex.id}
                      className="p-2.5 rounded-xl border border-border bg-muted/20 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {ex.type === "IMAGE" ? (
                          <img
                            src={ex.fileUrl}
                            alt="Export"
                            className="w-11 h-11 rounded-lg object-cover border border-border shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                            <Film className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">
                            {ex.project?.name || "Render"}
                          </div>
                          <div className="text-[10px] text-muted-foreground uppercase">
                            {ex.type} • {ex.format} • {ex.resolution}
                          </div>
                        </div>
                      </div>
                      <a
                        href={ex.fileUrl}
                        download
                        className="p-2 rounded-lg border border-border hover:border-primary text-xs font-bold shrink-0"
                        title="Download Asset"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </Card>

        {/* CENTER 3D VIEWPORT */}
        <div className="lg:col-span-6 flex flex-col gap-2 min-h-[500px]">
          <div className="relative flex-1 min-h-0">
            <StudioViewport ref={viewportRef} clickToPlace={clickToPlace} />

            {/* Floating Camera Controls */}
            <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
              <Button
                size="sm"
                variant="secondary"
                className="h-8 text-[11px] font-bold bg-black/65 hover:bg-black/80 text-white border border-white/15 backdrop-blur-md"
                onClick={() => updateCameraConfig({ autoRotate: !cameraConfig.autoRotate })}
              >
                <RotateCcw className={cn("w-3.5 h-3.5 mr-1", cameraConfig.autoRotate && "animate-spin")} />
                {cameraConfig.autoRotate ? "Spinning" : "Auto-Rotate"}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="h-8 text-[11px] font-bold bg-black/65 hover:bg-black/80 text-white border border-white/15 backdrop-blur-md"
                onClick={() => viewportRef.current?.resetCamera()}
              >
                Reset View
              </Button>
            </div>
          </div>

          {/* Animation Transport Strip */}
          {animationConfig.type !== "none" && (
            <div className="rounded-xl border border-border bg-card px-4 py-2 flex items-center gap-3">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsPlaying(!isPlaying)}
                className="h-8 px-3 text-xs font-bold"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5 mr-1" /> : <Play className="w-3.5 h-3.5 mr-1" />}
                {isPlaying ? "Pause" : "Play"}
              </Button>
              <Badge variant="secondary" className="text-[10px] font-bold uppercase">
                {animationConfig.type}
              </Badge>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-75"
                  style={{ width: `${Math.round(animationProgress * 100)}%` }}
                />
              </div>
              <span className="text-[11px] font-mono text-muted-foreground w-14 text-right">
                {animationConfig.duration}s @ {animationConfig.fps}fps
              </span>
            </div>
          )}
        </div>

        {/* RIGHT PANEL */}
        <Card className="lg:col-span-3 flex flex-col border-border bg-card overflow-hidden min-h-0">
          <div className="grid grid-cols-4 border-b border-border bg-muted/30">
            {(
              [
                { id: "garment", label: "Fabric", icon: Palette },
                { id: "artwork", label: "Transform", icon: Move },
                { id: "studio", label: "Studio", icon: Sun },
                { id: "animate", label: "Animate", icon: Wind },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRightTab(t.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors",
                  rightTab === t.id
                    ? "border-primary text-primary bg-background/60"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
            {/* GARMENT COLOR & FABRIC TAB */}
            {rightTab === "garment" && (
              <>
                <div className="space-y-2.5">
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
                          "h-9 rounded-lg border-2 transition-all flex items-center justify-center",
                          garmentColor.toLowerCase() === c.hex.toLowerCase()
                            ? "border-primary scale-105 shadow-md"
                            : "border-border hover:scale-105"
                        )}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="color"
                      value={/^#[0-9A-Fa-f]{6}$/.test(garmentColor) ? garmentColor : "#111114"}
                      onChange={(e) => setGarmentColor(e.target.value, false)}
                      className="w-10 h-9 rounded-lg border border-border bg-transparent cursor-pointer p-0.5 shrink-0"
                    />
                    <Input
                      value={garmentColor}
                      onChange={(e) => setGarmentColor(e.target.value, false)}
                      className="h-9 font-mono text-xs bg-muted/30"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Fabric Material
                  </Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FABRIC_PRESETS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFabricType(f.id)}
                        className={cn(
                          "p-2 rounded-lg border text-left transition-all",
                          fabricType === f.id
                            ? "border-primary bg-primary/10"
                            : "border-border bg-muted/20 hover:border-primary/40"
                        )}
                      >
                        <div className="text-[11px] font-bold truncate">{f.name}</div>
                        <div className="text-[10px] text-muted-foreground">{f.gsm}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-border">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Surface Properties
                  </Label>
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
              </>
            )}

            {/* ARTWORK TRANSFORM TAB */}
            {rightTab === "artwork" && (
              <>
                {!selectedLayer ? (
                  <div className="py-10 text-center space-y-3">
                    <Sparkles className="w-8 h-8 text-muted-foreground mx-auto" />
                    <p className="text-xs text-muted-foreground">
                      Select an artwork layer or upload a PNG/JPG/SVG in the <strong>Artwork</strong> tab to customize placement.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setLeftTab("layers")}
                      className="text-xs font-bold"
                    >
                      Go to Artwork Layers
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold truncate">{selectedLayer.name}</span>
                      <Badge variant="outline" className="text-[10px]">
                        Original Pixels
                      </Badge>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        Print Location
                      </Label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {availableZones.map((z) => (
                          <button
                            key={z.id}
                            type="button"
                            onClick={() => {
                              commitHistory();
                              updateLayer(selectedLayer.id, { zone: z.id, x: 0, y: 0 });
                              updateCameraConfig({ view: z.cameraView });
                              viewportRef.current?.setCameraView(z.cameraView);
                            }}
                            className={cn(
                              "px-2.5 py-1.5 rounded-lg border text-[11px] font-bold text-left transition-all",
                              selectedLayer.zone === z.id
                                ? "border-primary bg-primary/15 text-primary"
                                : "border-border bg-muted/20 text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {z.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-8 text-[11px] font-bold"
                        onClick={() => {
                          commitHistory();
                          updateLayer(selectedLayer.id, { x: 0 });
                        }}
                      >
                        Center H
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-8 text-[11px] font-bold"
                        onClick={() => {
                          commitHistory();
                          updateLayer(selectedLayer.id, { y: 0 });
                        }}
                      >
                        Center V
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 px-2.5"
                        title="Flip Horizontal"
                        onClick={() => {
                          commitHistory();
                          updateLayer(selectedLayer.id, { flipX: !selectedLayer.flipX });
                        }}
                      >
                        <FlipHorizontal className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 px-2.5"
                        title="Flip Vertical"
                        onClick={() => {
                          commitHistory();
                          updateLayer(selectedLayer.id, { flipY: !selectedLayer.flipY });
                        }}
                      >
                        <FlipVertical className="w-3.5 h-3.5" />
                      </Button>
                    </div>

                    <SliderControl
                      label="X Position"
                      value={selectedLayer.x}
                      min={-1}
                      max={1}
                      step={0.02}
                      onChange={(v) => updateLayer(selectedLayer.id, { x: v })}
                    />
                    <SliderControl
                      label="Y Position"
                      value={selectedLayer.y}
                      min={-1}
                      max={1}
                      step={0.02}
                      onChange={(v) => updateLayer(selectedLayer.id, { y: v })}
                    />
                    <SliderControl
                      label="Scale / Width"
                      value={selectedLayer.scale}
                      min={0.08}
                      max={0.85}
                      step={0.01}
                      onChange={(v) => updateLayer(selectedLayer.id, { scale: v })}
                    />
                    <SliderControl
                      label="Rotation (°)"
                      value={selectedLayer.rotation}
                      min={-180}
                      max={180}
                      step={1}
                      onChange={(v) => updateLayer(selectedLayer.id, { rotation: v })}
                    />
                    <SliderControl
                      label="Opacity"
                      value={selectedLayer.opacity}
                      min={0.1}
                      max={1}
                      step={0.02}
                      onChange={(v) => updateLayer(selectedLayer.id, { opacity: v })}
                    />
                  </div>
                )}
              </>
            )}

            {/* STUDIO PHOTOGRAPHY TAB */}
            {rightTab === "studio" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Studio Background
                  </Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BACKGROUND_OPTIONS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => updateBackgroundConfig({ preset: bg.id })}
                        className={cn(
                          "flex items-center gap-2 p-2 rounded-lg border text-[11px] font-bold transition-all",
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
                    <div className="flex items-center gap-2 pt-1">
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

                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Lighting & Shadow Presets
                  </Label>
                  <div className="space-y-1.5">
                    {LIGHTING_OPTIONS.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => updateLightingConfig({ preset: l.id })}
                        className={cn(
                          "w-full p-2 rounded-lg border text-left transition-all",
                          lightingConfig.preset === l.id
                            ? "border-primary bg-primary/10"
                            : "border-border bg-muted/20 hover:border-primary/40"
                        )}
                      >
                        <div className="text-[11px] font-bold">{l.label}</div>
                        <div className="text-[10px] text-muted-foreground">{l.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-border">
                  <SliderControl
                    label="Key Light Intensity"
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
                    label="Camera Focal FOV"
                    value={cameraConfig.fov}
                    min={22}
                    max={60}
                    step={1}
                    onChange={(v) => updateCameraConfig({ fov: v })}
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-border">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Photo Export Settings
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
                </div>
              </div>
            )}

            {/* 3D ANIMATION TAB */}
            {rightTab === "animate" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    3D Animation Effect
                  </Label>
                  <div className="space-y-1.5">
                    {ANIMATION_OPTIONS.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => updateAnimationConfig({ type: a.id })}
                        className={cn(
                          "w-full p-2.5 rounded-lg border text-left transition-all",
                          animationConfig.type === a.id
                            ? "border-primary bg-primary/10"
                            : "border-border bg-muted/20 hover:border-primary/40"
                        )}
                      >
                        <div className="text-xs font-bold">{a.label}</div>
                        <div className="text-[10px] text-muted-foreground">{a.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-border">
                  <SliderControl
                    label="Duration (sec)"
                    value={animationConfig.duration}
                    min={2}
                    max={10}
                    step={0.5}
                    onChange={(v) => updateAnimationConfig({ duration: v })}
                  />
                  <SliderControl
                    label="Speed Multiplier"
                    value={animationConfig.speed}
                    min={0.4}
                    max={2.5}
                    step={0.1}
                    onChange={(v) => updateAnimationConfig({ speed: v })}
                  />
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Frame Rate (FPS)
                    </Label>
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
                </div>

                <Button
                  className="w-full font-bold h-10"
                  onClick={handleExportVideo}
                  disabled={exportingVideo}
                >
                  {exportingVideo ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Recording WebM ({videoProgress}%)
                    </>
                  ) : (
                    <>
                      <Film className="w-4 h-4 mr-2" />
                      Render & Download Video
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* UPLOAD CUSTOM GLB GARMENT MODAL */}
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
                <Input
                  value={glbCategory}
                  onChange={(e) => setGlbCategory(e.target.value)}
                  placeholder="Hoodies"
                />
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
        <span className="font-mono font-bold text-foreground">{Number(value).toFixed(step >= 1 ? 0 : 2)}</span>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="flex-1 accent-primary cursor-pointer"
        />
        <Input
          type="number"
          min={min}
          max={max}
          step={step}
          value={Number(value).toFixed(step >= 1 ? 0 : 2)}
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            if (!Number.isNaN(n)) onChange(Math.min(max, Math.max(min, n)));
          }}
          className="w-16 h-7 px-1.5 text-[11px] font-mono bg-muted/30"
        />
      </div>
    </div>
  );
}
