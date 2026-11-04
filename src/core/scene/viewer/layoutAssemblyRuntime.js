export function getStandaloneVisibleBuildings(layout, currentBuildingId, displayMode) {
  return displayMode === 'all'
    ? layout.buildings
    : layout.buildings.filter((building) => building.id === currentBuildingId);
}

export function getStandaloneFloorIndexes(building, displayMode, currentFloor) {
  return displayMode === 'all'
    ? Array.from({ length: building.floors }, (_, index) => index + 1)
    : [currentFloor];
}

export function getStandaloneViewerSummary({
  layout,
  currentBuilding,
  currentFloor,
  displayMode,
  visibleBuildings,
}) {
  const currentFloorObjectCount = visibleBuildings.reduce((count, building) => (
    count + building.placements.filter((item) => (
      displayMode === 'all' ? true : item.floor === currentFloor
    )).length
  ), 0);

  if (displayMode === 'all') {
    return `${layout.buildings.length} buildings | all floors | ${currentFloorObjectCount} objects`;
  }
  if (displayMode === 'floor-slide') {
    return `${currentBuilding.name} | Floor ${currentFloor} | floor slide | ${currentFloorObjectCount} objects`;
  }
  return `${currentBuilding.name} | Floor ${currentFloor} | ${currentFloorObjectCount} objects`;
}

export function buildStandalonePlacementRuntime({
  viewer,
  building,
  floor,
  placement,
  floorGroup,
  object,
  animationRouteMap,
  buildViewerRouteMotionState,
  createPlacementAnchor,
  createPlacementStationAnchors,
  createPlacementProcessIndicator,
  createPlacementAnimationRuntime,
  registerPlacementRuntime,
  applyPlacementSelectionMetadata,
  isExitPlacement,
  createPlacementSelectionIndicator,
  getPlacementSelectionVisualSpec,
  registerOverlayEntry,
  computeObjectHeight,
}) {
  const floorBaseY = (Number(floor || 1) - 1) * building.floorHeight;
  const anchor = createPlacementAnchor(floorGroup, placement, object, computeObjectHeight, floorBaseY);
  const stationAnchors = createPlacementStationAnchors(floorGroup, placement, floorBaseY);
  const processIndicator = createPlacementProcessIndicator(floorGroup);
  const { mixer, actions } = createPlacementAnimationRuntime(object, placement);

  const routeMotion =
    placement.animation?.type === 'route-move' && placement.animation?.routeId
      ? buildViewerRouteMotionState(
          animationRouteMap.get(placement.animation.routeId),
          building.floorHeight,
          placement.animation?.speed || 1,
          placement.animation?.loop !== false
        )
      : null;

  registerPlacementRuntime(viewer, placement.id, {
    placement,
    buildingId: building.id,
    floor,
    object,
    anchor,
    stationAnchors,
    processIndicator,
    selectedIndicator: null,
    mixer,
    actions,
    routeMotion,
    floorBaseY,
    processStepIndex: 0,
    processPosition: null,
    processTravel: null,
    activeProcessStationId: null,
    rotationTarget: null,
    afterRotate: null,
    runtimeShake: null,
    runtimePulse: null,
  });

  applyPlacementSelectionMetadata(object, placement, building.id, floor);

  if (isExitPlacement(placement)) {
    object.visible = false;
    anchor.visible = false;
  }

  const selectedIndicator = createPlacementSelectionIndicator(
    floorGroup,
    placement,
    getPlacementSelectionVisualSpec,
    floorBaseY
  );
  viewer.placementRuntime.get(placement.id).selectedIndicator = selectedIndicator;

  registerOverlayEntry(viewer, {
    buildingId: building.id,
    floor,
    placement,
    anchor,
  });
}

export function shouldRenderStandaloneExterior({ exteriorVisible, building, displayMode }) {
  return exteriorVisible && building.showExteriorWalls !== false && displayMode !== 'selected-only';
}
