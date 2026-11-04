import { create } from 'zustand';

export type EditMode = 'select' | 'move' | 'rotate' | 'scale' | 'place' | 'route-draw';
export type SelectionType = 'none' | 'building' | 'placement' | 'zone' | 'route' | 'scenario';

interface EditorState {
  // Edit mode
  editMode: EditMode;
  setEditMode: (mode: EditMode) => void;

  // Selection
  selectedBuildingId: string;
  selectedFloor: number;
  selectedZoneId: string | null;
  selectedRouteId: string | null;
  selectedPlacementId: string | null;
  selectedScenarioId: string | null;

  setSelectedBuildingId: (id: string) => void;
  setSelectedFloor: (floor: number) => void;
  setSelectedZoneId: (id: string | null) => void;
  setSelectedRouteId: (id: string | null) => void;
  setSelectedPlacementId: (id: string | null) => void;
  setSelectedScenarioId: (id: string | null) => void;

  clearSelection: () => void;
  selectBuilding: (id: string) => void;
  selectFloor: (floor: number) => void;

  // Derived
  selectionType: () => SelectionType;

  // Viewport
  viewMode: 'orbit' | 'plan';
  floorFocusMode: 'all' | 'selected-only';
  showExterior: boolean;
  showGrid: boolean;
  showSnap: boolean;
  snapSize: number;
  viewResetKey: number;

  setViewMode: (mode: 'orbit' | 'plan') => void;
  setFloorFocusMode: (mode: 'all' | 'selected-only') => void;
  setShowExterior: (show: boolean) => void;
  setShowGrid: (show: boolean) => void;
  setShowSnap: (show: boolean) => void;
  setSnapSize: (size: number) => void;
  resetView: () => void;

  // Route draw
  activeRouteId: string | null;
  setActiveRouteId: (id: string | null) => void;

  // Simulation
  isSimulating: boolean;
  setSimulating: (v: boolean) => void;
}

export const useEditorStore = create<EditorState>()((set, get) => ({
  editMode: 'select',
  setEditMode: (mode) => set({ editMode: mode }),

  selectedBuildingId: 'B1',
  selectedFloor: 1,
  selectedZoneId: null,
  selectedRouteId: null,
  selectedPlacementId: null,
  selectedScenarioId: null,

  setSelectedBuildingId: (id) => set({ selectedBuildingId: id }),
  setSelectedFloor: (floor) => set({ selectedFloor: floor }),
  setSelectedZoneId: (id) => set({ selectedZoneId: id }),
  setSelectedRouteId: (id) => set({ selectedRouteId: id }),
  setSelectedPlacementId: (id) => set({ selectedPlacementId: id }),
  setSelectedScenarioId: (id) => set({ selectedScenarioId: id }),

  clearSelection: () =>
    set({
      selectedZoneId: null,
      selectedRouteId: null,
      selectedPlacementId: null,
      selectedScenarioId: null,
    }),

  selectBuilding: (id) =>
    set({
      selectedBuildingId: id,
      selectedZoneId: null,
      selectedRouteId: null,
      selectedPlacementId: null,
      selectedScenarioId: null,
    }),

  selectFloor: (floor) =>
    set({
      selectedFloor: floor,
      selectedZoneId: null,
      selectedRouteId: null,
      selectedPlacementId: null,
    }),

  selectionType: () => {
    const s = get();
    if (s.selectedScenarioId) return 'scenario';
    if (s.selectedPlacementId) return 'placement';
    if (s.selectedZoneId) return 'zone';
    if (s.selectedRouteId) return 'route';
    if (s.selectedBuildingId) return 'building';
    return 'none';
  },

  viewMode: 'orbit',
  floorFocusMode: 'all',
  showExterior: true,
  showGrid: true,
  showSnap: false,
  snapSize: 0.5,
  viewResetKey: 0,

  setViewMode: (mode) => set({ viewMode: mode }),
  setFloorFocusMode: (mode) => set({ floorFocusMode: mode }),
  setShowExterior: (show) => set({ showExterior: show }),
  setShowGrid: (show) => set({ showGrid: show }),
  setShowSnap: (show) => set({ showSnap: show }),
  setSnapSize: (size) => set({ snapSize: size }),
  resetView: () => set((s) => ({ viewResetKey: s.viewResetKey + 1 })),

  activeRouteId: null,
  setActiveRouteId: (id) => set({ activeRouteId: id }),

  isSimulating: false,
  setSimulating: (v) => set({ isSimulating: v }),
}));
