import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';

function cloneSceneWithMaterial(sourceScene, material) {
  const clone = skeletonClone(sourceScene);
  clone.traverse((child) => {
    if (child.isMesh) {
      child.material = material.clone();
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return clone;
}

function cloneScenePreserveMaterials(sourceScene) {
  const clone = skeletonClone(sourceScene);
  clone.traverse((child) => {
    if (child.isMesh) {
      child.material = child.material?.clone?.() || child.material;
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return clone;
}

function normalizeSceneOrigin(sourceScene, material, anchor = 'bottom-center', preserveMaterials = false) {
  const clone = preserveMaterials ? cloneScenePreserveMaterials(sourceScene) : cloneSceneWithMaterial(sourceScene, material);
  const box = new THREE.Box3().setFromObject(clone);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  if (anchor === 'bottom-center') {
    clone.position.x -= center.x;
    clone.position.y -= box.min.y;
    clone.position.z -= center.z;
  } else if (anchor === 'center') {
    clone.position.x -= center.x;
    clone.position.y -= center.y;
    clone.position.z -= center.z;
  }

  return { clone, size };
}

export function useModule(path) {
  const { scene, animations } = useGLTF(path);
  return useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    box.getSize(size);
    return { scene, size, animations: animations || [] };
  }, [animations, scene]);
}

export function ModuleInstance({
  scene,
  material,
  position,
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  anchor = 'bottom-center',
  preserveMaterials = false,
}) {
  const object = useMemo(
    () => normalizeSceneOrigin(scene, material, anchor, preserveMaterials).clone,
    [scene, material, anchor, preserveMaterials]
  );

  return <primitive object={object} position={position} rotation={rotation} scale={scale} />;
}
