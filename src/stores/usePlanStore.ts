import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Plan, Building, Placement, Scenario } from '@/types';
import {
  initialPlan,
  normalizePlan,
  normalizeBuilding,
  createBuilding,
  buildSafetyEventDefaults,
  toBindingKeyBase,
  makeUniqueBindingKey,
} from '@/lib/defaults';

type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

type ScenarioPatch = DeepPartial<Scenario>;

interface PlanState {
  plan: Plan;

  // Plan-level
  setPlan: (plan: Plan) => void;
  resetPlan: () => void;
  loadPlan: (rawPlan: Partial<Plan> | null) => void;

  // Building
  handleBuildingCountChange: (count: number, selectedBuildingId: string, callbacks: {
    setSelectedBuildingId: (id: string) => void;
    setSelectedFloor: (f: number) => void;
  }) => void;
  updateBuilding: (buildingId: string, patch: Partial<Building>) => void;
  moveBuilding: (buildingId: string, dx: number, dz: number) => void;
  setBuildingPosition: (buildingId: string, x: number, z: number) => void;

  // Placement
  addPlacement: (buildingId: string, placement: Placement) => void;
  addPlacementFromAsset: (
    buildingId: string,
    selectedFloor: number,
    asset: { id: string; name: string; group: string; kind?: string; proceduralType?: string | null; path: string; labelOffsetY?: number; defaultScale?: number },
    x: number,
    z: number,
  ) => string;
  movePlacement: (buildingId: string, placementId: string, dx: number, dy: number, dz: number) => void;
  setPlacementPosition: (buildingId: string, placementId: string, patch: Partial<{ x: number; y: number; z: number }>) => void;
  updatePlacementScale: (buildingId: string, placementId: string, scale: number) => void;
  updatePlacementRotation: (buildingId: string, placementId: string, rotationY: number) => void;
  updatePlacementLabel: (buildingId: string, placementId: string, label: string) => void;
  updatePlacementLabelOffsetY: (buildingId: string, placementId: string, offset: number) => void;
  updatePlacementDataBinding: (buildingId: string, placementId: string, patch: Record<string, unknown>) => void;
  updatePlacementAnimation: (buildingId: string, placementId: string, patch: Record<string, unknown>) => void;
  updatePlacementProcess: (buildingId: string, placementId: string, patch: Record<string, unknown>) => void;
  addPlacementProcessStation: (buildingId: string, placementId: string) => void;
  updatePlacementProcessStation: (buildingId: string, placementId: string, stationId: string, patch: Record<string, unknown>) => void;
  deletePlacementProcessStation: (buildingId: string, placementId: string, stationId: string) => void;
  duplicatePlacement: (buildingId: string, placementId: string) => string | null;
  deletePlacement: (buildingId: string, placementId: string) => void;
  deleteLastPlacementOnFloor: (buildingId: string, floor: number) => string | null;

  // Route
  addAnimationRoute: (buildingId: string, floor: number) => string;
  updateAnimationRoute: (buildingId: string, routeId: string, patch: Record<string, unknown>) => void;
  addRoutePoint: (buildingId: string, routeId: string, x: number, z: number) => void;
  updateRoutePoint: (buildingId: string, routeId: string, pointIndex: number, patch: { x?: number; y?: number; z?: number }) => void;
  deleteRoutePoint: (buildingId: string, routeId: string, pointIndex: number) => void;
  deleteAnimationRoute: (buildingId: string, routeId: string) => void;

  // Scenario
  addScenario: (buildingId: string, floor: number, type?: 'fire' | 'smoke') => void;
  updateScenario: (scenarioId: string, patch: ScenarioPatch) => void;
  deleteScenario: (scenarioId: string) => void;
}

export const usePlanStore = create<PlanState>()(
  immer((set, get) => ({
    plan: normalizePlan(initialPlan),

    setPlan: (plan) => set({ plan }),
    resetPlan: () => set({ plan: normalizePlan(initialPlan) }),
    loadPlan: (rawPlan) => set({ plan: normalizePlan(rawPlan) }),

    // ── Building ──
    handleBuildingCountChange: (count, selectedBuildingId, callbacks) => {
      set((state) => {
        const nextCount = Math.max(1, Math.min(8, count));
        let nextBuildings = [...state.plan.buildings];

        if (nextCount > nextBuildings.length) {
          for (let i = nextBuildings.length; i < nextCount; i += 1) {
            nextBuildings.push(createBuilding(i, nextCount));
          }
        } else if (nextCount < nextBuildings.length) {
          nextBuildings = nextBuildings.slice(0, nextCount);
        }

        if (!nextBuildings.some((b) => b.id === selectedBuildingId)) {
          callbacks.setSelectedBuildingId(nextBuildings[0].id);
          callbacks.setSelectedFloor(1);
        }

        state.plan.buildingCount = nextCount;
        state.plan.buildings = nextBuildings.map((b, i) => normalizeBuilding(b, i, nextCount));
      });
    },

    updateBuilding: (buildingId, patch) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        if (building) Object.assign(building, patch);
      });
    },

    moveBuilding: (buildingId, dx, dz) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        if (building) {
          building.position = [building.position[0] + dx, building.position[1], building.position[2] + dz];
        }
      });
    },

    setBuildingPosition: (buildingId, x, z) => {
      if (!buildingId) return;
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        if (building) {
          building.position = [x, building.position[1], z];
        }
      });
    },

    // ── Placement ──
    addPlacement: (buildingId, placement) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        if (building) building.placements.push(placement);
      });
    },

    addPlacementFromAsset: (buildingId, selectedFloor, asset, x, z) => {
      const nextPlacementId = `${buildingId}-placement-${Date.now()}`;
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        if (!building) return;
        const nextBindingKey = makeUniqueBindingKey(building.placements, toBindingKeyBase(asset));
        building.placements.push({
          id: nextPlacementId,
          assetId: asset.id,
          assetName: asset.name,
          group: asset.group,
          kind: asset.kind || 'model',
          proceduralType: asset.proceduralType || null,
          path: asset.path,
          label: asset.name,
          labelOffsetY: asset.labelOffsetY || 0,
          floor: selectedFloor,
          x,
          y: 0,
          z,
          rotationY: 0,
          scale: asset.defaultScale || 1,
          animation: { type: 'none', routeId: null, speed: 1, loop: true, playbackMode: 'loop', axis: 'y' },
          dataBinding: { bindingKey: nextBindingKey },
          process: {
            enabled: false,
            type: 'line-flow',
            sequencerMode: 'process-driven',
            routeId: null,
            cycleTimeSec: 8,
            productLabel: 'Product',
            description: '',
            displayMode: 'rule-based',
            stations: [],
          },
        });
      });
      return nextPlacementId;
    },

    movePlacement: (buildingId, placementId, dx, dy, dz) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (placement) {
          placement.x += dx;
          placement.y = (placement.y || 0) + dy;
          placement.z += dz;
        }
      });
    },

    setPlacementPosition: (buildingId, placementId, patch) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (placement) Object.assign(placement, patch);
      });
    },

    updatePlacementScale: (buildingId, placementId, scale) => {
      const safeScale = Math.max(0.1, Number(scale) || 0.1);
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (placement) placement.scale = safeScale;
      });
    },

    updatePlacementRotation: (buildingId, placementId, rotationY) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (placement) placement.rotationY = Number(rotationY) || 0;
      });
    },

    updatePlacementLabel: (buildingId, placementId, label) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (placement) placement.label = label;
      });
    },

    updatePlacementLabelOffsetY: (buildingId, placementId, offset) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (placement) placement.labelOffsetY = Number(offset) || 0;
      });
    },

    updatePlacementDataBinding: (buildingId, placementId, patch) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (placement) {
          Object.assign(placement.dataBinding, patch);
        }
      });
    },

    updatePlacementAnimation: (buildingId, placementId, patch) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (placement) {
          Object.assign(placement.animation, patch);
        }
      });
    },

    updatePlacementProcess: (buildingId, placementId, patch) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (placement) {
          Object.assign(placement.process, patch);
        }
      });
    },

    addPlacementProcessStation: (buildingId, placementId) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (!placement) return;
        const process = placement.process;
        const stationId = `${placementId}-station-${Date.now()}`;
        const nextIndex = process.stations.length + 1;
        process.enabled = true;
        process.stations.push({
          id: stationId,
          name: `공정 ${nextIndex}`,
          stepKey: `step_${nextIndex}`,
          durationSec: 4,
          actionType: 'station',
          eventType: 'tool-popup',
          sequenceAction: process.type === 'robot-pick-place' ? 'pick' : 'wait',
          animationSource: 'use-assigned-animation',
          transitionSec: 1,
          x: Number((placement.x || 0).toFixed(2)),
          y: Number(((placement.y || 0) + 0.9).toFixed(2)),
          z: Number((placement.z || 0).toFixed(2)),
          toolAsset: '',
          tableColumnsText: 'Item, Spec, Value, Result',
          tableTemplateText: 'Torque|32 Nm|31.2|32.8|Nm\nAngle|120 deg|118|122|deg',
          toolLabel: '',
          metricLabel: '',
          statusLabel: '',
          showTool: true,
          sourcePlacementId: null,
          targetPlacementId: null,
        });
      });
    },

    updatePlacementProcessStation: (buildingId, placementId, stationId, patch) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        const station = placement?.process.stations.find((s) => s.id === stationId);
        if (station) Object.assign(station, patch);
      });
    },

    deletePlacementProcessStation: (buildingId, placementId, stationId) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const placement = building?.placements.find((p) => p.id === placementId);
        if (!placement) return;
        placement.process.stations = placement.process.stations.filter((s) => s.id !== stationId);
        placement.process.enabled = placement.process.stations.length > 0;
      });
    },

    duplicatePlacement: (buildingId, placementId) => {
      const duplicateId = `${buildingId}-placement-${Date.now()}`;
      let found = false;
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        if (!building) return;
        const source = building.placements.find((p) => p.id === placementId);
        if (!source) return;
        found = true;
        const baseKey = source.dataBinding?.bindingKey || toBindingKeyBase(source);
        const nextBindingKey = makeUniqueBindingKey(building.placements, baseKey);
        building.placements.push({
          ...JSON.parse(JSON.stringify(source)),
          id: duplicateId,
          x: source.x + 1,
          z: source.z + 1,
          label: source.label ? `${source.label} 복사본` : `${source.assetName} 복사본`,
          dataBinding: { ...(source.dataBinding || {}), bindingKey: nextBindingKey },
        });
      });
      return found ? duplicateId : null;
    },

    deletePlacement: (buildingId, placementId) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        if (building) {
          building.placements = building.placements.filter((p) => p.id !== placementId);
        }
      });
    },

    deleteLastPlacementOnFloor: (buildingId, floor) => {
      let deletedId: string | null = null;
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        if (!building) return;
        const target = [...building.placements].reverse().find((p) => p.floor === floor);
        if (!target) return;
        deletedId = target.id;
        building.placements = building.placements.filter((p) => p.id !== target.id);
      });
      return deletedId;
    },

    // ── Scenario ──
    // ── Route ──
    addAnimationRoute: (buildingId, floor) => {
      const routeId = `ar-${Date.now()}`;
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        if (!building) return;
        if (!building.animationRoutes) building.animationRoutes = [];
        building.animationRoutes.push({
          id: routeId, name: `경로 ${building.animationRoutes.length + 1}`,
          floor, color: '#42a5f5', type: 'worker', points: [
            { x: -5, y: 0.1, z: 0 }, { x: 5, y: 0.1, z: 0 },
          ],
        });
      });
      return routeId;
    },
    updateAnimationRoute: (buildingId, routeId, patch) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const route = building?.animationRoutes?.find((r) => r.id === routeId);
        if (route) Object.assign(route, patch);
      });
    },
    addRoutePoint: (buildingId, routeId, x, z) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const route = building?.animationRoutes?.find((r) => r.id === routeId);
        if (route) route.points.push({ x, y: 0.1, z });
      });
    },
    updateRoutePoint: (buildingId, routeId, pointIndex, patch) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const route = building?.animationRoutes?.find((r) => r.id === routeId);
        if (route && route.points[pointIndex]) Object.assign(route.points[pointIndex], patch);
      });
    },
    deleteRoutePoint: (buildingId, routeId, pointIndex) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        const route = building?.animationRoutes?.find((r) => r.id === routeId);
        if (route && route.points.length > 2) route.points.splice(pointIndex, 1);
      });
    },
    deleteAnimationRoute: (buildingId, routeId) => {
      set((state) => {
        const building = state.plan.buildings.find((b) => b.id === buildingId);
        if (building && building.animationRoutes) {
          building.animationRoutes = building.animationRoutes.filter((r) => r.id !== routeId);
        }
      });
    },

    addScenario: (buildingId, floor, type = 'fire') => {
      set((state) => {
        const nextIndex = state.plan.scenarios.length + 1;
        const defaults = buildSafetyEventDefaults(type);
        state.plan.scenarios.push({
          id: `scenario-${Date.now()}`,
          name: `${type === 'fire' ? '화재' : '연기'} 이벤트 ${nextIndex}`,
          type: defaults.type as 'fire' | 'smoke',
          buildingId,
          floor,
          description: '',
          trigger: defaults.trigger as any,
          target: defaults.target as any,
          scope: { zoneId: null, primaryRouteId: null, routeIds: [], highlightedPlacementIds: [] },
          effects: defaults.effects as any,
          runtime: defaults.runtime as any,
        });
      });
    },

    updateScenario: (scenarioId, patch) => {
      set((state) => {
        const scenario = state.plan.scenarios.find((s) => s.id === scenarioId);
        if (!scenario) return;
        Object.assign(scenario, {
          ...patch,
          trigger: { ...scenario.trigger, ...(patch.trigger || {}) },
          target: { ...scenario.target, ...(patch.target || {}) },
          scope: { ...scenario.scope, ...(patch.scope || {}) },
          effects: { ...scenario.effects, ...(patch.effects || {}) },
          runtime: { ...scenario.runtime, ...(patch.runtime || {}) },
        });
      });
    },

    deleteScenario: (scenarioId) => {
      set((state) => {
        state.plan.scenarios = state.plan.scenarios.filter((s) => s.id !== scenarioId);
      });
    },
  })),
);
