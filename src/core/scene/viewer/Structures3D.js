import React from 'react';
import { Html } from '@react-three/drei';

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

function getStructureLabelPosition(structure) {
  if (structure.points?.length >= 2) {
    const bounds = structure.points.reduce(
      (acc, point) => ({
        minX: Math.min(acc.minX, point.x),
        maxX: Math.max(acc.maxX, point.x),
        minZ: Math.min(acc.minZ, point.z),
        maxZ: Math.max(acc.maxZ, point.z),
      }),
      { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity }
    );

    return {
      x: (bounds.minX + bounds.maxX) / 2,
      z: (bounds.minZ + bounds.maxZ) / 2,
    };
  }
  return { x: structure.x || 0, z: structure.z || 0 };
}

function labelBubble(text) {
  return (
    <div
      style={{
        background: 'rgba(10,16,24,0.9)',
        color: '#eef4ff',
        border: '1px solid rgba(120,170,255,0.6)',
        borderRadius: 8,
        padding: '4px 8px',
        fontSize: 12,
        whiteSpace: 'nowrap',
        boxShadow: '0 6px 18px rgba(0,0,0,0.28)',
      }}
    >
      {text}
    </div>
  );
}

function SegmentMesh({ from, to, baseY, structure }) {
  const height = getStructureHeight(structure);
  const thickness = getStructureThickness(structure);
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const length = Math.max(Math.sqrt(dx * dx + dz * dz), 0.01);
  const angle = Math.atan2(dz, dx);
  const centerX = (from.x + to.x) / 2;
  const centerZ = (from.z + to.z) / 2;
  const style = getStructureStyle(structure);
  const color = getStructureColor(structure);
  const accent = getStructureAccent(structure);

  const materialProps =
    style === 'glass'
      ? { color: '#8ed6ff', transparent: true, opacity: 0.38, roughness: 0.08, metalness: 0.22 }
      : style === 'safety'
        ? { color: '#f5d742', roughness: 0.58, metalness: 0.12 }
        : { color, roughness: 0.86, metalness: 0.05 };

  return (
    <group position={[centerX, baseY + height / 2, centerZ]} rotation={[0, angle, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[length, height, thickness]} />
        <meshStandardMaterial {...materialProps} />
      </mesh>
      <mesh position={[0, -height / 2 + 0.03, 0]} receiveShadow>
        <boxGeometry args={[length + 0.06, 0.06, Math.max(thickness + 0.04, 0.18)]} />
        <meshStandardMaterial color={style === 'safety' ? '#6a5a14' : accent} roughness={0.9} metalness={0.02} />
      </mesh>
    </group>
  );
}

export default function Structures3D({ building, visibleFloor = null, floorOffsets = {} }) {
  return (
    <group>
      {(building.structures || [])
        .filter((structure) => visibleFloor == null || structure.floor === visibleFloor)
        .map((structure) => {
          const baseY = (structure.floor - 1) * building.floorHeight + 0.12;
          const height = getStructureHeight(structure);
          const labelPosition = getStructureLabelPosition(structure);
          const floorOffset = floorOffsets[structure.floor] || [0, 0, 0];

          if (structure.points?.length >= 2) {
            return (
              <group key={structure.id} position={floorOffset}>
                {structure.points.slice(1).map((point, index) => (
                  <SegmentMesh
                    key={`${structure.id}-segment-${index}`}
                    from={structure.points[index]}
                    to={point}
                    baseY={baseY}
                    structure={structure}
                  />
                ))}
                {!!structure.name && (
                  <Html position={[labelPosition.x, baseY + height + 0.2, labelPosition.z]} center distanceFactor={10}>
                    {labelBubble(structure.name)}
                  </Html>
                )}
              </group>
            );
          }

          const thickness = getStructureThickness(structure);
          const color = getStructureColor(structure);
          const accent = getStructureAccent(structure);

          return (
            <group key={structure.id} position={[structure.x + floorOffset[0], baseY + height / 2 + floorOffset[1], structure.z + floorOffset[2]]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[structure.width, height, thickness]} />
                <meshStandardMaterial color={color} roughness={0.86} metalness={0.05} />
              </mesh>
              <mesh position={[0, -height / 2 + 0.03, 0]} receiveShadow>
                <boxGeometry args={[structure.width + 0.06, 0.06, Math.max(thickness + 0.04, 0.18)]} />
                <meshStandardMaterial color={accent} roughness={0.9} metalness={0.02} />
              </mesh>
              {!!structure.name && (
                <Html position={[0, height / 2 + 0.2, 0]} center distanceFactor={10}>
                  {labelBubble(structure.name)}
                </Html>
              )}
            </group>
          );
        })}
    </group>
  );
}
