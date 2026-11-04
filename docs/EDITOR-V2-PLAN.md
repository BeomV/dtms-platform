# DTMS 에디터 v2 — 초보자 친화 전면 개선 기획서

> **목표**: 초보자가 5분 이내에 첫 디지털 트윈 씬을 만들 수 있는 에디터
> **최종 목표**: JSON을 Unity/Unreal에서도 로드 가능한 솔루션

---

## 1. 현재 문제점

| 문제 | 현재 | 영향 | 심각도 |
|------|------|------|--------|
| 빈 화면 시작 | 기본 빌딩 1개만 있는 빈 씬 | 무엇을 해야 할지 모름 → 이탈 | 🔴 치명적 |
| 에셋 배치 | (0,0,0)에 생성 → 숫자 입력으로 이동 | 원하는 위치에 놓을 수 없음 | 🔴 치명적 |
| 오브젝트 조작 | Inspector X/Y/Z 숫자 입력 | 마우스로 직접 이동 불가 | 🔴 치명적 |
| 경로 생성 | JSON 직접 편집 | 뷰포트에서 경로를 그릴 수 없음 | 🟠 높음 |
| 파일 I/O | 불러오기가 반복 실패 | 저장한 작업을 다시 열 수 없음 | 🔴 치명적 |
| 시각적 피드백 | 토스트/알림 없음 | 동작 성공/실패 확인 불가 | 🟡 중간 |
| 드래그앤드롭 | 미지원 | 에셋 배치가 클릭만 가능 | 🟠 높음 |

---

## 1.5 벤치마킹 핵심 인사이트

8개 도구 분석 결과 (Spline, Figma, Canva, Visual Components, FlexSim, Omniverse, Unity):

| 패턴 | 최고 사례 | DTMS 적용 |
|------|----------|----------|
| **템플릿 퍼스트** | Canva — 빈 화면 절대 없음 | 시작 시 산업별 템플릿 갤러리 |
| **인터랙티브 튜토리얼** | Figma — 직접 해보며 배움 | 5단계 온보딩 위저드 |
| **스냅 포인트 연결** | Visual Components — 장비 자동 연결 | 컨베이어 끝점 스냅 |
| **자동저장 + 동기화 표시** | Figma — 작은 아이콘으로 상태 표시 | 30초 자동저장 + ☁️ 아이콘 |
| **토스트 + Undo** | Figma/Canva — 하단 중앙, 자동 사라짐 | 모든 동작에 토스트 |
| **바닥면 구속 이동** | FlexSim — 공장 장비는 바닥에만 이동 | Y축 잠금 기본 |
| **웨이포인트 경로** | Visual Components — 클릭으로 배치 | 뷰포트 클릭 → 포인트 생성 |
| **파라메트릭 컴포넌트** | Visual Components — 컨베이어 길이 조절 | Inspector에서 크기 조절 |
| **역할 기반 온보딩** | Figma — "무엇을 하시나요?" | 페르소나 선택 → 맞춤 안내 |

**핵심 원칙**: Canva의 접근성(템플릿 퍼스트) + Visual Components의 산업 UX(스냅 연결, 바닥 구속) = **산업 전문가도 쉽게 쓰는 디지털 트윈 에디터**

---

## 2. 사용자 여정 (5분 시나리오)

```
에디터 접속 → 템플릿 선택 → 에셋 드래그 배치 → 기즈모로 이동/회전
→ 경로 클릭 생성 → 애니메이션 토글 ON → 시뮬레이션 재생 → JSON 내보내기
```

---

## 3. 개선 로드맵

### Phase A — 템플릿 기반 시작 (P0, 3일)

**핵심**: 빈 화면 제거. 완성된 씬에서 시작.

- 시작 화면에 템플릿 갤러리
- 5~8개 산업별 템플릿: 자동차 공장, 반도체 팹, 물류센터, 식품 공장, 화학 플랜트
- 각 템플릿에 빌딩 + 에셋 + 경로 + 애니메이션 포함
- "빈 씬으로 시작" 옵션 유지
- "기존 프로젝트 불러오기" 옵션

**구현 파일:**
- `src/components/editor/TemplateGallery.tsx`
- `public/templates/automotive.json`
- `public/templates/semiconductor.json`
- `public/templates/logistics.json`
- `public/templates/food.json`
- `public/templates/chemical.json`

---

### Phase B — 드래그 배치 + Transform Gizmo (P0, 5일)

**핵심**: 마우스로 직접 조작. 숫자 입력 제거.

#### B-1. 드래그앤드롭 배치
- 에셋 브라우저에서 뷰포트로 드래그
- 드래그 중 바닥에 배치 미리보기 (고스트 오브젝트)
- 드롭 위치에 Raycast로 바닥/층 감지
- 자동 바닥 스냅

#### B-2. TransformControls 기즈모
- `@react-three/drei`의 `TransformControls` 사용
- W=이동, E=회전, R=스케일 모드 전환
- 색상: 빨강(X), 초록(Y), 파랑(Z)
- 스냅 모드: Ctrl 키 + 그리드 단위
- 기즈모 드래그 중 실시간 좌표 표시

**구현 파일:**
- `src/components/three/GizmoController.tsx`
- `src/components/editor/DragDropOverlay.tsx`
- AssetBrowser에 드래그 이벤트 추가
- PlacementViewer에 Raycast + Ghost 추가

---

### Phase C — 토스트 + 안정적 파일 I/O (P0, 2일)

**핵심**: 모든 동작에 시각적 피드백. 파일 I/O 100% 안정.

#### C-1. 토스트 알림 시스템
- 저장 성공: "✅ 프로젝트가 저장되었습니다"
- 에셋 배치: "📦 컨베이어 벨트가 1층에 배치되었습니다"
- 오브젝트 삭제: "🗑️ Pump가 삭제되었습니다 (Ctrl+Z로 되돌리기)"
- 불러오기 성공: "📂 '테스트1' (빌딩 2개, 에셋 93개)"
- 오류: "❌ 파일을 읽을 수 없습니다"

#### C-2. 파일 I/O 안정화
- 저장: localStorage + JSON 파일 동시
- 불러오기: 네이티브 File API (input 요소 문제 완전 해결)
- 내보내기: Blob + download link
- 자동저장: 30초마다 localStorage 백업
- 새 프로젝트 불러올 때 확인 다이얼로그

**구현 파일:**
- `src/components/ui/ToastProvider.tsx`
- `src/hooks/useToast.ts`
- `src/lib/fileIO.ts`

---

### Phase D — 경로 에디터 (P1, 3일)

**핵심**: 뷰포트에서 클릭으로 경로 포인트를 찍는다.

#### 사용 흐름
1. 툴바에서 "경로 그리기" 모드 활성화
2. 뷰포트 바닥을 클릭하면 포인트 추가
3. 포인트간 선이 자동으로 그려짐
4. 포인트를 드래그하여 위치 수정
5. 우클릭으로 포인트 삭제
6. ESC로 모드 종료
7. Inspector에서 경로 속성 편집 (이름, 색상, 타입)

#### 시각화
- 경로 선: 화살표 표시 (방향 표시)
- 포인트: 드래그 가능한 구체
- 활성 경로: 두꺼운 선 + 발광
- 비활성 경로: 얇은 점선

**구현 파일:**
- `src/components/three/RouteEditor.tsx`
- `src/components/three/RouteVisualizer.tsx`
- 툴바에 "경로 그리기" 모드 추가

---

### Phase E — 온보딩 위저드 + UX 폴리시 (P1, 2일)

**핵심**: 처음 사용자를 단계별로 안내.

#### 온보딩 단계
```
Step 1: "빌딩을 선택하세요" → 아웃라이너 하이라이트
Step 2: "에셋을 드래그하여 배치하세요" → 에셋 브라우저 강조
Step 3: "기즈모로 이동하세요" → TransformControls 강조
Step 4: "시뮬레이션을 시작하세요" → 툴바 버튼 강조
Step 5: "내보내기로 저장하세요" → 저장 버튼 강조
```

#### UX 폴리시
- 빈 영역 클릭 시 선택 해제 + Inspector → 씬 설정
- 오브젝트 선택 시 자동 TransformControls 활성화
- Delete 키 삭제 시 확인 다이얼로그
- Ctrl+Z/Y Undo/Redo, Ctrl+S 저장

**구현 파일:**
- `src/components/editor/OnboardingWizard.tsx`
- `src/components/ui/ConfirmDialog.tsx`

---

## 4. JSON 스키마 (Unity 호환)

현재 JSON 구조를 유지하되, Unity/Unreal에서 파싱 가능하도록 타입 명세를 문서화한다.

```
Plan
├── visualPreset: string
├── groundPreset: string
├── buildingCount: number
├── buildings: Building[]
│   ├── id, name, position[3], width, depth, floors, floorHeight
│   ├── facadePreset, floorMaterial, wallThickness
│   ├── structures: Structure[]
│   ├── zones: Zone[]
│   ├── safetyRoutes: Route[]
│   ├── animationRoutes: Route[]
│   └── placements: Placement[]
│       ├── id, assetId, assetName, path, label
│       ├── floor, x, y, z, rotationY, scale
│       ├── animation: { type, routeId, speed, loop, playbackMode, axis }
│       ├── dataBinding: { bindingKey }
│       └── process: { enabled, type, stations[] }
└── scenarios: Scenario[]
    ├── id, name, type, buildingId, floor
    ├── trigger, target, scope
    ├── effects
    └── runtime
```

---

## 5. 일정

| Phase | 기간 | 핵심 산출물 | 우선순위 |
|-------|------|-----------|---------|
| A. 템플릿 | 3일 | 시작 화면 + 5개 템플릿 | P0 |
| B. 드래그+기즈모 | 5일 | 드래그앤드롭 + TransformControls | P0 |
| C. 토스트+파일 | 2일 | 토스트 시스템 + 안정 I/O | P0 |
| D. 경로 에디터 | 3일 | 클릭으로 경로 생성 + 드래그 편집 | P1 |
| E. 온보딩 | 2일 | 단계별 가이드 + UX 폴리시 | P1 |

**총: 15일 (P0: 10일, P1: 5일)**

---

## 6. 성공 기준

- [ ] 초보자가 5분 내 템플릿 선택 → 에셋 배치 → 시뮬레이션 재생
- [ ] 마우스로 오브젝트 이동/회전/스케일 가능
- [ ] 뷰포트에서 클릭으로 경로 그리기 가능
- [ ] 저장/불러오기/내보내기 100% 안정
- [ ] 모든 동작에 토스트 피드백
- [ ] JSON을 Unity에서 파싱 가능
- [ ] 키보드 숏컷 전체 동작 (W/E/R/Q/T/Ctrl+Z/Ctrl+S)
