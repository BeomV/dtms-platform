import * as THREE from 'three';

export function createStandaloneFloorGroup({
  building,
  floor,
  currentFloor,
  currentBuildingId,
  displayMode,
  getFloorSlabVisualSpec,
  createFloorOffset,
}) {
  const floorGroup = new THREE.Group();
  floorGroup.position.set(0, 0, 0);
  floorGroup.userData.targetOffset = createFloorOffset(building, floor, currentFloor, displayMode);

  const slabSpec = getFloorSlabVisualSpec({
    building,
    floorNumber: floor,
    isSelectedBuilding: building.id === currentBuildingId,
    selectedFloor: currentFloor,
  });

  const slabGeometry = new THREE.BoxGeometry(building.width, 0.2, building.depth);
  const slab = new THREE.Mesh(
    slabGeometry,
    new THREE.MeshStandardMaterial({
      color: slabSpec.baseColor,
      roughness: slabSpec.roughness,
      metalness: slabSpec.metalness,
    })
  );
  slab.position.y = (floor - 1) * building.floorHeight;
  slab.receiveShadow = true;
  slab.userData = {
    buildingId: building.id,
    floor,
    floorSelectable: true,
  };
  floorGroup.add(slab);

  const slabEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(slabGeometry),
    new THREE.LineBasicMaterial({
      color: slabSpec.edgeColor,
    })
  );
  slabEdges.position.copy(slab.position);
  floorGroup.add(slabEdges);

  return { floorGroup, slab };
}

export function populateStandaloneFloorGroup({
  floorGroup,
  building,
  floor,
  viewer,
  createZoneGroup,
  createBaseRouteGroup,
  createStructureMeshes,
}) {
  building.zones
    .filter((zone) => zone.floor === floor)
    .forEach((zone) => {
      floorGroup.add(createZoneGroup(building, zone));
    });

  (building.safetyRoutes || [])
    .filter((route) => route.floor === floor)
    .forEach((route) => {
      const routeGroup = createBaseRouteGroup(building, route, { variant: 'safety', viewer });
      floorGroup.add(routeGroup);
      viewer.baseRouteGroups.push(routeGroup);
    });

  (building.animationRoutes || [])
    .filter((route) => route.floor === floor)
    .forEach((route) => {
      const routeGroup = createBaseRouteGroup(building, route, { variant: 'animation', viewer });
      floorGroup.add(routeGroup);
      viewer.baseRouteGroups.push(routeGroup);
    });

  building.structures
    .filter((structure) => structure.floor === floor)
    .forEach((structure) => {
      floorGroup.add(createStructureMeshes(building, structure));
    });
}

