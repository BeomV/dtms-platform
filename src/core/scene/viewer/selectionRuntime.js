export function resolveSceneSelection(hits, placementRuntime, currentState = {}) {
  if (!hits?.length) {
    return { type: 'empty' };
  }

  let cursor = hits[0].object;
  while (cursor) {
    if (cursor.userData?.placementId) {
      const placementId = cursor.userData.placementId;
      const runtime = placementRuntime?.get?.(placementId) || null;
      if (!runtime?.placement) {
        return { type: 'empty' };
      }
      return {
        type: 'placement',
        placementId,
        bindingKey: runtime.placement.dataBinding?.bindingKey || '',
        label: runtime.placement.label || runtime.placement.assetName || placementId,
        buildingId: runtime.buildingId || cursor.userData?.buildingId || currentState.currentBuildingId || null,
        floor: Number(runtime.floor || cursor.userData?.floor || currentState.currentFloor || 1),
      };
    }
    cursor = cursor.parent;
  }

  if (hits[0].object?.userData?.floorSelectable) {
    return {
      type: 'floor',
      buildingId: hits[0].object.userData.buildingId || currentState.currentBuildingId || null,
      floor: Number(hits[0].object.userData.floor || currentState.currentFloor || 1),
    };
  }

  return { type: 'empty' };
}
