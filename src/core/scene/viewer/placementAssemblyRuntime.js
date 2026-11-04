import * as THREE from 'three';

export function createPlacementAnchor(floorGroup, placement, object, computeObjectHeight, floorBaseY = 0) {
  const height = object.userData.height || computeObjectHeight(object);
  const anchor = new THREE.Object3D();
  anchor.position.set(
    placement.x || 0,
    floorBaseY + (placement.y || 0) + height + (placement.labelOffsetY || 0),
    placement.z || 0
  );
  floorGroup.add(anchor);
  return anchor;
}

export function createPlacementStationAnchors(floorGroup, placement, floorBaseY = 0) {
  const stationAnchors = {};
  if (placement.process?.type !== 'line-flow') {
    return stationAnchors;
  }

  (placement.process.stations || []).forEach((station) => {
    if (!Number.isFinite(station.x) || !Number.isFinite(station.z)) return;
    const stationAnchor = new THREE.Object3D();
    stationAnchor.position.set(
      station.x,
      floorBaseY + (Number.isFinite(station.y) ? station.y : (placement.y || 0) + 0.9) + 1.0,
      station.z
    );
    floorGroup.add(stationAnchor);
    stationAnchors[station.id] = stationAnchor;
  });

  return stationAnchors;
}

export function createPlacementProcessIndicator(floorGroup) {
  const indicator = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 20, 20),
    new THREE.MeshStandardMaterial({
      color: '#4cc9f0',
      emissive: '#7fe7ff',
      emissiveIntensity: 0.9,
      metalness: 0.12,
      roughness: 0.24,
      transparent: true,
      opacity: 0.98,
    })
  );
  indicator.visible = false;
  indicator.castShadow = true;
  floorGroup.add(indicator);
  return indicator;
}

export function applyPlacementSelectionMetadata(object, placement, buildingId, floor) {
  object.traverse?.((child) => {
    child.userData = child.userData || {};
    child.userData.placementId = placement.id;
    child.userData.buildingId = buildingId;
    child.userData.floor = floor;
  });
}

export function createPlacementSelectionIndicator(floorGroup, placement, getPlacementSelectionVisualSpec, floorBaseY = 0) {
  const selectedIndicator = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 0.03, 24),
    new THREE.MeshStandardMaterial({
      ...getPlacementSelectionVisualSpec({ dragging: false }),
      transparent: true,
      opacity: 0.96,
    })
  );
  selectedIndicator.position.set(placement.x || 0, floorBaseY + (placement.y || 0) + 0.06, placement.z || 0);
  selectedIndicator.visible = false;
  selectedIndicator.receiveShadow = false;
  floorGroup.add(selectedIndicator);
  return selectedIndicator;
}
