import React from 'react';
import { Html } from '@react-three/drei';

function bubble(text, selected) {
  return (
    <div
      style={{
        background: selected ? 'rgba(32,46,18,0.92)' : 'rgba(10,16,24,0.9)',
        color: '#eef4ff',
        border: `1px solid ${selected ? 'rgba(255,248,197,0.8)' : 'rgba(120,170,255,0.45)'}`,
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

export default function Zones3D({ building, selectedZoneId, visibleFloor = null, floorOffsets = {} }) {
  return (
    <group>
      {(building.zones || [])
        .filter((zone) => visibleFloor == null || zone.floor === visibleFloor)
        .map((zone) => {
          const y = (zone.floor - 1) * building.floorHeight + 0.08;
          const isSelected = zone.id === selectedZoneId;
          const floorOffset = floorOffsets[zone.floor] || [0, 0, 0];
          return (
            <group key={zone.id} position={[zone.x + floorOffset[0], y + floorOffset[1], zone.z + floorOffset[2]]}>
              <mesh receiveShadow>
                <boxGeometry args={[zone.width, 0.12, zone.depth]} />
                <meshStandardMaterial color={zone.color || '#66bb6a'} transparent opacity={isSelected ? 0.6 : 0.35} />
              </mesh>
              {!!zone.name && (
                <Html position={[0, 0.24, 0]} center distanceFactor={10}>
                  {bubble(zone.name, isSelected)}
                </Html>
              )}
            </group>
          );
        })}
    </group>
  );
}
