import * as THREE from 'three';

function createLabelElement(className, text) {
  const element = document.createElement('div');
  element.className = className;
  element.textContent = text;
  return element;
}

function createDataCardElement(popup) {
  const card = document.createElement('div');
  card.className = 'data-card';
  const rows = Array.isArray(popup.rows) ? popup.rows : [];
  const columns = Array.isArray(popup.columns) ? popup.columns : [];
  const accentLabel = popup.label || popup.targetKey || '';

  const getChipPalette = (value) => {
    const normalized = String(value || '').trim().toUpperCase();
    if (['OK', 'RUN', 'OPEN', 'NORMAL'].includes(normalized)) {
      return { className: 'data-card__value is-green' };
    }
    if (['NG', 'STOP', 'CLOSE', 'FAULT', 'ERROR'].includes(normalized)) {
      return { className: 'data-card__value is-red' };
    }
    if (['WARN', 'WARNING', 'ALERT'].includes(normalized)) {
      return { className: 'data-card__value is-yellow' };
    }
    return { className: 'data-card__value is-blue' };
  };

  const normalizeRow = (row) => {
    const values = Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : [String(row ?? '').trim()];
    if (!values.length) return { label: '-', value: '' };
    if (values.length === 1) return { label: columns[0] || popup.title || 'Value', value: values[0] };
    if (values.length === 2) return { label: values[0], value: values[1] };
    return {
      label: values.slice(0, values.length - 1).filter(Boolean).join(' / '),
      value: values[values.length - 1],
    };
  };

  const header = document.createElement('div');
  header.className = 'data-card__header';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'data-card__title-wrap';

  const title = document.createElement('div');
  title.className = 'data-card__title';
  title.textContent = popup.title || 'Object Status';
  titleWrap.appendChild(title);

  if (popup.targetKey) {
    const key = document.createElement('div');
    key.className = 'data-card__key';
    key.textContent = popup.targetKey;
    titleWrap.appendChild(key);
  }

  header.appendChild(titleWrap);

  if (accentLabel) {
    const accent = document.createElement('div');
    accent.className = 'data-card__accent';
    accent.textContent = accentLabel;
    header.appendChild(accent);
  }

  const body = document.createElement('div');
  body.className = 'data-card__body';

  rows.forEach((row) => {
    const normalized = normalizeRow(row);
    const rowEl = document.createElement('div');
    rowEl.className = 'data-card__row';

    const labelEl = document.createElement('div');
    labelEl.className = 'data-card__label';
    labelEl.textContent = normalized.label;
    rowEl.appendChild(labelEl);

    if (normalized.value) {
      const valueEl = document.createElement('div');
      valueEl.className = getChipPalette(normalized.value).className;
      valueEl.textContent = normalized.value;
      rowEl.appendChild(valueEl);
    }

    body.appendChild(rowEl);
  });

  card.append(header, body);
  return card;
}

function getOverlayOffset(entry, viewer) {
  const card = entry?.overlayContainer?.querySelector?.('.data-card');
  if (!card) return { x: 0, y: 0 };
  const cardWidth = card.offsetWidth || 280;
  const isSelected = viewer?.selectedPlacementId && entry?.placement?.id === viewer.selectedPlacementId;
  return {
    x: Math.min(isSelected ? 260 : 235, Math.max(isSelected ? 180 : 165, cardWidth * (isSelected ? 0.72 : 0.64))),
    y: isSelected ? 18 : 2,
  };
}

export function rebuildStandaloneOverlays(viewer, { buildObjectPopup, isExitPlacement }) {
  viewer.overlayElement.innerHTML = '';
  viewer.overlayEntries = viewer.overlayEntries.map((entry) => {
    const bindingKey = entry.placement.dataBinding?.bindingKey?.trim();
    const live = (bindingKey && viewer.liveData[bindingKey]) || viewer.liveData[entry.placement.id] || null;
    const isCurrentBuilding = entry.buildingId === viewer.currentBuildingId;
    const isCurrentFloor = Number(entry.floor) === Number(viewer.currentFloor);
    const hiddenExit = isExitPlacement(entry.placement) && !viewer.revealedExitPlacementIds.has(entry.placement.id);
    const shouldShowBaseLabel =
      viewer.labelsVisible &&
      !hiddenExit &&
      (viewer.displayMode !== 'all' || (isCurrentBuilding && isCurrentFloor));

    const container = document.createElement('div');
    container.className = 'overlay-item';

    if (shouldShowBaseLabel) {
      const baseLabel = createLabelElement('base-label', entry.placement.label || entry.placement.assetName || 'Object');
      container.appendChild(baseLabel);
    }

    let liveLabel = null;
    if (live?.label) {
      liveLabel = createLabelElement('live-label', live.label);
      if (shouldShowBaseLabel) {
        liveLabel.style.marginTop = '6px';
        container.appendChild(document.createElement('br'));
      }
      container.appendChild(liveLabel);
    }

    let dataCard = null;
    const isProcessPopupOwner = entry.placement?.id && viewer.processOverlayEntries?.some?.((processEntry) => processEntry?.placementId === entry.placement.id);
    const livePopup = buildObjectPopup(entry.placement, viewer.liveData);
    if (!isProcessPopupOwner && livePopup?.rows?.length) {
      dataCard = createDataCardElement(livePopup);
      dataCard.style.marginTop = '10px';
      if (container.childNodes.length) {
        container.appendChild(document.createElement('br'));
      }
      container.appendChild(dataCard);
    }

    if (hiddenExit || !container.childNodes.length) {
      return {
        ...entry,
        overlayContainer: null,
        liveLabel: null,
        dataCard: null,
      };
    }

    viewer.overlayElement.appendChild(container);
    return {
      ...entry,
      overlayContainer: container,
      liveLabel,
      dataCard,
    };
  });

  viewer.processOverlayEntries.forEach((entry) => {
    if (entry.overlayContainer && !entry.overlayContainer.isConnected) {
      viewer.overlayElement.appendChild(entry.overlayContainer);
    }
  });
}

export function updateStandaloneOverlays(viewer) {
  const width = viewer.mountElement.clientWidth;
  const height = viewer.mountElement.clientHeight;
  const projected = new THREE.Vector3();

  viewer.overlayEntries.forEach((entry) => {
    if (!entry?.anchor || !entry?.overlayContainer) return;
    projected.setFromMatrixPosition(entry.anchor.matrixWorld);
    projected.project(viewer.camera);

    const visible = projected.z > -1 && projected.z < 1;
    if (!visible) {
      entry.overlayContainer.style.display = 'none';
      return;
    }

    entry.overlayContainer.style.display = 'block';
    const offset = getOverlayOffset(entry, viewer);
    entry.overlayContainer.style.left = `${(((projected.x + 1) * 0.5) * width) + offset.x}px`;
    entry.overlayContainer.style.top = `${(((-projected.y + 1) * 0.5) * height) + offset.y}px`;
  });

  viewer.processOverlayEntries.forEach((entry) => {
    if (!entry?.anchor || !entry?.overlayContainer) return;
    projected.setFromMatrixPosition(entry.anchor.matrixWorld);
    projected.project(viewer.camera);
    const visible = projected.z > -1 && projected.z < 1;
    if (!visible) {
      entry.overlayContainer.style.display = 'none';
      return;
    }
    entry.overlayContainer.style.display = 'block';
    const offset = getOverlayOffset(entry, viewer);
    entry.overlayContainer.style.left = `${(((projected.x + 1) * 0.5) * width) + offset.x}px`;
    entry.overlayContainer.style.top = `${(((-projected.y + 1) * 0.5) * height) + offset.y}px`;
  });
}

export { createDataCardElement, createLabelElement };
