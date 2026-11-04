export const FLOOR_MATERIALS = {
  slate: {
    baseA: '#59626b',
    baseB: '#49515a',
    roughness: 0.78,
    metalness: 0.08,
  },
  concrete: {
    baseA: '#8d8f91',
    baseB: '#7b7d80',
    roughness: 0.92,
    metalness: 0.03,
  },
  epoxy: {
    baseA: '#6f7e88',
    baseB: '#5a6771',
    roughness: 0.32,
    metalness: 0.18,
  },
  epoxyGreen: {
    baseA: '#4a6e52',
    baseB: '#3d5e44',
    roughness: 0.28,
    metalness: 0.15,
  },
  epoxyBlue: {
    baseA: '#4a5e7e',
    baseB: '#3d506d',
    roughness: 0.28,
    metalness: 0.15,
  },
  epoxyYellow: {
    baseA: '#8e844a',
    baseB: '#7a7240',
    roughness: 0.3,
    metalness: 0.12,
  },
  steelPlate: {
    baseA: '#6a6e72',
    baseB: '#5d6166',
    roughness: 0.45,
    metalness: 0.55,
  },
  checkerPlate: {
    baseA: '#757a80',
    baseB: '#62676c',
    roughness: 0.5,
    metalness: 0.5,
  },
  tile: {
    baseA: '#c8c4bc',
    baseB: '#b5b0a7',
    roughness: 0.6,
    metalness: 0.05,
  },
  antiSlip: {
    baseA: '#808890',
    baseB: '#6e767e',
    roughness: 0.95,
    metalness: 0.04,
  },
  cleanRoom: {
    baseA: '#d8dce2',
    baseB: '#ccd0d6',
    roughness: 0.2,
    metalness: 0.1,
  },
  rubberMat: {
    baseA: '#2e3236',
    baseB: '#252a2e',
    roughness: 0.92,
    metalness: 0.02,
  },
};

export function getFloorSlabVisualSpec({ building, floorNumber, isSelectedBuilding = false, selectedFloor = 1 } = {}) {
  const finish = FLOOR_MATERIALS[building?.floorMaterial || 'slate'] || FLOOR_MATERIALS.slate;
  const isSelectedFloor = isSelectedBuilding && Number(floorNumber) === Number(selectedFloor);
  return {
    baseColor: isSelectedFloor ? '#77c66e' : floorNumber % 2 === 1 ? finish.baseA : finish.baseB,
    edgeColor: isSelectedFloor ? '#a8c48a' : '#667a58',
    roughness: finish.roughness,
    metalness: finish.metalness,
    overlayColor: '#9be88e',
    overlayOpacity: 0.45,
  };
}

export function getPlacementSelectionVisualSpec({ dragging = false } = {}) {
  return {
    color: dragging ? '#ffd36b' : '#8fe28a',
    emissive: dragging ? '#8a6926' : '#467c41',
    emissiveIntensity: 0.5,
  };
}

export function getBuildingSelectionVisualSpec() {
  return {
    volumeColor: '#8fe28a',
    volumeOpacity: 0.08,
    outlineColor: '#8fe28a',
    floorOutlineColor: '#d6ff9a',
    floorPlateColor: '#9be88e',
    floorPlateOpacity: 0.45,
  };
}
