import React from 'react';

/* ── Concrete slab ground ── */
function ConcreteGround({ totalWidth, totalDepth }) {
  const slabSize = 12;
  const cols = Math.max(1, Math.ceil(totalWidth / slabSize));
  const rows = Math.max(1, Math.ceil(totalDepth / slabSize));
  const startX = -((cols - 1) * slabSize) / 2;
  const startZ = -((rows - 1) * slabSize) / 2;

  return (
    <group position={[0, -0.14, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[totalWidth, 0.12, totalDepth]} />
        <meshStandardMaterial color="#585f66" roughness={0.96} metalness={0.02} />
      </mesh>
      {Array.from({ length: cols + 1 }).map((_, index) => {
        const x = -totalWidth / 2 + index * slabSize;
        return (
          <mesh key={`cgx-${index}`} position={[x, 0.065, 0]} receiveShadow>
            <boxGeometry args={[0.06, 0.01, totalDepth]} />
            <meshStandardMaterial color="#7a828a" roughness={1} />
          </mesh>
        );
      })}
      {Array.from({ length: rows + 1 }).map((_, index) => {
        const z = -totalDepth / 2 + index * slabSize;
        return (
          <mesh key={`cgz-${index}`} position={[0, 0.065, z]} receiveShadow>
            <boxGeometry args={[totalWidth, 0.01, 0.06]} />
            <meshStandardMaterial color="#7a828a" roughness={1} />
          </mesh>
        );
      })}
      {Array.from({ length: cols * rows }).map((_, index) => {
        const ix = index % cols;
        const iz = Math.floor(index / cols);
        const tone = (ix + iz) % 3 === 0 ? '#626a72' : (ix + iz) % 3 === 1 ? '#535a61' : '#5d656d';
        return (
          <mesh key={`cp-${ix}-${iz}`} position={[startX + ix * slabSize, 0.071, startZ + iz * slabSize]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[slabSize - 0.18, slabSize - 0.18]} />
            <meshStandardMaterial color={tone} roughness={0.98} metalness={0.01} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ── Stone paver ground ── */
function StoneGround({ totalWidth, totalDepth }) {
  const stoneW = 4.8;
  const stoneD = 4.2;
  const cols = Math.max(1, Math.ceil(totalWidth / stoneW));
  const rows = Math.max(1, Math.ceil(totalDepth / stoneD));
  const startX = -((cols - 1) * stoneW) / 2;
  const startZ = -((rows - 1) * stoneD) / 2;

  return (
    <group position={[0, -0.14, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[totalWidth, 0.14, totalDepth]} />
        <meshStandardMaterial color="#766d61" roughness={0.98} metalness={0.01} />
      </mesh>
      {Array.from({ length: cols * rows }).map((_, index) => {
        const ix = index % cols;
        const iz = Math.floor(index / cols);
        const offsetX = ((iz % 2) * stoneW) / 2;
        const width = stoneW * (0.82 + ((ix + iz) % 3) * 0.08);
        const depth = stoneD * (0.78 + ((ix * 2 + iz) % 3) * 0.09);
        const tone = (ix + iz) % 4 === 0 ? '#bcb19d' : (ix + iz) % 4 === 1 ? '#a99c88' : (ix + iz) % 4 === 2 ? '#c9bea9' : '#958874';
        return (
          <mesh key={`stone-${ix}-${iz}`} position={[startX + ix * stoneW + offsetX, 0.076, startZ + iz * stoneD]} rotation={[-Math.PI / 2, 0, ((ix + iz) % 2) * 0.03]} receiveShadow>
            <planeGeometry args={[width, depth]} />
            <meshStandardMaterial color={tone} roughness={0.97} metalness={0.01} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ── Asphalt ground ── */
function AsphaltGround({ totalWidth, totalDepth }) {
  return (
    <group position={[0, -0.14, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[totalWidth, 0.14, totalDepth]} />
        <meshStandardMaterial color="#2a2c2e" roughness={0.98} metalness={0.01} />
      </mesh>
      {/* Lane markings */}
      {[-2, -1, 0, 1, 2].map((lane) => (
        <React.Fragment key={`lane-${lane}`}>
          {Array.from({ length: Math.ceil(totalDepth / 8) }).map((_, i) => (
            <mesh key={`dash-${lane}-${i}`} position={[lane * 14, 0.076, -totalDepth / 2 + i * 8 + 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[0.2, 3]} />
              <meshStandardMaterial color="#f0e860" roughness={0.7} metalness={0.05} opacity={0.7} transparent />
            </mesh>
          ))}
        </React.Fragment>
      ))}
      {/* Random patches for realism */}
      {Array.from({ length: 12 }).map((_, i) => {
        const x = (Math.sin(i * 7.3) * totalWidth * 0.35);
        const z = (Math.cos(i * 4.7) * totalDepth * 0.35);
        const tone = i % 3 === 0 ? '#353738' : i % 3 === 1 ? '#222426' : '#2e3032';
        return (
          <mesh key={`ap-${i}`} position={[x, 0.072, z]} rotation={[-Math.PI / 2, 0, i * 0.4]} receiveShadow>
            <planeGeometry args={[4 + i * 0.3, 3 + i * 0.2]} />
            <meshStandardMaterial color={tone} roughness={0.99} metalness={0.01} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ── Epoxy coated ground ── */
function EpoxyGround({ totalWidth, totalDepth, color = '#4a6a5a' }) {
  return (
    <group position={[0, -0.14, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[totalWidth, 0.12, totalDepth]} />
        <meshStandardMaterial color={color} roughness={0.25} metalness={0.15} envMapIntensity={0.8} />
      </mesh>
      {/* Safety zone lines */}
      {[-1, 0, 1].map((lane) => (
        <mesh key={`epoxy-lane-${lane}`} position={[lane * 18, 0.066, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[0.12, totalDepth * 0.9]} />
          <meshStandardMaterial color="#e8e840" roughness={0.4} metalness={0.1} opacity={0.5} transparent />
        </mesh>
      ))}
    </group>
  );
}

/* ── Interlocking block ground ── */
function InterlockingGround({ totalWidth, totalDepth }) {
  const blockW = 2.0;
  const blockD = 1.0;
  const cols = Math.max(1, Math.ceil(totalWidth / blockW));
  const rows = Math.max(1, Math.ceil(totalDepth / blockD));
  const tones = ['#a08872', '#8e7a66', '#b59a82', '#9c8a74', '#c4a890', '#7a6c5c'];

  return (
    <group position={[0, -0.14, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[totalWidth, 0.1, totalDepth]} />
        <meshStandardMaterial color="#8a7c6c" roughness={0.94} metalness={0.02} />
      </mesh>
      {Array.from({ length: Math.min(cols * rows, 800) }).map((_, index) => {
        const ix = index % cols;
        const iz = Math.floor(index / cols);
        const offsetX = (iz % 2) * (blockW * 0.5);
        const x = -totalWidth / 2 + ix * blockW + offsetX + blockW / 2;
        const z = -totalDepth / 2 + iz * blockD + blockD / 2;
        if (x > totalWidth / 2 || z > totalDepth / 2) return null;
        const tone = tones[(ix * 3 + iz * 7) % tones.length];
        return (
          <mesh key={`ib-${ix}-${iz}`} position={[x, 0.056, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[blockW - 0.08, blockD - 0.06]} />
            <meshStandardMaterial color={tone} roughness={0.95} metalness={0.01} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ── Steel plate ground ── */
function SteelPlateGround({ totalWidth, totalDepth }) {
  const plateSize = 6;
  const cols = Math.max(1, Math.ceil(totalWidth / plateSize));
  const rows = Math.max(1, Math.ceil(totalDepth / plateSize));

  return (
    <group position={[0, -0.14, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[totalWidth, 0.08, totalDepth]} />
        <meshStandardMaterial color="#5a5e62" roughness={0.5} metalness={0.6} />
      </mesh>
      {Array.from({ length: cols * rows }).map((_, index) => {
        const ix = index % cols;
        const iz = Math.floor(index / cols);
        const x = -totalWidth / 2 + ix * plateSize + plateSize / 2;
        const z = -totalDepth / 2 + iz * plateSize + plateSize / 2;
        const tone = (ix + iz) % 2 === 0 ? '#686c70' : '#5c6064';
        return (
          <mesh key={`sp-${ix}-${iz}`} position={[x, 0.046, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[plateSize - 0.12, plateSize - 0.12]} />
            <meshStandardMaterial color={tone} roughness={0.45} metalness={0.55} envMapIntensity={0.6} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ── Grass/Outdoor ground ── */
function GrassGround({ totalWidth, totalDepth }) {
  return (
    <group position={[0, -0.14, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[totalWidth, 0.16, totalDepth]} />
        <meshStandardMaterial color="#3a5a30" roughness={0.98} metalness={0.01} />
      </mesh>
      {Array.from({ length: 20 }).map((_, i) => {
        const x = Math.sin(i * 5.1) * totalWidth * 0.4;
        const z = Math.cos(i * 3.7) * totalDepth * 0.4;
        const tone = i % 3 === 0 ? '#4a6a3a' : i % 3 === 1 ? '#2e4a22' : '#3d5c2e';
        const size = 4 + (i % 5) * 1.5;
        return (
          <mesh key={`gp-${i}`} position={[x, 0.086, z]} rotation={[-Math.PI / 2, 0, i * 1.1]} receiveShadow>
            <planeGeometry args={[size, size]} />
            <meshStandardMaterial color={tone} roughness={0.99} metalness={0.01} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ── Main export ── */
export default function GroundSkin({ sceneExtent, groundPreset }) {
  const totalWidth = sceneExtent * 1.4;
  const totalDepth = sceneExtent * 1.2;

  if (!groundPreset || groundPreset === 'none') return null;
  if (groundPreset === 'ground2') return <StoneGround totalWidth={totalWidth} totalDepth={totalDepth} />;
  if (groundPreset === 'asphalt') return <AsphaltGround totalWidth={totalWidth} totalDepth={totalDepth} />;
  if (groundPreset === 'epoxyGreen') return <EpoxyGround totalWidth={totalWidth} totalDepth={totalDepth} color="#4a6a5a" />;
  if (groundPreset === 'epoxyGray') return <EpoxyGround totalWidth={totalWidth} totalDepth={totalDepth} color="#5a5e66" />;
  if (groundPreset === 'interlocking') return <InterlockingGround totalWidth={totalWidth} totalDepth={totalDepth} />;
  if (groundPreset === 'steelPlate') return <SteelPlateGround totalWidth={totalWidth} totalDepth={totalDepth} />;
  if (groundPreset === 'grass') return <GrassGround totalWidth={totalWidth} totalDepth={totalDepth} />;
  return <ConcreteGround totalWidth={totalWidth} totalDepth={totalDepth} />;
}
