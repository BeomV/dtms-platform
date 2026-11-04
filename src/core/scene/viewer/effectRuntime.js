import * as THREE from 'three';

import { registerEffectRuntime } from './runtimeRegistry.js';

export async function attachStandaloneAnimatedEffectToPlacement(viewer, placementId, effect, { skeletonClone }) {
  const runtime = viewer.placementRuntime.get(placementId);
  if (!runtime || !effect?.path) return;

  try {
    const gltf = await viewer.loadAsset(viewer.resolveAssetPath(effect.path));
    const root = new THREE.Group();
    const model = skeletonClone(gltf.scene);
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.y -= box.min.y;
    model.position.z -= center.z;
    root.position.fromArray(effect.offset || [0, 0.6, 0]);

    const scale = effect.scale || [1, 1, 1];
    root.scale.set(scale[0] || 1, scale[1] || scale[0] || 1, scale[2] || scale[0] || 1);
    root.add(model);
    runtime.object.add(root);

    let mixer = null;
    if ((gltf.animations || []).length) {
      mixer = new THREE.AnimationMixer(root);
      const action = mixer.clipAction(gltf.animations[0]);
      action.reset();
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.play();
    }

    registerEffectRuntime(viewer, { placementId, root, mixer });
  } catch (error) {
    console.warn('Failed to attach animated effect:', effect.path, error);
  }
}
