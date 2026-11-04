import * as THREE from 'three';

export function createBuildingSelectionOutline(building, floor, getBuildingSelectionVisualSpec) {
  const group = new THREE.Group();
  const buildingSelectionSpec = getBuildingSelectionVisualSpec();
  const height = Number.isFinite(floor)
    ? 0.26
    : Math.max(0.6, building.floors * building.floorHeight + 0.3);
  const centerY = Number.isFinite(floor)
    ? (floor - 1) * building.floorHeight + 0.14
    : height / 2;

  const geometry = new THREE.EdgesGeometry(
    new THREE.BoxGeometry(
      building.width + 0.9,
      height,
      building.depth + 0.9
    )
  );
  const lines = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({
      color: Number.isFinite(floor) ? buildingSelectionSpec.floorOutlineColor : buildingSelectionSpec.outlineColor,
      transparent: true,
      opacity: Number.isFinite(floor) ? 0.96 : 0.78,
    })
  );
  lines.position.set(0, centerY, 0);
  group.add(lines);

  if (Number.isFinite(floor)) {
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(building.width + 0.28, 0.05, building.depth + 0.28),
      new THREE.MeshStandardMaterial({
        color: buildingSelectionSpec.floorPlateColor,
        emissive: '#87aa41',
        emissiveIntensity: 0.38,
        transparent: true,
        opacity: buildingSelectionSpec.floorPlateOpacity,
      })
    );
    plate.position.set(0, (floor - 1) * building.floorHeight + 0.11, 0);
    plate.receiveShadow = false;
    group.add(plate);
  }

  return group;
}

export function configureWholeBuildingExterior(exterior, building, facadeSet, referenceHeight) {
  exterior.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  const bbox = new THREE.Box3().setFromObject(exterior);
  const center = bbox.getCenter(new THREE.Vector3());
  const size = bbox.getSize(new THREE.Vector3());
  const targetHeight = building.floors * building.floorHeight + 0.3;
  const safeSize = {
    x: Math.max(size.x, 0.001),
    y: Math.max(size.y, 0.001),
    z: Math.max(size.z, 0.001),
  };

  exterior.position.x -= center.x;
  exterior.position.y -= bbox.min.y;
  exterior.position.z -= center.z;
  exterior.scale.set(
    building.width / safeSize.x,
    (targetHeight / safeSize.y) * (facadeSet.heightBias || 1),
    building.depth / safeSize.z
  );
  const liftY = (facadeSet.floorBaseOffset || 0) * (targetHeight / referenceHeight);
  exterior.position.y += liftY;
  return exterior;
}
