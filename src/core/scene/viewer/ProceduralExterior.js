import React, { useMemo } from 'react';
import * as THREE from 'three';

/* ── Roof ── */
function ProceduralRoof({ building, theme, width, depth, totalHeight }) {
  const roofY = totalHeight;
  if (building.roofType === 'gable') {
    return (
      <group position={[0, roofY, 0]}>
        <mesh rotation={[0, 0, Math.PI / 7]} position={[-width * 0.18, 0.46, 0]} receiveShadow>
          <boxGeometry args={[width * 0.66, 0.16, depth + 0.28]} />
          <meshStandardMaterial color={theme.roof} metalness={0.12} roughness={0.52} envMapIntensity={0.8} />
        </mesh>
        <mesh rotation={[0, 0, -Math.PI / 7]} position={[width * 0.18, 0.46, 0]} receiveShadow>
          <boxGeometry args={[width * 0.66, 0.16, depth + 0.28]} />
          <meshStandardMaterial color={theme.roof} metalness={0.12} roughness={0.52} envMapIntensity={0.8} />
        </mesh>
      </group>
    );
  }

  return (
    <mesh position={[0, roofY + 0.08, 0]} receiveShadow>
      <boxGeometry args={[width + 0.06, 0.16, depth + 0.06]} />
      <meshStandardMaterial color={theme.roof} metalness={0.12} roughness={0.55} envMapIntensity={0.75} />
    </mesh>
  );
}

/* ── InstancedMesh windows for performance ── */
function InstancedWindows({ positions, size, color, roughness = 0.2, metalness = 0.3, envMapIntensity = 1, rotation }) {
  const meshRef = React.useRef();
  const count = positions.length;

  const geometry = useMemo(() => new THREE.BoxGeometry(size[0], size[1], size[2]), [size]);

  React.useEffect(() => {
    if (!meshRef.current || count === 0) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const [x, y, z] = positions[i];
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [positions, count]);

  if (count === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, count]} rotation={rotation} receiveShadow>
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} envMapIntensity={envMapIntensity} />
    </instancedMesh>
  );
}

/* ── Simplified exterior for non-selected buildings ── */
function SimplifiedExterior({ building, theme }) {
  const totalHeight = building.floors * building.floorHeight;
  const w = building.width;
  const d = building.depth;
  const wallY = totalHeight / 2;

  return (
    <>
      {/* 4 walls as single boxes */}
      <mesh position={[0, wallY, d / 2]} castShadow>
        <boxGeometry args={[w, totalHeight, building.wallThickness]} />
        <meshStandardMaterial color={theme.wall} roughness={0.7} />
      </mesh>
      <mesh position={[0, wallY, -d / 2]} castShadow>
        <boxGeometry args={[w, totalHeight, building.wallThickness]} />
        <meshStandardMaterial color={theme.wall} roughness={0.7} />
      </mesh>
      <mesh position={[w / 2, wallY, 0]} castShadow>
        <boxGeometry args={[building.wallThickness, totalHeight, d]} />
        <meshStandardMaterial color={theme.wall2} roughness={0.7} />
      </mesh>
      <mesh position={[-w / 2, wallY, 0]} castShadow>
        <boxGeometry args={[building.wallThickness, totalHeight, d]} />
        <meshStandardMaterial color={theme.wall2} roughness={0.7} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, totalHeight + 0.08, 0]} receiveShadow>
        <boxGeometry args={[w + 0.06, 0.16, d + 0.06]} />
        <meshStandardMaterial color={theme.roof} roughness={0.55} />
      </mesh>
    </>
  );
}

/* ── Main ProceduralExterior ── */
export default function ProceduralExterior({ building, theme, hidden = false, isSelected = true }) {
  if (hidden) return null;

  // Non-selected buildings use simplified LOD version (massive perf win)
  if (!isSelected) {
    return <SimplifiedExterior building={building} theme={theme} />;
  }

  const totalHeight = building.floors * building.floorHeight;
  const visibleWidth = Math.max(1, building.width - 0.22);
  const visibleDepth = Math.max(1, building.depth - 0.22);
  const wallY = totalHeight / 2;
  const floorRows = Array.from({ length: building.floors }, (_, index) => index);
  const frontBayCount = Math.max(3, Math.floor(visibleWidth / 5.5));
  const sideBayCount = Math.max(2, Math.floor(visibleDepth / 6));
  const frontBaySpacing = visibleWidth / frontBayCount;
  const sideBaySpacing = visibleDepth / sideBayCount;
  const frontWindowWidth = Math.min(2.8, frontBaySpacing * 0.58);
  const sideWindowWidth = Math.min(2.2, sideBaySpacing * 0.54);
  const windowHeight = Math.min(1.8, Math.max(1.15, building.floorHeight * 0.34));
  const sillOffset = Math.min(0.95, Math.max(0.5, building.floorHeight * 0.18));
  const bandDepth = 0.08;
  const pilasterWidth = 0.16;
  const parapetHeight = 0.38;
  const frontFaceZ = visibleDepth / 2 + building.wallThickness / 2 + 0.02;
  const backFaceZ = -visibleDepth / 2 - building.wallThickness / 2 - 0.02;
  const sideFaceX = visibleWidth / 2 + building.wallThickness / 2 + 0.02;

  // Collect window positions for batched rendering
  const frontGlassPositions = [];
  const frontFramePositions = [];
  const backGlassPositions = [];
  const sideRGlassPositions = [];
  const sideLGlassPositions = [];

  for (const floorIndex of floorRows) {
    const centerY = floorIndex * building.floorHeight + sillOffset + windowHeight / 2;
    for (let bayIndex = 0; bayIndex < frontBayCount; bayIndex++) {
      const x = -visibleWidth / 2 + frontBaySpacing * (bayIndex + 0.5);
      frontGlassPositions.push([x, centerY, frontFaceZ + 0.09]);
      frontFramePositions.push([x, centerY, frontFaceZ + 0.05]);
      backGlassPositions.push([x, centerY, backFaceZ - 0.09]);
    }
    for (let bayIndex = 0; bayIndex < sideBayCount; bayIndex++) {
      const z = -visibleDepth / 2 + sideBaySpacing * (bayIndex + 0.5);
      sideRGlassPositions.push([sideFaceX + 0.05, centerY, z]);
      sideLGlassPositions.push([-sideFaceX - 0.05, centerY, z]);
    }
  }

  return (
    <>
      {/* 4 walls */}
      <group>
        <mesh position={[0, wallY, visibleDepth / 2]} castShadow receiveShadow>
          <boxGeometry args={[visibleWidth, totalHeight, building.wallThickness]} />
          <meshStandardMaterial color={theme.wall} metalness={0.08} roughness={0.62} envMapIntensity={0.7} />
        </mesh>
        <mesh position={[0, wallY, -visibleDepth / 2]} castShadow receiveShadow>
          <boxGeometry args={[visibleWidth, totalHeight, building.wallThickness]} />
          <meshStandardMaterial color={theme.wall} metalness={0.08} roughness={0.62} envMapIntensity={0.7} />
        </mesh>
        <mesh position={[visibleWidth / 2, wallY, 0]} castShadow receiveShadow>
          <boxGeometry args={[building.wallThickness, totalHeight, visibleDepth]} />
          <meshStandardMaterial color={theme.wall2} metalness={0.08} roughness={0.62} envMapIntensity={0.7} />
        </mesh>
        <mesh position={[-visibleWidth / 2, wallY, 0]} castShadow receiveShadow>
          <boxGeometry args={[building.wallThickness, totalHeight, visibleDepth]} />
          <meshStandardMaterial color={theme.wall2} metalness={0.08} roughness={0.62} envMapIntensity={0.7} />
        </mesh>
      </group>

      {/* Base */}
      <mesh position={[0, 0.2, 0]} receiveShadow>
        <boxGeometry args={[visibleWidth + 0.04, 0.4, visibleDepth + 0.04]} />
        <meshStandardMaterial color="#505860" roughness={0.92} metalness={0.04} />
      </mesh>

      {/* Floor bands */}
      <group>
        {floorRows.map((floorIndex) => {
          const bandY = floorIndex * building.floorHeight + Math.max(0.32, sillOffset - 0.16);
          return (
            <mesh key={`band-${building.id}-${floorIndex}`} position={[0, bandY, visibleDepth / 2 + bandDepth / 2]} receiveShadow>
              <boxGeometry args={[visibleWidth, 0.1, bandDepth]} />
              <meshStandardMaterial color="#59636c" roughness={0.84} metalness={0.05} />
            </mesh>
          );
        })}
      </group>

      {/* Front windows — batched */}
      <InstancedWindows
        positions={frontFramePositions}
        size={[frontWindowWidth + 0.22, windowHeight + 0.18, 0.08]}
        color="#40474f"
        roughness={0.78}
        metalness={0.18}
      />
      <InstancedWindows
        positions={frontGlassPositions}
        size={[frontWindowWidth, windowHeight, 0.04]}
        color="#c7d8e6"
        roughness={0.16}
        metalness={0.35}
        envMapIntensity={1.1}
      />

      {/* Back windows — batched */}
      <InstancedWindows
        positions={backGlassPositions}
        size={[frontWindowWidth, windowHeight, 0.04]}
        color="#b9c9d8"
        roughness={0.2}
        metalness={0.28}
        envMapIntensity={0.95}
      />

      {/* Side windows — batched */}
      <InstancedWindows
        positions={sideRGlassPositions}
        size={[sideWindowWidth, windowHeight, 0.06]}
        color="#c2d2df"
        roughness={0.18}
        metalness={0.3}
        rotation={[0, Math.PI / 2, 0]}
      />
      <InstancedWindows
        positions={sideLGlassPositions}
        size={[sideWindowWidth, windowHeight, 0.06]}
        color="#c2d2df"
        roughness={0.18}
        metalness={0.3}
        rotation={[0, Math.PI / 2, 0]}
      />

      {/* Pilasters */}
      <group>
        {Array.from({ length: sideBayCount - 1 }).map((_, index) => {
          const z = -visibleDepth / 2 + sideBaySpacing * (index + 1);
          return (
            <React.Fragment key={`pilaster-${building.id}-${index}`}>
              <mesh position={[sideFaceX + bandDepth / 2, wallY, z]} receiveShadow>
                <boxGeometry args={[bandDepth, totalHeight, pilasterWidth]} />
                <meshStandardMaterial color="#68717a" roughness={0.82} metalness={0.05} />
              </mesh>
              <mesh position={[-sideFaceX - bandDepth / 2, wallY, z]} receiveShadow>
                <boxGeometry args={[bandDepth, totalHeight, pilasterWidth]} />
                <meshStandardMaterial color="#68717a" roughness={0.82} metalness={0.05} />
              </mesh>
            </React.Fragment>
          );
        })}
      </group>

      {/* Parapet — sits exactly on top of walls */}
      <mesh position={[0, totalHeight + parapetHeight / 2, 0]} receiveShadow>
        <boxGeometry args={[visibleWidth + 0.32, parapetHeight, visibleDepth + 0.32]} />
        <meshStandardMaterial color="#d8dde1" roughness={0.86} metalness={0.06} />
      </mesh>

      {/* Roof — sits on parapet, uses totalHeight for exact alignment */}
      <ProceduralRoof building={building} theme={theme} width={visibleWidth} depth={visibleDepth} totalHeight={totalHeight} />
    </>
  );
}
