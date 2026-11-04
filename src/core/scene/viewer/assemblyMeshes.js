import * as THREE from 'three';

export const PROCEDURAL_ASSET_STYLES = {
  partition: { size: [2.4, 1.6, 0.08], color: '#b8c6d1', accent: '#6f7d88' },
  'low-wall': { size: [2.8, 1.1, 0.12], color: '#c6c1b7', accent: '#8b8579' },
  wall: { size: [3.2, 2.8, 0.16], color: '#d8d3c8', accent: '#938d81' },
};

const STRUCTURE_DEFAULTS = {
  partition: {
    color: '#7cc8ff',
    accent: '#4f8fb8',
    height: 1.6,
    thickness: 0.14,
    style: 'solid',
  },
  wall: {
    color: '#e2d4c2',
    accent: '#938d81',
    height: 2.8,
    thickness: 0.26,
    style: 'solid',
  },
};

function getStructureDefaults(type) {
  return STRUCTURE_DEFAULTS[type] || STRUCTURE_DEFAULTS.partition;
}

function getStructureHeight(structure) {
  return structure.height || getStructureDefaults(structure.type).height;
}

function getStructureThickness(structure) {
  return structure.thickness || structure.depth || getStructureDefaults(structure.type).thickness;
}

function getStructureStyle(structure) {
  return structure.style || getStructureDefaults(structure.type).style;
}

function getStructureColor(structure) {
  return structure.color || getStructureDefaults(structure.type).color;
}

function getStructureAccent(structure) {
  return getStructureDefaults(structure.type).accent;
}

export function createProceduralAsset(placement) {
  const style = PROCEDURAL_ASSET_STYLES[placement.assetId] || PROCEDURAL_ASSET_STYLES.partition;
  const [width, height, depth] = style.size;
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color: style.color, roughness: 0.82, metalness: 0.08 })
  );
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.12, 0.06, Math.max(0.18, depth + 0.04)),
    new THREE.MeshStandardMaterial({ color: style.accent, roughness: 0.88, metalness: 0.03 })
  );
  base.position.y = 0.03;
  base.receiveShadow = true;

  group.add(body, base);
  group.userData.height = height;
  return group;
}

export function createStructureMeshes(building, structure) {
  const group = new THREE.Group();
  const height = getStructureHeight(structure);
  const thickness = getStructureThickness(structure);
  const color = getStructureColor(structure);
  const accent = getStructureAccent(structure);
  const style = getStructureStyle(structure);
  const baseY = (structure.floor - 1) * building.floorHeight + 0.12;

  const makeSegment = (from, to) => {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const length = Math.max(Math.hypot(dx, dz), 0.01);
    const angle = Math.atan2(dz, dx);
    const centerX = (from.x + to.x) / 2;
    const centerZ = (from.z + to.z) / 2;

    const segment = new THREE.Group();
    segment.position.set(centerX, baseY + height / 2, centerZ);
    segment.rotation.y = angle;

    const materialProps =
      style === 'glass'
        ? { color: '#8ed6ff', transparent: true, opacity: 0.38, roughness: 0.08, metalness: 0.22 }
        : style === 'safety'
          ? { color: '#f5d742', roughness: 0.58, metalness: 0.12 }
          : { color, roughness: 0.86, metalness: 0.05 };

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(length, height, thickness),
      new THREE.MeshStandardMaterial(materialProps)
    );
    body.castShadow = true;
    body.receiveShadow = true;

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(length + 0.06, 0.06, Math.max(thickness + 0.04, 0.18)),
      new THREE.MeshStandardMaterial({
        color: style === 'safety' ? '#6a5a14' : accent,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    base.position.y = -height / 2 + 0.03;
    base.receiveShadow = true;

    segment.add(body, base);
    return segment;
  };

  if (structure.points?.length >= 2) {
    structure.points.slice(1).forEach((point, index) => {
      group.add(makeSegment(structure.points[index], point));
    });
    return group;
  }

  const width = structure.width || 2;
  const segment = new THREE.Group();
  segment.position.set(structure.x || 0, baseY + height / 2, structure.z || 0);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, thickness),
    new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0.05 })
  );
  body.castShadow = true;
  body.receiveShadow = true;

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.06, 0.06, Math.max(thickness + 0.04, 0.18)),
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.9, metalness: 0.02 })
  );
  base.position.y = -height / 2 + 0.03;
  base.receiveShadow = true;

  segment.add(body, base);
  group.add(segment);
  return group;
}

export function createZoneGroup(building, zone, { highlighted = false } = {}) {
  const group = new THREE.Group();
  group.userData.zoneId = zone.id;
  group.position.set(zone.x, (zone.floor - 1) * building.floorHeight + 0.08, zone.z);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(zone.width, 0.12, zone.depth),
    new THREE.MeshStandardMaterial({
      color: zone.color || '#66bb6a',
      emissive: highlighted ? '#d6f5b0' : '#000000',
      emissiveIntensity: highlighted ? 0.35 : 0,
      transparent: true,
      opacity: highlighted ? 0.68 : 0.35,
      roughness: 0.8,
      metalness: 0.02,
    })
  );
  body.receiveShadow = true;
  group.add(body);

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(zone.width, 0.12, zone.depth)),
    new THREE.LineBasicMaterial({
      color: highlighted ? '#ffffff' : zone.color || '#66bb6a',
      transparent: true,
      opacity: highlighted ? 1 : 0.7,
    })
  );
  group.add(edges);

  return group;
}

export function createProceduralExteriorGroup(building) {
  const group = new THREE.Group();
  const totalHeight = building.floors * building.floorHeight;
  const visibleWidth = Math.max(1, building.width - 0.22);
  const visibleDepth = Math.max(1, building.depth - 0.22);
  const visibleHeight = Math.max(1, totalHeight - 0.14);
  const wallY = visibleHeight / 2;
  const frontBayCount = Math.max(3, Math.floor(visibleWidth / 5.5));
  const sideBayCount = Math.max(2, Math.floor(visibleDepth / 6));
  const frontBaySpacing = visibleWidth / frontBayCount;
  const sideBaySpacing = visibleDepth / sideBayCount;
  const frontWindowWidth = Math.min(2.8, frontBaySpacing * 0.58);
  const sideWindowWidth = Math.min(2.2, sideBaySpacing * 0.54);
  const windowHeight = Math.min(1.8, Math.max(1.15, building.floorHeight * 0.34));
  const sillOffset = Math.min(0.95, Math.max(0.5, building.floorHeight * 0.18));
  const frontFaceZ = visibleDepth / 2 + building.wallThickness / 2 + 0.02;
  const backFaceZ = -visibleDepth / 2 - building.wallThickness / 2 - 0.02;
  const sideFaceX = visibleWidth / 2 + building.wallThickness / 2 + 0.02;
  const wallMaterial = new THREE.MeshStandardMaterial({ color: '#8e969d', metalness: 0.08, roughness: 0.62 });
  const sideMaterial = new THREE.MeshStandardMaterial({ color: '#778087', metalness: 0.08, roughness: 0.62 });
  const windowMaterial = new THREE.MeshStandardMaterial({ color: '#c7d8e6', roughness: 0.16, metalness: 0.35 });
  const frameMaterial = new THREE.MeshStandardMaterial({ color: '#40474f', roughness: 0.78, metalness: 0.18 });
  const parapetMaterial = new THREE.MeshStandardMaterial({ color: '#d8dde1', roughness: 0.86, metalness: 0.06 });
  const roofMaterial = new THREE.MeshStandardMaterial({ color: '#a6afb5', metalness: 0.12, roughness: 0.55 });

  const front = new THREE.Mesh(new THREE.BoxGeometry(visibleWidth, visibleHeight, building.wallThickness), wallMaterial);
  front.position.set(0, wallY, visibleDepth / 2);
  const back = new THREE.Mesh(new THREE.BoxGeometry(visibleWidth, visibleHeight, building.wallThickness), wallMaterial);
  back.position.set(0, wallY, -visibleDepth / 2);
  const left = new THREE.Mesh(new THREE.BoxGeometry(building.wallThickness, visibleHeight, visibleDepth), sideMaterial);
  left.position.set(-visibleWidth / 2, wallY, 0);
  const right = new THREE.Mesh(new THREE.BoxGeometry(building.wallThickness, visibleHeight, visibleDepth), sideMaterial);
  right.position.set(visibleWidth / 2, wallY, 0);
  [front, back, left, right].forEach((mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(visibleWidth + 0.04, 0.4, visibleDepth + 0.04),
    new THREE.MeshStandardMaterial({ color: '#505860', roughness: 0.92, metalness: 0.04 })
  );
  base.position.set(0, 0.2, 0);
  base.receiveShadow = true;
  group.add(base);

  for (let floorIndex = 0; floorIndex < building.floors; floorIndex += 1) {
    const centerY = floorIndex * building.floorHeight + sillOffset + windowHeight / 2;
    for (let bayIndex = 0; bayIndex < frontBayCount; bayIndex += 1) {
      const x = -visibleWidth / 2 + frontBaySpacing * (bayIndex + 0.5);
      const frontWindow = new THREE.Mesh(new THREE.BoxGeometry(frontWindowWidth, windowHeight, 0.04), windowMaterial);
      frontWindow.position.set(x, centerY, frontFaceZ + 0.09);
      const backWindow = frontWindow.clone();
      backWindow.position.set(x, centerY, backFaceZ - 0.09);
      group.add(frontWindow, backWindow);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(frontWindowWidth + 0.22, windowHeight + 0.18, 0.08), frameMaterial);
      frame.position.set(x, centerY, frontFaceZ + 0.05);
      const frameBack = frame.clone();
      frameBack.position.set(x, centerY, backFaceZ - 0.05);
      group.add(frame, frameBack);
    }
    for (let bayIndex = 0; bayIndex < sideBayCount; bayIndex += 1) {
      const z = -visibleDepth / 2 + sideBaySpacing * (bayIndex + 0.5);
      const sideWindowRight = new THREE.Mesh(new THREE.BoxGeometry(sideWindowWidth, windowHeight, 0.06), windowMaterial);
      sideWindowRight.position.set(sideFaceX + 0.05, centerY, z);
      sideWindowRight.rotation.y = Math.PI / 2;
      const sideWindowLeft = sideWindowRight.clone();
      sideWindowLeft.position.set(-sideFaceX - 0.05, centerY, z);
      group.add(sideWindowRight, sideWindowLeft);
    }
  }

  const parapet = new THREE.Mesh(
    new THREE.BoxGeometry(visibleWidth + 0.32, 0.38, visibleDepth + 0.32),
    parapetMaterial
  );
  parapet.position.set(0, visibleHeight + 0.17, 0);
  parapet.receiveShadow = true;
  group.add(parapet);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(visibleWidth + 0.06, 0.16, visibleDepth + 0.06),
    roofMaterial
  );
  roof.position.set(0, visibleHeight + 0.08, 0);
  roof.receiveShadow = true;
  group.add(roof);

  return group;
}
