import * as THREE from 'three';

export function shouldAutoLoopPlacementAnimations(placement) {
  const pathLower = String(placement.path || '').toLowerCase();
  const assetLower = String(placement.assetName || '').toLowerCase();
  return (
    placement.animation?.type === 'route-move' ||
    pathLower.includes('worker') ||
    pathLower.includes('forklift') ||
    assetLower.includes('worker') ||
    assetLower.includes('forklift')
  );
}

export function createPlacementFallbackMesh({
  color = '#89a1bc',
  roughness = 0.75,
  metalness = 0.02,
} = {}) {
  const fallback = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  );
  fallback.position.y = 0.5;
  fallback.userData.height = 1;
  return fallback;
}

export async function createStandalonePlacementObject({
  placement,
  resolveAssetPath,
  loadAsset,
  createProceduralAsset,
  computeObjectHeight,
  skeletonClone,
}) {
  if (placement.assetId && createProceduralAsset) {
    const procedural = createProceduralAsset(placement);
    if (procedural) {
      return procedural;
    }
  }

  if (!placement.path) {
    return createPlacementFallbackMesh();
  }

  try {
    const module = await loadAsset(resolveAssetPath(placement.path));
    const clone = skeletonClone(module.scene);
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    clone.userData.height = computeObjectHeight(clone);
    clone.userData.animations = module.animations || [];
    return clone;
  } catch (error) {
    console.warn('Failed to load placement asset:', placement.path, error);
    return createPlacementFallbackMesh({ color: '#d28b8b' });
  }
}

export function createPlacementAnimationRuntime(object, placement) {
  let mixer = null;
  const actions = new Map();
  const animations = object.userData.animations || [];

  if (!animations.length) {
    return { mixer, actions };
  }

  mixer = new THREE.AnimationMixer(object);
  animations.forEach((clip) => {
    actions.set(clip.name, mixer.clipAction(clip));
  });

  if (shouldAutoLoopPlacementAnimations(placement)) {
    const preferredAction = Array.from(actions.values())[0] || null;
    if (preferredAction) {
      preferredAction.reset();
      preferredAction.enabled = true;
      preferredAction.paused = false;
      preferredAction.setLoop(THREE.LoopRepeat, Infinity);
      preferredAction.play();
    }
  }

  return { mixer, actions };
}
