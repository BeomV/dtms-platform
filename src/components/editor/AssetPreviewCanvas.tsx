'use client';

import { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stage, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';

function GLBModel({ path, scale = 1 }: { path: string; scale: number }) {
  const gltf = useGLTF(path);
  const cloned = useMemo(() => {
    const c = skeletonClone(gltf.scene);
    const box = new THREE.Box3().setFromObject(c);
    const center = new THREE.Vector3();
    box.getCenter(center);
    c.position.x -= center.x;
    c.position.y -= box.min.y;
    c.position.z -= center.z;
    return c;
  }, [gltf.scene]);

  return <primitive object={cloned} scale={[scale, scale, scale]} />;
}

function ProceduralPreview({ type }: { type?: string | null }) {
  const map: Record<string, { size: [number, number, number]; color: string }> = {
    partition: { size: [2.4, 1.6, 0.08], color: '#b8c6d1' },
    'low-wall': { size: [2.8, 1.1, 0.12], color: '#c6c1b7' },
    wall: { size: [3.2, 2.8, 0.16], color: '#d8d3c8' },
  };
  const s = map[type || 'partition'] || map.partition;
  return (
    <mesh position={[0, s.size[1] / 2, 0]}>
      <boxGeometry args={s.size} />
      <meshStandardMaterial color={s.color} roughness={0.8} />
    </mesh>
  );
}

interface Props {
  path: string;
  scale?: number;
  kind?: string;
  proceduralType?: string | null;
}

export default function AssetPreviewCanvas({ path, scale = 1, kind, proceduralType }: Props) {
  return (
    <Canvas
      camera={{ position: [2.5, 1.8, 2.5], fov: 32 }}
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }}
    >
      <color attach="background" args={['#222638']} />
      <ambientLight intensity={1.5} />
      <directionalLight position={[3, 5, 2]} intensity={1.2} />
      <Stage intensity={0.4} environment="city" adjustCamera shadows={false}>
        <Suspense fallback={null}>
          {kind === 'procedural' ? (
            <ProceduralPreview type={proceduralType} />
          ) : path ? (
            <GLBModel path={path} scale={scale} />
          ) : null}
        </Suspense>
      </Stage>
      <OrbitControls enablePan={false} autoRotate autoRotateSpeed={3} enableZoom={false} />
    </Canvas>
  );
}
