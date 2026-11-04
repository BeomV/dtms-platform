export function getRuntimePulseOffset(elapsedTime, amplitude = 0.12, frequency = 8.5) {
  return Math.sin(elapsedTime * frequency) * amplitude;
}

export function getRuntimeShakeTransform(elapsedTime, intensity = 0.06) {
  return {
    offsetX: Math.sin(elapsedTime * 18) * intensity,
    offsetZ: Math.cos(elapsedTime * 15) * intensity * 0.72,
    rotationY: Math.sin(elapsedTime * 12) * 0.03,
  };
}
