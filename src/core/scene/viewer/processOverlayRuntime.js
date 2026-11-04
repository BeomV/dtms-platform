import { registerProcessOverlay, removeProcessOverlay } from './runtimeRegistry.js';
import { createDataCardElement, createLabelElement } from './overlayRuntime.js';

export function showStandaloneProcessPopup(viewer, processEntry, hideMs = 3000) {
  viewer.clearProcessOverlays();
  if (!processEntry?.anchor || !processEntry?.popup) return;

  const container = document.createElement('div');
  container.className = 'overlay-item';

  if (processEntry.popup.toolAsset) {
    const toolLabel = createLabelElement('live-label', processEntry.popup.toolAsset);
    toolLabel.style.marginBottom = '8px';
    container.appendChild(toolLabel);
    container.appendChild(document.createElement('br'));
  }

  const dataCard = createDataCardElement({
    title: processEntry.popup.title || 'Process Event',
    targetKey: processEntry.popup.targetKey || '-',
    columns: processEntry.popup.columns || ['Item', 'Spec', 'Value', 'Result'],
    rows: processEntry.popup.rows || [],
  });
  container.appendChild(dataCard);
  viewer.overlayElement.appendChild(container);

  const entry = {
    placementId: processEntry.placementId || null,
    anchor: processEntry.anchor,
    overlayContainer: container,
  };
  registerProcessOverlay(viewer, entry);

  window.setTimeout(() => {
    removeProcessOverlay(viewer, entry);
  }, hideMs);
}
