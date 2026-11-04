import type { Asset, AssetGroup } from '@/types';

export const OBJECT_LIBRARY_FOLDER = '/assets/library';

function titleFromFile(name: string): string {
  return name
    .replace(/\.glb$/i, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function createAsset(
  group: string,
  fileName: string,
  options: { name?: string; defaultScale?: number; labelOffsetY?: number; legacyIds?: string[] } = {},
): Asset {
  const baseName = fileName.replace(/\.glb$/i, '');
  return {
    id: `${group}-${baseName.toLowerCase()}`,
    group,
    name: options.name || titleFromFile(fileName),
    path: `${OBJECT_LIBRARY_FOLDER}/${group}/${fileName}`,
    defaultScale: options.defaultScale ?? 1,
    labelOffsetY: options.labelOffsetY ?? 0,
    legacyIds: options.legacyIds || [],
  };
}

const floor3Files = [
  'bookshelf_study_set.glb',
  'cafe_table_set_01.glb',
  'chair.glb',
  'fire_extinguisher.glb',
  'lounge_chair_wood.glb',
  'minimal_potted_plant.glb',
  'nordic_chair_01.glb',
  'pendant_light_modern_01.glb',
  'potted_plant_01.glb',
  'potted_plant_02.glb',
  'potted_plant_03.glb',
  'recycle_bins_set.glb',
  'round_table_modern_01.glb',
  'small_desk_wood.glb',
  'sofa_3seater_01.glb',
  'sofa_gray.glb',
  'square_table_01.glb',
];

const industrialFiles = [
  'barrier_01.glb',
  'barrier_02.glb',
  'barrier_03.glb',
  'cctv.glb',
  'conveyor_belt.glb',
  'damaged_oil_drum_hazard.glb',
  'damaged_oil_drum_hazard_00.glb',
  'damaged_oil_drum_hazard_01.glb',
  'ecos.glb',
  'electric_tool.glb',
  'exit_box.glb',
  'forklift_ts.glb',
  'industrial_container_01.glb',
  'industrial_container_02.glb',
  'industrial_container_03.glb',
  'industrial_container_yellow.glb',
  'industrial_pipe_01.glb',
  'industrial_pipe_02.glb',
  'industrial_pipe_elbow_01.glb',
  'label_printer.glb',
  'nut_runner.glb',
  'pe_module.glb',
  'pull_jig.glb',
  'pump.glb',
  'robot_arm_01.glb',
  'scanner.glb',
  'steel_h_beam.glb',
  'system_wrench.glb',
  'tire_01.glb',
  'tire_02.glb',
  'torque_wrench.glb',
  'wireless_pliers.glb',
  'wood_pallet.glb',
  'Worker.glb',
];

const floor3Assets = floor3Files.map((fileName, index) =>
  createAsset('floor3', fileName, {
    legacyIds: [`floor3-${index + 1}`],
  }),
);

const industrialAssets = industrialFiles.map((fileName, index) => {
  const legacyIds = [`industrial-${index + 1}`];
  if (fileName === 'cctv.glb') legacyIds.push('industrial-cctv');
  if (fileName === 'conveyor_belt.glb') legacyIds.push('industrial-conveyor-belt');
  if (fileName === 'forklift_ts.glb') legacyIds.push('industrial-forklift-ts');
  if (fileName === 'wood_pallet.glb') legacyIds.push('industrial-wood-pallet');
  if (fileName === 'Worker.glb') legacyIds.push('industrial-worker');
  if (fileName === 'robot_arm_01.glb') legacyIds.push('industrial-robot-arm-01');

  const extra: { labelOffsetY?: number; defaultScale?: number } = {};
  if (fileName === 'cctv.glb') extra.labelOffsetY = 0.2;
  if (fileName === 'conveyor_belt.glb') extra.labelOffsetY = 0.1;
  if (fileName === 'forklift_ts.glb') extra.labelOffsetY = 0.2;
  if (fileName === 'wood_pallet.glb') extra.labelOffsetY = 0.05;
  if (fileName === 'Worker.glb') extra.labelOffsetY = 0.6;
  if (fileName === 'robot_arm_01.glb') {
    extra.labelOffsetY = 0.35;
    extra.defaultScale = 50;
  }

  return createAsset('industrial', fileName, { legacyIds, ...extra });
});

// ── Procedural structure assets (no GLB needed) ──
const proceduralAssets: Asset[] = [
  { id: 'proc-partition', group: 'structures', name: '파티션', path: '', defaultScale: 1, labelOffsetY: 0, legacyIds: [], kind: 'procedural', proceduralType: 'partition' },
  { id: 'proc-low-wall', group: 'structures', name: '로우월', path: '', defaultScale: 1, labelOffsetY: 0, legacyIds: [], kind: 'procedural', proceduralType: 'low-wall' },
  { id: 'proc-wall', group: 'structures', name: '벽체', path: '', defaultScale: 1, labelOffsetY: 0, legacyIds: [], kind: 'procedural', proceduralType: 'wall' },
];

// ── Safety / signage assets (procedural boxes with color) ──
const safetyAssets: Asset[] = [
  { id: 'safety-cone', group: 'safety', name: '안전 콘', path: '', defaultScale: 1, labelOffsetY: 0.3, legacyIds: [], kind: 'procedural', proceduralType: 'partition' },
  { id: 'safety-barrier-red', group: 'safety', name: '안전 바리케이드 (적)', path: '', defaultScale: 1.2, labelOffsetY: 0.2, legacyIds: [], kind: 'procedural', proceduralType: 'low-wall' },
  { id: 'safety-barrier-yellow', group: 'safety', name: '안전 바리케이드 (황)', path: '', defaultScale: 1.2, labelOffsetY: 0.2, legacyIds: [], kind: 'procedural', proceduralType: 'low-wall' },
];

export const OBJECT_LIBRARY: Asset[] = [...floor3Assets, ...industrialAssets, ...proceduralAssets, ...safetyAssets];

export const OBJECT_LIBRARY_BY_ID: Record<string, Asset> = Object.fromEntries(
  OBJECT_LIBRARY.flatMap((asset) => [
    [asset.id, asset],
    ...asset.legacyIds.map((legacyId) => [legacyId, asset]),
  ]),
);

export const OBJECT_GROUPS: AssetGroup[] = [
  { id: 'industrial', name: '산업 장비' },
  { id: 'floor3', name: '사무 가구' },
  { id: 'structures', name: '구조물' },
  { id: 'safety', name: '안전 시설' },
];
