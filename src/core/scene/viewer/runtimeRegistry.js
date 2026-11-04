export function clearProcessOverlayRegistry(target) {
  target.processOverlayEntries.forEach((entry) => {
    entry.overlayContainer?.remove?.();
    entry.anchor?.removeFromParent?.();
  });
  target.processOverlayEntries = [];
}

export function registerProcessOverlay(target, entry) {
  target.processOverlayEntries.push(entry);
}

export function removeProcessOverlay(target, entry) {
  const index = target.processOverlayEntries.indexOf(entry);
  if (index >= 0) {
    entry.overlayContainer?.remove?.();
    entry.anchor?.removeFromParent?.();
    target.processOverlayEntries.splice(index, 1);
  }
}

export function registerPlacementRuntime(target, placementId, runtime) {
  target.placementRuntime.set(placementId, runtime);
}

export function registerOverlayEntry(target, entry) {
  target.overlayEntries.push(entry);
}

export function registerEffectRuntime(target, entry) {
  target.effectRuntime.push(entry);
}
