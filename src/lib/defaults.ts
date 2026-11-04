import type { Building, Plan, Placement, Scenario, ProcessConfig, PlacementAnimation } from '@/types';
import { OBJECT_LIBRARY_BY_ID } from './catalog';
import { SPACING } from './constants';

export function positionByIndex(index: number, count: number): [number, number, number] {
  return [(index - (count - 1) / 2) * SPACING, 0, 0];
}

export function toBindingKeyBase(asset: { path?: string; name?: string }): string {
  const filename = asset?.path?.split('/').pop()?.replace(/\.[^.]+$/, '') || asset?.name || 'object';
  return (
    filename
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'object'
  );
}

export function makeUniqueBindingKey(existingPlacements: Placement[], baseKey: string): string {
  const usedKeys = new Set(
    (existingPlacements || []).map((p) => p?.dataBinding?.bindingKey).filter(Boolean),
  );
  if (!usedKeys.has(baseKey)) return baseKey;
  let index = 1;
  while (usedKeys.has(`${baseKey}_${index}`)) index += 1;
  return `${baseKey}_${index}`;
}

export function createBuilding(index: number, count: number): Building {
  return {
    id: `B${index + 1}`,
    name: `공장 ${index + 1}`,
    labelText: `공장 ${index + 1}`,
    position: positionByIndex(index, count),
    width: 40,
    depth: 24,
    floors: 3,
    floorHeight: 4,
    wallThickness: 0.3,
    roofType: 'flat',
    facadePreset: 'set1',
    floorMaterial: 'slate',
    showExteriorWalls: true,
    structures: [],
    zones: [],
    safetyRoutes: [],
    animationRoutes: [],
    placements: [],
  };
}

export function buildSafetyEventDefaults(type: 'fire' | 'smoke' = 'fire') {
  const isFire = type === 'fire';
  const isSmoke = type === 'smoke';

  return {
    type,
    trigger: {
      sourceType: 'event-payload',
      sourcePlacementId: null,
      sourceBindingKey: '',
      sourceLabel: '',
    },
    target: {
      placementId: null,
      bindingKey: '',
      label: '',
    },
    effects: {
      showFire3D: isFire,
      showSmoke3D: isSmoke,
      showCollapse3D: false,
      highlightRoutes: true,
      showAlertBanner: true,
      flashWarningLight: isFire,
      resourceMode: 'animated-glb',
      resourcePreset: isFire ? 'fire-only' : 'smoke-only',
      fireAsset: '/assets/effects/fire_animation.glb',
      smokeAsset: '/assets/effects/smoke_animation.glb',
    },
    runtime: {
      severity: isFire ? 'high' : 'medium',
      statusLabel: isFire ? '화재 경보' : '연기 경보',
      message: '',
    },
  };
}

const defaultAnimation: PlacementAnimation = {
  type: 'none',
  routeId: null,
  speed: 1,
  loop: true,
  playbackMode: 'loop',
  axis: 'y',
};

const defaultProcess: ProcessConfig = {
  enabled: false,
  type: 'line-flow',
  sequencerMode: 'process-driven',
  routeId: null,
  cycleTimeSec: 8,
  productLabel: 'Product',
  description: '',
  displayMode: 'rule-based',
  stations: [],
};

export function normalizeBuilding(building: Partial<Building>, index: number, count: number): Building {
  const existingPlacements = building.placements || [];
  const usedBindingKeys = new Set<string>();

  return {
    ...createBuilding(index, count),
    ...building,
    structures: building.structures || [],
    zones: building.zones || [],
    safetyRoutes: building.safetyRoutes || (building as any).routes || [],
    animationRoutes: building.animationRoutes || [],
    placements: existingPlacements.map((placement) => {
      const resolvedAsset = OBJECT_LIBRARY_BY_ID[placement.assetId] || null;
      const rawProcess: ProcessConfig = {
        ...defaultProcess,
        ...(placement.process || {}),
      };
      const incomingBindingKey = placement.dataBinding?.bindingKey || '';
      const bindingKey =
        incomingBindingKey ||
        (() => {
          const baseKey = toBindingKeyBase({
            path: resolvedAsset?.path || placement.path,
            name: resolvedAsset?.name || placement.assetName,
          });
          let nextKey = baseKey;
          let duplicateIndex = 1;
          while (usedBindingKeys.has(nextKey)) {
            nextKey = `${baseKey}_${duplicateIndex}`;
            duplicateIndex += 1;
          }
          return nextKey;
        })();
      usedBindingKeys.add(bindingKey);

      return {
        ...placement,
        assetId: resolvedAsset?.id || placement.assetId,
        assetName: resolvedAsset?.name || placement.assetName,
        group: resolvedAsset?.group || placement.group,
        path: resolvedAsset?.path || placement.path,
        labelOffsetY:
          resolvedAsset && (placement.labelOffsetY === undefined || placement.labelOffsetY === null)
            ? resolvedAsset.labelOffsetY || 0
            : placement.labelOffsetY || 0,
        animation: {
          ...defaultAnimation,
          ...(placement.animation || {}),
        },
        dataBinding: {
          ...(placement.dataBinding || {}),
          bindingKey,
        },
        process: {
          ...rawProcess,
          enabled: rawProcess.enabled || (rawProcess.stations || []).length > 0,
        },
      };
    }),
  };
}

export const initialPlan: Plan = {
  visualPreset: 'industrial',
  groundPreset: 'none',
  buildingCount: 1,
  buildings: [createBuilding(0, 1)],
  scenarios: [],
};

export function normalizePlan(rawPlan: Partial<Plan> | null): Plan {
  const buildingCount = rawPlan?.buildingCount || rawPlan?.buildings?.length || 1;
  const buildings = (rawPlan?.buildings || [createBuilding(0, buildingCount)]).map((building, index) =>
    normalizeBuilding(building, index, buildingCount),
  );

  return {
    ...initialPlan,
    ...(rawPlan || {}),
    buildingCount,
    buildings,
    scenarios: (rawPlan?.scenarios || []).map((scenario, index) => {
      const defaults = buildSafetyEventDefaults(scenario.type || 'fire');
      return {
        id: scenario.id || `scenario-${index + 1}`,
        name: scenario.name || `${defaults.type === 'fire' ? '화재' : '연기'} 이벤트 ${index + 1}`,
        type: defaults.type,
        buildingId: scenario.buildingId || buildings[0]?.id || 'B1',
        floor: scenario.floor || 1,
        description: scenario.description || '',
        trigger: { ...defaults.trigger, ...(scenario.trigger || {}) },
        target: { ...defaults.target, ...(scenario.target || {}) },
        scope: {
          zoneId: scenario.scope?.zoneId ?? null,
          primaryRouteId: scenario.scope?.primaryRouteId ?? null,
          routeIds: scenario.scope?.routeIds ?? [],
          highlightedPlacementIds: scenario.scope?.highlightedPlacementIds ?? [],
        },
        effects: { ...defaults.effects, ...(scenario.effects || {}) },
        runtime: { ...defaults.runtime, ...(scenario.runtime || {}) },
      } as Scenario;
    }),
  };
}
