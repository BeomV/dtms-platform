import React from 'react';
import { WHOLE_BUILDING_REFERENCE_HEIGHT } from './viewerConfig';
import { ModuleInstance, useModule } from './viewerModelUtils';

export default function WholeBuildingSkin({ building, facadeSet, hidden = false }) {
  const skin = useModule(facadeSet.path);
  if (hidden) return null;
  const targetHeight = building.floors * building.floorHeight + 0.3;
  const safeSize = {
    x: Math.max(skin.size.x, 0.001),
    y: Math.max(skin.size.y, 0.001),
    z: Math.max(skin.size.z, 0.001),
  };
  const scale = [
    building.width / safeSize.x,
    (targetHeight / safeSize.y) * (facadeSet.heightBias || 1),
    building.depth / safeSize.z,
  ];
  const liftY = (facadeSet.floorBaseOffset || 0) * (targetHeight / WHOLE_BUILDING_REFERENCE_HEIGHT);

  return (
    <ModuleInstance
      scene={skin.scene}
      position={[0, liftY, 0]}
      scale={scale}
      anchor="bottom-center"
      preserveMaterials
    />
  );
}
