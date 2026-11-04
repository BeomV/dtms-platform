import { buildProcessRuntimePlan, buildRobotTaskLiveEntry, buildSafetyRuntimePlan } from './runtimePlans.js';

export function runRobotTaskPreview(viewer, placement, entry) {
  const robotTask = placement.process?.robotTask || {};
  const allPlacements = viewer.layout.buildings.flatMap((building) => building.placements || []);
  const sourcePlacement = robotTask.sourcePlacementId
    ? allPlacements.find((item) => item.id === robotTask.sourcePlacementId)
    : null;
  const targetPlacement = robotTask.targetPlacementId
    ? allPlacements.find((item) => item.id === robotTask.targetPlacementId)
    : null;
  const sourcePoint = robotTask.sourcePoint || (sourcePlacement ? { x: sourcePlacement.x, y: sourcePlacement.y || 0, z: sourcePlacement.z } : null);
  const targetPoint = robotTask.targetPoint || (targetPlacement ? { x: targetPlacement.x, y: targetPlacement.y || 0, z: targetPlacement.z } : null);
  const dx = (targetPoint?.x ?? placement.x) - (sourcePoint?.x ?? placement.x);
  const dz = (targetPoint?.z ?? placement.z) - (sourcePoint?.z ?? placement.z);
  const targetRotationY = Math.abs(dx) > 0.0001 || Math.abs(dz) > 0.0001 ? Math.atan2(dx, dz) : (placement.rotationY || 0);
  const runtime = viewer.placementRuntime.get(placement.id);
  if (!runtime) return;

  viewer.mergeLiveDataObjects([buildRobotTaskLiveEntry(placement, entry)]);

  const clipName = entry.payload.clipName || 'Take 001';
  runtime.rotationTarget = placement.rotationY || 0;
  runtime.afterRotate = null;
  viewer.playPlacementClip(placement.id, clipName, () => {
    runtime.rotationTarget = targetRotationY;
    runtime.afterRotate = () => {
      runtime.afterRotate = null;
      viewer.playPlacementClip(placement.id, clipName, () => {
        runtime.rotationTarget = null;
      });
    };
  });
}

export function runProcessScenario(viewer, placement, entry) {
  if (!placement || !entry) return;
  if (entry.processType === 'robot-pick-place') {
    runRobotTaskPreview(viewer, placement, entry);
    return;
  }

  const runtime = viewer.placementRuntime.get(placement.id);
  const plan = buildProcessRuntimePlan(placement, entry);
  if (!plan) return;
  if (runtime) {
    runtime.runtimePulse = plan.usePulse
      ? { until: performance.now() + plan.pulseUntilOffsetMs }
      : null;
    runtime.activeProcessStationId = plan.stationId || null;
  }
  viewer.mergeLiveDataObjects([plan.liveEntry]);
  if (!plan.stationId || !runtime?.stationAnchors?.[plan.stationId]) return;
  const stationAnchor = runtime.stationAnchors[plan.stationId];
  const fromX = runtime.processPosition?.x ?? runtime.placement.x ?? runtime.object?.position?.x ?? 0;
  const fromZ = runtime.processPosition?.z ?? runtime.placement.z ?? runtime.object?.position?.z ?? 0;
  const toX = stationAnchor.position.x;
  const toZ = stationAnchor.position.z;
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const toRotationY = Math.abs(dx) > 0.0001 || Math.abs(dz) > 0.0001 ? Math.atan2(dx, dz) : (runtime.object?.rotation?.y ?? runtime.placement.rotationY ?? 0);
  if (plan.transitionMode === 'teleport') {
    runtime.processTravel = null;
    runtime.processPosition = {
      x: toX,
      z: toZ,
      rotationY: runtime.placement.rotationY ?? runtime.object?.rotation?.y ?? 0,
    };
  } else {
    runtime.processTravel = {
      fromX,
      fromZ,
      toX,
      toZ,
      fromRotationY: runtime.object?.rotation?.y ?? runtime.placement.rotationY ?? 0,
      toRotationY,
      startedAt: performance.now(),
      durationMs: 900,
    };
  }
  viewer.showProcessPopup({
    placementId: placement.id,
    anchor: stationAnchor,
    popup: plan.popup,
  });
}

export async function runSafetyEvent(viewer, eventDef) {
  const building = viewer.getCurrentBuilding();
  if (!building || !eventDef) return;
  const targetPlacement = (building.placements || []).find((placement) => (
    placement.id === eventDef.target?.placementId ||
    (eventDef.target?.bindingKey && placement.dataBinding?.bindingKey === eventDef.target.bindingKey)
  ));
  if (!targetPlacement) return;

  viewer.clearSafetyEvent();
  viewer.highlightSafetyRoutesForCurrentFloor();
  const plan = buildSafetyRuntimePlan(eventDef, targetPlacement);
  viewer.highlightZoneForCurrentFloor(plan.highlightZoneId);
  viewer.revealExitPlacementsForCurrentFloor();
  viewer.mergeLiveDataObjects([plan.liveEntry], 3000);

  viewer.placementRuntime.forEach((runtime) => {
    if (viewer.revealedExitPlacementIds.has(runtime.placement.id)) {
      runtime.runtimeShake = { intensity: plan.exitShakeIntensity };
    }
  });
  await viewer.attachAnimatedEffectToPlacement(targetPlacement.id, plan.effect);
}
