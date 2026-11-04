const fs = require('fs');
const path = require('path');

const sample = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../public/sample_1.json'), 'utf8'
));

const b = sample.plan.buildings[0];

// ── 1층 애니메이션 경로 ──
b.animationRoutes = b.animationRoutes || [];
b.animationRoutes.push(
  {
    id: 'ar-main-line', name: '메인 생산 라인', floor: 1, color: '#42a5f5', type: 'process',
    points: [
      { x: -15, y: 0.1, z: -6 }, { x: -8, y: 0.1, z: -6 },
      { x: 0, y: 0.1, z: -6 }, { x: 8, y: 0.1, z: -6 }, { x: 15, y: 0.1, z: -6 },
    ]
  },
  {
    id: 'ar-return-line', name: '반송 라인', floor: 1, color: '#ffd54f', type: 'vehicle',
    points: [
      { x: 15, y: 0.1, z: -6 }, { x: 15, y: 0.1, z: 2 },
      { x: 8, y: 0.1, z: 6 }, { x: 0, y: 0.1, z: 6 }, { x: -10, y: 0.1, z: 6 },
    ]
  },
  {
    id: 'ar-forklift-path', name: '지게차 순환', floor: 1, color: '#ab47bc', type: 'vehicle',
    points: [
      { x: -18, y: 0.1, z: 10 }, { x: -8, y: 0.1, z: 10 },
      { x: -8, y: 0.1, z: 2 }, { x: -8, y: 0.1, z: -8 },
      { x: -18, y: 0.1, z: -8 }, { x: -18, y: 0.1, z: 10 },
    ]
  }
);

// ── 에셋별 애니메이션/공정 설정 ──
const floor1 = b.placements.filter(p => p.floor === 1);

// 컨베이어 — 메인 라인 따라 이동 + 4단계 공정
const conv = floor1.find(p => p.assetName === 'Conveyor Belt');
if (conv) {
  conv.animation = { type: 'route', routeId: 'ar-main-line', speed: 0.3, loop: true, playbackMode: 'loop', axis: 'y' };
  conv.process = {
    enabled: true, type: 'line-flow', sequencerMode: 'process-driven',
    routeId: 'ar-main-line', cycleTimeSec: 16, productLabel: '자동차 부품',
    description: '메인 조립 라인', displayMode: 'tool-table',
    stations: [
      { id: 'st1', name: '자재 입고', stepKey: 'input', durationSec: 3, actionType: 'input',
        eventType: 'tool-popup', sequenceAction: 'wait', animationSource: 'use-assigned-animation',
        transitionSec: 1, x: -15, y: 1, z: -6, toolAsset: '', toolLabel: '바코드 스캔',
        tableColumnsText: 'Item, Spec, Value, Result',
        tableTemplateText: '수량|100 EA|98|102|EA\n품번|A-1234|-|-|-',
        metricLabel: '', statusLabel: '입고 처리중', showTool: false,
        sourcePlacementId: null, targetPlacementId: null },
      { id: 'st2', name: '체결 조립', stepKey: 'assembly', durationSec: 5, actionType: 'work',
        eventType: 'tool-popup', sequenceAction: 'wait', animationSource: 'use-assigned-animation',
        transitionSec: 1, x: -2, y: 1, z: -6, toolAsset: 'nut_runner.glb', toolLabel: '너트러너 M12',
        tableColumnsText: 'Item, Spec, Value, Result',
        tableTemplateText: 'Torque|32 Nm|31.5|32.5|Nm\nAngle|120°|118|122|deg\n축력|12.5 kN|12.0|13.0|kN',
        metricLabel: 'Torque', statusLabel: '체결 중', showTool: true,
        sourcePlacementId: null, targetPlacementId: null },
      { id: 'st3', name: '품질 검사', stepKey: 'inspection', durationSec: 4, actionType: 'inspection',
        eventType: 'tool-popup', sequenceAction: 'wait', animationSource: 'use-assigned-animation',
        transitionSec: 1, x: 8, y: 1, z: -6, toolAsset: 'scanner.glb', toolLabel: '3D 비전검사',
        tableColumnsText: 'Item, Spec, Value, Result',
        tableTemplateText: '치수A|25.00 mm|24.95|25.05|mm\n치수B|10.00 mm|9.98|10.02|mm\n외관|양품|-|-|-\n누설|0 psi|0|0.5|psi',
        metricLabel: 'Pass Rate', statusLabel: '검사 중', showTool: true,
        sourcePlacementId: null, targetPlacementId: null },
      { id: 'st4', name: '완제품 출하', stepKey: 'output', durationSec: 3, actionType: 'output',
        eventType: 'tool-popup', sequenceAction: 'wait', animationSource: 'use-assigned-animation',
        transitionSec: 1, x: 15, y: 1, z: -6, toolAsset: '', toolLabel: '라벨 부착',
        tableColumnsText: 'Item, Spec, Value, Result',
        tableTemplateText: '출하수량|100 EA|100|100|EA\nLOT|L2026-0324|-|-|-',
        metricLabel: '', statusLabel: '출하 대기', showTool: false,
        sourcePlacementId: null, targetPlacementId: null },
    ]
  };
}

// 로봇암 — Y축 회전 + 픽앤플레이스
const robot = floor1.find(p => p.assetName === 'Robot Arm 01');
if (robot) {
  robot.animation = { type: 'rotate', routeId: null, speed: 0.4, loop: true, playbackMode: 'loop', axis: 'y' };
  robot.process = {
    enabled: true, type: 'robot-pick-place', sequencerMode: 'process-driven',
    routeId: null, cycleTimeSec: 6, productLabel: '서브 어셈블리',
    description: '로봇 용접 스테이션', displayMode: 'tool-table',
    stations: [
      { id: 'rp1', name: '부품 픽업', stepKey: 'pick', durationSec: 1.5, actionType: 'station',
        eventType: 'tool-popup', sequenceAction: 'pick', animationSource: 'use-assigned-animation',
        transitionSec: 0.5, x: (robot.x||0)-1.5, y: 1.5, z: robot.z||0, toolAsset: '',
        tableColumnsText: '', tableTemplateText: '', toolLabel: '그리퍼 A',
        metricLabel: '', statusLabel: '픽업', showTool: false,
        sourcePlacementId: null, targetPlacementId: null },
      { id: 'rp2', name: '용접', stepKey: 'work', durationSec: 3, actionType: 'station',
        eventType: 'tool-popup', sequenceAction: 'wait', animationSource: 'use-assigned-animation',
        transitionSec: 0.5, x: robot.x||0, y: 2, z: robot.z||0, toolAsset: '',
        tableColumnsText: 'Item, Spec, Value, Result',
        tableTemplateText: '전류|180 A|175|185|A\n전압|24 V|23.5|24.5|V\n속도|12 mm/s|11|13|mm/s',
        toolLabel: '스폿 용접기', metricLabel: '용접 전류', statusLabel: '용접 중', showTool: true,
        sourcePlacementId: null, targetPlacementId: null },
      { id: 'rp3', name: '배치', stepKey: 'place', durationSec: 1.5, actionType: 'station',
        eventType: 'tool-popup', sequenceAction: 'place', animationSource: 'use-assigned-animation',
        transitionSec: 0.5, x: (robot.x||0)+1.5, y: 1.5, z: robot.z||0, toolAsset: '',
        tableColumnsText: '', tableTemplateText: '', toolLabel: '그리퍼 A',
        metricLabel: '', statusLabel: '배치', showTool: false,
        sourcePlacementId: null, targetPlacementId: null },
    ]
  };
}

// Worker — 경로 왕복 이동
const workers = floor1.filter(p => p.assetName === 'Worker');
workers.forEach((w, i) => {
  w.animation = {
    type: 'route',
    routeId: i === 0 ? 'ar-main-line' : 'ar-return-line',
    speed: 0.15 + i * 0.08,
    loop: true,
    playbackMode: 'ping-pong',
    axis: 'y'
  };
});

// Forklift — 순환 경로
const forklift = floor1.find(p => p.assetName === 'Forklift Ts');
if (forklift) {
  forklift.animation = { type: 'route', routeId: 'ar-forklift-path', speed: 0.35, loop: true, playbackMode: 'loop', axis: 'y' };
}

// Pump — 바운스 (가동 표시)
const pump = floor1.find(p => p.assetName === 'Pump');
if (pump) {
  pump.animation = { type: 'bounce', routeId: null, speed: 2, loop: true, playbackMode: 'loop', axis: 'y' };
}

// CCTV — 느린 회전 (감시)
const cctvs = floor1.filter(p => p.assetName === 'Cctv');
cctvs.forEach((c, i) => {
  c.animation = { type: 'rotate', routeId: null, speed: 0.15, loop: true, playbackMode: 'ping-pong', axis: 'y' };
});

// 시나리오 런타임
if (sample.plan.scenarios.length > 0) {
  sample.plan.scenarios[0].runtime = {
    severity: 'high', statusLabel: '화재 경보',
    message: '1층 조립 라인 Zone A 인근 화재 감지. 즉시 대피하세요.'
  };
}
if (sample.plan.scenarios.length > 1) {
  sample.plan.scenarios[1].runtime = {
    severity: 'medium', statusLabel: '연기 감지',
    message: '1층 창고 구역 연기 감지. 확인 요망.'
  };
}

sample.name = '공장 시뮬레이션 데모';

const outPath = path.join(__dirname, '../public/simulation-demo.json');
fs.writeFileSync(outPath, JSON.stringify(sample, null, 2));

// 통계
const animated = b.placements.filter(p => p.animation && p.animation.type !== 'none');
const processed = b.placements.filter(p => p.process && p.process.enabled);
console.log('=== 시뮬레이션 데모 생성 완료 ===');
console.log('파일:', outPath);
console.log('빌딩:', sample.plan.buildings.length);
console.log('1층 에셋:', floor1.length);
console.log('애니메이션 경로:', b.animationRoutes.length);
console.log('애니메이션 오브젝트:', animated.length);
console.log('  - route:', animated.filter(a => a.animation.type === 'route').length);
console.log('  - rotate:', animated.filter(a => a.animation.type === 'rotate').length);
console.log('  - bounce:', animated.filter(a => a.animation.type === 'bounce').length);
console.log('공정 오브젝트:', processed.length);
console.log('시나리오:', sample.plan.scenarios.length);
