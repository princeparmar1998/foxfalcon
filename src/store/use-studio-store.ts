import { create } from "zustand";
import {
  ArtworkLayerState,
  BackgroundPresetId,
  CameraViewPreset,
  DEFAULT_ANIMATION_CONFIG,
  DEFAULT_BACKGROUND_CONFIG,
  DEFAULT_CAMERA_CONFIG,
  DEFAULT_LIGHTING_CONFIG,
  DEFAULT_NECK_LABEL,
  FABRIC_PRESETS,
  FabricTypeId,
  LightingPresetId,
  PrintZoneId,
  StudioAnimationConfig,
  StudioBackgroundConfig,
  StudioCameraConfig,
  StudioGarmentDTO,
  StudioLightingConfig,
  StudioMaterialConfig,
  StudioProjectDTO,
} from "@/lib/studio/types";

interface StudioSnapshot {
  garmentColor: string;
  fabricType: FabricTypeId;
  materialConfig: StudioMaterialConfig;
  layers: ArtworkLayerState[];
}

interface StudioState {
  projectId: string | null;
  projectName: string;
  garments: StudioGarmentDTO[];
  activeGarment: StudioGarmentDTO | null;

  garmentColor: string;
  fabricType: FabricTypeId;
  materialConfig: StudioMaterialConfig;
  lightingConfig: StudioLightingConfig;
  backgroundConfig: StudioBackgroundConfig;
  cameraConfig: StudioCameraConfig;
  animationConfig: StudioAnimationConfig;

  layers: ArtworkLayerState[];
  selectedLayerId: string | null;
  isPlaying: boolean;
  animationProgress: number; // 0..1

  past: StudioSnapshot[];
  future: StudioSnapshot[];
  isDirty: boolean;

  setGarments: (garments: StudioGarmentDTO[]) => void;
  selectGarment: (garment: StudioGarmentDTO, preserveLayers?: boolean) => void;
  setProjectMeta: (id: string | null, name: string) => void;
  setGarmentColor: (color: string, recordHistory?: boolean) => void;
  setFabricType: (fabric: FabricTypeId) => void;
  updateMaterialConfig: (patch: Partial<StudioMaterialConfig>) => void;
  updateLightingConfig: (patch: Partial<StudioLightingConfig>) => void;
  updateBackgroundConfig: (patch: Partial<StudioBackgroundConfig>) => void;
  updateCameraConfig: (patch: Partial<StudioCameraConfig>) => void;
  updateAnimationConfig: (patch: Partial<StudioAnimationConfig>) => void;
  setIsPlaying: (playing: boolean) => void;
  setAnimationProgress: (p: number) => void;

  addLayer: (layer: Omit<ArtworkLayerState, "zIndex">) => void;
  updateLayer: (id: string, patch: Partial<ArtworkLayerState>, recordHistory?: boolean) => void;
  removeLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  moveLayerOrder: (id: string, dir: "up" | "down") => void;
  selectLayer: (id: string | null) => void;
  commitHistory: () => void;

  undo: () => void;
  redo: () => void;
  loadProject: (project: StudioProjectDTO) => void;
  markSaved: (id: string, name: string) => void;
}

const DEFAULT_MAT: StudioMaterialConfig = {
  roughness: 0.85,
  bumpScale: 0.018,
  sheen: 0.12,
  washIntensity: 0,
  wrinkles: "subtle",
  neckLabel: DEFAULT_NECK_LABEL,
};

function takeSnapshot(state: StudioState): StudioSnapshot {
  return {
    garmentColor: state.garmentColor,
    fabricType: state.fabricType,
    materialConfig: { ...state.materialConfig },
    layers: state.layers.map((l) => ({ ...l })),
  };
}

export const useStudioStore = create<StudioState>((set, get) => ({
  projectId: null,
  projectName: "Untitled Streetwear Drop",
  garments: [],
  activeGarment: null,

  garmentColor: "#111114",
  fabricType: "cotton-jersey",
  materialConfig: DEFAULT_MAT,
  lightingConfig: DEFAULT_LIGHTING_CONFIG,
  backgroundConfig: DEFAULT_BACKGROUND_CONFIG,
  cameraConfig: DEFAULT_CAMERA_CONFIG,
  animationConfig: DEFAULT_ANIMATION_CONFIG,

  layers: [],
  selectedLayerId: null,
  isPlaying: false,
  animationProgress: 0,

  past: [],
  future: [],
  isDirty: false,

  setGarments: (garments) => {
    const current = get().activeGarment;
    set({
      garments,
      ...(current ? {} : garments[0]
        ? {
            activeGarment: garments[0],
            garmentColor: garments[0].defaultColor || "#111114",
            fabricType: (garments[0].defaultFabric as FabricTypeId) || "cotton-jersey",
          }
        : {}),
    });
  },

  selectGarment: (garment, preserveLayers = true) => {
    const state = get();
    const preset = FABRIC_PRESETS.find((f) => f.id === garment.defaultFabric) || FABRIC_PRESETS[0];
    set({
      past: [...state.past.slice(-39), takeSnapshot(state)],
      future: [],
      activeGarment: garment,
      garmentColor: preserveLayers ? state.garmentColor : garment.defaultColor,
      fabricType: preserveLayers ? state.fabricType : (preset.id as FabricTypeId),
      materialConfig: preserveLayers
        ? state.materialConfig
        : {
            roughness: preset.roughness,
            bumpScale: preset.bumpScale,
            sheen: preset.sheen,
            washIntensity: preset.washContrast,
            wrinkles: "subtle",
            neckLabel: state.materialConfig.neckLabel || DEFAULT_NECK_LABEL,
          },
      layers: preserveLayers ? state.layers : [],
      selectedLayerId: preserveLayers ? state.selectedLayerId : null,
      isDirty: true,
    });
  },

  setProjectMeta: (id, name) => set({ projectId: id, projectName: name, isDirty: true }),

  commitHistory: () => {
    const state = get();
    set({
      past: [...state.past.slice(-39), takeSnapshot(state)],
      future: [],
    });
  },

  setGarmentColor: (color, recordHistory = true) => {
    const state = get();
    set({
      ...(recordHistory ? { past: [...state.past.slice(-39), takeSnapshot(state)], future: [] } : {}),
      garmentColor: color,
      isDirty: true,
    });
  },

  setFabricType: (fabric) => {
    const state = get();
    const preset = FABRIC_PRESETS.find((f) => f.id === fabric) || FABRIC_PRESETS[0];
    set({
      past: [...state.past.slice(-39), takeSnapshot(state)],
      future: [],
      fabricType: fabric,
      materialConfig: {
        ...state.materialConfig,
        roughness: preset.roughness,
        bumpScale: preset.bumpScale,
        sheen: preset.sheen,
        washIntensity: preset.washContrast,
      },
      isDirty: true,
    });
  },

  updateMaterialConfig: (patch) =>
    set((s) => ({
      materialConfig: { ...s.materialConfig, ...patch },
      isDirty: true,
    })),

  updateLightingConfig: (patch) =>
    set((s) => ({
      lightingConfig: { ...s.lightingConfig, ...patch },
      isDirty: true,
    })),

  updateBackgroundConfig: (patch) =>
    set((s) => ({
      backgroundConfig: { ...s.backgroundConfig, ...patch },
      isDirty: true,
    })),

  updateCameraConfig: (patch) =>
    set((s) => ({
      cameraConfig: { ...s.cameraConfig, ...patch },
      isDirty: true,
    })),

  updateAnimationConfig: (patch) =>
    set((s) => ({
      animationConfig: { ...s.animationConfig, ...patch },
      isPlaying: patch.type !== undefined ? patch.type !== "none" : s.isPlaying,
      isDirty: true,
    })),

  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setAnimationProgress: (p) => set({ animationProgress: p }),

  addLayer: (layer) => {
    const state = get();
    const newLayer: ArtworkLayerState = {
      ...layer,
      zIndex: state.layers.length,
    };
    const zoneCam: Record<PrintZoneId, CameraViewPreset> = {
      front_chest: "front",
      full_front: "front",
      back: "back",
      upper_back: "back",
      left_sleeve: "right",
      right_sleeve: "left",
    };
    set({
      past: [...state.past.slice(-39), takeSnapshot(state)],
      future: [],
      layers: [...state.layers, newLayer],
      selectedLayerId: newLayer.id,
      cameraConfig: {
        ...state.cameraConfig,
        view: zoneCam[newLayer.zone] || state.cameraConfig.view,
      },
      isDirty: true,
    });
  },

  updateLayer: (id, patch, recordHistory = false) => {
    const state = get();
    set({
      ...(recordHistory ? { past: [...state.past.slice(-39), takeSnapshot(state)], future: [] } : {}),
      layers: state.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      isDirty: true,
    });
  },

  removeLayer: (id) => {
    const state = get();
    const nextLayers = state.layers
      .filter((l) => l.id !== id)
      .map((l, idx) => ({ ...l, zIndex: idx }));
    set({
      past: [...state.past.slice(-39), takeSnapshot(state)],
      future: [],
      layers: nextLayers,
      selectedLayerId: state.selectedLayerId === id ? (nextLayers[0]?.id ?? null) : state.selectedLayerId,
      isDirty: true,
    });
  },

  duplicateLayer: (id) => {
    const state = get();
    const target = state.layers.find((l) => l.id === id);
    if (!target) return;
    const copy: ArtworkLayerState = {
      ...target,
      id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${target.name} Copy`,
      x: Math.min(0.8, target.x + 0.1),
      y: Math.max(-0.8, target.y - 0.1),
      zIndex: state.layers.length,
    };
    set({
      past: [...state.past.slice(-39), takeSnapshot(state)],
      future: [],
      layers: [...state.layers, copy],
      selectedLayerId: copy.id,
      isDirty: true,
    });
  },

  moveLayerOrder: (id, dir) => {
    const state = get();
    const idx = state.layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const swapIdx = dir === "up" ? idx + 1 : idx - 1;
    if (swapIdx < 0 || swapIdx >= state.layers.length) return;
    const copy = [...state.layers];
    [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
    set({
      past: [...state.past.slice(-39), takeSnapshot(state)],
      future: [],
      layers: copy.map((l, i) => ({ ...l, zIndex: i })),
      isDirty: true,
    });
  },

  selectLayer: (id) => set({ selectedLayerId: id }),

  undo: () => {
    const state = get();
    if (state.past.length === 0) return;
    const previous = state.past[state.past.length - 1];
    const currentSnap = takeSnapshot(state);
    set({
      ...previous,
      past: state.past.slice(0, -1),
      future: [currentSnap, ...state.future.slice(0, 39)],
      isDirty: true,
    });
  },

  redo: () => {
    const state = get();
    if (state.future.length === 0) return;
    const next = state.future[0];
    const currentSnap = takeSnapshot(state);
    set({
      ...next,
      past: [...state.past.slice(-39), currentSnap],
      future: state.future.slice(1),
      isDirty: true,
    });
  },

  loadProject: (project) => {
    const garments = get().garments;
    const matchedGarment =
      project.garment || garments.find((g) => g.id === project.garmentId) || garments[0] || null;
    const mappedLayers: ArtworkLayerState[] = (project.layers || []).map((l, i) => ({
      id: l.id,
      assetId: l.assetId,
      name: l.name,
      fileUrl: l.asset.fileUrl,
      mimeType: l.asset.mimeType,
      zone: l.zone,
      x: l.x,
      y: l.y,
      scale: l.scale,
      rotation: l.rotation,
      opacity: l.opacity,
      flipX: l.flipX,
      flipY: l.flipY,
      zIndex: l.zIndex ?? i,
      visible: l.visible,
    }));

    set({
      projectId: project.id,
      projectName: project.name,
      activeGarment: matchedGarment,
      garmentColor: project.garmentColor || "#111114",
      fabricType: (project.fabricType as FabricTypeId) || "cotton-jersey",
      materialConfig: project.materialConfig || DEFAULT_MAT,
      lightingConfig: project.lightingConfig || DEFAULT_LIGHTING_CONFIG,
      backgroundConfig: project.backgroundConfig || DEFAULT_BACKGROUND_CONFIG,
      cameraConfig: project.cameraConfig || DEFAULT_CAMERA_CONFIG,
      animationConfig: project.animationConfig || DEFAULT_ANIMATION_CONFIG,
      layers: mappedLayers,
      selectedLayerId: mappedLayers[0]?.id ?? null,
      past: [],
      future: [],
      isDirty: false,
      isPlaying: (project.animationConfig?.type || "none") !== "none",
    });
  },

  markSaved: (id, name) => set({ projectId: id, projectName: name, isDirty: false }),
}));

export function getBackgroundColors(preset: BackgroundPresetId, customColor: string) {
  switch (preset) {
    case "studio-white":
      return { bg: "#F4F4F6", floor: "#E7E7EC", grid: "#D4D4DC", isDark: false };
    case "studio-grey":
      return { bg: "#3B3E45", floor: "#2E3138", grid: "#4A4E58", isDark: true };
    case "studio-beige":
      return { bg: "#E4DCCF", floor: "#D6CCB9", grid: "#C5B9A3", isDark: false };
    case "concrete":
      return { bg: "#6E7075", floor: "#5B5D62", grid: "#7D7F85", isDark: true };
    case "minimal":
      return { bg: "#FAFAFA", floor: "#F0F0F2", grid: "#E4E4E8", isDark: false };
    case "custom":
      return { bg: customColor || "#141418", floor: customColor || "#141418", grid: "#2E2E38", isDark: true };
    case "studio-dark":
    default:
      return { bg: "#0E0E12", floor: "#09090C", grid: "#1F2028", isDark: true };
  }
}

export function getLightingLabel(id: LightingPresetId) {
  const map: Record<LightingPresetId, string> = {
    softbox: "Softbox Studio",
    window: "Window Light",
    venetian: "Venetian Blinds",
    palm: "Palm Leaves",
    daylight: "Natural Daylight",
    dramatic: "Dramatic Rim",
  };
  return map[id] || id;
}
