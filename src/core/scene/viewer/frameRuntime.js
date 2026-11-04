import * as THREE from 'three';

export function updatePlacementRuntimeFrame({
  runtime,
  delta,
  elapsedTime,
  now,
  sampleViewerRouteMotion,
  getRuntimePulseOffset,
  getRuntimeShakeTransform,
}) {
  runtime.mixer?.update(delta);

  const pulse = runtime.runtimePulse || null;
  if (pulse && now > pulse.until) {
    runtime.runtimePulse = null;
  }

  const pulseOffsetY = runtime.runtimePulse
    ? getRuntimePulseOffset(elapsedTime)
    : 0;

  let baseX = runtime.processPosition?.x ?? (runtime.placement.x || 0);
  let baseZ = runtime.processPosition?.z ?? (runtime.placement.z || 0);
  let baseRotationY = runtime.processPosition?.rotationY ?? (runtime.placement.rotationY || 0);

  if (runtime.processTravel) {
    const durationMs = Math.max(1, runtime.processTravel.durationMs || 1);
    const travelProgress = THREE.MathUtils.clamp((now - runtime.processTravel.startedAt) / durationMs, 0, 1);
    baseX = THREE.MathUtils.lerp(runtime.processTravel.fromX, runtime.processTravel.toX, travelProgress);
    baseZ = THREE.MathUtils.lerp(runtime.processTravel.fromZ, runtime.processTravel.toZ, travelProgress);
    baseRotationY = THREE.MathUtils.lerp(runtime.processTravel.fromRotationY, runtime.processTravel.toRotationY, travelProgress);
    if (travelProgress >= 1) {
      runtime.processPosition = {
        x: runtime.processTravel.toX,
        z: runtime.processTravel.toZ,
        rotationY: runtime.processTravel.toRotationY,
      };
      runtime.processTravel = null;
    }
  }

  if (runtime.routeMotion) {
    runtime.routeMotion.progress += delta * runtime.routeMotion.speed;
    const sampled = sampleViewerRouteMotion(runtime.routeMotion, runtime.routeMotion.progress);
    if (sampled) {
      baseX = sampled.position.x;
      baseZ = sampled.position.z;
      baseRotationY = sampled.angle;
    }
  }

  if (runtime.runtimeShake) {
    const intensity = runtime.runtimeShake.intensity ?? 0.06;
    const shake = getRuntimeShakeTransform(elapsedTime, intensity);
    runtime.object.position.x = baseX + shake.offsetX;
    runtime.object.position.z = baseZ + shake.offsetZ;
    runtime.anchor.position.x = runtime.object.position.x;
    runtime.anchor.position.z = runtime.object.position.z;
    baseRotationY += shake.rotationY;
  } else {
    runtime.object.position.x = baseX;
    runtime.object.position.z = baseZ;
    runtime.anchor.position.x = baseX;
    runtime.anchor.position.z = baseZ;
  }

  if (!Number.isFinite(runtime.rotationTarget)) {
    runtime.object.rotation.y = THREE.MathUtils.lerp(runtime.object.rotation.y, baseRotationY, 0.12);
  }

  const floorBaseY = runtime.floorBaseY || 0;
  runtime.object.position.y = floorBaseY + (runtime.placement.y || 0) + pulseOffsetY;
  runtime.anchor.position.y = floorBaseY + (runtime.placement.y || 0) + pulseOffsetY;

  if (runtime.processIndicator) {
    const activeStationId = runtime.activeProcessStationId || null;
    const activeStationAnchor = activeStationId ? runtime.stationAnchors?.[activeStationId] : null;
    if (runtime.runtimePulse && activeStationAnchor) {
      runtime.processIndicator.visible = true;
      runtime.processIndicator.position.copy(activeStationAnchor.position);
      runtime.processIndicator.position.y += 0.16 + Math.abs(getRuntimePulseOffset(elapsedTime)) * 2.8;
      const scale = 1 + Math.abs(Math.sin(elapsedTime * 5.5)) * 0.28;
      runtime.processIndicator.scale.setScalar(scale);
    } else {
      runtime.processIndicator.visible = false;
    }
  }

  if (Number.isFinite(runtime.rotationTarget)) {
    runtime.object.rotation.y = THREE.MathUtils.lerp(runtime.object.rotation.y, runtime.rotationTarget, 0.12);
    if (Math.abs(runtime.object.rotation.y - runtime.rotationTarget) < 0.02) {
      runtime.object.rotation.y = runtime.rotationTarget;
      runtime.rotationTarget = null;
      if (runtime.afterRotate) {
        const next = runtime.afterRotate;
        runtime.afterRotate = null;
        next();
      }
    }
  }
}

export function updateViewerCameraFrame(viewer) {
  viewer.controls.target.lerp(viewer.desiredTargetPoint, 0.12);
  viewer.camera.position.lerp(viewer.desiredCameraPosition, 0.12);
  viewer.controls.maxDistance = 220;
  viewer.controls.target.x = THREE.MathUtils.clamp(viewer.controls.target.x, -140, 140);
  viewer.controls.target.y = THREE.MathUtils.clamp(viewer.controls.target.y, -5, 80);
  viewer.controls.target.z = THREE.MathUtils.clamp(viewer.controls.target.z, -140, 140);
  viewer.controls.update();

  const offset = viewer.camera.position.clone().sub(viewer.controls.target);
  const currentDistance = offset.length();
  if (currentDistance > 0.001) {
    const nextDistance = THREE.MathUtils.lerp(currentDistance, viewer.desiredDistance, 0.16);
    offset.setLength(nextDistance);
    viewer.camera.position.copy(viewer.controls.target).add(offset);
  }
}
