import React from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { getRouteVisualSpec } from './routeVisuals';

function TriangleMarker({ position, angle, color, size = 0.45 }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, angle]}>
      <coneGeometry args={[size * 0.45, size, 3]} />
      <meshStandardMaterial color={color} roughness={0.55} metalness={0.12} />
    </mesh>
  );
}

function buildRepeatedMarkers(from, to, y, spacing, color, size) {
  const direction = new THREE.Vector3(to.x - from.x, 0, to.z - from.z);
  const length = direction.length();
  if (length <= 0.01) return null;

  const normalized = direction.clone().normalize();
  const angle = Math.atan2(direction.x, direction.z);
  const markers = [];
  const count = Math.max(1, Math.floor(length / spacing));

  for (let index = 0; index < count; index += 1) {
    const distance = Math.min((index + 0.5) * spacing, length - 0.3);
    const position = new THREE.Vector3(from.x, y + 0.02, from.z).add(normalized.clone().multiplyScalar(distance));
    markers.push(
      <TriangleMarker
        key={`${from.x}-${from.z}-${to.x}-${to.z}-${index}`}
        position={[position.x, position.y, position.z]}
        angle={angle}
        color={color}
        size={size}
      />
    );
  }

  return markers;
}

export default function Routes3D({
  building,
  routes,
  selectedRouteId,
  visibleFloor = null,
  variant = 'safety',
  floorOffsets = {},
  highlightAllRoutes = false,
}) {
  const routeList = routes || [];

  return (
    <group>
      {routeList
        .filter((route) => visibleFloor == null || route.floor === visibleFloor)
        .map((route) => {
          const isSelected = route.id === selectedRouteId || highlightAllRoutes;
          const spec = getRouteVisualSpec({
            variant,
            routeColor: route.color,
            isSelected,
            highlightAllRoutes,
          });
          const y = (route.floor - 1) * building.floorHeight + spec.yOffset;
          const floorOffset = floorOffsets[route.floor] || [0, 0, 0];
          const points = route.points.map((point) => [point.x + floorOffset[0], y + floorOffset[1], point.z + floorOffset[2]]);

          if (variant === 'safety') {
            return (
              <group key={route.id}>
                <Line
                  points={points}
                  color={spec.color}
                  lineWidth={spec.lineWidth}
                  transparent
                  opacity={spec.opacity}
                />
              </group>
            );
          }

          return (
            <group key={route.id}>
              <Line points={points} color={spec.color} lineWidth={spec.lineWidth} transparent opacity={spec.opacity} />
              {route.points.slice(1).map((point, index) =>
                buildRepeatedMarkers(
                  {
                    x: route.points[index].x + floorOffset[0],
                    z: route.points[index].z + floorOffset[2],
                  },
                  {
                    x: point.x + floorOffset[0],
                    z: point.z + floorOffset[2],
                  },
                  y + floorOffset[1],
                  spec.markerSpacing,
                  spec.color,
                  spec.markerSize
                )
              )}
            </group>
          );
        })}
    </group>
  );
}
