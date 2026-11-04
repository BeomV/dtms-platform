import * as THREE from 'three';

export function buildRouteSample(route) {
  if (!route || !route.points || route.points.length < 2) return null;
  const segments = [];
  let totalLength = 0;

  for (let index = 1; index < route.points.length; index += 1) {
    const start = route.points[index - 1];
    const end = route.points[index];
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const length = Math.hypot(dx, dz);
    if (length <= 0) continue;
    segments.push({ start, end, length });
    totalLength += length;
  }

  if (!segments.length || totalLength <= 0) return null;
  return { segments, totalLength };
}

export function sampleRoute(routeSample, distance, loop = true, playbackMode = 'loop') {
  if (!routeSample) return null;
  const { segments, totalLength } = routeSample;
  const isPingPong = playbackMode === 'ping-pong';
  let remaining;
  let reverse = false;

  if (isPingPong) {
    const cycleLength = totalLength * 2;
    const cycleDistance = loop
      ? ((distance % cycleLength) + cycleLength) % cycleLength
      : Math.min(Math.max(distance, 0), cycleLength);
    reverse = cycleDistance > totalLength;
    remaining = reverse ? cycleLength - cycleDistance : cycleDistance;
  } else {
    remaining = loop
      ? ((distance % totalLength) + totalLength) % totalLength
      : Math.min(Math.max(distance, 0), totalLength);
  }

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    if (remaining <= segment.length || index === segments.length - 1) {
      const t = segment.length <= 0 ? 0 : Math.min(Math.max(remaining / segment.length, 0), 1);
      const x = THREE.MathUtils.lerp(segment.start.x, segment.end.x, t);
      const z = THREE.MathUtils.lerp(segment.start.z, segment.end.z, t);
      const directionX = reverse ? segment.start.x - segment.end.x : segment.end.x - segment.start.x;
      const directionZ = reverse ? segment.start.z - segment.end.z : segment.end.z - segment.start.z;
      const rotationY = Math.atan2(directionX, directionZ);
      const doneDistance = isPingPong ? totalLength * 2 : totalLength;
      return { x, z, rotationY, done: !loop && distance >= doneDistance };
    }
    remaining -= segment.length;
  }

  const fallback = segments[segments.length - 1];
  const fallbackDirectionX = reverse ? fallback.start.x - fallback.end.x : fallback.end.x - fallback.start.x;
  const fallbackDirectionZ = reverse ? fallback.start.z - fallback.end.z : fallback.end.z - fallback.start.z;
  const doneDistance = isPingPong ? totalLength * 2 : totalLength;
  return {
    x: reverse ? fallback.start.x : fallback.end.x,
    z: reverse ? fallback.start.z : fallback.end.z,
    rotationY: Math.atan2(fallbackDirectionX, fallbackDirectionZ),
    done: !loop && distance >= doneDistance,
  };
}

export function buildViewerRouteMotionState(route, floorHeight, speed = 1, loop = true) {
  const routeSample = buildRouteSample(route);
  if (!routeSample) return null;

  const segments = routeSample.segments.map((segment, index) => {
    const start = index === 0 ? 0 : routeSample.segments.slice(0, index).reduce((acc, item) => acc + item.length, 0);
    const end = start + segment.length;
    const from = new THREE.Vector3(segment.start.x, 0, segment.start.z);
    const to = new THREE.Vector3(segment.end.x, 0, segment.end.z);
    const direction = new THREE.Vector3().subVectors(to, from).normalize();
    return {
      from,
      to,
      length: segment.length,
      direction,
      start,
      end,
    };
  });

  return {
    points: (route?.points || []).map((point) => new THREE.Vector3(point.x, 0, point.z)),
    segments,
    totalLength: routeSample.totalLength,
    floorY: (Number(route?.floor || 1) - 1) * floorHeight,
    speed: Math.max(0.25, Number(speed || 1)) * 1.25,
    loop: loop !== false,
    progress: 0,
  };
}

export function sampleViewerRouteMotion(routeMotion, distance) {
  if (!routeMotion?.segments?.length) return null;
  let targetDistance = distance;
  if (routeMotion.loop) {
    targetDistance = ((targetDistance % routeMotion.totalLength) + routeMotion.totalLength) % routeMotion.totalLength;
  } else {
    targetDistance = THREE.MathUtils.clamp(targetDistance, 0, routeMotion.totalLength);
  }
  const segment =
    routeMotion.segments.find((item) => targetDistance >= item.start && targetDistance <= item.end) ||
    routeMotion.segments[routeMotion.segments.length - 1];
  const localDistance = THREE.MathUtils.clamp(targetDistance - segment.start, 0, segment.length);
  const position = segment.from.clone().add(segment.direction.clone().multiplyScalar(localDistance));
  return {
    position,
    angle: Math.atan2(segment.direction.x, segment.direction.z),
  };
}
