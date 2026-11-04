import React from 'react';
import { Text } from '@react-three/drei';
import { getFloorSlabVisualSpec } from './sceneVisuals';

export default function FloorSlabs({
  building,
  selectedFloor,
  isSelected,
  onSelectBuilding,
  onSelectFloor,
  floorFocusMode = 'all',
  onPickPoint,
  floorOffsets = {},
}) {
  return (
    <group>
      {Array.from({ length: building.floors }).map((_, i) => {
        const floorNumber = i + 1;
        const isVisible = floorFocusMode === 'all' || floorFocusMode === 'floor-slide' || !isSelected || floorNumber === selectedFloor;
        if (!isVisible) return null;
        const floorOffset = floorOffsets[floorNumber] || [0, 0, 0];
        const slabSpec = getFloorSlabVisualSpec({
          building,
          floorNumber,
          isSelectedBuilding: isSelected,
          selectedFloor,
        });

        return (
          <group key={`slab-${building.id}-${i}`} position={floorOffset}>
            <mesh
              position={[0, i * building.floorHeight, 0]}
              receiveShadow
              onClick={(event) => {
                event.stopPropagation();
                onSelectBuilding?.(building.id);
                onSelectFloor?.(floorNumber);
                if (onPickPoint && floorNumber === selectedFloor) {
                  onPickPoint({
                    buildingId: building.id,
                    floor: floorNumber,
                    x: event.point.x - building.position[0],
                    z: event.point.z - building.position[2],
                  });
                }
              }}
            >
              <boxGeometry args={[building.width, 0.2, building.depth]} />
              <meshStandardMaterial
                color={slabSpec.baseColor}
                metalness={slabSpec.metalness}
                roughness={slabSpec.roughness}
                envMapIntensity={0.6}
              />
            </mesh>
            <Text
              position={[-building.width / 2 + 1.6, i * building.floorHeight + 0.25, building.depth / 2 - 1.4]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.8}
              color="#ffffff"
              anchorX="left"
              anchorY="middle"
            >
              {floorNumber}F
            </Text>
            {floorNumber === selectedFloor && isSelected && (
              <mesh position={[0, i * building.floorHeight + 0.12, 0]}>
                <boxGeometry args={[building.width + 0.2, 0.04, building.depth + 0.2]} />
                <meshStandardMaterial color={slabSpec.overlayColor} transparent opacity={slabSpec.overlayOpacity} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
