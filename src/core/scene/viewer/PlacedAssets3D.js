import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Html, useAnimations } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ModuleInstance, useModule } from './viewerModelUtils';
import { buildRouteSample, sampleRoute } from './routeRuntime';
import { getRuntimeShakeTransform } from './motionVisuals';
import { buildObjectPopup } from './runtimePayloads';

const PROCEDURAL_ASSET_STYLES = {
  partition: {
    size: [2.4, 1.6, 0.08],
    color: '#b8c6d1',
    accent: '#6f7d88',
  },
  'low-wall': {
    size: [2.8, 1.1, 0.12],
    color: '#c6c1b7',
    accent: '#8b8579',
  },
  wall: {
    size: [3.2, 2.8, 0.16],
    color: '#d8d3c8',
    accent: '#938d81',
  },
};


function AnimatedEffectModel({ effect }) {
  const asset = useModule(effect.path);
  const groupRef = useRef();
  const normalizedScene = useMemo(() => {
    const clone = skeletonClone(asset.scene);
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.x -= center.x;
    clone.position.y -= box.min.y;
    clone.position.z -= center.z;
    return clone;
  }, [asset.scene]);
  const { actions, names } = useAnimations(asset.animations || [], groupRef);

  useEffect(() => {
    if (!names.length) return undefined;
    const preferredName = names[0];
    const action = actions[preferredName];
    if (!action) return undefined;
    action.reset();
    action.enabled = true;
    action.paused = false;
    action.setEffectiveWeight?.(1);
    action.setEffectiveTimeScale?.(1);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.fadeIn?.(0.12);
    action.play();
    return () => {
      action.fadeOut?.(0.12);
      action.stop();
    };
  }, [actions, names]);

  return (
    <group
      ref={groupRef}
      position={effect.offset || [0, 0.8, 0]}
      scale={effect.scale || [0.35, 0.35, 0.35]}
      rotation={effect.rotation || [0, 0, 0]}
    >
      <primitive object={normalizedScene} />
    </group>
  );
}

function getAnimationConfig(placement) {
  return {
    type: 'none',
    routeId: null,
    speed: 1,
    loop: true,
    playbackMode: 'loop',
    axis: 'y',
    clipName: '',
    ...(placement.animation || {}),
  };
}

function findRoute(building, placement) {
  const animation = getAnimationConfig(placement);
  if (animation.type !== 'route-move' || !animation.routeId) return null;
  return (building.animationRoutes || []).find((route) => route.id === animation.routeId && route.floor === placement.floor) || null;
}

function bubbleStyle(text) {
  return (
    <div
      style={{
        position: 'relative',
        background: 'rgba(14,18,24,0.92)',
        color: '#dff4ff',
        border: '1px solid #5f87b5',
        borderRadius: 8,
        padding: '5px 8px',
        fontSize: 11,
        whiteSpace: 'nowrap',
        boxShadow: '0 6px 16px rgba(0,0,0,0.35)',
      }}
    >
      {text}
      <span
        style={{
          position: 'absolute',
          left: '50%',
          bottom: -5,
          width: 8,
          height: 8,
          background: 'rgba(14,18,24,0.92)',
          borderRight: '1px solid #5f87b5',
          borderBottom: '1px solid #5f87b5',
          transform: 'translateX(-50%) rotate(45deg)',
        }}
      />
    </div>
  );
}

function ProcessPreviewCard({ popup }) {
  if (!popup) return null;

  const rows = Array.isArray(popup.rows) ? popup.rows : [];
  const columns = Array.isArray(popup.columns) ? popup.columns : [];
  const accentLabel = popup.label || popup.targetKey || '';

  const getChipPalette = (value) => {
    const normalized = String(value || '').trim().toUpperCase();
    if (['OK', 'RUN', 'OPEN', 'NORMAL'].includes(normalized)) {
      return {
        background: 'linear-gradient(135deg, #0d9b72, #11c28b)',
        color: '#ecfff9',
        border: '1px solid rgba(151,255,222,0.35)',
      };
    }
    if (['NG', 'STOP', 'CLOSE', 'FAULT', 'ERROR'].includes(normalized)) {
      return {
        background: 'linear-gradient(135deg, #b53a3a, #ef5f5f)',
        color: '#fff1f1',
        border: '1px solid rgba(255,198,198,0.35)',
      };
    }
    if (['WARN', 'WARNING', 'ALERT'].includes(normalized)) {
      return {
        background: 'linear-gradient(135deg, #b98317, #efb94d)',
        color: '#fff9ec',
        border: '1px solid rgba(255,233,185,0.34)',
      };
    }
    return {
      background: 'linear-gradient(135deg, #1b7d9e, #24a5d2)',
      color: '#eefaff',
      border: '1px solid rgba(190,238,255,0.28)',
    };
  };

  const normalizeRow = (row) => {
    const values = Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : [String(row ?? '').trim()];
    if (!values.length) {
      return { label: '-', value: '' };
    }
    if (values.length === 1) {
      return { label: columns[0] || popup.title || 'Value', value: values[0] };
    }
    if (values.length === 2) {
      return { label: values[0], value: values[1] };
    }
    return {
      label: values.slice(0, values.length - 1).filter(Boolean).join(' · '),
      value: values[values.length - 1],
    };
  };

  return (
    <div
      style={{
        minWidth: 230,
        maxWidth: 340,
        background: popup.bgColor || 'rgba(18,22,28,0.94)',
        color: popup.textColor || '#eef6ff',
        border: `1px solid ${popup.borderColor || 'rgba(174,192,214,0.38)'}`,
        borderRadius: 18,
        padding: 8,
        boxShadow: '0 14px 30px rgba(0,0,0,0.34)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '4px 6px 8px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.1 }}>{popup.title}</div>
          {!!popup.targetKey && (
            <div style={{ fontSize: 10, color: '#9eb0c4', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {popup.targetKey}
            </div>
          )}
        </div>
        {!!accentLabel && (
          <div
            style={{
              padding: '7px 12px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#f4fbff',
              fontSize: 11,
              fontWeight: 700,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {accentLabel}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {rows.map((row, rowIndex) => {
          const normalizedRow = normalizeRow(row);
          const chipPalette = getChipPalette(normalizedRow.value);
          return (
            <div
              key={`${popup.targetKey}-row-${rowIndex}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 14,
                background: 'rgba(255,255,255,0.045)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div style={{ minWidth: 0, color: '#edf5ff', fontSize: 11, fontWeight: 600, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {normalizedRow.label}
              </div>
              {!!normalizedRow.value && (
                <div
                  style={{
                    padding: '7px 12px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 800,
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    ...chipPalette,
                  }}
                >
                  {normalizedRow.value}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProcessPreviewTool({ filename }) {
  const path = `/assets/library/industrial/${filename}`;
  const asset = useModule(path);

  return (
    <ModuleInstance
      scene={asset.scene}
      position={[0, 0, 0]}
      anchor="bottom-center"
      scale={[0.14, 0.14, 0.14]}
      preserveMaterials
    />
  );
}

function AttachedProcessPayload({ hostRef, payload }) {
  const asset = useModule(payload.path);
  const groupRef = useRef();

  useFrame(() => {
    if (!groupRef.current || !hostRef.current) return;
    const anchorName = (payload.anchorNames || []).find((name) => hostRef.current.getObjectByName(name));
    const anchor = anchorName ? hostRef.current.getObjectByName(anchorName) : null;
    if (!anchor) {
      groupRef.current.visible = false;
      return;
    }

    groupRef.current.visible = true;
    const offset = new THREE.Vector3(...(payload.offset || [0, 0, 0]));
    const worldPosition = anchor.localToWorld(offset);
    groupRef.current.parent.worldToLocal(worldPosition);
    groupRef.current.position.copy(worldPosition);

    const worldQuaternion = new THREE.Quaternion();
    const parentQuaternion = new THREE.Quaternion();
    anchor.getWorldQuaternion(worldQuaternion);
    groupRef.current.parent.getWorldQuaternion(parentQuaternion);
    parentQuaternion.invert();
    worldQuaternion.premultiply(parentQuaternion);
    groupRef.current.quaternion.copy(worldQuaternion);
  });

  return (
    <group ref={groupRef}>
      <ModuleInstance
        scene={asset.scene}
        position={[0, 0, 0]}
        rotation={[0, 0, 0]}
        scale={[payload.scale || 1, payload.scale || 1, payload.scale || 1]}
        anchor="bottom-center"
        preserveMaterials
      />
    </group>
  );
}

function usePlacementDrag({ building, placement, enabled, onSelect, onSetPlacementPosition }) {
  const [dragging, setDragging] = useState(false);
  const planeRef = useRef(new THREE.Plane());

  useEffect(() => {
    planeRef.current.set(new THREE.Vector3(0, 1, 0), -((placement.floor - 1) * building.floorHeight + 0.12 + (placement.y || 0)));
  }, [building.floorHeight, placement.floor, placement.y]);

  const updateFromRay = (ray) => {
    if (!ray || !enabled || !onSetPlacementPosition) return;
    const hit = new THREE.Vector3();
    if (!ray.intersectPlane(planeRef.current, hit)) return;
    onSetPlacementPosition(placement.id, {
      x: hit.x - (building.position?.[0] || 0),
      z: hit.z - (building.position?.[2] || 0),
    });
  };

  return {
    dragging,
    bind: {
      onPointerDown: (event) => {
        if (!enabled) return;
        event.stopPropagation();
        event.target.setPointerCapture?.(event.pointerId);
        onSelect?.(placement.id);
        setDragging(true);
        updateFromRay(event.ray);
      },
      onPointerMove: (event) => {
        if (!enabled || !dragging) return;
        event.stopPropagation();
        updateFromRay(event.ray);
      },
      onPointerUp: (event) => {
        if (!enabled) return;
        event.stopPropagation();
        event.target.releasePointerCapture?.(event.pointerId);
        setDragging(false);
      },
      onPointerMissed: () => {
        setDragging(false);
      },
    },
  };
}

function AnimatedPlacementRoot({
  building,
  placement,
  animationPlaying,
  animationResetKey,
  processPreviewTarget = null,
  floorOffsets = {},
  runtimeEffect = null,
  children,
}) {
  const animation = getAnimationConfig(placement);
  const route = useMemo(() => findRoute(building, placement), [building, placement]);
  const routeSample = useMemo(() => buildRouteSample(route), [route]);
  const timeRef = useRef(0);
  const doneRef = useRef(false);
  const groupRef = useRef();

  useEffect(() => {
    timeRef.current = 0;
    doneRef.current = false;
  }, [animationResetKey, placement.id, animation.type, animation.routeId, animation.axis]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    const baseFloorY = (placement.floor - 1) * building.floorHeight + 0.12 + (placement.y || 0);
    const floorOffset = floorOffsets[placement.floor] || [0, 0, 0];
    const speed = Math.max(0, Number(animation.speed) || 0);

    let nextX = placement.x;
    let nextY = baseFloorY;
    let nextZ = placement.z;
    let nextRotationX = 0;
    let nextRotationY = placement.rotationY || 0;
    let nextRotationZ = 0;

    if (processPreviewTarget) {
      nextX = processPreviewTarget.x + floorOffset[0];
      nextY =
        (placement.floor - 1) * building.floorHeight +
        0.12 +
        (Number.isFinite(processPreviewTarget.y) ? processPreviewTarget.y : placement.y || 0) +
        floorOffset[1];
      nextZ = processPreviewTarget.z + floorOffset[2];
      nextRotationY = Number.isFinite(processPreviewTarget.rotationY)
        ? processPreviewTarget.rotationY
        : placement.rotationY || 0;

      groupRef.current.position.set(nextX, nextY, nextZ);
      groupRef.current.rotation.set(nextRotationX, nextRotationY, nextRotationZ);
      return;
    }

    const alwaysAnimate = ['spin', 'conveyor-belt', 'oscillate', 'pump-action'].includes(animation.type);
    if ((animationPlaying || alwaysAnimate) && !doneRef.current) {
      timeRef.current += delta;
    }

    if (animation.type === 'route-move' && routeSample) {
      const sampled = sampleRoute(routeSample, timeRef.current * speed, animation.loop !== false, animation.playbackMode);
      if (sampled) {
        nextX = sampled.x + floorOffset[0];
        nextZ = sampled.z + floorOffset[2];
        nextRotationY = sampled.rotationY;
        if (sampled.done) {
          doneRef.current = true;
        }
      }
    }

    if (!processPreviewTarget && animation.type !== 'route-move') {
      nextX += floorOffset[0];
      nextY += floorOffset[1];
      nextZ += floorOffset[2];
    }

    if (animation.type === 'spin') {
      const spinValue = timeRef.current * speed;
      const axis = animation.axis || 'y';
      if (axis === 'x') nextRotationX = spinValue;
      if (axis === 'y') nextRotationY = (placement.rotationY || 0) + spinValue;
      if (axis === 'z') nextRotationZ = spinValue;
    }

    // Conveyor belt — scroll UV of belt-like child meshes + spin rollers
    if (animation.type === 'conveyor-belt' && groupRef.current) {
      const t = timeRef.current * speed;
      groupRef.current.traverse((child) => {
        if (!child.isMesh) return;
        const geo = child.geometry;
        if (!geo) return;
        const box = geo.boundingBox || (geo.computeBoundingBox(), geo.boundingBox);
        if (!box) return;
        const sizeY = box.max.y - box.min.y;
        const sizeX = box.max.x - box.min.x;
        const sizeZ = box.max.z - box.min.z;
        const isFlat = sizeY < 0.05 && sizeX > 0.3;
        const isRoller = Math.abs(sizeX - sizeZ) < 0.02 && sizeY < sizeX && sizeX < 0.25;

        // Belt — offset UV to simulate movement
        if (isFlat && child.material) {
          if (!child.material._origMap && child.material.map) {
            child.material._origMap = true;
          }
          // Shift position slightly for visual belt movement
          if (!child._beltOrigZ) child._beltOrigZ = child.position.z;
          // No actual position shift for belt — use material offset instead
          if (child.material.map) {
            child.material.map.offset.x = t * 0.3;
          }
        }

        // Rollers — spin on Z axis
        if (isRoller) {
          child.rotation.z = t * 3;
        }
      });
    }

    // Oscillate — small back-and-forth vibration (for pumps, running machines)
    if (animation.type === 'oscillate') {
      const t = timeRef.current * speed;
      const axis = animation.axis || 'y';
      const amplitude = 0.02;
      const offset = Math.sin(t * Math.PI * 2) * amplitude;
      if (axis === 'x') nextX += offset;
      if (axis === 'y') nextY += offset;
      if (axis === 'z') nextZ += offset;
    }

    // Pump action — up-down piston motion
    if (animation.type === 'pump-action') {
      const t = timeRef.current * speed;
      const amplitude = 0.05;
      nextY += Math.abs(Math.sin(t * Math.PI * 2)) * amplitude;
    }

    if (runtimeEffect?.shake) {
      const elapsed = timeRef.current;
      const intensity = runtimeEffect.intensity ?? 0.08;
      const shake = getRuntimeShakeTransform(elapsed, intensity);
      nextX += shake.offsetX;
      nextZ += shake.offsetZ;
      nextRotationY += shake.rotationY;
    }

    groupRef.current.position.set(nextX, nextY, nextZ);
    groupRef.current.rotation.set(nextRotationX, nextRotationY, nextRotationZ);
  });

  return <group ref={groupRef}>{children}</group>;
}

function ProceduralPlacedAsset({
  building,
  placement,
  floorHeight,
  isSelected,
  onSelect,
  onSetPlacementPosition,
  animationPlaying,
  animationResetKey,
  enablePlanDrag,
  processPreviewTarget,
  liveObjectData,
  floorOffsets,
  runtimeEffect,
}) {
  const style = PROCEDURAL_ASSET_STYLES[placement.proceduralType || 'partition'] || PROCEDURAL_ASSET_STYLES.partition;
  const scale = placement.scale || 1;
  const width = style.size[0] * scale;
  const height = style.size[1] * scale;
  const depth = style.size[2] * scale;
  const bubbleText = (placement.label || placement.assetName || '').trim();
  const labelOffsetY = placement.labelOffsetY || 0;
  const processPopup = processPreviewTarget?.popup || null;
  const objectPopup = buildObjectPopup(placement, liveObjectData);
  const drag = usePlacementDrag({
    building,
    placement,
    enabled: enablePlanDrag && isSelected,
    onSelect,
    onSetPlacementPosition,
  });

  return (
    <AnimatedPlacementRoot
      building={building}
      placement={placement}
      animationPlaying={animationPlaying}
      animationResetKey={animationResetKey}
      processPreviewTarget={processPreviewTarget}
      floorOffsets={floorOffsets}
      runtimeEffect={runtimeEffect}
    >
      <group
        onClick={(event) => {
          event.stopPropagation();
          onSelect?.(placement.id);
        }}
        {...drag.bind}
      >
        <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial color={style.color} roughness={0.82} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <boxGeometry args={[width + 0.12, 0.06, Math.max(0.18, depth + 0.04)]} />
          <meshStandardMaterial color={style.accent} roughness={0.88} metalness={0.03} />
        </mesh>
        {!!bubbleText && <Html position={[0, height + 0.28 + labelOffsetY, 0]} center distanceFactor={10}>{bubbleStyle(bubbleText)}</Html>}
        {!!objectPopup?.label && <Html position={[0, height + 0.78 + labelOffsetY, 0]} center distanceFactor={10}>{bubbleStyle(objectPopup.label)}</Html>}
        {(objectPopup?.effects || []).map((effect, index) => (
          <AnimatedEffectModel
            key={`${placement.id}-object-effect-${index}`}
            effect={{
              ...effect,
              offset: effect.offset || [0, height * 0.55, 0],
            }}
          />
        ))}
        {!!processPopup?.showTool && processPopup.toolAsset && (
          <group position={[0, height + 0.42, 0]}>
            <Suspense fallback={null}>
              <ProcessPreviewTool filename={processPopup.toolAsset} />
            </Suspense>
          </group>
        )}
        {!!processPopup && (
          <Html position={[1.7, -0.28, 0]} center distanceFactor={10}>
            <ProcessPreviewCard popup={processPopup} />
          </Html>
        )}
        {!processPopup && !!objectPopup?.rows?.length && (
          <Html position={[1.7, -0.28, 0]} center distanceFactor={10}>
            <ProcessPreviewCard popup={objectPopup} />
          </Html>
        )}
        {isSelected && (
          <>
            <mesh position={[0, 0.8, 0]}>
              <boxGeometry args={[1.4, 1.6, 1.4]} />
              <meshStandardMaterial color={drag.dragging ? '#ffaa00' : '#00ff66'} emissive={drag.dragging ? '#ff8800' : '#00ff44'} emissiveIntensity={1.2} transparent opacity={0.18} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.7, 0.9, 32]} />
              <meshStandardMaterial color={drag.dragging ? '#ffaa00' : '#00ff66'} emissive={drag.dragging ? '#ff8800' : '#00ff44'} emissiveIntensity={1.5} transparent opacity={0.6} depthWrite={false} side={2} />
            </mesh>
          </>
        )}
      </group>
    </AnimatedPlacementRoot>
  );
}

function PlacedAssetModel({
  building,
  placement,
  floorHeight,
  isSelected,
  onSelect,
  onSetPlacementPosition,
  animationPlaying,
  animationResetKey,
  enablePlanDrag,
  animationPreviewMode = false,
  processPreviewTarget,
  onProcessPreviewClipFinished,
  liveObjectData,
  floorOffsets,
  runtimeEffect,
}) {
  const asset = useModule(placement.path);
  const animation = getAnimationConfig(placement);
  const scale = placement.scale || 1;
  const hitWidth = Math.max(0.6, asset.size.x * scale);
  const hitHeight = Math.max(1.2, asset.size.y * scale);
  const hitDepth = Math.max(0.6, asset.size.z * scale);
  const bubbleText = (placement.label || placement.assetName || '').trim();
  const labelOffsetY = placement.labelOffsetY || 0;
  const processPopup = processPreviewTarget?.popup || null;
  const objectPopup = buildObjectPopup(placement, liveObjectData);
  const attachedPayload = processPreviewTarget?.payload || null;
  const modelRef = useRef();
  const drag = usePlacementDrag({
    building,
    placement,
    enabled: enablePlanDrag && isSelected,
    onSelect,
    onSetPlacementPosition,
  });
  const { actions, names } = useAnimations(asset.animations || [], modelRef);

  useEffect(() => {
    if (!names.length) return undefined;
    const preferredName =
      (processPreviewTarget?.clipName && names.find((name) => name === processPreviewTarget.clipName)) ||
      (animation.clipName && names.find((name) => name === animation.clipName)) ||
      names.find((name) => /walk|idle|run|mixamo/i.test(name)) ||
      names[0];
    const action = actions[preferredName];
    if (!action) return undefined;

    const mixer = action.getMixer?.();
    const isProcessClipPreview = !!processPreviewTarget?.playClip;
    const shouldPlayClip =
      (animationPreviewMode &&
        animationPlaying &&
        ['route-move', 'robot-clip'].includes(animation.type)) ||
      isProcessClipPreview;

    let finishedHandler;

    if (isProcessClipPreview) {
      action.stop();
      action.reset();
      action.enabled = true;
      action.paused = false;
      action.setEffectiveWeight?.(1);
      action.setEffectiveTimeScale?.(1);
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
      if (mixer) {
        finishedHandler = (event) => {
          if (event.action !== action) return;
          onProcessPreviewClipFinished?.(placement.id, preferredName);
        };
        mixer.addEventListener('finished', finishedHandler);
      }
    } else if (shouldPlayClip) {
      action.reset().fadeIn(0.2).play();
    } else {
      action.stop();
    }

    return () => {
      if (mixer && finishedHandler) {
        mixer.removeEventListener('finished', finishedHandler);
      }
      action.stop();
    };
  }, [
    actions,
    animation.clipName,
    animation.type,
    animationPlaying,
    animationPreviewMode,
    animationResetKey,
    names,
    onProcessPreviewClipFinished,
    placement.id,
    processPreviewTarget?.clipName,
    processPreviewTarget?.clipResetKey,
    processPreviewTarget?.playClip,
  ]);

  return (
    <AnimatedPlacementRoot
      building={building}
      placement={placement}
      animationPlaying={animationPlaying}
      animationResetKey={animationResetKey}
      processPreviewTarget={processPreviewTarget}
      floorOffsets={floorOffsets}
      runtimeEffect={runtimeEffect}
    >
      <group
        ref={modelRef}
        onClick={(event) => {
          event.stopPropagation();
          onSelect?.(placement.id);
        }}
        {...drag.bind}
      >
        <ModuleInstance scene={asset.scene} position={[0, 0, 0]} rotation={[0, 0, 0]} scale={[scale, scale, scale]} anchor="bottom-center" preserveMaterials />
        {!!attachedPayload?.path && (
          <Suspense fallback={null}>
            <AttachedProcessPayload hostRef={modelRef} payload={attachedPayload} />
          </Suspense>
        )}
        <mesh
          position={[0, hitHeight / 2, 0]}
          rotation={[0, 0, 0]}
          onClick={(event) => {
            event.stopPropagation();
            onSelect?.(placement.id);
          }}
        >
          <boxGeometry args={[hitWidth, hitHeight, hitDepth]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        {!!bubbleText && <Html position={[0, hitHeight + 0.28 + labelOffsetY, 0]} center distanceFactor={10}>{bubbleStyle(bubbleText)}</Html>}
        {!!objectPopup?.label && <Html position={[0, hitHeight + 0.76 + labelOffsetY, 0]} center distanceFactor={10}>{bubbleStyle(objectPopup.label)}</Html>}
        {(objectPopup?.effects || []).map((effect, index) => (
          <AnimatedEffectModel
            key={`${placement.id}-object-effect-${index}`}
            effect={{
              ...effect,
              offset: effect.offset || [0, hitHeight * 0.42, 0],
            }}
          />
        ))}
        {!!processPopup?.showTool && processPopup.toolAsset && (
          <group position={[0, hitHeight + 0.38, 0]}>
            <Suspense fallback={null}>
              <ProcessPreviewTool filename={processPopup.toolAsset} />
            </Suspense>
          </group>
        )}
        {!!processPopup && (
          <Html position={[1.9, -0.35, 0]} center distanceFactor={10}>
            <ProcessPreviewCard popup={processPopup} />
          </Html>
        )}
        {!processPopup && !!objectPopup?.rows?.length && (
          <Html position={[1.9, -0.35, 0]} center distanceFactor={10}>
            <ProcessPreviewCard popup={objectPopup} />
          </Html>
        )}
        {isSelected && (
          <>
            <mesh position={[0, 0.8, 0]}>
              <boxGeometry args={[1.4, 1.6, 1.4]} />
              <meshStandardMaterial color={drag.dragging ? '#ffaa00' : '#00ff66'} emissive={drag.dragging ? '#ff8800' : '#00ff44'} emissiveIntensity={1.2} transparent opacity={0.18} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.7, 0.9, 32]} />
              <meshStandardMaterial color={drag.dragging ? '#ffaa00' : '#00ff66'} emissive={drag.dragging ? '#ff8800' : '#00ff44'} emissiveIntensity={1.5} transparent opacity={0.6} depthWrite={false} side={2} />
            </mesh>
          </>
        )}
      </group>
    </AnimatedPlacementRoot>
  );
}

export default function PlacedAssets3D({
  building,
  visibleFloor = null,
  selectedFloor = 1,
  selectedPlacementId = null,
  onSelectPlacement,
  onSetPlacementPosition,
  animationPlaying = false,
  animationResetKey = 0,
  enablePlanDrag = false,
  animationPreviewMode = false,
  processPreview = null,
  onProcessPreviewClipFinished,
  liveObjectData = {},
  floorOffsets = {},
  hideExitPlacementsByDefault = false,
  revealedPlacementIds = [],
  runtimePlacementEffects = {},
}) {
  const revealedIds = useMemo(() => new Set(revealedPlacementIds || []), [revealedPlacementIds]);

  return (
    <group>
      {(building.placements || [])
        .filter((placement) => {
          if (!hideExitPlacementsByDefault) return true;
          const path = String(placement.path || '').toLowerCase();
          const name = String(placement.assetName || '').toLowerCase();
          const isExitBox = path.includes('exit_box.glb') || name === 'exit_box.glb';
          return !isExitBox || revealedIds.has(placement.id);
        })
        .filter((placement) => visibleFloor == null || placement.floor === visibleFloor)
        .map((placement) =>
          placement.kind === 'procedural' ? (
            <ProceduralPlacedAsset
              key={placement.id}
              building={building}
              placement={placement}
              floorHeight={building.floorHeight}
              isSelected={placement.id === selectedPlacementId}
              onSelect={onSelectPlacement}
              onSetPlacementPosition={onSetPlacementPosition}
              animationPlaying={animationPlaying}
                animationResetKey={animationResetKey}
                enablePlanDrag={enablePlanDrag && placement.floor === selectedFloor}
                animationPreviewMode={animationPreviewMode}
                processPreviewTarget={processPreview?.placementId === placement.id ? processPreview.target : null}
                onProcessPreviewClipFinished={onProcessPreviewClipFinished}
                liveObjectData={liveObjectData}
                floorOffsets={floorOffsets}
                runtimeEffect={runtimePlacementEffects[placement.id] || null}
              />
            ) : (
              <PlacedAssetModel
              key={placement.id}
              building={building}
              placement={placement}
              floorHeight={building.floorHeight}
              isSelected={placement.id === selectedPlacementId}
              onSelect={onSelectPlacement}
              onSetPlacementPosition={onSetPlacementPosition}
              animationPlaying={animationPlaying}
                animationResetKey={animationResetKey}
                enablePlanDrag={enablePlanDrag && placement.floor === selectedFloor}
                animationPreviewMode={animationPreviewMode}
                processPreviewTarget={processPreview?.placementId === placement.id ? processPreview.target : null}
                onProcessPreviewClipFinished={onProcessPreviewClipFinished}
                liveObjectData={liveObjectData}
                floorOffsets={floorOffsets}
                runtimeEffect={runtimePlacementEffects[placement.id] || null}
              />
            )
          )}
    </group>
  );
}
