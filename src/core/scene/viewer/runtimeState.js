export function createViewerRuntimeState() {
  return {
    liveData: {},
    liveHideTimers: {},
    overlayEntries: [],
    processOverlayEntries: [],
    floorGroups: [],
    placementRuntime: new Map(),
    selectedPlacementId: null,
    effectRuntime: [],
    safetyRouteHighlightGroups: [],
    zoneHighlightGroups: [],
    baseRouteGroups: [],
    routeLineMaterials: [],
    revealedExitPlacementIds: new Set(),
  };
}

export function resetSceneCollections(target) {
  target.overlayEntries = [];
  target.processOverlayEntries = [];
  target.floorGroups = [];
  target.placementRuntime = new Map();
  target.selectedPlacementId = null;
  target.effectRuntime = [];
  target.safetyRouteHighlightGroups = [];
  target.zoneHighlightGroups = [];
  target.baseRouteGroups = [];
  target.routeLineMaterials = [];
}

export function clearLiveRuntime(target) {
  Object.keys(target.liveHideTimers || {}).forEach((key) => {
    window.clearTimeout(target.liveHideTimers[key]);
    delete target.liveHideTimers[key];
  });
  target.liveData = {};
  target.revealedExitPlacementIds = new Set();
}
