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

export type CameraViewPreset = "front" | "back" | "left" | "right" | "iso" | "neck";

export type FabricTypeId =
  | "cotton-jersey"
  | "heavyweight-cotton"
  | "vintage-wash"
  | "acid-wash"
  | "french-terry"
  | "fleece"
  | "twill"
  | "ribbed"
  | "waffle-knit";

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
  | "custom"
  | "image";

export type AnimationTypeId = "none" | "turn" | "wind" | "walk" | "knit" | "custom";

export interface StudioNeckLabelConfig {
  enabled: boolean;
  bgColor: string;
  textColor: string;
  brandName: string;
  sizeText: string;
  careText: string;
  logoUrl?: string | null;
}

export interface StudioMaterialConfig {
  roughness: number;
  bumpScale: number;
  sheen: number;
  washIntensity: number;
  wrinkles?: "none" | "subtle" | "strong";
  neckLabel?: StudioNeckLabelConfig;
}

export const DEFAULT_NECK_LABEL: StudioNeckLabelConfig = {
  enabled: true,
  bgColor: "#F4F3EF",
  textColor: "#141418",
  brandName: "KNIGHTOS",
  sizeText: "L",
  careText: "100% HEAVYWEIGHT COTTON",
  logoUrl: null,
};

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
  customImageUrl?: string;
}

export const DEMO_BACKGROUNDS: { id: string; label: string; url: string }[] = [
  { id: "sunset-loft", label: "Sunset Loft", url: "/studio-bgs/sunset-loft.jpg" },
  { id: "industrial-brick", label: "Brick Wall", url: "/studio-bgs/industrial-brick.jpg" },
  { id: "neon-cyber", label: "Neon Studio", url: "/studio-bgs/neon-cyber.jpg" },
  { id: "gallery-plaster", label: "Gallery Arch", url: "/studio-bgs/gallery-plaster.jpg" },
  { id: "midnight-runway", label: "Runway Beam", url: "/studio-bgs/midnight-runway.jpg" },
];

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
  finish?: "none" | "puff" | "embroidery";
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
  { id: "cotton-jersey", name: "Cotton Jersey", gsm: "220 GSM", roughness: 0.87, metalness: 0.0, bumpScale: 0.022, sheen: 0.24, washContrast: 0 },
  { id: "heavyweight-cotton", name: "Heavyweight Cotton", gsm: "320 GSM", roughness: 0.93, metalness: 0.0, bumpScale: 0.036, sheen: 0.18, washContrast: 0 },
  { id: "vintage-wash", name: "Vintage Wash", gsm: "280 GSM", roughness: 0.94, metalness: 0.0, bumpScale: 0.032, sheen: 0.14, washContrast: 0.3 },
  { id: "acid-wash", name: "Acid Wash", gsm: "300 GSM", roughness: 0.95, metalness: 0.0, bumpScale: 0.038, sheen: 0.12, washContrast: 0.5 },
  { id: "french-terry", name: "French Terry", gsm: "400 GSM", roughness: 0.89, metalness: 0.0, bumpScale: 0.042, sheen: 0.42, washContrast: 0 },
  { id: "fleece", name: "Brushed Fleece", gsm: "450 GSM", roughness: 0.97, metalness: 0.0, bumpScale: 0.044, sheen: 0.74, washContrast: 0 },
  { id: "twill", name: "Heavy Twill", gsm: "340 GSM", roughness: 0.70, metalness: 0.0, bumpScale: 0.034, sheen: 0.38, washContrast: 0 },
  { id: "ribbed", name: "Ribbed Knit", gsm: "260 GSM", roughness: 0.82, metalness: 0.0, bumpScale: 0.052, sheen: 0.36, washContrast: 0 },
  { id: "waffle-knit", name: "Honeycomb Waffle", gsm: "300 GSM", roughness: 0.86, metalness: 0.0, bumpScale: 0.056, sheen: 0.32, washContrast: 0 },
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
  preset: "window",
  intensity: 1.35,
  ambientIntensity: 0.78,
  exposure: 1.08,
  shadowSoftness: 0.65,
};

export const DEFAULT_BACKGROUND_CONFIG: StudioBackgroundConfig = {
  preset: "studio-grey",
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
