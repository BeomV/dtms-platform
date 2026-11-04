function normalizeTable(table, fallbackColumns = ['Item', 'Value', 'Result']) {
  return {
    columns: table?.columns || fallbackColumns,
    rows: table?.rows || [],
  };
}

export function normalizePopupPayload(payload = {}, fallbackTitle = 'Object Status', fallbackColumns = ['Item', 'Value', 'Result']) {
  return {
    title: payload.title || fallbackTitle,
    label: payload.label || '',
    targetKey: payload.targetKey || '',
    toolAsset: payload.toolAsset || null,
    bgColor: payload.bgColor,
    borderColor: payload.borderColor,
    textColor: payload.textColor,
    popupOffset: payload.popupOffset,
    showTool: payload.showTool !== false,
    effects: Array.isArray(payload.effects) ? payload.effects : [],
    ...normalizeTable(payload.table || payload, fallbackColumns),
  };
}

export function buildObjectPopup(placement, liveObjectData) {
  const bindingKey = placement?.dataBinding?.bindingKey?.trim();
  const data = (bindingKey && liveObjectData?.[bindingKey]) || liveObjectData?.[placement?.id];
  if (!data) return null;
  return normalizePopupPayload(data, data.title || placement?.label || placement?.assetName || 'Object Status');
}

export function parseTemplateRows(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, spec = '-', min = '0', max = '1', unit = ''] = line.split('|').map((part) => part.trim());
      return {
        label,
        spec,
        min: Number(min),
        max: Number(max),
        unit,
      };
    })
    .filter((item) => item.label);
}

export function buildTemplateRows(templateLines, mode = 'interval', tick = 1) {
  return templateLines.map((item, index) => {
    const spread = Number.isFinite(item.max - item.min) ? item.max - item.min : 1;
    const ratio = mode === 'random' ? Math.random() : ((tick + index) % 7) / 6;
    const measured = item.min + spread * ratio;
    const decimals = Math.abs(measured) >= 10 ? 1 : 2;
    const value = `${measured.toFixed(decimals)}${item.unit ? ` ${item.unit}` : ''}`;
    const result = measured >= item.min && measured <= item.max ? 'OK' : 'NG';
    return [item.label, item.spec || '-', value, result];
  });
}

export function buildObjectFeedEntry(placement, templateText, statusLabel = 'RUN', mode = 'interval', tick = 1) {
  const bindingKey = placement?.dataBinding?.bindingKey?.trim();
  if (!bindingKey) return null;
  return {
    bindingKey,
    title: `${placement.label || placement.assetName || 'Object'} Preview`,
    label: statusLabel,
    table: {
      columns: ['Item', 'Spec', 'Value', 'Result'],
      rows: buildTemplateRows(parseTemplateRows(templateText), mode, tick),
    },
  };
}

export function buildProcessScenarioEntry(placement, options = {}, templateText = '') {
  if (!placement?.process) return null;
  const process = placement.process;
  const processType = process.type || 'line-flow';
  const bindingKey = placement.dataBinding?.bindingKey || '';
  const base = {
    scenarioType: 'runtime-event',
    processType,
    bindingKey,
    processKey: options.processKey || bindingKey || placement.id,
    timestamp: new Date().toISOString(),
    payload: {},
  };

  if (processType === 'robot-pick-place') {
    return {
      ...base,
      payload: {
        taskKey: options.taskKey || 'robot_task_01',
        phase: options.phase || 'pick',
        payloadObjectKey: options.payloadObjectKey || '',
        sourceObjectKey: options.sourceObjectKey || '',
        targetObjectKey: options.targetObjectKey || '',
        sourcePointKey: options.sourcePointKey || 'source_point',
        targetPointKey: options.targetPointKey || 'target_point',
        clipName: options.clipName || 'Take 001',
        status: options.status || 'RUN',
      },
    };
  }

  return {
    ...base,
    payload: {
      workOrderNo: options.workOrderNo || 'WO-1001',
      stepKey: options.stepKey || 'step_1',
      nextStepKey: options.nextStepKey || 'step_2',
      progress: Math.min(1, Math.max(0, Number(options.progress) || 0)),
      status: options.status || 'RUN',
      title: options.title || placement.label || placement.assetName || 'Process',
      toolAsset: options.toolAsset || 'nut_runner.glb',
      showTool: options.showTool !== false,
      usePulse: options.usePulse !== false,
      transitionMode: options.transitionMode || 'move',
      table: {
        columns: ['Item', 'Spec', 'Value', 'Result'],
        rows: buildTemplateRows(parseTemplateRows(templateText), options.dataMode || 'interval', options.tick || 1),
      },
    },
  };
}

export function buildSafetyPopupPayload(eventDef = {}, targetPlacement, rows = []) {
  const eventLabel = eventDef.runtime?.statusLabel || (eventDef.type === 'fire' ? 'FIRE ALERT' : 'SMOKE ALERT');
  const effectList = [];

  if (eventDef.type === 'fire' && eventDef.effects?.showFire3D !== false) {
    effectList.push({
      type: 'fire',
      path: eventDef.effects?.fireAsset || '/assets/effects/fire_animation.glb',
      offset: [0, 0.36, 0],
      scale: [1.08, 1.08, 1.08],
    });
  }
  if (eventDef.type === 'smoke' && eventDef.effects?.showSmoke3D !== false) {
    effectList.push({
      type: 'smoke',
      path: eventDef.effects?.smokeAsset || '/assets/effects/smoke_animation.glb',
      offset: [0, 0.62, 0],
      scale: [0.36, 0.36, 0.36],
    });
  }

  return {
    title: eventDef.name || 'Safety Event',
    label: eventLabel,
    bgColor: eventDef.type === 'fire' ? 'rgba(63,10,12,0.94)' : 'rgba(9,25,60,0.94)',
    borderColor: eventDef.type === 'fire' ? '#ff6b6b' : '#69a7ff',
    textColor: '#f4f7fb',
    popupOffset: [6.2, 0.18, 0],
    effects: effectList,
    table: {
      columns: ['Item', 'Value', 'State'],
      rows: rows.length
        ? rows
        : [
            ['Event Type', eventDef.type || '-', 'ACTIVE'],
            ['Target', eventDef.target?.label || targetPlacement?.label || targetPlacement?.assetName || '-', 'ACTIVE'],
          ],
    },
  };
}
