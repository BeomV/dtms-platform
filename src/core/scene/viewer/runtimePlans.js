import { buildSafetyPopupPayload, normalizePopupPayload } from './runtimePayloads.js';

export const PROCESS_PULSE_MS = 2600;
export const EXIT_SHAKE_INTENSITY = 0.06;

export function buildRobotTaskLiveEntry(placement, entry) {
  return {
    bindingKey: entry.bindingKey,
    title: `${placement.label || placement.assetName || 'Robot'} Task`,
    label: entry.payload.status || 'RUN',
    table: {
      columns: ['Item', 'Value'],
      rows: [
        ['Task', entry.payload.taskKey || '-'],
        ['Phase', entry.payload.phase || '-'],
        ['Clip', entry.payload.clipName || '-'],
      ],
    },
  };
}

export function resolveProcessStation(placement, stepKey) {
  const stations = placement?.process?.stations || [];
  return stations.find((station) => station.stepKey === stepKey) || stations[0] || null;
}

export function buildProcessRuntimePlan(placement, entry) {
  if (!placement || !entry || entry.processType === 'robot-pick-place') return null;
  const currentStation = resolveProcessStation(placement, entry.payload.stepKey);

  return {
    pulseUntilOffsetMs: PROCESS_PULSE_MS,
    usePulse: entry.payload.usePulse !== false,
    transitionMode: entry.payload.transitionMode || 'move',
    liveEntry: {
      bindingKey: entry.bindingKey,
      title: entry.payload.title,
      label: entry.payload.status,
      table: entry.payload.table,
    },
    stationId: currentStation?.id || null,
    popup: normalizePopupPayload(
      {
        title: entry.payload.title,
        targetKey: entry.payload.stepKey,
        toolAsset: entry.payload.toolAsset,
        showTool: entry.payload.showTool !== false,
        table: entry.payload.table,
      },
      entry.payload.title || 'Process Event',
      ['Item', 'Spec', 'Value', 'Result']
    ),
  };
}

export function buildSafetyRuntimePlan(eventDef, targetPlacement) {
  return {
    highlightZoneId: eventDef.scope?.zoneId || null,
    revealExitPlacements: true,
    exitShakeIntensity: EXIT_SHAKE_INTENSITY,
    liveEntry: {
      bindingKey: targetPlacement.dataBinding?.bindingKey?.trim(),
      placementId: targetPlacement.id,
      ...buildSafetyPopupPayload(eventDef, targetPlacement),
    },
    effect:
      eventDef.type === 'fire'
        ? {
            path: eventDef.effects?.fireAsset || '/assets/effects/fire_animation.glb',
            offset: [0, 0.36, 0],
            scale: [1.08, 1.08, 1.08],
          }
        : {
            path: eventDef.effects?.smokeAsset || '/assets/effects/smoke_animation.glb',
            offset: [0, 0.62, 0],
            scale: [0.36, 0.36, 0.36],
          },
  };
}
