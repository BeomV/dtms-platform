import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, CameraControls, ContactShadows, Environment, Grid, Html, OrbitControls, PerformanceMonitor, Stage, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import FloorSlabs from './viewer/FloorSlabs';
import GroundSkin from './viewer/GroundSkin';
import PlacedAssets3D from './viewer/PlacedAssets3D';
import ProceduralExterior from './viewer/ProceduralExterior';
import Routes3D from './viewer/Routes3D';
import Structures3D from './viewer/Structures3D';
import WholeBuildingSkin from './viewer/WholeBuildingSkin';
import Zones3D from './viewer/Zones3D';
import { ModuleInstance, useModule } from './viewer/viewerModelUtils';
import { FACADE_SETS, PRESETS } from './viewer/viewerConfig';

const movePadStyle = {
  position: 'absolute',
  right: 22,
  bottom: 28,
  display: 'grid',
  gridTemplateColumns: '44px 44px 44px',
  gridTemplateRows: '44px 44px 44px',
  gap: 6,
  pointerEvents: 'auto',
};

const assetMovePadStyle = {
  position: 'absolute',
  right: 22,
  bottom: 198,
  display: 'grid',
  gridTemplateColumns: '44px 44px 44px',
  gridTemplateRows: '44px 44px 44px 44px',
  gap: 6,
  pointerEvents: 'auto',
};

const moveButtonStyle = {
  background: 'rgba(14,18,24,0.92)',
  border: '1px solid #3f4d5d',
  color: '#dbe4ee',
  borderRadius: 8,
  cursor: 'pointer',
  fontSize: 14,
};

const padLabelStyle = {
  position: 'absolute',
  right: 22,
  color: '#dbe4ee',
  background: 'rgba(14,18,24,0.82)',
  border: '1px solid #3f4d5d',
  borderRadius: 8,
  padding: '6px 10px',
  fontSize: 12,
  pointerEvents: 'none',
};

function ProceduralPreviewModel({ type }) {
  const previewMap = {
    partition: { size: [2.4, 1.6, 0.08], color: '#b8c6d1', accent: '#6f7d88' },
    'low-wall': { size: [2.8, 1.1, 0.12], color: '#c6c1b7', accent: '#8b8579' },
    wall: { size: [3.2, 2.8, 0.16], color: '#d8d3c8', accent: '#938d81' },
  };
  const style = previewMap[type || 'partition'] || previewMap.partition;
  const [width, height, depth] = style.size;

  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={style.color} roughness={0.82} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[width + 0.12, 0.06, Math.max(0.18, depth + 0.04)]} />
        <meshStandardMaterial color={style.accent} roughness={0.88} metalness={0.03} />
      </mesh>
    </group>
  );
}

function AssetPreviewModel({ path, scale = 1 }) {
  const asset = useModule(path);
  return <ModuleInstance scene={asset.scene} position={[0, 0, 0]} anchor="bottom-center" scale={[scale, scale, scale]} preserveMaterials />;
}

function ProcessPayloadGhost({ payload }) {
  if (!payload?.path) return null;
  return (
    <group position={[payload.x, payload.y + 0.02, payload.z]}>
      <Suspense fallback={null}>
        <AssetPreviewModel path={payload.path} scale={payload.scale || 1} />
      </Suspense>
    </group>
  );
}


function AnimatedFrameBillboard({ effect }) {
  const [frames, setFrames] = useState([]);
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    let mounted = true;
    async function loadFrames() {
      try {
        const response = await fetch(`${effect.folder}/manifest.json`);
        const manifest = await response.json();
        if (!mounted) return;
        const nextFrames = Array.isArray(manifest.frames)
          ? manifest.frames
              .map((entry) => (typeof entry === 'string' ? entry : entry?.file))
              .filter(Boolean)
          : [];
        setFrames(nextFrames);
        setFrameIndex(0);
      } catch {
        if (!mounted) return;
        setFrames([]);
      }
    }
    loadFrames();
    return () => {
      mounted = false;
    };
  }, [effect.folder]);

  useEffect(() => {
    if (!frames.length) return undefined;
    const interval = setInterval(() => {
      setFrameIndex((current) => (current + 1) % frames.length);
    }, effect.frameMs || 140);
    return () => clearInterval(interval);
  }, [effect.frameMs, frames]);

  if (!frames.length) return null;

  const src = `${effect.folder}/${frames[frameIndex]}`;
  return (
    <Html position={effect.offset || [0, 0.8, 0]} center transform sprite>
      <img
        src={src}
        alt={effect.type}
        style={{
          width: effect.width || 120,
          height: 'auto',
          pointerEvents: 'none',
          userSelect: 'none',
          filter: effect.type === 'smoke' ? 'opacity(0.82)' : 'drop-shadow(0 8px 18px rgba(255,120,0,0.28))',
          mixBlendMode: effect.type === 'smoke' ? 'screen' : 'normal',
        }}
      />
    </Html>
  );
}

function ProcessMarker({
  marker,
  buildingPosition,
  selected,
  onSelect,
  onSetPosition,
}) {
  const [dragging, setDragging] = useState(false);
  const planeRef = useRef(new THREE.Plane());

  useEffect(() => {
    planeRef.current.set(new THREE.Vector3(0, 1, 0), -(buildingPosition[1] + marker.y));
  }, [buildingPosition, marker.y]);

  const updateFromRay = (ray) => {
    if (!ray || !onSetPosition) return;
    const hit = new THREE.Vector3();
    if (!ray.intersectPlane(planeRef.current, hit)) return;
    onSetPosition(marker.id, hit.x - buildingPosition[0], hit.z - buildingPosition[2]);
  };

  const bindDrag = {
    onPointerDown: (event) => {
      event.stopPropagation();
      event.target.setPointerCapture?.(event.pointerId);
      onSelect?.(marker.id);
      setDragging(true);
      updateFromRay(event.ray);
    },
    onPointerMove: (event) => {
      if (!dragging) return;
      event.stopPropagation();
      updateFromRay(event.ray);
    },
    onPointerUp: (event) => {
      event.stopPropagation();
      event.target.releasePointerCapture?.(event.pointerId);
      setDragging(false);
    },
  };

  return (
    <group position={[marker.x, marker.y, marker.z]}>
      {(marker.effects || []).map((effect, index) => (
        <AnimatedFrameBillboard key={`${marker.id}-effect-${index}`} effect={effect} />
      ))}
      {marker.popup?.showTool && marker.popup.toolAsset && (
        <group position={[0, 0.55, 0]}>
          <Suspense fallback={null}>
            <AssetPreviewModel path={`/assets/library/industrial/${marker.popup.toolAsset}`} scale={0.33} />
          </Suspense>
        </group>
      )}
      {marker.popup && (
        <Html position={marker.popupOffset || [2.2, -0.35, 0]} center>
          <div
            style={{
              minWidth: 220,
              maxWidth: 320,
              background: 'rgba(14,18,24,0.94)',
              color: '#e7f3ff',
              border: '1px solid #6f8fb4',
              borderRadius: 10,
              padding: 10,
              boxShadow: '0 10px 24px rgba(0,0,0,0.35)',
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{marker.popup.title}</div>
            <div style={{ fontSize: 11, color: '#9fb2c6', marginBottom: 8 }}>{marker.popup.targetKey}</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
              <thead>
                <tr>
                  {marker.popup.columns.map((column) => (
                    <th
                      key={column}
                      style={{
                        textAlign: 'left',
                        padding: '4px 6px',
                        borderBottom: '1px solid #2a3138',
                        color: '#9fb2c6',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {marker.popup.rows.map((row, rowIndex) => (
                  <tr key={`${marker.id}-row-${rowIndex}`}>
                    {row.map((cell, cellIndex) => {
                      const value = String(cell);
                      const isResult = cellIndex === row.length - 1;
                      const color = isResult ? (value === 'OK' ? '#8de59f' : value === 'NG' ? '#ff8a8a' : '#dbe4ee') : '#dbe4ee';
                      return (
                        <td
                          key={`${marker.id}-cell-${rowIndex}-${cellIndex}`}
                          style={{
                            padding: '4px 6px',
                            borderBottom: '1px solid #1b2027',
                            color,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {value}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Html>
      )}
      <mesh {...bindDrag}>
        <sphereGeometry args={[0.22, 18, 18]} />
        <meshStandardMaterial color={selected ? '#6aa8ff' : '#ffd54f'} emissive={dragging ? '#3f7dff' : '#000000'} />
      </mesh>
      <mesh {...bindDrag}>
        <sphereGeometry args={[0.42, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Html position={[0, 0.48, 0]} center>
        <div
          style={{
            minWidth: marker.badgeLabel ? 52 : 24,
            height: 24,
            padding: marker.badgeLabel ? '0 10px' : 0,
            borderRadius: 999,
            background: marker.badgeBackground || (selected ? '#6aa8ff' : '#ffd54f'),
            color: marker.badgeTextColor || '#101319',
            border: `2px solid ${marker.badgeBorder || '#fff2b3'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            fontWeight: 700,
            boxShadow: '0 4px 10px rgba(0,0,0,0.35)',
            pointerEvents: 'none',
          }}
        >
          {marker.badgeLabel || marker.label}
        </div>
      </Html>
    </group>
  );
}

function useBuildingDrag({ building, enabled, onSelectBuilding, onSetBuildingPosition }) {
  const [dragging, setDragging] = useState(false);
  const planeRef = useRef(new THREE.Plane());

  useEffect(() => {
    planeRef.current.set(new THREE.Vector3(0, 1, 0), 0);
  }, []);

  const updateFromRay = (ray) => {
    if (!ray || !enabled || !onSetBuildingPosition) return;
    const hit = new THREE.Vector3();
    if (!ray.intersectPlane(planeRef.current, hit)) return;
    onSetBuildingPosition(building.id, hit.x, hit.z);
  };

  return {
    dragging,
    bind: {
      onPointerDown: (event) => {
        if (!enabled) return;
        event.stopPropagation();
        event.target.setPointerCapture?.(event.pointerId);
        onSelectBuilding?.(building.id);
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

function BuildingBlock({
  building,
  theme,
  isSelected,
  selectedFloor,
  selectedZoneId,
  selectedRouteId,
  selectedPlacementId,
  onSelectBuilding,
  onSelectFloor,
  onSelectPlacement,
  onSetBuildingPosition,
  onSetPlacementPosition,
  floorFocusMode,
  showPlacementExterior,
  showRoutes = true,
  animationPlaying,
  animationResetKey,
  animationPreviewMode = false,
  viewMode = 'orbit',
  routeLayer = 'safety',
  highlightAllSafetyRoutes = false,
  onPickPoint,
  processMarkers = [],
  selectedProcessMarkerId = null,
  onSelectProcessMarker,
  onSetProcessMarkerPosition,
  processPreview = null,
  processPreviewPayload = null,
  onProcessPreviewClipFinished,
  liveObjectData = {},
  hideExitPlacementsByDefault = false,
  revealedPlacementIds = [],
  runtimePlacementEffects = {},
}) {
  const topY = building.floors * building.floorHeight + 1.4;
  const bubbleText = (building.labelText || '').trim() || building.name;
  const facadeSet = FACADE_SETS[building.facadePreset || 'set1'] || FACADE_SETS.set1;
  const visibleFloor = floorFocusMode === 'selected-only' && isSelected ? selectedFloor : null;
  const hideExterior = (!showPlacementExterior && isSelected) || (floorFocusMode === 'floor-slide' && isSelected);
  const showBuilding = floorFocusMode === 'all' || isSelected;
  const floorOffsets = useMemo(() => {
    if (!isSelected || floorFocusMode !== 'floor-slide') return {};
    return {
      [selectedFloor]: [Math.max(building.width * 0.72, 10), 0, 0],
    };
  }, [building.width, floorFocusMode, isSelected, selectedFloor]);
  const routeList = !showRoutes
    ? []
    :
    routeLayer === 'animation'
      ? building.animationRoutes || []
      : routeLayer === 'none'
        ? highlightAllSafetyRoutes
          ? building.safetyRoutes || []
          : []
        : building.safetyRoutes || [];
  const buildingDrag = useBuildingDrag({
    building,
    enabled: viewMode === 'plan' && isSelected && !selectedPlacementId,
    onSelectBuilding,
    onSetBuildingPosition,
  });

  if (!showBuilding) return null;

  return (
    <group position={building.position}>
      {onPickPoint && isSelected && (
        <mesh
          position={[0, (selectedFloor - 1) * building.floorHeight + 0.22, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(event) => {
            event.stopPropagation();
            onPickPoint({
              buildingId: building.id,
              floor: selectedFloor,
              x: event.point.x - building.position[0],
              z: event.point.z - building.position[2],
            });
          }}
        >
          <planeGeometry args={[building.width, building.depth]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      <FloorSlabs
        building={building}
        selectedFloor={selectedFloor}
        isSelected={isSelected}
        onSelectBuilding={onSelectBuilding}
        onSelectFloor={onSelectFloor}
        floorFocusMode={floorFocusMode}
        onPickPoint={onPickPoint}
        floorOffsets={floorOffsets}
      />
      {building.showExteriorWalls &&
        (facadeSet.mode === 'procedural' ? (
          <ProceduralExterior building={building} theme={theme} hidden={hideExterior} isSelected={isSelected} />
        ) : (
          <WholeBuildingSkin building={building} facadeSet={facadeSet} hidden={hideExterior} />
        ))}
      {isSelected && <Structures3D building={building} visibleFloor={visibleFloor} floorOffsets={floorOffsets} />}
      {isSelected && <Zones3D building={building} selectedZoneId={selectedZoneId} visibleFloor={visibleFloor} floorOffsets={floorOffsets} />}
      {isSelected && (
        <Routes3D
          building={building}
          routes={routeList}
          selectedRouteId={selectedRouteId}
          visibleFloor={visibleFloor}
          variant={routeLayer}
          floorOffsets={floorOffsets}
          highlightAllRoutes={highlightAllSafetyRoutes}
        />
      )}
      {isSelected &&
        processMarkers
          .filter((marker) => marker.floor === selectedFloor)
          .map((marker) => (
            <ProcessMarker
              key={marker.id}
              marker={{
                ...marker,
                x: marker.x + (floorOffsets[marker.floor]?.[0] || 0),
                y: marker.y + (floorOffsets[marker.floor]?.[1] || 0),
                z: marker.z + (floorOffsets[marker.floor]?.[2] || 0),
              }}
              buildingPosition={building.position}
              selected={marker.id === selectedProcessMarkerId}
              onSelect={onSelectProcessMarker}
              onSetPosition={onSetProcessMarkerPosition}
            />
          ))}
      {isSelected && processPreviewPayload && processPreviewPayload.floor === selectedFloor && (
        <ProcessPayloadGhost
          payload={{
            ...processPreviewPayload,
            x: processPreviewPayload.x + (floorOffsets[processPreviewPayload.floor]?.[0] || 0),
            y: processPreviewPayload.y + (floorOffsets[processPreviewPayload.floor]?.[1] || 0),
            z: processPreviewPayload.z + (floorOffsets[processPreviewPayload.floor]?.[2] || 0),
          }}
        />
      )}
      {isSelected && (
        <PlacedAssets3D
          building={building}
          visibleFloor={visibleFloor}
          selectedFloor={selectedFloor}
          selectedPlacementId={selectedPlacementId}
          onSelectPlacement={onSelectPlacement}
          onSetPlacementPosition={onSetPlacementPosition}
          animationPlaying={animationPlaying}
          animationResetKey={animationResetKey}
          enablePlanDrag={viewMode === 'plan'}
          animationPreviewMode={animationPreviewMode}
          processPreview={processPreview}
          onProcessPreviewClipFinished={onProcessPreviewClipFinished}
          liveObjectData={liveObjectData}
          floorOffsets={floorOffsets}
          hideExitPlacementsByDefault={hideExitPlacementsByDefault}
          revealedPlacementIds={revealedPlacementIds}
          runtimePlacementEffects={runtimePlacementEffects}
        />
      )}
      <mesh
        position={[0, (building.floors * building.floorHeight) / 2, 0]}
        onClick={(event) => {
          event.stopPropagation();
          onSelectBuilding?.(building.id);
        }}
        {...buildingDrag.bind}
      >
        <boxGeometry args={[building.width, building.floors * building.floorHeight, building.depth]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {isSelected && (
        <mesh position={[0, (building.floors * building.floorHeight) / 2, 0]}>
          <boxGeometry args={[building.width + 0.35, building.floors * building.floorHeight + 0.3, building.depth + 0.35]} />
          <meshStandardMaterial color={buildingDrag.dragging ? '#ffd36b' : '#8fe28a'} transparent opacity={0.08} />
        </mesh>
      )}
      {!!bubbleText && (
        <Html position={[0, topY, 0]} center>
          <div
            style={{
              position: 'relative',
              background: 'rgba(14,18,24,0.92)',
              color: '#dff4ff',
              border: '1px solid #5f87b5',
              borderRadius: 8,
              padding: '6px 10px',
              fontSize: 12,
              whiteSpace: 'nowrap',
              boxShadow: '0 6px 16px rgba(0,0,0,0.35)',
            }}
          >
            {bubbleText}
            <span
              style={{
                position: 'absolute',
                left: '50%',
                bottom: -6,
                width: 10,
                height: 10,
                background: 'rgba(14,18,24,0.92)',
                borderRight: '1px solid #5f87b5',
                borderBottom: '1px solid #5f87b5',
                transform: 'translateX(-50%) rotate(45deg)',
              }}
            />
          </div>
        </Html>
      )}
    </group>
  );
}

function Scene({
  plan,
  selectedBuildingId,
  selectedFloor,
  selectedZoneId,
  selectedRouteId,
  selectedPlacementId,
  onSelectBuilding,
  onSelectFloor,
  onSelectPlacement,
  onSetBuildingPosition,
  onSetPlacementPosition,
  floorFocusMode,
  showPlacementExterior,
  animationPlaying,
  animationResetKey,
  animationPreviewMode = false,
  viewMode = 'orbit',
  viewResetKey = 0,
  routeLayer = 'safety',
  highlightAllSafetyRoutes = false,
  onPickPoint,
  processMarkers = [],
  selectedProcessMarkerId = null,
  onSelectProcessMarker,
  onSetProcessMarkerPosition,
  processPreview = null,
  processPreviewPayload = null,
  onProcessPreviewClipFinished,
  liveObjectData = {},
  renderSelectedBuildingOnly = false,
  hideExitPlacementsByDefault = false,
  revealedPlacementIds = [],
  runtimePlacementEffects = {},
}) {
  const controlsRef = useRef();
  const theme = PRESETS[plan.visualPreset] || PRESETS.industrial;
  const selectedBuilding = plan.buildings.find((b) => b.id === selectedBuildingId) || plan.buildings[0];
  const selectedBuildingRef = useRef(selectedBuilding);
  const previousViewResetKeyRef = useRef(viewResetKey);

  const sceneExtent = useMemo(() => {
    const widthSpread = Math.max(140, plan.buildings.length * 70);
    const maxDepth = Math.max(...plan.buildings.map((b) => b.depth), 24);
    return Math.max(widthSpread, maxDepth * 2);
  }, [plan.buildings]);

  useEffect(() => {
    selectedBuildingRef.current = selectedBuilding;
  }, [selectedBuilding]);

  useEffect(() => {
    const focusBuilding = selectedBuildingRef.current;
    if (!controlsRef.current || !focusBuilding) return;
    const targetY = (selectedFloor - 1) * focusBuilding.floorHeight + focusBuilding.floorHeight * 0.5;
    const didResetView = previousViewResetKeyRef.current !== viewResetKey;
    previousViewResetKeyRef.current = viewResetKey;

    if (viewMode === 'plan' || didResetView) {
      const distance = Math.max(focusBuilding.width, focusBuilding.depth) * 0.24 + 10;
      controlsRef.current.setLookAt(
        focusBuilding.position[0],
        targetY + distance * 8.5,
        focusBuilding.position[2] + 0.001,
        focusBuilding.position[0],
        targetY,
        focusBuilding.position[2],
        true
      );
      return;
    }

    controlsRef.current.setLookAt(
      focusBuilding.position[0] + focusBuilding.width * 0.6,
      targetY + 12,
      focusBuilding.position[2] + focusBuilding.depth,
      focusBuilding.position[0],
      targetY,
      focusBuilding.position[2],
      true
    );
  }, [selectedBuildingId, selectedFloor, viewMode, viewResetKey]);

  return (
    <>
      <AdaptiveDpr pixelated />
      <CameraControls
        ref={controlsRef}
        makeDefault
        enabled={viewMode !== 'plan'}
        smoothTime={0.35}
        draggingSmoothTime={0.12}
        azimuthRotateSpeed={0.6}
        polarRotateSpeed={0.6}
        dollySpeed={0.4}
        truckSpeed={1.2}
      />
      <ambientLight intensity={theme.ambient} />
      <directionalLight
        position={[40, 60, 30]}
        intensity={theme.light}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
        shadow-bias={-0.001}
      />
      <Environment preset={theme.env} />

      {(renderSelectedBuildingOnly
        ? plan.buildings.filter((building) => building.id === selectedBuildingId)
        : plan.buildings
      ).map((building) => (
        <BuildingBlock
          key={building.id}
          building={building}
          theme={theme}
          isSelected={building.id === selectedBuildingId}
          selectedFloor={selectedFloor}
          selectedZoneId={building.id === selectedBuildingId ? selectedZoneId : null}
          selectedRouteId={building.id === selectedBuildingId ? selectedRouteId : null}
          selectedPlacementId={building.id === selectedBuildingId ? selectedPlacementId : null}
          onSelectBuilding={onSelectBuilding}
          onSelectFloor={onSelectFloor}
          onSelectPlacement={building.id === selectedBuildingId ? onSelectPlacement : undefined}
          onSetBuildingPosition={onSetBuildingPosition}
          onSetPlacementPosition={building.id === selectedBuildingId ? onSetPlacementPosition : undefined}
          floorFocusMode={floorFocusMode}
          showPlacementExterior={showPlacementExterior}
          animationPlaying={animationPlaying}
          animationResetKey={animationResetKey}
          animationPreviewMode={animationPreviewMode}
          viewMode={viewMode}
          routeLayer={routeLayer}
          highlightAllSafetyRoutes={building.id === selectedBuildingId ? highlightAllSafetyRoutes : false}
          onPickPoint={onPickPoint}
          processMarkers={processMarkers}
          selectedProcessMarkerId={selectedProcessMarkerId}
          onSelectProcessMarker={onSelectProcessMarker}
          onSetProcessMarkerPosition={onSetProcessMarkerPosition}
          processPreview={building.id === selectedBuildingId ? processPreview : null}
          processPreviewPayload={building.id === selectedBuildingId ? processPreviewPayload : null}
          onProcessPreviewClipFinished={building.id === selectedBuildingId ? onProcessPreviewClipFinished : undefined}
          liveObjectData={liveObjectData}
          hideExitPlacementsByDefault={hideExitPlacementsByDefault}
          revealedPlacementIds={revealedPlacementIds}
          runtimePlacementEffects={runtimePlacementEffects}
        />
      ))}

      <Grid infiniteGrid fadeDistance={120} fadeStrength={1.5} sectionColor="#3a3a3a" cellColor="#222" />
      <ContactShadows opacity={0.25} scale={Math.min(sceneExtent, 100)} blur={2} far={30} frames={1} />
      <GroundSkin sceneExtent={sceneExtent} groundPreset={plan.groundPreset} />
    </>
  );
}

export default function PlacementViewer({
  plan,
  selectedBuildingId,
  selectedFloor,
  selectedZoneId,
  selectedRouteId,
  selectedPlacementId,
  onSelectBuilding,
  onSelectFloor,
  onSelectPlacement,
  onMoveSelectedBuilding,
  onSetBuildingPosition,
  onMoveSelectedPlacement,
  onSetPlacementPosition,
  onPlaceAssetAtCenter,
  floorFocusMode = 'all',
  showPlacementExterior = true,
  showRoutes = true,
  showMovePad = true,
  showAssetMovePad = true,
  previewAsset = null,
  assetMoveStep = 0.5,
  placementList = [],
  placementListTitle = 'Current Floor Objects',
  showPlacementList = true,
  processMovePad = null,
  animationPlaying = false,
  animationResetKey = 0,
  animationPreviewMode = false,
  viewMode = 'orbit',
  viewResetKey = 0,
  showPlanHint = true,
  routeLayer = 'safety',
  highlightAllSafetyRoutes = false,
  onPickPoint,
  processMarkers = [],
  selectedProcessMarkerId = null,
  onSelectProcessMarker,
  onSetProcessMarkerPosition,
  processPreview = null,
  processPreviewPayload = null,
  onProcessPreviewClipFinished,
  liveObjectData = {},
  renderSelectedBuildingOnly = false,
  hideExitPlacementsByDefault = false,
  revealedPlacementIds = [],
  runtimePlacementEffects = {},
}) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        dpr={[0.75, 1.5]}
        shadows="soft"
        camera={{ position: [70, 36, 70], fov: 45 }}
        performance={{ min: 0.5 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          stencil: false,
          depth: true,
        }}
      >
        <Suspense fallback={null}>
          <Scene
            plan={plan}
            selectedBuildingId={selectedBuildingId}
            selectedFloor={selectedFloor}
            selectedZoneId={selectedZoneId}
            selectedRouteId={selectedRouteId}
            selectedPlacementId={selectedPlacementId}
            onSelectBuilding={onSelectBuilding}
            onSelectFloor={onSelectFloor}
            onSelectPlacement={onSelectPlacement}
            onSetBuildingPosition={onSetBuildingPosition}
            onSetPlacementPosition={onSetPlacementPosition}
            floorFocusMode={floorFocusMode}
            showPlacementExterior={showPlacementExterior}
            showRoutes={showRoutes}
            animationPlaying={animationPlaying}
            animationResetKey={animationResetKey}
            animationPreviewMode={animationPreviewMode}
            viewMode={viewMode}
            viewResetKey={viewResetKey}
            routeLayer={routeLayer}
            highlightAllSafetyRoutes={highlightAllSafetyRoutes}
            onPickPoint={onPickPoint}
            processMarkers={processMarkers}
            selectedProcessMarkerId={selectedProcessMarkerId}
            onSelectProcessMarker={onSelectProcessMarker}
            onSetProcessMarkerPosition={onSetProcessMarkerPosition}
          processPreview={processPreview}
          processPreviewPayload={processPreviewPayload}
          onProcessPreviewClipFinished={onProcessPreviewClipFinished}
          liveObjectData={liveObjectData}
          renderSelectedBuildingOnly={renderSelectedBuildingOnly}
          hideExitPlacementsByDefault={hideExitPlacementsByDefault}
          revealedPlacementIds={revealedPlacementIds}
          runtimePlacementEffects={runtimePlacementEffects}
        />
        </Suspense>
      </Canvas>
        {viewMode === 'plan' && showPlanHint && (
        <div
          style={{
            position: 'absolute',
            left: 22,
            top: 22,
            background: 'rgba(14,18,24,0.9)',
            border: '1px solid #3f4d5d',
            color: '#dbe4ee',
            borderRadius: 10,
            padding: '8px 12px',
            fontSize: 12,
            pointerEvents: 'none',
          }}
        >
          Move Mode: select a building, object, or process marker and adjust its position with drag or the move pad.
        </div>
      )}
      {showMovePad && (
        <>
          <div style={{ ...padLabelStyle, bottom: 166 }}>Building Move</div>
          <div style={movePadStyle}>
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => onMoveSelectedBuilding?.(0, -2)}>U</button>
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => onMoveSelectedBuilding?.(-2, 0)}>L</button>
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => onMoveSelectedBuilding?.(2, 0)}>R</button>
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => onMoveSelectedBuilding?.(0, 2)}>D</button>
            <div />
          </div>
        </>
      )}
      {showAssetMovePad && selectedPlacementId && !animationPreviewMode && (
        <>
          <div style={{ ...padLabelStyle, bottom: 378 }}>Object Move</div>
          <div style={assetMovePadStyle}>
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => onMoveSelectedPlacement?.(0, 0, -assetMoveStep)}>U</button>
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => onMoveSelectedPlacement?.(-assetMoveStep, 0, 0)}>L</button>
            <button type="button" style={moveButtonStyle} onClick={() => onMoveSelectedPlacement?.(0, assetMoveStep, 0)}>+</button>
            <button type="button" style={moveButtonStyle} onClick={() => onMoveSelectedPlacement?.(assetMoveStep, 0, 0)}>R</button>
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => onMoveSelectedPlacement?.(0, 0, assetMoveStep)}>D</button>
            <div />
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => onMoveSelectedPlacement?.(0, -assetMoveStep, 0)}>-</button>
            <div />
          </div>
        </>
      )}
      {processMovePad?.visible && (
        <>
          <div style={{ ...padLabelStyle, bottom: 378 }}>Process Point</div>
          <div style={assetMovePadStyle}>
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => processMovePad.onMove?.(0, -processMovePad.step)}>U</button>
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => processMovePad.onMove?.(-processMovePad.step, 0)}>L</button>
            <button type="button" style={moveButtonStyle} onClick={() => processMovePad.onMoveY?.(processMovePad.step)}>Y+</button>
            <button type="button" style={moveButtonStyle} onClick={() => processMovePad.onMove?.(processMovePad.step, 0)}>R</button>
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => processMovePad.onMove?.(0, processMovePad.step)}>D</button>
            <div />
            <div />
            <button type="button" style={moveButtonStyle} onClick={() => processMovePad.onMoveY?.(-processMovePad.step)}>-Y</button>
            <div />
          </div>
        </>
      )}
      {previewAsset && (
        <div
          style={{
            position: 'absolute',
            left: 22,
            bottom: 28,
            width: 220,
            height: 236,
            background: 'rgba(14,18,24,0.9)',
            border: '1px solid #3f4d5d',
            borderRadius: 12,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ color: '#dbe4ee', fontSize: 12, padding: '8px 10px', borderBottom: '1px solid #2f3943' }}>
            Asset Preview: {previewAsset.name}
          </div>
          <div style={{ flex: 1, minHeight: 0 }}>
            <Canvas camera={{ position: [2.1, 1.6, 2.1], fov: 34 }}>
              <color attach="background" args={['#dde5ee']} />
              <ambientLight intensity={1.35} />
              <directionalLight position={[3, 4, 2]} intensity={1.25} />
              <Stage intensity={0.65} environment="city" adjustCamera={false} shadows={false}>
                <Suspense fallback={null}>
                  {previewAsset.kind === 'procedural' ? (
                    <ProceduralPreviewModel type={previewAsset.proceduralType} />
                  ) : (
                    <AssetPreviewModel path={previewAsset.path} />
                  )}
                </Suspense>
              </Stage>
              <OrbitControls enablePan={false} />
            </Canvas>
          </div>
          <div style={{ padding: 10, borderTop: '1px solid #2f3943', background: 'rgba(9,12,16,0.96)' }}>
            <button
              type="button"
              style={{
                width: '100%',
                background: '#25446b',
                border: '1px solid #6aa8ff',
                color: '#eaf3ff',
                borderRadius: 8,
                padding: '8px 10px',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 700,
              }}
              onClick={() => onPlaceAssetAtCenter?.()}
            >
              Place On Selected Floor Center
            </button>
          </div>
        </div>
      )}
      {showPlacementList && (
        <div
          style={{
            position: 'absolute',
            right: 22,
            top: 22,
            width: 250,
            maxHeight: 260,
            background: 'rgba(14,18,24,0.92)',
            border: '1px solid #3f4d5d',
            borderRadius: 12,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ color: '#dbe4ee', fontSize: 12, padding: '8px 10px', borderBottom: '1px solid #2f3943' }}>
            {placementListTitle}
          </div>
          <div style={{ maxHeight: 220, overflowY: 'auto', padding: 8 }}>
            {placementList.length === 0 && <div style={{ fontSize: 12, color: '#93a0ac' }}>No placed objects on this floor.</div>}
            {placementList.map((placement) => (
              <button
                key={placement.id}
                type="button"
                onClick={() => onSelectPlacement?.(placement.id)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  marginBottom: 6,
                  background: selectedPlacementId === placement.id ? '#1f395a' : '#161b22',
                  border: selectedPlacementId === placement.id ? '1px solid #6aa8ff' : '1px solid #2f3943',
                  color: '#dbe4ee',
                  borderRadius: 8,
                  padding: '8px 10px',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700 }}>{placement.label || placement.assetName}</div>
                <div style={{ fontSize: 11, color: '#93a0ac', marginTop: 2 }}>{placement.assetName}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

useGLTF.preload('/assets/whole/building1.glb');
useGLTF.preload('/assets/whole/building2.glb');

