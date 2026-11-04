const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '../public/templates');
fs.mkdirSync(OUT, { recursive: true });

let pc = 0;
function p(assetId, name, group, glb, floor, x, z, o = {}) {
  pc++;
  return {
    id: `t-p-${pc}`, assetId, assetName: name, group,
    kind: 'model', proceduralType: null, path: glb,
    label: o.label || name, labelOffsetY: o.ly || 0,
    floor, x, y: 0, z, rotationY: o.ry || 0, scale: o.sc || 1,
    animation: o.anim || { type: 'none', routeId: null, speed: 1, loop: true, playbackMode: 'loop', axis: 'y' },
    dataBinding: { bindingKey: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${pc}` },
    process: o.proc || { enabled: false, type: 'line-flow', sequencerMode: 'process-driven', routeId: null, cycleTimeSec: 8, productLabel: 'Product', description: '', displayMode: 'rule-based', stations: [] },
  };
}

function bld(id, name, pos, w, d, fl, o = {}) {
  return {
    id, name, labelText: name, position: pos, width: w, depth: d,
    floors: fl, floorHeight: o.fh || 4, wallThickness: 0.3, roofType: 'flat',
    facadePreset: o.fp || 'set1', floorMaterial: o.fm || 'epoxy', showExteriorWalls: true,
    structures: [], zones: o.zones || [],
    safetyRoutes: o.sr || [], animationRoutes: o.ar || [],
    placements: o.pl || [],
  };
}

function rt(id, name, fl, col, type, pts) {
  return { id, name, floor: fl, color: col, type, points: pts.map(([x,z]) => ({ x, y: 0.1, z })) };
}

function zn(id, name, fl, col, x, z, w, d) {
  return { id, name, floor: fl, color: col, x, z, width: w, depth: d };
}

// GLB shortcuts
const GLB = {
  conv: '/assets/library/industrial/conveyor_belt.glb',
  robot: '/assets/library/industrial/robot_arm_01.glb',
  worker: '/assets/library/industrial/Worker.glb',
  fork: '/assets/library/industrial/forklift_ts.glb',
  cont1: '/assets/library/industrial/industrial_container_01.glb',
  cont2: '/assets/library/industrial/industrial_container_02.glb',
  pallet: '/assets/library/industrial/wood_pallet.glb',
  cctv: '/assets/library/industrial/cctv.glb',
  pump: '/assets/library/industrial/pump.glb',
  exit: '/assets/library/industrial/exit_box.glb',
  fire: '/assets/library/floor3/fire_extinguisher.glb',
  scanner: '/assets/library/industrial/scanner.glb',
  desk: '/assets/library/floor3/small_desk_wood.glb',
  chair: '/assets/library/floor3/chair.glb',
  plant: '/assets/library/floor3/potted_plant_01.glb',
  sofa: '/assets/library/floor3/sofa_3seater_01.glb',
  barrier: '/assets/library/industrial/barrier_01.glb',
};

// 에셋별 현실적 스케일 (sample_1.json 기준)
const SC = {
  conv: 0.2,     // 컨베이어 벨트
  robot: 50,     // 로봇 암
  worker: 1,     // 작업자
  fork: 1,       // 지게차
  cont1: 0.7,    // 컨테이너 (큰)
  cont2: 0.5,    // 컨테이너 (작은)
  pallet: 0.3,   // 팔레트
  cctv: 0.7,     // CCTV
  pump: 0.3,     // 펌프
  exit: 2.1,     // 비상구
  fire: 1,       // 소화기
  scanner: 0.5,  // 스캐너
  desk: 1.5,     // 책상
  chair: 1.3,    // 의자
  plant: 1,      // 화분
  sofa: 1.9,     // 소파
  barrier: 0.8,  // 바리어
};

const ANIM = {
  belt: { type: 'conveyor-belt', routeId: null, speed: 1, loop: true, playbackMode: 'loop', axis: 'x' },
  spin: (spd=0.3) => ({ type: 'spin', routeId: null, speed: spd, loop: true, playbackMode: 'ping-pong', axis: 'y' }),
  pump: { type: 'pump-action', routeId: null, speed: 2, loop: true, playbackMode: 'loop', axis: 'y' },
  osc: (spd=2) => ({ type: 'oscillate', routeId: null, speed: spd, loop: true, playbackMode: 'loop', axis: 'y' }),
  route: (rid, spd=0.3) => ({ type: 'route-move', routeId: rid, speed: spd, loop: true, playbackMode: 'loop', axis: 'y' }),
};

// ═══════════════════════════════════════════
// Template 1: 자동차 부품 공장 (50×30m, 2층)
// ═══════════════════════════════════════════
pc = 0;
const auto = {
  name: '자동차 부품 공장',
  plan: {
    visualPreset: 'industrial', groundPreset: 'ground1', buildingCount: 1,
    buildings: [bld('B1', '자동차 부품 공장', [0,0,0], 50, 30, 2, {
      fp: 'set3', fm: 'epoxy',
      zones: [
        zn('z1','조립 라인 A',1,'#4a90d9',-8,-4,20,8),
        zn('z2','검사 구역',1,'#50c878',10,0,8,6),
        zn('z3','출하 구역',1,'#e8a838',18,4,8,8),
        zn('z4','사무실',2,'#a0a0c0',-8,0,14,10),
      ],
      ar: [
        rt('ar1','메인 라인',1,'#42a5f5','process',[[-18,-4],[-8,-4],[2,-4],[12,-4]]),
        rt('ar2','출하 경로',1,'#ffd54f','vehicle',[[12,-4],[12,4],[18,4]]),
        rt('ar3','지게차 순환',1,'#ab47bc','vehicle',[[-20,8],[-8,8],[-8,-8],[-20,-8]]),
      ],
      sr: [
        rt('sr1','비상 대피로',1,'#ff4444','worker',[[-22,-14],[-10,-14],[0,-14],[10,-14],[22,-14]]),
      ],
      pl: [
        // 조립 라인 (1층 중앙)
        p('industrial-conveyor-belt','Conveyor Belt','industrial',GLB.conv,1,-14,-4,{sc:SC.conv,label:'컨베이어 #1',anim:ANIM.belt}),
        p('industrial-conveyor-belt','Conveyor Belt','industrial',GLB.conv,1,-4,-4,{sc:SC.conv,label:'컨베이어 #2',anim:ANIM.belt}),
        p('industrial-conveyor-belt','Conveyor Belt','industrial',GLB.conv,1,6,-4,{sc:SC.conv,label:'컨베이어 #3',anim:ANIM.belt}),
        // 로봇 암 (조립 라인 옆)
        p('industrial-robot-arm-01','Robot Arm 01','industrial',GLB.robot,1,-9,-1,{sc:SC.robot,label:'로봇 암 A',ly:0.35,anim:ANIM.spin(0.3)}),
        p('industrial-robot-arm-01','Robot Arm 01','industrial',GLB.robot,1,1,-1,{sc:SC.robot,label:'로봇 암 B',ly:0.35,anim:ANIM.spin(0.3)}),
        // 작업자
        p('industrial-worker','Worker','industrial',GLB.worker,1,-12,-2,{label:'작업자 1',ly:0.6}),
        p('industrial-worker','Worker','industrial',GLB.worker,1,-2,-2,{label:'작업자 2',ly:0.6}),
        p('industrial-worker','Worker','industrial',GLB.worker,1,10,0,{label:'검사원',ly:0.6}),
        // 지게차
        p('industrial-forklift-ts','Forklift Ts','industrial',GLB.fork,1,-18,6,{sc:SC.fork,label:'지게차',ly:0.2,anim:ANIM.route('ar3',0.25)}),
        // 출하 구역
        p('industrial-industrial_container_01','Industrial Container 01','industrial',GLB.cont1,1,18,2,{sc:SC.cont1,label:'출하 컨테이너'}),
        p('industrial-wood-pallet','Wood Pallet','industrial',GLB.pallet,1,18,8,{sc:SC.pallet,label:'출하 팔레트',ly:0.05}),
        // 입고 구역
        p('industrial-wood-pallet','Wood Pallet','industrial',GLB.pallet,1,-20,-2,{sc:SC.pallet,label:'자재 팔레트 A',ly:0.05}),
        p('industrial-wood-pallet','Wood Pallet','industrial',GLB.pallet,1,-20,2,{sc:SC.pallet,label:'자재 팔레트 B',ly:0.05}),
        // 설비
        p('industrial-pump','Pump','industrial',GLB.pump,1,-16,0,{sc:SC.pump,label:'냉각 펌프',anim:ANIM.pump}),
        // 안전
        p('industrial-cctv','Cctv','industrial',GLB.cctv,1,-22,-12,{sc:SC.cctv,label:'CCTV 1',ly:0.2,anim:ANIM.spin(0.1)}),
        p('industrial-cctv','Cctv','industrial',GLB.cctv,1,22,-12,{sc:SC.cctv,label:'CCTV 2',ly:0.2,anim:ANIM.spin(0.1)}),
        p('industrial-fire_extinguisher','Fire Extinguisher','floor3',GLB.fire,1,-22,12,{label:'소화기'}),
        p('industrial-exit_box','Exit Box','industrial',GLB.exit,1,22,12,{sc:SC.exit,label:'비상구'}),
        // 2층 사무실
        p('floor3-small_desk_wood','Small Desk Wood','floor3',GLB.desk,2,-10,-2,{sc:SC.desk,label:'데스크 1'}),
        p('floor3-small_desk_wood','Small Desk Wood','floor3',GLB.desk,2,-10,2,{sc:SC.desk,label:'데스크 2'}),
        p('floor3-chair','Chair','floor3',GLB.chair,2,-8,-2,{sc:SC.chair,label:'의자 1'}),
        p('floor3-chair','Chair','floor3',GLB.chair,2,-8,2,{sc:SC.chair,label:'의자 2'}),
        p('floor3-potted_plant_01','Potted Plant 01','floor3',GLB.plant,2,-4,0,{sc:SC.plant,label:'화분'}),
      ],
    })],
    scenarios: [{
      id:'sc1', name:'조립 라인 화재', type:'fire', buildingId:'B1', floor:1,
      description:'조립 라인 Zone A 인근 화재 발생',
      trigger:{sourceType:'event-payload',sourcePlacementId:null,sourceBindingKey:'',sourceLabel:''},
      target:{placementId:null,bindingKey:'',label:''},
      scope:{zoneId:'z1',primaryRouteId:'sr1',routeIds:['sr1'],highlightedPlacementIds:[]},
      effects:{showFire3D:true,showSmoke3D:true,showCollapse3D:false,highlightRoutes:true,showAlertBanner:true,flashWarningLight:true,resourceMode:'animated-glb',resourcePreset:'fire-only',fireAsset:'/assets/effects/fire_animation.glb',smokeAsset:'/assets/effects/smoke_animation.glb'},
      runtime:{severity:'high',statusLabel:'화재 경보',message:'1층 조립 라인 인근 화재 감지. 즉시 대피하세요.'},
    }],
  },
  view: { selectedBuildingId: 'B1', selectedFloor: 1 },
};

// ═══════════════════════════════════════════
// Template 2: 물류 센터 (60×35m, 1층)
// ═══════════════════════════════════════════
pc = 0;
const logi = {
  name: '물류 센터',
  plan: {
    visualPreset: 'clean', groundPreset: 'asphalt', buildingCount: 1,
    buildings: [bld('B1', '물류 센터', [0,0,0], 60, 35, 1, {
      fp: 'set2', fm: 'concrete', fh: 6,
      zones: [
        zn('z1','입고',1,'#4a90d9',-22,-6,10,12),
        zn('z2','보관',1,'#a0a0c0',-4,-6,16,16),
        zn('z3','출고',1,'#e8a838',18,-6,10,12),
      ],
      ar: [
        rt('ar1','입고→보관',1,'#42a5f5','vehicle',[[-22,0],[-10,0],[0,0]]),
        rt('ar2','보관→출고',1,'#ffd54f','vehicle',[[0,0],[10,0],[20,0]]),
      ],
      pl: [
        // 선반 (보관 구역)
        ...[0,1,2,3].map(i => p('industrial-industrial_container_01','Industrial Container 01','industrial',GLB.cont1,1,-8+i*4,-8,{sc:SC.cont1,label:`선반 ${i+1}`})),
        ...[0,1,2,3].map(i => p('industrial-industrial_container_02','Industrial Container 02','industrial',GLB.cont2,1,-8+i*4,-4,{sc:SC.cont2,label:`선반 ${i+5}`})),
        // 팔레트
        ...[0,1].map(i => p('industrial-wood-pallet','Wood Pallet','industrial',GLB.pallet,1,-22,-4+i*4,{sc:SC.pallet,label:`입고 팔레트 ${i+1}`,ly:0.05})),
        ...[0,1].map(i => p('industrial-wood-pallet','Wood Pallet','industrial',GLB.pallet,1,22,-4+i*4,{sc:SC.pallet,label:`출고 팔레트 ${i+1}`,ly:0.05})),
        // 지게차
        p('industrial-forklift-ts','Forklift Ts','industrial',GLB.fork,1,-16,6,{sc:SC.fork,label:'지게차 1',ly:0.2,anim:ANIM.route('ar1',0.2)}),
        p('industrial-forklift-ts','Forklift Ts','industrial',GLB.fork,1,14,6,{sc:SC.fork,label:'지게차 2',ly:0.2,anim:ANIM.route('ar2',0.25)}),
        // 작업자
        p('industrial-worker','Worker','industrial',GLB.worker,1,-18,0,{label:'입고 담당',ly:0.6}),
        p('industrial-worker','Worker','industrial',GLB.worker,1,18,0,{label:'출고 담당',ly:0.6}),
        // 컨베이어
        p('industrial-conveyor-belt','Conveyor Belt','industrial',GLB.conv,1,0,8,{sc:SC.conv,label:'분류 컨베이어',anim:ANIM.belt}),
        // 스캐너
        p('industrial-scanner','Scanner','industrial',GLB.scanner,1,-14,0,{sc:SC.scanner,label:'바코드 스캐너'}),
        // CCTV
        p('industrial-cctv','Cctv','industrial',GLB.cctv,1,-26,-14,{sc:SC.cctv,label:'CCTV',ly:0.2,anim:ANIM.spin(0.1)}),
        p('industrial-exit_box','Exit Box','industrial',GLB.exit,1,26,-14,{sc:SC.exit,label:'비상구'}),
      ],
    })],
    scenarios: [],
  },
  view: { selectedBuildingId: 'B1', selectedFloor: 1 },
};

// ═══════════════════════════════════════════
// Template 3: 기본 공장 (입문용, 30×20m, 1층)
// ═══════════════════════════════════════════
pc = 0;
const simple = {
  name: '기본 공장 (입문용)',
  plan: {
    visualPreset: 'industrial', groundPreset: 'ground1', buildingCount: 1,
    buildings: [bld('B1', '내 공장', [0,0,0], 30, 20, 1, {
      fp: 'set1', fm: 'slate',
      zones: [zn('z1','작업 구역',1,'#4a90d9',0,-3,12,8)],
      ar: [rt('ar1','생산 라인',1,'#42a5f5','process',[[-8,-3],[0,-3],[8,-3]])],
      pl: [
        p('industrial-conveyor-belt','Conveyor Belt','industrial',GLB.conv,1,0,-3,{sc:SC.conv,label:'컨베이어',anim:ANIM.belt}),
        p('industrial-worker','Worker','industrial',GLB.worker,1,-4,0,{label:'작업자',ly:0.6}),
        p('industrial-forklift-ts','Forklift Ts','industrial',GLB.fork,1,8,4,{sc:SC.fork,label:'지게차',ly:0.2}),
        p('industrial-wood-pallet','Wood Pallet','industrial',GLB.pallet,1,-10,4,{sc:SC.pallet,label:'자재',ly:0.05}),
        p('industrial-cctv','Cctv','industrial',GLB.cctv,1,-12,-8,{sc:SC.cctv,label:'CCTV',ly:0.2,anim:ANIM.spin(0.1)}),
      ],
    })],
    scenarios: [],
  },
  view: { selectedBuildingId: 'B1', selectedFloor: 1 },
};

// ═══════════════════════════════════════════
// Template 4: 반도체 클린룸 (40×25m, 1층)
// ═══════════════════════════════════════════
pc = 0;
const semi = {
  name: '반도체 클린룸',
  plan: {
    visualPreset: 'clean', groundPreset: 'epoxyGray', buildingCount: 1,
    buildings: [bld('B1', '반도체 클린룸', [0,0,0], 40, 25, 1, {
      fp: 'set1', fm: 'cleanRoom',
      zones: [
        zn('z1','웨이퍼 가공',1,'#4a90d9',-10,-4,12,10),
        zn('z2','검사실',1,'#50c878',6,-4,8,8),
        zn('z3','패키징',1,'#e8a838',14,2,8,6),
      ],
      ar: [rt('ar1','공정 흐름',1,'#42a5f5','process',[[-14,-2],[-4,-2],[4,-2],[14,-2]])],
      pl: [
        // 장비 (로봇 암 = 노광기/에칭 장비 대용)
        p('industrial-robot-arm-01','Robot Arm 01','industrial',GLB.robot,1,-12,-2,{sc:SC.robot,label:'노광기',ly:0.35,anim:ANIM.spin(0.2)}),
        p('industrial-robot-arm-01','Robot Arm 01','industrial',GLB.robot,1,-2,-2,{sc:SC.robot,label:'에칭 장비',ly:0.35,anim:ANIM.spin(0.2)}),
        p('industrial-robot-arm-01','Robot Arm 01','industrial',GLB.robot,1,8,-2,{sc:SC.robot,label:'검사 장비',ly:0.35,anim:ANIM.spin(0.15)}),
        // 컨베이어
        p('industrial-conveyor-belt','Conveyor Belt','industrial',GLB.conv,1,0,4,{sc:SC.conv,label:'웨이퍼 이송',anim:ANIM.belt}),
        // 작업자 (방진복)
        p('industrial-worker','Worker','industrial',GLB.worker,1,-8,2,{label:'엔지니어 1',ly:0.6}),
        p('industrial-worker','Worker','industrial',GLB.worker,1,4,2,{label:'엔지니어 2',ly:0.6}),
        // 패키징
        p('industrial-industrial_container_01','Industrial Container 01','industrial',GLB.cont1,1,14,2,{sc:SC.cont1,label:'패키징 스테이션'}),
        // CCTV
        p('industrial-cctv','Cctv','industrial',GLB.cctv,1,-18,-10,{sc:SC.cctv,label:'CCTV',ly:0.2,anim:ANIM.spin(0.1)}),
        p('industrial-exit_box','Exit Box','industrial',GLB.exit,1,18,-10,{sc:SC.exit,label:'비상구'}),
      ],
    })],
    scenarios: [],
  },
  view: { selectedBuildingId: 'B1', selectedFloor: 1 },
};

// ═══════════════════════════════════════════
// Template 5: 식품 공장 (45×25m, 1층)
// ═══════════════════════════════════════════
pc = 0;
const food = {
  name: '식품 가공 공장',
  plan: {
    visualPreset: 'clean', groundPreset: 'epoxyGreen', buildingCount: 1,
    buildings: [bld('B1', '식품 가공 공장', [0,0,0], 45, 25, 1, {
      fp: 'set1', fm: 'epoxyGreen',
      zones: [
        zn('z1','원료 투입',1,'#4a90d9',-16,-4,8,10),
        zn('z2','가공 라인',1,'#50c878',-2,-4,14,10),
        zn('z3','포장 구역',1,'#e8a838',14,-4,10,10),
      ],
      ar: [
        rt('ar1','생산 흐름',1,'#42a5f5','process',[[-18,-2],[-8,-2],[0,-2],[8,-2],[16,-2]]),
      ],
      pl: [
        // 컨베이어 라인
        p('industrial-conveyor-belt','Conveyor Belt','industrial',GLB.conv,1,-12,-2,{sc:SC.conv,label:'원료 투입 컨베이어',anim:ANIM.belt}),
        p('industrial-conveyor-belt','Conveyor Belt','industrial',GLB.conv,1,0,-2,{sc:SC.conv,label:'가공 컨베이어',anim:ANIM.belt}),
        p('industrial-conveyor-belt','Conveyor Belt','industrial',GLB.conv,1,12,-2,{sc:SC.conv,label:'포장 컨베이어',anim:ANIM.belt}),
        // 탱크 (원료 저장)
        p('industrial-pump','Pump','industrial',GLB.pump,1,-18,4,{sc:SC.pump,label:'원료 펌프',anim:ANIM.pump}),
        // 작업자
        p('industrial-worker','Worker','industrial',GLB.worker,1,-6,2,{label:'조리사 1',ly:0.6}),
        p('industrial-worker','Worker','industrial',GLB.worker,1,6,2,{label:'조리사 2',ly:0.6}),
        p('industrial-worker','Worker','industrial',GLB.worker,1,16,2,{label:'포장 담당',ly:0.6}),
        // 출하
        p('industrial-wood-pallet','Wood Pallet','industrial',GLB.pallet,1,18,6,{sc:SC.pallet,label:'완제품 팔레트',ly:0.05}),
        p('industrial-industrial_container_01','Industrial Container 01','industrial',GLB.cont1,1,20,0,{sc:SC.cont1,label:'냉장 컨테이너'}),
        // 안전
        p('industrial-cctv','Cctv','industrial',GLB.cctv,1,-20,-10,{sc:SC.cctv,label:'CCTV',ly:0.2,anim:ANIM.spin(0.1)}),
        p('industrial-fire_extinguisher','Fire Extinguisher','floor3',GLB.fire,1,20,-10,{label:'소화기'}),
        p('industrial-exit_box','Exit Box','industrial',GLB.exit,1,20,10,{sc:SC.exit,label:'비상구'}),
      ],
    })],
    scenarios: [],
  },
  view: { selectedBuildingId: 'B1', selectedFloor: 1 },
};

// ═══════════════════════════════════════════
// Save
// ═══════════════════════════════════════════
const templates = [
  { file: 'automotive.json', data: auto, label: '자동차 부품 공장', icon: '🚗', desc: '조립라인 + 로봇암 + 컨베이어 + 지게차 + 안전 시나리오', a: 22 },
  { file: 'logistics.json', data: logi, label: '물류 센터', icon: '📦', desc: '입고/보관/출고 + 지게차 + 분류 컨베이어', a: 15 },
  { file: 'semiconductor.json', data: semi, label: '반도체 클린룸', icon: '💻', desc: '노광기 + 에칭 + 검사 + 웨이퍼 이송', a: 9 },
  { file: 'food.json', data: food, label: '식품 가공 공장', icon: '🍽️', desc: '원료 투입 + 가공 라인 + 포장 + 냉장', a: 12 },
  { file: 'simple.json', data: simple, label: '기본 공장 (입문용)', icon: '🏭', desc: '컨베이어 + 작업자 + 지게차 (처음 시작하기 좋음)', a: 5 },
];

const index = templates.map(t => ({
  file: t.file, label: t.label, icon: t.icon, description: t.desc,
  buildings: t.data.plan.buildings.length, assets: t.a,
  scenarios: t.data.plan.scenarios.length,
}));

fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
for (const t of templates) {
  fs.writeFileSync(path.join(OUT, t.file), JSON.stringify(t.data, null, 2));
  console.log(`✅ ${t.file} (${t.label})`);
}
console.log(`\n📁 ${templates.length} templates in ${OUT}`);
