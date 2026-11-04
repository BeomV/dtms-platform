import * as THREE from 'three';

export function getSelectionCameraPose(building, floor, displayMode = 'all') {
  if (!building) return null;

  const targetY = (Number(floor || 1) - 1) * building.floorHeight + building.floorHeight * 0.5;

  if (displayMode === 'floor-slide') {
    const offsetX = Math.max(building.width * 0.72, 10);
    return {
      camera: new THREE.Vector3(
        building.position[0] + offsetX + building.width * 0.45,
        targetY + 11,
        building.position[2] + building.depth * 0.8
      ),
      target: new THREE.Vector3(
        building.position[0] + offsetX * 0.6,
        targetY,
        building.position[2]
      ),
    };
  }

  return {
    camera: new THREE.Vector3(
      building.position[0] + building.width * 0.75,
      targetY + 12,
      building.position[2] + building.depth * 0.95
    ),
    target: new THREE.Vector3(building.position[0], targetY, building.position[2]),
  };
}

export function getPlacementCameraPose(worldPosition, options = {}) {
  if (!worldPosition) return null;
  const currentCameraPosition = options.currentCameraPosition || null;
  const currentTarget = options.currentTarget || null;
  if (currentCameraPosition?.isVector3) {
    const baseTarget = currentTarget?.isVector3 ? currentTarget : worldPosition;
    const offset = currentCameraPosition.clone().sub(baseTarget);
    const horizontalOffset = new THREE.Vector3(offset.x, 0, offset.z);
    if (horizontalOffset.lengthSq() < 0.0001) {
      horizontalOffset.set(1, 0, 1);
    }
    const currentDistance = Math.max(offset.length(), 0.001);
    horizontalOffset.setLength(THREE.MathUtils.clamp(currentDistance * 0.58, 7.5, 18));
    return {
      camera: new THREE.Vector3(
        worldPosition.x + horizontalOffset.x,
        worldPosition.y + THREE.MathUtils.clamp(offset.y * 0.55 + 4.5, 4.5, 12),
        worldPosition.z + horizontalOffset.z
      ),
      target: worldPosition.clone(),
    };
  }
  return {
    camera: new THREE.Vector3(
      worldPosition.x + 7,
      worldPosition.y + 5.5,
      worldPosition.z + 7
    ),
    target: worldPosition.clone(),
  };
}

export function getFitAllCameraPose(layout) {
  if (!layout?.buildings?.length) return null;
  const box = new THREE.Box3();

  layout.buildings.forEach((building) => {
    const min = new THREE.Vector3(
      building.position[0] - building.width / 2,
      0,
      building.position[2] - building.depth / 2
    );
    const max = new THREE.Vector3(
      building.position[0] + building.width / 2,
      building.floors * building.floorHeight,
      building.position[2] + building.depth / 2
    );
    box.expandByPoint(min);
    box.expandByPoint(max);
  });

  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const distance = Math.max(size.x, size.z, size.y * 1.2) * 0.85 + 30;

  return {
    camera: new THREE.Vector3(center.x + distance * 0.7, center.y + distance * 0.55, center.z + distance),
    target: new THREE.Vector3(center.x, center.y * 0.55, center.z),
  };
}
