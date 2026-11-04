'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import ProjectSidebar from '@/components/editor/ProjectSidebar';
import PlacementViewer from '@/components/three/PlacementViewer';
import SectionCard from '@/components/ui/SectionCard';
import Chip from '@/components/ui/Chip';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { Play, Pause, RotateCcw, Send } from 'lucide-react';
import { useLayoutStore } from '@/stores/useLayoutStore';
import CollapsiblePanel from '@/components/layout/CollapsiblePanel';

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function parseTemplate(text: string) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, spec = '-', min = '0', max = '1', unit = ''] = line.split('|').map((p) => p.trim());
      return { label, spec, min: Number(min), max: Number(max), unit };
    });
}

function randomInRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export default function PreviewPage() {
  const plan = usePlanStore((s) => s.plan);
  const {
    selectedBuildingId,
    selectedFloor,
    selectedPlacementId,
    setSelectedPlacementId,
    selectBuilding,
    selectFloor,
  } = useEditorStore();

  const leftOpen = useLayoutStore((s) => s.leftPanelOpen);
  const toggleLeft = useLayoutStore((s) => s.toggleLeftPanel);

  const selectedBuilding = plan.buildings.find((b) => b.id === selectedBuildingId) || plan.buildings[0];
  const [viewMode, setViewMode] = useState('orbit');
  const [isRunning, setIsRunning] = useState(false);
  const [intervalSec, setIntervalSec] = useState(2);
  const [payload, setPayload] = useState<Record<string, any>>({});
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Build all data bindings
  const allBindings = useMemo(() => {
    const bindings: { buildingId: string; placementId: string; label: string; bindingKey: string; templateText: string }[] = [];
    for (const building of plan.buildings) {
      for (const placement of building.placements) {
        const key = placement.dataBinding?.bindingKey;
        if (!key) continue;
        bindings.push({
          buildingId: building.id,
          placementId: placement.id,
          label: placement.label || placement.assetName,
          bindingKey: key,
          templateText: placement.process?.stations?.[0]?.tableTemplateText || 'Pressure|4.2 bar|4.0|4.4|bar\nTemperature|63 C|58|68|C',
        });
      }
    }
    return bindings;
  }, [plan.buildings]);

  const generatePayload = useCallback(() => {
    const next: Record<string, any> = {};
    for (const binding of allBindings) {
      const rows = parseTemplate(binding.templateText);
      const values: Record<string, any> = {};
      for (const row of rows) {
        values[row.label] = {
          value: Number(randomInRange(row.min, row.max).toFixed(2)),
          unit: row.unit,
          spec: row.spec,
        };
      }
      next[binding.bindingKey] = {
        label: binding.label,
        timestamp: new Date().toISOString(),
        metrics: values,
      };
    }
    return next;
  }, [allBindings]);

  const startSimulation = useCallback(() => {
    setIsRunning(true);
    setPayload(generatePayload());
    timerRef.current = setInterval(() => {
      setPayload(generatePayload());
    }, intervalSec * 1000);
  }, [generatePayload, intervalSec]);

  const stopSimulation = useCallback(() => {
    setIsRunning(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetSimulation = useCallback(() => {
    stopSimulation();
    setPayload({});
  }, [stopSimulation]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <>
      <CollapsiblePanel side="left" open={leftOpen} onToggle={toggleLeft} width="w-[860px]" label="패널 숨기기" collapsedLabel="패널 보기">
      <div className="flex h-full w-[860px] shrink-0 flex-col overflow-y-auto border-r border-border bg-panel p-4 pb-32">
        <h3 className="mb-1 text-sm font-bold">미리보기</h3>
        <div className="mb-3 text-[11px] leading-relaxed text-muted">
          실시간 데이터 시뮬레이션을 통해 배치된 오브젝트의 데이터 바인딩과 공정 프로세스를 미리 확인합니다.
        </div>

        {/* Controls */}
        <SectionCard title="시뮬레이션 제어">
          <div className="flex items-center gap-2">
            {!isRunning ? (
              <Button onClick={startSimulation} className="gap-1">
                <Play className="h-3.5 w-3.5" /> 시작
              </Button>
            ) : (
              <Button variant="secondary" onClick={stopSimulation} className="gap-1">
                <Pause className="h-3.5 w-3.5" /> 정지
              </Button>
            )}
            <Button variant="ghost" onClick={resetSimulation} className="gap-1">
              <RotateCcw className="h-3.5 w-3.5" /> 초기화
            </Button>
            <Input
              label="간격"
              type="number"
              min={0.5}
              step={0.5}
              value={intervalSec}
              onChange={(e) => setIntervalSec(clamp(Number(e.target.value) || 2, 0.5, 60))}
              suffix="초"
              className="w-20"
            />
            <Button variant="ghost" onClick={() => setPayload(generatePayload())} className="gap-1">
              <Send className="h-3.5 w-3.5" /> 한번 전송
            </Button>
          </div>
        </SectionCard>

        {/* Building & Floor */}
        <SectionCard title="빌딩 / 층">
          <div className="flex flex-wrap gap-1.5">
            {plan.buildings.map((b) => (
              <Chip key={b.id} active={selectedBuildingId === b.id} onClick={() => selectBuilding(b.id)}>
                {b.name}
              </Chip>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Array.from({ length: selectedBuilding?.floors || 0 }).map((_, i) => (
              <Chip key={i + 1} active={selectedFloor === i + 1} onClick={() => selectFloor(i + 1)}>
                {i + 1}층
              </Chip>
            ))}
          </div>
        </SectionCard>

        {/* Data bindings overview */}
        <SectionCard title={`데이터 바인딩 (${allBindings.length}개)`}>
          <div className="flex flex-col gap-2">
            {allBindings.length === 0 && (
              <div className="text-xs text-muted">바인딩이 설정된 오브젝트가 없습니다.</div>
            )}
            {allBindings.map((binding) => {
              const data = payload[binding.bindingKey];
              return (
                <div key={binding.bindingKey} className="rounded-lg border border-border bg-card p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{binding.label}</span>
                    <span className="text-[10px] text-success">{binding.bindingKey}</span>
                  </div>
                  {data && (
                    <div className="mt-1.5">
                      <div className="text-[10px] text-muted">{data.timestamp}</div>
                      <div className="mt-1 grid grid-cols-2 gap-1">
                        {Object.entries(data.metrics || {}).map(([key, val]: [string, any]) => (
                          <div key={key} className="flex items-center justify-between rounded bg-background px-2 py-1 text-[11px]">
                            <span className="text-muted">{key}</span>
                            <span className="font-mono font-medium">
                              {val.value} {val.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </SectionCard>

        {/* Raw payload */}
        <SectionCard title="페이로드 (JSON)">
          <pre className="max-h-64 overflow-auto rounded-lg bg-background p-3 font-mono text-[11px] leading-relaxed text-muted">
            {Object.keys(payload).length > 0
              ? JSON.stringify(payload, null, 2)
              : '// 시뮬레이션을 시작하거나 &ldquo;한번 전송&rdquo;을 클릭하세요.'}
          </pre>
        </SectionCard>
      </div>
      </CollapsiblePanel>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-border bg-surface px-4">
          <strong className="text-sm font-bold">미리보기</strong>
          <span className="text-xs text-muted">
            {isRunning ? (
              <span className="text-success">● 시뮬레이션 실행 중</span>
            ) : (
              <span>대기 중</span>
            )}
            {' | '}바인딩: {allBindings.length}개
          </span>
        </header>
        <PlacementViewer
          plan={plan}
          selectedBuildingId={selectedBuildingId}
          selectedFloor={selectedFloor}
          selectedPlacementId={selectedPlacementId}
          onSelectPlacement={setSelectedPlacementId}
          floorFocusMode="selected-only"
          showPlacementExterior={false}
          viewMode={viewMode}
          runtimePayload={payload}
        />
      </div>

      <ProjectSidebar />
    </>
  );
}
