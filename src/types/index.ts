/* ────────────────────────────────────────────
 *  DTMS Platform – Core Type Definitions
 * ──────────────────────────────────────────── */

// ── Keyframe ──
export interface Keyframe {
  id: string;
  time: number; // seconds
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  easing: 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'spring';
}

// ── Keyframe Track ──
export interface KeyframeTrack {
  id: string;
  name: string;
  keyframes: Keyframe[];
  duration: number; // total duration in seconds
  playbackMode: 'loop' | 'once' | 'ping-pong';
  enabled: boolean;
}

// ── Pipeline Stage ──
export interface PipelineStage {
  id: string;
  name: string;
  routeId: string; // which route to follow
  speed: number;
  waitTime: number; // seconds to wait at end
  action: 'move' | 'rotate' | 'process' | 'wait';
}

// ── Animation Pipeline ──
export interface AnimationPipeline {
  id: string;
  name: string;
  stages: PipelineStage[];
  loop: boolean;
  enabled: boolean;
}

// ── Placement Animation ──
export interface PlacementAnimation {
  type: 'none' | 'route' | 'rotate' | 'bounce' | 'keyframe' | 'pipeline';
  routeId: string | null;
  speed: number;
  loop: boolean;
  playbackMode: 'loop' | 'once' | 'ping-pong';
  axis: 'x' | 'y' | 'z';
  keyframeTrack?: KeyframeTrack | null;
  pipeline?: AnimationPipeline | null;
}

// ── Data Binding ──
export interface DataBinding {
  bindingKey: string;
}

// ── Process Station ──
export interface ProcessStation {
  id: string;
  name: string;
  stepKey: string;
  durationSec: number;
  actionType: string;
  eventType: string;
  sequenceAction: string;
  animationSource: string;
  transitionSec: number;
  x: number;
  y: number;
  z: number;
  toolAsset: string;
  tableColumnsText: string;
  tableTemplateText: string;
  toolLabel: string;
  metricLabel: string;
  statusLabel: string;
  showTool: boolean;
  sourcePlacementId: string | null;
  targetPlacementId: string | null;
}

// ── Process Config ──
export interface ProcessConfig {
  enabled: boolean;
  type: 'line-flow' | 'robot-pick-place';
  sequencerMode: string;
  routeId: string | null;
  cycleTimeSec: number;
  productLabel: string;
  previewMode?: string;
  previewStepSec?: number;
  description: string;
  displayMode: string;
  stations: ProcessStation[];
}

// ── Placement ──
export interface Placement {
  id: string;
  assetId: string;
  assetName: string;
  group: string;
  kind?: string;
  proceduralType?: string | null;
  path: string;
  label: string;
  labelOffsetY: number;
  floor: number;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  scale: number;
  animation: PlacementAnimation;
  dataBinding: DataBinding;
  process: ProcessConfig;
}

// ── Structure ──
export interface Structure {
  id: string;
  type: string;
  style?: string;
  floor: number;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  height?: number;
  thickness?: number;
}

// ── Zone ──
export interface Zone {
  id: string;
  name: string;
  floor: number;
  color: string;
  x: number;
  z: number;
  width: number;
  depth: number;
}

// ── Route Point ──
export interface RoutePoint {
  x: number;
  y: number;
  z: number;
}

// ── Safety Route ──
export interface SafetyRoute {
  id: string;
  name: string;
  floor: number;
  color: string;
  type?: string;
  points: RoutePoint[];
}

// ── Animation Route ──
export interface AnimationRoute {
  id: string;
  name: string;
  floor: number;
  color: string;
  type?: string;
  points: RoutePoint[];
}

// ── Building ──
export interface Building {
  id: string;
  name: string;
  labelText?: string;
  position: [number, number, number];
  width: number;
  depth: number;
  floors: number;
  floorHeight: number;
  wallThickness: number;
  roofType: string;
  facadePreset: string;
  floorMaterial: string;
  showExteriorWalls?: boolean;
  structures: Structure[];
  zones: Zone[];
  safetyRoutes: SafetyRoute[];
  animationRoutes: AnimationRoute[];
  placements: Placement[];
}

// ── Scenario Trigger ──
export interface ScenarioTrigger {
  sourceType: string;
  sourcePlacementId: string | null;
  sourceBindingKey: string;
  sourceLabel: string;
}

// ── Scenario Target ──
export interface ScenarioTarget {
  placementId: string | null;
  bindingKey: string;
  label: string;
}

// ── Scenario Scope ──
export interface ScenarioScope {
  zoneId: string | null;
  primaryRouteId: string | null;
  routeIds: string[];
  highlightedPlacementIds: string[];
}

// ── Scenario Effects ──
export interface ScenarioEffects {
  showFire3D: boolean;
  showSmoke3D: boolean;
  showCollapse3D: boolean;
  highlightRoutes: boolean;
  showAlertBanner: boolean;
  flashWarningLight: boolean;
  resourceMode: string;
  resourcePreset: string;
  fireAsset: string;
  smokeAsset: string;
}

// ── Scenario Runtime ──
export interface ScenarioRuntime {
  severity: string;
  statusLabel: string;
  message: string;
}

// ── Scenario ──
export interface Scenario {
  id: string;
  name: string;
  type: 'fire' | 'smoke';
  buildingId: string;
  floor: number;
  description: string;
  trigger: ScenarioTrigger;
  target: ScenarioTarget;
  scope: ScenarioScope;
  effects: ScenarioEffects;
  runtime: ScenarioRuntime;
}

// ── Plan ──
export interface Plan {
  visualPreset: string;
  groundPreset: string;
  buildingCount: number;
  buildings: Building[];
  scenarios: Scenario[];
}

// ── Asset ──
export interface Asset {
  id: string;
  group: string;
  name: string;
  path: string;
  defaultScale: number;
  labelOffsetY: number;
  legacyIds: string[];
  kind?: string;
  proceduralType?: string;
}

// ── Asset Group ──
export interface AssetGroup {
  id: string;
  name: string;
}

// ── Saved Project ──
export interface SavedProject {
  id: string;
  name: string;
  updatedAt: string;
  plan: Plan;
  view: {
    selectedBuildingId: string;
    selectedFloor: number;
  };
  isDeployed: boolean;
}
