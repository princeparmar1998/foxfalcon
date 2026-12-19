export type PrintZoneId =
  | "front_chest"
  | "full_front"
  | "back"
  | "upper_back"
  | "left_sleeve"
  | "right_sleeve";

export interface PrintZoneConfig {
  id: PrintZoneId;
  label: string;
  /** Normalized ray origin relative to garment bounding box center (in model-height units) */
  rayOrigin: [number, number, number];
  /** Normalized ray direction toward surface */
  rayDir: [number, number, number];
  /** Max movement range around zone center on the garment surface */
  maxOffsetX: number;
  maxOffsetY: number;
  /** Base decal scale (as fraction of garment height) */
  defaultScale: number;
  /** Camera preset to jump to when editing this zone */
  cameraView: CameraViewPreset;
}

export type CameraViewPreset = "front" | "back" | "left" | "right" | "iso";

export type FabricTypeId =
  | "cotton-jersey"
  | "heavyweight-cotton"
  | "vintage-wash"
  | "acid-wash"
  | "french-terry"
  | "fleece"
  | "twill"
  | "ribbed";

export interface FabricPreset {
  id: FabricTypeId;
  name: string;
  gsm: string;
  roughness: number;
  metalness: number;
  bumpScale: number;
  sheen: number;
  washContrast: number;
}

export type LightingPresetId =
  | "softbox"
  | "window"
  | "venetian"
  | "palm"
  | "daylight"
  | "dramatic";

export type BackgroundPresetId =
  | "studio-dark"
  | "studio-white"
  | "studio-grey"
  | "studio-beige"
  | "concrete"
  | "minimal"
  | "custom";

export type AnimationTypeId = "none" | "turn" | "wind" | "walk" | "knit" | "custom";

export interface StudioMaterialConfig {
  roughness: number;
  bumpScale: number;
  sheen: number;
  washIntensity: number;
}

export interface StudioLightingConfig {
  preset: LightingPresetId;
  intensity: number;
  ambientIntensity: number;
  exposure: number;
  shadowSoftness: number;
}

export interface StudioBackgroundConfig {
  preset: BackgroundPresetId;
  customColor: string;
}

export interface StudioCameraConfig {
  view: CameraViewPreset;
  fov: number;
  autoRotate: boolean;
}

export interface StudioAnimationConfig {
  type: AnimationTypeId;
  duration: number; // seconds
  fps: number;
  speed: number;
  cameraOrbit: boolean;
}

export interface ArtworkLayerState {
  id: string;
  assetId: string;
  name: string;
  fileUrl: string;
  mimeType: string;
  zone: PrintZoneId;
  x: number; // -1 to 1 within zone
  y: number; // -1 to 1 within zone
  scale: number; // 0.08 to 1.2
  rotation: number; // -180 to 180 deg
  opacity: number; // 0 to 1
  flipX: boolean;
  flipY: boolean;
  zIndex: number;
  visible: boolean;
}

export interface StudioGarmentDTO {
  id: string;
  name: string;
  slug: string;
  gender: string;
  category: string;
  modelUrl: string;
  thumbnailUrl?: string | null;
  defaultColor: string;
  defaultFabric: string;
  printZones: {
    scaleMultiplier?: [number, number, number];
    zones: PrintZoneConfig[];
  };
  isActive: boolean;
}

export interface StudioProjectDTO {
  id: string;
  name: string;
  garmentId: string;
  garment?: StudioGarmentDTO;
  garmentColor: string;
  fabricType: FabricTypeId;
  materialConfig?: StudioMaterialConfig | null;
  lightingConfig?: StudioLightingConfig | null;
  backgroundConfig?: StudioBackgroundConfig | null;
  cameraConfig?: StudioCameraConfig | null;
  animationConfig?: StudioAnimationConfig | null;
  thumbnailUrl?: string | null;
  layers?: Array<{
    id: string;
    assetId: string;
    name: string;
    zone: PrintZoneId;
    x: number;
    y: number;
    scale: number;
    rotation: number;
    opacity: number;
    flipX: boolean;
    flipY: boolean;
    zIndex: number;
    visible: boolean;
    asset: {
      id: string;
      name: string;
      fileUrl: string;
      mimeType: string;
    };
  }>;
  updatedAt: string;
}

export const FABRIC_PRESETS: FabricPreset[] = [
  { id: "cotton-jersey", name: "Cotton Jersey", gsm: "220 GSM", roughness: 0.85, metalness: 0.0, bumpScale: 0.018, sheen: 0.12, washContrast: 0 },
  { id: "heavyweight-cotton", name: "Heavyweight Cotton", gsm: "320 GSM", roughness: 0.9, metalness: 0.0, bumpScale: 0.03, sheen: 0.08, washContrast: 0 },
  { id: "vintage-wash", name: "Vintage Wash", gsm: "280 GSM", roughness: 0.92, metalness: 0.0, bumpScale: 0.025, sheen: 0.05, washContrast: 0.25 },
  { id: "acid-wash", name: "Acid Wash", gsm: "300 GSM", roughness: 0.94, metalness: 0.0, bumpScale: 0.035, sheen: 0.04, washContrast: 0.45 },
  { id: "french-terry", name: "French Terry", gsm: "400 GSM", roughness: 0.88, metalness: 0.0, bumpScale: 0.04, sheen: 0.15, washContrast: 0 },
  { id: "fleece", name: "Brushed Fleece", gsm: "450 GSM", roughness: 0.96, metalness: 0.0, bumpScale: 0.045, sheen: 0.2, washContrast: 0 },
  { id: "twill", name: "Heavy Twill", gsm: "340 GSM", roughness: 0.78, metalness: 0.02, bumpScale: 0.028, sheen: 0.22, washContrast: 0 },
  { id: "ribbed", name: "Ribbed Knit", gsm: "260 GSM", roughness: 0.82, metalness: 0.0, bumpScale: 0.05, sheen: 0.18, washContrast: 0 },
];

export const GARMENT_COLOR_PRESETS = [
  { name: "Jet Black", hex: "#111114" },
  { name: "Optic White", hex: "#F5F5F5" },
  { name: "Vintage Cream", hex: "#E8E0D2" },
  { name: "Heather Grey", hex: "#8B8E94" },
  { name: "Deep Navy", hex: "#17253B" },
  { name: "Espresso Brown", hex: "#4A3528" },
  { name: "Olive Drab", hex: "#4C583E" },
  { name: "Burgundy", hex: "#5C1B24" },
];

export const DEFAULT_LIGHTING_CONFIG: StudioLightingConfig = {
  preset: "softbox",
  intensity: 1.4,
  ambientIntensity: 0.75,
  exposure: 1.05,
  shadowSoftness: 0.6,
};

export const DEFAULT_BACKGROUND_CONFIG: StudioBackgroundConfig = {
  preset: "studio-dark",
  customColor: "#141418",
};

export const DEFAULT_CAMERA_CONFIG: StudioCameraConfig = {
  view: "front",
  fov: 38,
  autoRotate: false,
};

export const DEFAULT_ANIMATION_CONFIG: StudioAnimationConfig = {
  type: "none",
  duration: 4,
  fps: 30,
  speed: 1,
  cameraOrbit: false,
};
