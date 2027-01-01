"use client";

import React, { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  ImagePlus,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Pencil,
  Redo2,
  RotateCw,
  Tag,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStudioStore } from "@/store/use-studio-store";
import {
  DEFAULT_NECK_LABEL,
  type ArtworkLayerState,
  type PrintZoneId,
  type StudioNeckLabelConfig,
} from "@/lib/studio/types";
import { studioApi } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface ZoneBox {
  id: PrintZoneId;
  label: string;
  dims: string;
  x: number;
  y: number;
  w: number;
  h: number;
  path: string;
  innerPath: string;
  centerX: number;
  centerY: number;
}

const PATTERN_ZONES: ZoneBox[] = [
  {
    id: "full_front",
    label: "Front",
    dims: "52 x 74 cm · cut 1",
    x: 24,
    y: 80,
    w: 118,
    h: 152,
    path: "M 55 84 Q 83 102 111 84 L 136 94 L 130 126 L 122 124 L 122 228 L 44 228 L 44 124 L 36 126 L 30 94 Z",
    innerPath: "M 58 88 Q 83 104 108 88 L 131 97 L 126 121 L 118 119 L 118 224 L 48 224 L 48 119 L 40 121 L 35 97 Z",
    centerX: 83,
    centerY: 160,
  },
  {
    id: "back",
    label: "Back",
    x: 178,
    y: 26,
    w: 122,
    h: 162,
    dims: "52 x 77 cm · cut 1",
    path: "M 212 30 Q 239 36 266 30 L 294 42 L 288 76 L 278 74 L 278 184 L 200 184 L 200 74 L 190 76 L 184 42 Z",
    innerPath: "M 215 34 Q 239 40 263 34 L 289 45 L 284 71 L 274 69 L 274 180 L 204 180 L 204 69 L 194 71 L 189 45 Z",
    centerX: 239,
    centerY: 108,
  },
  {
    id: "left_sleeve",
    label: "Left sleeve",
    dims: "46 x 24 cm · cut 1",
    x: 40,
    y: 12,
    w: 88,
    h: 54,
    path: "M 42 46 Q 84 6 126 46 L 120 62 L 48 62 Z",
    innerPath: "M 47 46 Q 84 11 121 46 L 116 58 L 52 58 Z",
    centerX: 84,
    centerY: 42,
  },
  {
    id: "right_sleeve",
    label: "Right sleeve",
    dims: "46 x 24 cm · cut 1",
    x: 196,
    y: 198,
    w: 88,
    h: 54,
    path: "M 198 232 Q 240 192 282 232 L 276 248 L 204 248 Z",
    innerPath: "M 203 232 Q 240 197 277 232 L 272 244 L 208 244 Z",
    centerX: 240,
    centerY: 228,
  },
];

function mapZoneToPatternBox(zone: PrintZoneId): ZoneBox {
  if (zone === "front_chest" || zone === "full_front") return PATTERN_ZONES[0];
  if (zone === "back" || zone === "upper_back") return PATTERN_ZONES[1];
  if (zone === "left_sleeve") return PATTERN_ZONES[2];
  return PATTERN_ZONES[3];
}

function detectZoneAtPoint(svgX: number, svgY: number): ZoneBox | null {
  for (const z of PATTERN_ZONES) {
    if (svgX >= z.x && svgX <= z.x + z.w && svgY >= z.y && svgY <= z.y + z.h) {
      return z;
    }
  }
  return null;
}

export function PatternEditorWidget({
  artworks,
  uploadingArtwork,
  onUploadClick,
  onUploadFiles,
  onAddExistingArtwork,
  onClose,
}: {
  artworks: any[];
  uploadingArtwork: boolean;
  onUploadClick: () => void;
  onUploadFiles: (files: File[], targetZone?: PrintZoneId) => void;
  onAddExistingArtwork: (asset: any, targetZone?: PrintZoneId) => void;
  onClose: () => void;
}) {
  const [subTab, setSubTab] = useState<"garment" | "label" | "layers">("garment");
  const [isExpanded, setIsExpanded] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [activeTool, setActiveTool] = useState<"none" | "text" | "draw">("none");
  const [uploadingTagLogo, setUploadingTagLogo] = useState(false);
  const tagLogoInputRef = useRef<HTMLInputElement>(null);

  // Text creator state
  const [textValue, setTextValue] = useState("KNIGHTOS");
  const [textColor, setTextColor] = useState("#111114");

  // Quick Draw canvas ref & state
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const [drawColor, setDrawColor] = useState("#111114");
  const [isDrawing, setIsDrawing] = useState(false);

  const [targetZoneForNext, setTargetZoneForNext] = useState<PrintZoneId>("full_front");
  const [hoveredDropZone, setHoveredDropZone] = useState<PrintZoneId | null>(null);
  const [snapGuide, setSnapGuide] = useState<{ zoneId: PrintZoneId; x: boolean; y: boolean } | null>(null);
  const svgRef = useRef<HTMLDivElement>(null);

  const {
    layers,
    selectedLayerId,
    past,
    future,
    selectLayer,
    updateLayer,
    removeLayer,
    moveLayerOrder,
    commitHistory,
    undo,
    redo,
    updateCameraConfig,
    materialConfig,
    updateMaterialConfig,
  } = useStudioStore();

  const neckLabel: StudioNeckLabelConfig = {
    ...DEFAULT_NECK_LABEL,
    ...(materialConfig.neckLabel || {}),
  };

  const patchNeckLabel = (patch: Partial<StudioNeckLabelConfig>) => {
    updateMaterialConfig({
      neckLabel: { ...neckLabel, ...patch },
    });
  };

  const handleTagLogoUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setUploadingTagLogo(true);
    try {
      const res = await studioApi.uploadFile(file, "artwork");
      if (res.url) {
        patchNeckLabel({ logoUrl: res.url, enabled: true });
        updateCameraConfig({ view: "neck" });
        showToast.success("Neck label logo updated");
      }
    } catch (e: any) {
      showToast.error("Failed to upload label logo", e);
    } finally {
      setUploadingTagLogo(false);
      if (tagLogoInputRef.current) tagLogoInputRef.current.value = "";
    }
  };

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) || null;
  const activeFinish = selectedLayer?.finish || "none";

  const clientToSvgCoords = (clientX: number, clientY: number) => {
    const container = svgRef.current;
    if (!container) return { svgX: 0, svgY: 0, rect: new DOMRect() };
    const rect = container.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / Math.max(1, rect.width)) * 320;
    const svgY = ((clientY - rect.top) / Math.max(1, rect.height)) * 260;
    return { svgX, svgY, rect };
  };

  const startDragMove = (e: React.PointerEvent, layer: ArtworkLayerState) => {
    e.stopPropagation();
    e.preventDefault();
    selectLayer(layer.id);
    commitHistory();

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startX = layer.x;
    const startY = layer.y;
    let currentZone: PrintZoneId = layer.zone;

    const onMove = (ev: PointerEvent) => {
      const { svgX, svgY, rect } = clientToSvgCoords(ev.clientX, ev.clientY);
      const hitZone = detectZoneAtPoint(svgX, svgY);

      if (hitZone && mapZoneToPatternBox(currentZone).id !== hitZone.id) {
        currentZone = hitZone.id;
        setTargetZoneForNext(hitZone.id);
        let relX = (svgX - hitZone.centerX) / (hitZone.w * 0.34);
        let relY = -(svgY - hitZone.centerY) / (hitZone.h * 0.34);
        const snapX = Math.abs(relX) < 0.06;
        const snapY = Math.abs(relY) < 0.06;
        if (snapX) relX = 0;
        if (snapY) relY = 0;
        setSnapGuide(snapX || snapY ? { zoneId: hitZone.id, x: snapX, y: snapY } : null);

        updateLayer(layer.id, {
          zone: hitZone.id,
          x: Math.max(-1, Math.min(1, Number(relX.toFixed(2)))),
          y: Math.max(-1, Math.min(1, Number(relY.toFixed(2)))),
        });
        const camMap: Record<PrintZoneId, "front" | "back" | "left" | "right"> = {
          front_chest: "front",
          full_front: "front",
          back: "back",
          upper_back: "back",
          left_sleeve: "right",
          right_sleeve: "left",
        };
        updateCameraConfig({ view: camMap[hitZone.id] });
        return;
      }

      const box = mapZoneToPatternBox(currentZone);
      const boxPxW = (box.w / 320) * rect.width * 0.36;
      const boxPxH = (box.h / 260) * rect.height * 0.36;
      const dx = (ev.clientX - startClientX) / Math.max(20, boxPxW);
      const dy = -(ev.clientY - startClientY) / Math.max(20, boxPxH);

      let nextX = Math.max(-1, Math.min(1, startX + dx));
      let nextY = Math.max(-1, Math.min(1, startY + dy));

      // Magnetic snap to center axes
      const snapX = Math.abs(nextX) < 0.06;
      const snapY = Math.abs(nextY) < 0.06;
      if (snapX) nextX = 0;
      if (snapY) nextY = 0;
      setSnapGuide(snapX || snapY ? { zoneId: box.id, x: snapX, y: snapY } : null);

      updateLayer(layer.id, {
        x: Number(nextX.toFixed(2)),
        y: Number(nextY.toFixed(2)),
      });
    };

    const onUp = () => {
      setSnapGuide(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startResize = (e: React.PointerEvent, layer: ArtworkLayerState) => {
    e.stopPropagation();
    e.preventDefault();
    commitHistory();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startScale = layer.scale;

    const onMove = (ev: PointerEvent) => {
      const delta = (ev.clientX - startClientX + (ev.clientY - startClientY)) / 180;
      updateLayer(layer.id, {
        scale: Math.max(0.08, Math.min(0.85, Number((startScale + delta).toFixed(2)))),
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startRotate = (e: React.PointerEvent, layer: ArtworkLayerState) => {
    e.stopPropagation();
    e.preventDefault();
    commitHistory();
    const box = mapZoneToPatternBox(layer.zone);
    const container = svgRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const centerClientX =
      rect.left + ((box.centerX + layer.x * (box.w * 0.34)) / 320) * rect.width;
    const centerClientY =
      rect.top + ((box.centerY - layer.y * (box.h * 0.34)) / 260) * rect.height;

    const onMove = (ev: PointerEvent) => {
      const angleRad = Math.atan2(ev.clientY - centerClientY, ev.clientX - centerClientX);
      let deg = Math.round((angleRad * 180) / Math.PI + 90);
      while (deg > 180) deg -= 360;
      while (deg < -180) deg += 360;
      updateLayer(layer.id, { rotation: deg });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleZoneClick = (zoneId: PrintZoneId) => {
    setTargetZoneForNext(zoneId);
    const camMap: Record<PrintZoneId, "front" | "back" | "left" | "right"> = {
      front_chest: "front",
      full_front: "front",
      back: "back",
      upper_back: "back",
      left_sleeve: "right",
      right_sleeve: "left",
    };
    updateCameraConfig({ view: camMap[zoneId] });
  };

  const handleCreateTextDesign = async () => {
    const clean = textValue.trim();
    if (!clean) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 380;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = textColor;
    ctx.font = "900 132px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(clean, canvas.width / 2, canvas.height / 2);

    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
    if (!blob) return;
    const file = new File([blob], `${clean.toLowerCase().replace(/[^a-z0-9]/g, "_")}.png`, {
      type: "image/png",
    });
    setActiveTool("none");
    onUploadFiles([file], targetZoneForNext);
  };

  const handleSaveSketch = async () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
    if (!blob) return;
    const file = new File([blob], `sketch-${Date.now()}.png`, { type: "image/png" });
    setActiveTool("none");
    onUploadFiles([file], targetZoneForNext);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 18, scale: 0.96 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={cn(
        "rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-2xl overflow-hidden flex flex-col transition-all duration-200",
        isExpanded ? "w-[470px]" : "w-[360px] sm:w-[385px]"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-zinc-200/80 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          title={isExpanded ? "Compact view" : "Expand pattern"}
        >
          {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        <div className="flex items-center gap-0.5 bg-zinc-100 dark:bg-zinc-900 p-0.5 rounded-full">
          <button
            type="button"
            onClick={() => {
              setSubTab("garment");
              updateCameraConfig({ view: "front" });
            }}
            className={cn(
              "px-3 py-1 rounded-full text-xs font-bold transition-all",
              subTab === "garment"
                ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-sm"
                : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
            )}
          >
            Garment
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab("label");
              setShowMore(false);
              setActiveTool("none");
              updateCameraConfig({ view: "neck" });
            }}
            className={cn(
              "px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1",
              subTab === "label"
                ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-sm"
                : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
            )}
          >
            <Tag className="w-3 h-3" />
            Label
          </button>
          <button
            type="button"
            onClick={() => setSubTab("layers")}
            className={cn(
              "px-3 py-1 rounded-full text-xs font-bold transition-all",
              subTab === "layers"
                ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-sm"
                : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
            )}
          >
            Layers ({layers.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Upload Design + More Library */}
      {subTab !== "label" && (
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-zinc-200/80 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={onUploadClick}
            disabled={uploadingArtwork}
            className="h-8 rounded-full px-4 text-xs font-bold bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 transition-transform active:scale-95"
          >
            {uploadingArtwork ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5 mr-1.5" />
            )}
            Upload design
          </Button>

          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            className="h-8 px-3 rounded-full text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {showMore ? "Hide" : `••• More`}
          </button>
        </div>

        <span className="text-[10px] font-semibold text-zinc-400">
          Target: <strong className="text-zinc-700 dark:text-zinc-200">{mapZoneToPatternBox(targetZoneForNext).label}</strong>
        </span>
      </div>
      )}

      <AnimatePresence>
        {showMore && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60"
          >
            <div className="p-2.5 space-y-1.5">
              <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                Uploaded Library ({artworks.length}) — click to place on {mapZoneToPatternBox(targetZoneForNext).label}
              </div>
              {artworks.length === 0 ? (
                <p className="text-xs text-zinc-500 py-2">No uploaded artwork yet.</p>
              ) : (
                <div className="grid grid-cols-5 gap-1.5 max-h-24 overflow-y-auto">
                  {artworks.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        onAddExistingArtwork(a, targetZoneForNext);
                        setShowMore(false);
                      }}
                      className="aspect-square rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-1 hover:border-indigo-500 transition-colors"
                      title={`Place ${a.name}`}
                    >
                      <img src={a.fileUrl} alt={a.name} className="w-full h-full object-contain" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTool === "text" && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60"
          >
            <div className="p-2.5 flex items-center gap-2">
              <Input
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Type graphic text..."
                className="h-8 text-xs font-bold flex-1"
              />
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="w-8 h-8 rounded border border-zinc-300 cursor-pointer shrink-0"
              />
              <Button size="sm" onClick={handleCreateTextDesign} className="h-8 text-xs font-bold">
                Place
              </Button>
            </div>
          </motion.div>
        )}

        {activeTool === "draw" && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60"
          >
            <div className="p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span>Quick Sketch Pad</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={drawColor}
                    onChange={(e) => setDrawColor(e.target.value)}
                    className="w-6 h-6 rounded border cursor-pointer"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 px-2 text-[10px]"
                    onClick={() => {
                      const c = drawCanvasRef.current;
                      c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
                    }}
                  >
                    Clear
                  </Button>
                  <Button size="sm" className="h-6 px-2.5 text-[10px]" onClick={handleSaveSketch}>
                    Apply to {mapZoneToPatternBox(targetZoneForNext).label}
                  </Button>
                </div>
              </div>
              <canvas
                ref={drawCanvasRef}
                width={320}
                height={120}
                onPointerDown={(e) => {
                  setIsDrawing(true);
                  const c = drawCanvasRef.current;
                  const ctx = c?.getContext("2d");
                  if (!c || !ctx) return;
                  const r = c.getBoundingClientRect();
                  ctx.strokeStyle = drawColor;
                  ctx.lineWidth = 4;
                  ctx.lineCap = "round";
                  ctx.beginPath();
                  ctx.moveTo(((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height);
                }}
                onPointerMove={(e) => {
                  if (!isDrawing) return;
                  const c = drawCanvasRef.current;
                  const ctx = c?.getContext("2d");
                  if (!c || !ctx) return;
                  const r = c.getBoundingClientRect();
                  ctx.lineTo(((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height);
                  ctx.stroke();
                }}
                onPointerUp={() => setIsDrawing(false)}
                onPointerLeave={() => setIsDrawing(false)}
                className="w-full h-24 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white cursor-crosshair touch-none"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GARMENT 2D PATTERN VIEW */}
      {subTab === "garment" ? (
        <div className="flex flex-1">
          {/* Left vertical icon rail */}
          <div className="w-10 border-r border-zinc-200/80 dark:border-zinc-800 flex flex-col items-center py-2.5 gap-1.5 text-zinc-500">
            <button
              type="button"
              onClick={() => setActiveTool((t) => (t === "draw" ? "none" : "draw"))}
              className={cn(
                "p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white transition-colors",
                activeTool === "draw" && "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
              )}
              title="Quick Draw Tool"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTool((t) => (t === "text" ? "none" : "text"))}
              className={cn(
                "p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white transition-colors",
                activeTool === "text" && "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
              )}
              title="Add Text Graphic"
            >
              <Type className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={undo}
              disabled={past.length === 0}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 transition-colors"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={future.length === 0}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 transition-colors"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <div className="w-5 h-px bg-zinc-200 dark:bg-zinc-800 my-0.5" />
            <button
              type="button"
              disabled={!selectedLayer}
              onClick={() => {
                if (!selectedLayer) return;
                commitHistory();
                updateLayer(selectedLayer.id, { flipX: !selectedLayer.flipX });
              }}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 transition-colors"
              title="Flip Horizontal"
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!selectedLayer}
              onClick={() => {
                if (!selectedLayer) return;
                commitHistory();
                updateLayer(selectedLayer.id, { flipY: !selectedLayer.flipY });
              }}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 transition-colors"
              title="Flip Vertical"
            >
              <FlipVertical className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!selectedLayer}
              onClick={() => selectedLayer && moveLayerOrder(selectedLayer.id, "up")}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 transition-colors"
              title="Bring Forward"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!selectedLayer}
              onClick={() => selectedLayer && moveLayerOrder(selectedLayer.id, "down")}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 transition-colors"
              title="Send Backward"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!selectedLayer}
              onClick={() => selectedLayer && removeLayer(selectedLayer.id)}
              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-30 mt-auto transition-colors"
              title="Delete Selected"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* 2D Pattern Blueprint Canvas with Graph-Paper Grid */}
          <div className="flex-1 flex flex-col relative bg-[#F3F4F6] dark:bg-zinc-900/50 bg-[linear-gradient(to_right,rgba(0,0,0,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.035)_1px,transparent_1px)] bg-[size:14px_14px]">
            {/* Floating Animated Print Finish Pill (appears smoothly when a layer is selected!) */}
            <AnimatePresence>
              {selectedLayer && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ duration: 0.16 }}
                  className="absolute top-1.5 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-12px)]"
                >
                  <div className="inline-flex items-center gap-0.5 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md p-0.5 rounded-full border border-zinc-200 dark:border-zinc-800 shadow-lg">
                    {(
                      [
                        { id: "none", label: "None" },
                        { id: "puff", label: "Puff" },
                        { id: "embroidery", label: "Embroidery" },
                      ] as const
                    ).map((fin) => (
                      <button
                        key={fin.id}
                        type="button"
                        onClick={() => {
                          commitHistory();
                          updateLayer(selectedLayer.id, { finish: fin.id });
                        }}
                        className={cn(
                          "px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all",
                          activeFinish === fin.id
                            ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-sm"
                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950"
                        )}
                      >
                        {fin.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Interactive SVG Garment Blueprint */}
            <div
              ref={svgRef}
              onDragOver={(e) => {
                e.preventDefault();
                const { svgX, svgY } = clientToSvgCoords(e.clientX, e.clientY);
                const hit = detectZoneAtPoint(svgX, svgY);
                setHoveredDropZone(hit?.id || null);
              }}
              onDragLeave={() => setHoveredDropZone(null)}
              onDrop={(e) => {
                e.preventDefault();
                const { svgX, svgY } = clientToSvgCoords(e.clientX, e.clientY);
                const hit = detectZoneAtPoint(svgX, svgY);
                setHoveredDropZone(null);
                const files = Array.from(e.dataTransfer.files || []);
                if (files.length > 0) {
                  onUploadFiles(files, hit?.id || targetZoneForNext);
                }
              }}
              className={cn(
                "relative w-full select-none overflow-hidden transition-all duration-200",
                isExpanded ? "h-[350px]" : "h-[275px]"
              )}
            >
              <svg
                viewBox="0 0 320 260"
                className="w-full h-full"
                preserveAspectRatio="xMidYMid meet"
              >
                {PATTERN_ZONES.map((zone) => {
                  const isZoneSelected = mapZoneToPatternBox(targetZoneForNext).id === zone.id;
                  const isDropTarget = hoveredDropZone === zone.id;
                  return (
                    <g
                      key={zone.id}
                      onClick={() => handleZoneClick(zone.id)}
                      className="cursor-pointer"
                    >
                      {/* White garment pattern cut piece */}
                      <path
                        d={zone.path}
                        fill={isDropTarget ? "#EEF2FF" : "#FFFFFF"}
                        stroke={
                          isDropTarget
                            ? "#4F46E5"
                            : isZoneSelected
                              ? "#18181B"
                              : "#A1A1AA"
                        }
                        strokeWidth={isDropTarget || isZoneSelected ? "1.2" : "0.9"}
                      />
                      {/* Inner seam allowance dashed stitching */}
                      <path
                        d={zone.innerPath}
                        fill="none"
                        stroke="#D4D4D8"
                        strokeWidth="0.65"
                        strokeDasharray="2 2"
                      />
                      {/* Center fold guideline for Front & Back */}
                      {(zone.id === "full_front" || zone.id === "back") && (
                        <line
                          x1={zone.centerX}
                          y1={zone.y + 18}
                          x2={zone.centerX}
                          y2={zone.y + zone.h - 10}
                          stroke="#E4E4E7"
                          strokeWidth="0.7"
                          strokeDasharray="3 3"
                        />
                      )}
                      {/* Snap Alignment Guides */}
                      {snapGuide?.zoneId === zone.id && snapGuide.x && (
                        <line
                          x1={zone.centerX}
                          y1={zone.y + 6}
                          x2={zone.centerX}
                          y2={zone.y + zone.h - 4}
                          stroke="#4F46E5"
                          strokeWidth="1"
                        />
                      )}
                      {snapGuide?.zoneId === zone.id && snapGuide.y && (
                        <line
                          x1={zone.x + 12}
                          y1={zone.centerY}
                          x2={zone.x + zone.w - 12}
                          y2={zone.centerY}
                          stroke="#4F46E5"
                          strokeWidth="1"
                        />
                      )}
                      {/* Label & Pattern Dimensions */}
                      <text
                        x={zone.x + zone.w - 10}
                        y={zone.y + zone.h - 12}
                        textAnchor="end"
                        fontSize="5.8"
                        fontWeight="800"
                        fill={isDropTarget ? "#4F46E5" : "#52525B"}
                      >
                        {zone.label}
                      </text>
                      <text
                        x={zone.x + zone.w - 10}
                        y={zone.y + zone.h - 6.5}
                        textAnchor="end"
                        fontSize="4.2"
                        fill="#A1A1AA"
                      >
                        {zone.dims}
                      </text>
                    </g>
                  );
                })}

                {/* Neck rib detail bar under Front */}
                <g>
                  <text x="83" y="242" textAnchor="middle" fontSize="5" fontWeight="700" fill="#71717A">
                    Neck rib
                  </text>
                  <rect
                    x="44"
                    y="246"
                    width="78"
                    height="6"
                    fill="#FFFFFF"
                    stroke="#A1A1AA"
                    strokeWidth="0.7"
                  />
                </g>
              </svg>

              {/* Draggable, 8-Handle Resizable & Rotatable Artwork Overlays */}
              {layers
                .filter((l) => l.visible)
                .map((layer) => {
                  const box = mapZoneToPatternBox(layer.zone);
                  const isSelected = layer.id === selectedLayerId;

                  const cxPct = ((box.centerX + layer.x * (box.w * 0.34)) / 320) * 100;
                  const cyPct = ((box.centerY - layer.y * (box.h * 0.34)) / 260) * 100;
                  const sizePct = Math.max(11, Math.min(38, layer.scale * 56));

                  return (
                    <div
                      key={layer.id}
                      onPointerDown={(e) => startDragMove(e, layer)}
                      style={{
                        left: `${cxPct}%`,
                        top: `${cyPct}%`,
                        width: `${sizePct}%`,
                        opacity: layer.opacity,
                        transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                      }}
                      className={cn(
                        "absolute aspect-square cursor-move flex items-center justify-center",
                        isSelected && "ring-1 ring-zinc-900"
                      )}
                    >
                      <img
                        src={layer.fileUrl}
                        alt={layer.name}
                        draggable={false}
                        style={{
                          transform: `scale(${layer.flipX ? -1 : 1}, ${layer.flipY ? -1 : 1})`,
                        }}
                        className="w-full h-full object-contain pointer-events-none"
                      />
                      {isSelected && (
                        <>
                          {/* Top rotation handle */}
                          <div className="absolute -top-5 left-1/2 -translate-x-1/2 flex flex-col items-center">
                            <button
                              type="button"
                              onPointerDown={(e) => startRotate(e, layer)}
                              className="w-4 h-4 rounded-full bg-white border border-zinc-900 flex items-center justify-center shadow cursor-grab"
                              title="Drag to rotate"
                            >
                              <RotateCw className="w-2.5 h-2.5 text-zinc-900" />
                            </button>
                            <div className="w-px h-1.5 bg-zinc-900" />
                          </div>

                          {/* 8-point resize handles */}
                          <span onPointerDown={(e) => startResize(e, layer)} className="absolute -top-1 -left-1 w-2 h-2 bg-white border border-zinc-900 cursor-nwse-resize" />
                          <span onPointerDown={(e) => startResize(e, layer)} className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white border border-zinc-900 cursor-ns-resize" />
                          <span onPointerDown={(e) => startResize(e, layer)} className="absolute -top-1 -right-1 w-2 h-2 bg-white border border-zinc-900 cursor-nesw-resize" />
                          <span onPointerDown={(e) => startResize(e, layer)} className="absolute top-1/2 -translate-y-1/2 -right-1 w-2 h-2 bg-white border border-zinc-900 cursor-ew-resize" />
                          <span onPointerDown={(e) => startResize(e, layer)} className="absolute -bottom-1 -right-1 w-2 h-2 bg-white border border-zinc-900 cursor-nwse-resize" />
                          <span onPointerDown={(e) => startResize(e, layer)} className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white border border-zinc-900 cursor-ns-resize" />
                          <span onPointerDown={(e) => startResize(e, layer)} className="absolute -bottom-1 -left-1 w-2 h-2 bg-white border border-zinc-900 cursor-nesw-resize" />
                          <span onPointerDown={(e) => startResize(e, layer)} className="absolute top-1/2 -translate-y-1/2 -left-1 w-2 h-2 bg-white border border-zinc-900 cursor-ew-resize" />
                        </>
                      )}
                    </div>
                  );
                })}
            </div>

            <div className="px-3 py-1.5 border-t border-zinc-200/80 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 text-[10px] text-zinc-500 flex items-center justify-between">
              <span>Select 2 files in Upload to set Front & Back together</span>
              {selectedLayer && (
                <span className="font-mono font-bold text-zinc-700 dark:text-zinc-300">
                  {Math.round(selectedLayer.scale * 100)}% • {selectedLayer.rotation}°
                </span>
              )}
            </div>
          </div>
        </div>
      ) : subTab === "label" ? (
        /* WOVEN NECK TAG / LABEL DESIGNER (compatible across all garment designs) */
        <div className="p-3 space-y-3 max-h-[340px] overflow-y-auto">
          <input
            ref={tagLogoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            onChange={(e) => handleTagLogoUpload(e.target.files)}
          />

          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold">Woven Neck Tag</div>
              <div className="text-[10px] text-zinc-500">
                Auto-fitted inside collar across all garments
              </div>
            </div>
            <button
              type="button"
              onClick={() => patchNeckLabel({ enabled: !neckLabel.enabled })}
              className={cn(
                "px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 border transition-colors",
                neckLabel.enabled
                  ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-zinc-950"
                  : "bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800"
              )}
            >
              {neckLabel.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              {neckLabel.enabled ? "Visible" : "Hidden"}
            </button>
          </div>

          {/* Live Woven Tag 2D Preview */}
          <div
            className="relative rounded-xl border p-3 flex flex-col items-center justify-center text-center shadow-inner transition-colors"
            style={{
              backgroundColor: neckLabel.bgColor,
              color: neckLabel.textColor,
              borderColor: "rgba(128,128,128,0.28)",
            }}
          >
            <div
              className="w-full rounded-lg border border-dashed px-3 py-2.5 flex flex-col items-center gap-1.5"
              style={{ borderColor: `${neckLabel.textColor}33` }}
            >
              {neckLabel.logoUrl && (
                <img
                  src={neckLabel.logoUrl}
                  alt="Neck tag logo"
                  className="h-7 max-w-[110px] object-contain"
                />
              )}
              <div className="text-sm font-black tracking-[0.22em] uppercase truncate max-w-full">
                {neckLabel.brandName || "BRAND"}
              </div>
              <span
                className="text-[10px] font-bold px-2 py-0.5 border rounded"
                style={{ borderColor: `${neckLabel.textColor}55` }}
              >
                {neckLabel.sizeText || "L"}
              </span>
              <div className="text-[9px] font-semibold tracking-wider opacity-75 truncate max-w-full">
                {neckLabel.careText}
              </div>
            </div>
          </div>

          {/* Tag Logo Upload & Library */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={uploadingTagLogo}
                onClick={() => tagLogoInputRef.current?.click()}
                className="h-7 text-[11px] font-bold flex-1"
              >
                {uploadingTagLogo ? (
                  <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                ) : (
                  <Upload className="w-3 h-3 mr-1.5" />
                )}
                Upload Tag Logo
              </Button>
              {neckLabel.logoUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => patchNeckLabel({ logoUrl: null })}
                  className="h-7 text-[11px] text-red-500 px-2"
                >
                  Remove Logo
                </Button>
              )}
            </div>
            {artworks.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {artworks.slice(0, 8).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => patchNeckLabel({ logoUrl: a.fileUrl, enabled: true })}
                    className={cn(
                      "w-8 h-8 shrink-0 rounded-md border bg-zinc-50 dark:bg-zinc-900 p-0.5 hover:border-indigo-500 transition-colors",
                      neckLabel.logoUrl === a.fileUrl
                        ? "border-indigo-600 ring-1 ring-indigo-600"
                        : "border-zinc-200 dark:border-zinc-700"
                    )}
                    title={`Use ${a.name} as tag logo`}
                  >
                    <img src={a.fileUrl} alt={a.name} className="w-full h-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Colors: Tag Bg & Ink */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase text-zinc-500">Tag Fabric</div>
              <div className="flex items-center gap-1">
                {["#F4F3EF", "#EDE6D6", "#141418", "#27272A"].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      patchNeckLabel({
                        bgColor: hex,
                        textColor:
                          hex === "#141418" || hex === "#27272A" ? "#F4F3EF" : "#141418",
                      })
                    }
                    className={cn(
                      "w-5 h-5 rounded-full border",
                      neckLabel.bgColor.toUpperCase() === hex ? "ring-2 ring-indigo-500" : "border-zinc-300"
                    )}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={neckLabel.bgColor}
                  onChange={(e) => patchNeckLabel({ bgColor: e.target.value })}
                  className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                  title="Custom tag background color"
                />
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase text-zinc-500">Thread / Ink</div>
              <div className="flex items-center gap-1">
                {["#141418", "#FFFFFF", "#B91C1C", "#C59B27"].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => patchNeckLabel({ textColor: hex })}
                    className={cn(
                      "w-5 h-5 rounded-full border",
                      neckLabel.textColor.toUpperCase() === hex ? "ring-2 ring-indigo-500" : "border-zinc-300"
                    )}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={neckLabel.textColor}
                  onChange={(e) => patchNeckLabel({ textColor: e.target.value })}
                  className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                  title="Custom thread color"
                />
              </div>
            </div>
          </div>

          {/* Brand & Size Inputs */}
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2 space-y-1">
              <label className="text-[10px] font-bold uppercase text-zinc-500">Brand Name</label>
              <Input
                value={neckLabel.brandName}
                onChange={(e) => patchNeckLabel({ brandName: e.target.value })}
                placeholder="KNIGHTOS"
                className="h-7 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-zinc-500">Size</label>
              <Input
                value={neckLabel.sizeText}
                onChange={(e) => patchNeckLabel({ sizeText: e.target.value })}
                placeholder="L"
                className="h-7 text-xs text-center font-bold"
              />
            </div>
          </div>

          {/* Quick Size Pills */}
          <div className="flex items-center gap-1">
            {["XS", "S", "M", "L", "XL", "XXL"].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => patchNeckLabel({ sizeText: sz })}
                className={cn(
                  "flex-1 py-1 rounded text-[10px] font-bold border transition-colors",
                  neckLabel.sizeText === sz
                    ? "bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                )}
              >
                {sz}
              </button>
            ))}
          </div>

          {/* Care / Origin text */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-zinc-500">Care / Origin</label>
            <Input
              value={neckLabel.careText}
              onChange={(e) => patchNeckLabel({ careText: e.target.value })}
              placeholder="100% HEAVYWEIGHT COTTON"
              className="h-7 text-xs"
            />
          </div>
        </div>
      ) : (
        /* LAYERS LIST VIEW */
        <div className="p-3 space-y-2 max-h-[290px] overflow-y-auto">
          {layers.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Layers className="w-7 h-7 text-zinc-400 mx-auto" />
              <p className="text-xs text-zinc-500">
                Upload 1 or 2 photos at once to place on Front & Back!
              </p>
            </div>
          ) : (
            [...layers].reverse().map((layer) => (
              <div
                key={layer.id}
                onClick={() => {
                  selectLayer(layer.id);
                  setSubTab("garment");
                }}
                className={cn(
                  "flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer transition-all",
                  layer.id === selectedLayerId
                    ? "border-zinc-900 dark:border-white bg-zinc-100 dark:bg-zinc-900"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                )}
              >
                <img
                  src={layer.fileUrl}
                  alt={layer.name}
                  className="w-9 h-9 rounded object-contain bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate">{layer.name}</div>
                  <div className="text-[10px] text-zinc-500 uppercase">
                    {layer.zone.replace("_", " ")} • {layer.finish || "none"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateLayer(layer.id, { visible: !layer.visible });
                  }}
                  className="p-1 text-zinc-500 hover:text-zinc-900"
                >
                  {layer.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeLayer(layer.id);
                  }}
                  className="p-1 text-red-500 hover:opacity-80"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </motion.div>
  );
}
