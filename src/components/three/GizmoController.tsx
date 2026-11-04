'use client';

import { useEffect, useRef } from 'react';
import { TransformControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEditorStore } from '@/stores/useEditorStore';
import { usePlanStore } from '@/stores/usePlanStore';
import { useHistoryStore } from '@/stores/useHistoryStore';

/**
 * GizmoController — 선택된 오브젝트에 TransformControls 기즈모를 표시합니다.
 * W=translate, E=rotate, R=scale 모드를 자동으로 적용합니다.
 */
export default function GizmoController() {
  const controlsRef = useRef<any>(null);
  const { scene } = useThree();

  const editMode = useEditorStore((s) => s.editMode);
  const selectedPlacementId = useEditorStore((s) => s.selectedPlacementId);
  const selectedBuildingId = useEditorStore((s) => s.selectedBuildingId);

  const plan = usePlanStore((s) => s.plan);
  const setPlacementPosition = usePlanStore((s) => s.setPlacementPosition);
  const updatePlacementRotation = usePlanStore((s) => s.updatePlacementRotation);
  const updatePlacementScale = usePlanStore((s) => s.updatePlacementScale);
  const pushState = useHistoryStore((s) => s.pushState);

  // Find the selected placement's 3D object
  const selectedBuilding = plan.buildings.find((b) => b.id === selectedBuildingId);
  const selectedPlacement = selectedBuilding?.placements.find((p) => p.id === selectedPlacementId);

  // Map editMode to TransformControls mode
  const gizmoMode = editMode === 'rotate' ? 'rotate' : editMode === 'scale' ? 'scale' : 'translate';
  const showGizmo = selectedPlacement && ['move', 'rotate', 'scale'].includes(editMode);

  useEffect(() => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;

    const onDragStart = () => {
      pushState(plan, '오브젝트 이동');
      // Disable camera controls during gizmo drag
      const cameraControls = (scene as any).__cameraControls;
      if (cameraControls) cameraControls.enabled = false;
    };

    const onDragEnd = () => {
      const cameraControls = (scene as any).__cameraControls;
      if (cameraControls) cameraControls.enabled = true;

      if (!controlsRef.current?.object || !selectedPlacement) return;
      const obj = controlsRef.current.object;

      if (gizmoMode === 'translate') {
        setPlacementPosition(selectedBuildingId, selectedPlacement.id, {
          x: Number(obj.position.x.toFixed(2)),
          y: Number(obj.position.y.toFixed(2)),
          z: Number(obj.position.z.toFixed(2)),
        });
      } else if (gizmoMode === 'rotate') {
        updatePlacementRotation(selectedBuildingId, selectedPlacement.id, obj.rotation.y);
      } else if (gizmoMode === 'scale') {
        updatePlacementScale(selectedBuildingId, selectedPlacement.id, Number(obj.scale.x.toFixed(2)));
      }
    };

    controls.addEventListener('dragging-changed', (e: any) => {
      if (e.value) onDragStart();
      else onDragEnd();
    });

    return () => {
      controls.removeEventListener('dragging-changed', onDragStart);
      controls.removeEventListener('dragging-changed', onDragEnd);
    };
  }, [selectedPlacement, gizmoMode, selectedBuildingId, plan, pushState, setPlacementPosition, updatePlacementRotation, updatePlacementScale, scene]);

  if (!showGizmo || !selectedPlacement) return null;

  // Find the 3D object by traversing the scene
  // The PlacedAssets3D component names its groups with the placement id
  let targetObject: any = null;
  scene.traverse((obj: any) => {
    if (obj.userData?.placementId === selectedPlacementId) {
      targetObject = obj;
    }
  });

  if (!targetObject) return null;

  return (
    <TransformControls
      ref={controlsRef}
      object={targetObject}
      mode={gizmoMode}
      size={0.7}
      showX
      showY={gizmoMode !== 'translate'} // Y축 이동은 대부분 불필요 (바닥 구속)
      showZ
    />
  );
}
