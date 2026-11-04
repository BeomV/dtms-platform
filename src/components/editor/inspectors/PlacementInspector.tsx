'use client';

import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import type { Building, Placement, Keyframe, KeyframeTrack, PipelineStage, AnimationPipeline } from '@/types';
import Chip from '@/components/ui/Chip';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import InspectorSection from './InspectorSection';
import { Copy, Trash2, Plus, Clock, Route, ChevronDown, Zap } from 'lucide-react';

const ANIMATION_TYPES = [
  { id: 'none', label: '없음' },
  { id: 'route-move', label: '경로 이동' },
  { id: 'spin', label: '회전' },
  { id: 'conveyor-belt', label: '벨트 구동' },
  { id: 'oscillate', label: '진동' },
  { id: 'pump-action', label: '펌프' },
  { id: 'keyframe', label: '키프레임' },
  { id: 'pipeline', label: '파이프라인' },
];

// ── Built-in Animation Presets ──
interface BuiltInPreset {
  label: string;
  description: string;
  animation: {
    type: string;
    speed: number;
    loop: boolean;
    playbackMode: string;
    axis: string;
  };
}

// Internal animation types used by PlacedAssets3D:
//   'spin'       — continuous rotation (not 'rotate')
//   'route-move' — follow route path (not 'route')
//   'none'       — no animation
// There is no built-in 'bounce' — we add it below

const BUILT_IN_PRESETS: Record<string, BuiltInPreset> = {
  'conveyor': {
    label: '벨트 구동',
    description: '컨베이어 롤러가 회전하고 벨트가 흐르는 애니메이션',
    animation: { type: 'conveyor-belt', speed: 1, loop: true, playbackMode: 'loop', axis: 'x' },
  },
  'robot': {
    label: '로봇 동작',
    description: '로봇 암이 좌우로 회전하며 작업하는 애니메이션',
    animation: { type: 'spin', speed: 0.3, loop: true, playbackMode: 'ping-pong', axis: 'y' },
  },
  'forklift': {
    label: '지게차 대기',
    description: '지게차 엔진이 가동 중인 미세 진동 애니메이션',
    animation: { type: 'oscillate', speed: 8, loop: true, playbackMode: 'loop', axis: 'y' },
  },
  'pump': {
    label: '펌프 가동',
    description: '펌프 피스톤이 상하로 왕복하는 애니메이션',
    animation: { type: 'pump-action', speed: 2, loop: true, playbackMode: 'loop', axis: 'y' },
  },
  'cctv': {
    label: 'CCTV 감시',
    description: 'CCTV가 좌우로 천천히 회전하며 감시하는 애니메이션',
    animation: { type: 'spin', speed: 0.1, loop: true, playbackMode: 'ping-pong', axis: 'y' },
  },
  'worker': {
    label: '작업자 동작',
    description: '작업자가 제자리에서 좌우로 움직이는 애니메이션',
    animation: { type: 'oscillate', speed: 2, loop: true, playbackMode: 'loop', axis: 'x' },
  },
  'scanner': {
    label: '스캐너 작동',
    description: '스캐너가 상하로 움직이며 검사하는 애니메이션',
    animation: { type: 'oscillate', speed: 3, loop: true, playbackMode: 'loop', axis: 'y' },
  },
  'nut_runner': {
    label: '너트러너 체결',
    description: '너트러너가 고속 회전하며 체결하는 애니메이션',
    animation: { type: 'spin', speed: 3, loop: true, playbackMode: 'loop', axis: 'y' },
  },
  'tire': {
    label: '타이어 회전',
    description: '타이어가 굴러가는 애니메이션',
    animation: { type: 'spin', speed: 1.5, loop: true, playbackMode: 'loop', axis: 'x' },
  },
  'exit_box': {
    label: '비상등 점멸',
    description: '비상 표시등이 깜빡이는 진동 애니메이션',
    animation: { type: 'oscillate', speed: 6, loop: true, playbackMode: 'loop', axis: 'y' },
  },
  'pendant_light': {
    label: '조명 흔들림',
    description: '펜던트 조명이 살짝 흔들리는 애니메이션',
    animation: { type: 'oscillate', speed: 1.5, loop: true, playbackMode: 'loop', axis: 'z' },
  },
};

// Korean keyword aliases
const KR_ALIASES: Record<string, string> = {
  '컨베이어': 'conveyor', '벨트': 'conveyor',
  '로봇': 'robot', '암': 'robot',
  '지게차': 'forklift', '포크리프트': 'forklift',
  '펌프': 'pump',
  '카메라': 'cctv', '씨씨티비': 'cctv',
  '작업자': 'worker', '워커': 'worker',
  '스캐너': 'scanner',
  '너트러너': 'nut_runner',
  '타이어': 'tire',
  '비상구': 'exit_box', '출구': 'exit_box',
  '조명': 'pendant_light', '라이트': 'pendant_light',
};

function findBuiltInPreset(assetName: string): BuiltInPreset | null {
  const lower = assetName.toLowerCase();

  // Direct English match
  for (const [key, preset] of Object.entries(BUILT_IN_PRESETS)) {
    if (lower.includes(key)) return preset;
  }

  // Korean alias match
  for (const [kr, en] of Object.entries(KR_ALIASES)) {
    if (lower.includes(kr) && BUILT_IN_PRESETS[en]) return BUILT_IN_PRESETS[en];
  }

  return null;
}

const EASING_OPTIONS = [
  { id: 'linear', label: '선형' }, { id: 'ease-in', label: '가속' },
  { id: 'ease-out', label: '감속' }, { id: 'ease-in-out', label: '가감속' },
  { id: 'spring', label: '스프링' },
];

const PIPELINE_ACTIONS = [
  { id: 'move', label: '이동' }, { id: 'rotate', label: '회전' },
  { id: 'process', label: '공정' }, { id: 'wait', label: '대기' },
];

interface Props { placement: Placement; building: Building; }

export default function PlacementInspector({ placement, building }: Props) {
  const plan = usePlanStore((s) => s.plan);
  const updatePlacementLabel = usePlanStore((s) => s.updatePlacementLabel);
  const updatePlacementScale = usePlanStore((s) => s.updatePlacementScale);
  const updatePlacementRotation = usePlanStore((s) => s.updatePlacementRotation);
  const updatePlacementLabelOffsetY = usePlanStore((s) => s.updatePlacementLabelOffsetY);
  const updatePlacementDataBinding = usePlanStore((s) => s.updatePlacementDataBinding);
  const updatePlacementAnimation = usePlanStore((s) => s.updatePlacementAnimation);
  const updatePlacementProcess = usePlanStore((s) => s.updatePlacementProcess);
  const setPlacementPosition = usePlanStore((s) => s.setPlacementPosition);
  const duplicatePlacement = usePlanStore((s) => s.duplicatePlacement);
  const deletePlacement = usePlanStore((s) => s.deletePlacement);

  const { setSelectedPlacementId } = useEditorStore();
  const pushState = useHistoryStore((s) => s.pushState);

  const rotDeg = Math.round(((placement.rotationY || 0) * 180) / Math.PI);
  const anim = placement.animation;
  const animRoutes = building.animationRoutes || [];

  // ── Keyframe helpers ──
  const keyframeTrack: KeyframeTrack = anim?.keyframeTrack || {
    id: `kt-${placement.id}`,
    name: '키프레임 트랙',
    keyframes: [],
    duration: 4,
    playbackMode: 'loop',
    enabled: true,
  };

  const addKeyframe = () => {
    const newKf: Keyframe = {
      id: `kf-${Date.now()}`,
      time: keyframeTrack.keyframes.length > 0
        ? Math.min(keyframeTrack.duration, keyframeTrack.keyframes[keyframeTrack.keyframes.length - 1].time + 1)
        : 0,
      position: [placement.x, placement.y || 0, placement.z],
      rotation: [0, placement.rotationY || 0, 0],
      scale: [placement.scale, placement.scale, placement.scale],
      easing: 'ease-in-out',
    };
    const updated = { ...keyframeTrack, keyframes: [...keyframeTrack.keyframes, newKf] };
    updatePlacementAnimation(building.id, placement.id, { keyframeTrack: updated });
  };

  const updateKeyframe = (kfId: string, patch: Partial<Keyframe>) => {
    const updated = {
      ...keyframeTrack,
      keyframes: keyframeTrack.keyframes.map((kf) => kf.id === kfId ? { ...kf, ...patch } : kf),
    };
    updatePlacementAnimation(building.id, placement.id, { keyframeTrack: updated });
  };

  const deleteKeyframe = (kfId: string) => {
    const updated = {
      ...keyframeTrack,
      keyframes: keyframeTrack.keyframes.filter((kf) => kf.id !== kfId),
    };
    updatePlacementAnimation(building.id, placement.id, { keyframeTrack: updated });
  };

  // ── Pipeline helpers ──
  const pipeline: AnimationPipeline = anim?.pipeline || {
    id: `pl-${placement.id}`,
    name: '애니메이션 파이프라인',
    stages: [],
    loop: true,
    enabled: true,
  };

  const addPipelineStage = () => {
    const newStage: PipelineStage = {
      id: `ps-${Date.now()}`,
      name: `스테이지 ${pipeline.stages.length + 1}`,
      routeId: animRoutes[0]?.id || '',
      speed: 1,
      waitTime: 0,
      action: 'move',
    };
    const updated = { ...pipeline, stages: [...pipeline.stages, newStage] };
    updatePlacementAnimation(building.id, placement.id, { pipeline: updated });
  };

  const updatePipelineStage = (stageId: string, patch: Partial<PipelineStage>) => {
    const updated = {
      ...pipeline,
      stages: pipeline.stages.map((s) => s.id === stageId ? { ...s, ...patch } : s),
    };
    updatePlacementAnimation(building.id, placement.id, { pipeline: updated });
  };

  const deletePipelineStage = (stageId: string) => {
    const updated = {
      ...pipeline,
      stages: pipeline.stages.filter((s) => s.id !== stageId),
    };
    updatePlacementAnimation(building.id, placement.id, { pipeline: updated });
  };

  return (
    <div className="flex flex-col gap-1">
      <InspectorSection title="Transform" defaultOpen>
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-3 gap-1.5">
            <Input label="X" type="number" step={0.1} value={Number(placement.x.toFixed(2))} onChange={(e) => setPlacementPosition(building.id, placement.id, { x: Number(e.target.value) })} />
            <Input label="Y" type="number" step={0.1} value={Number((placement.y || 0).toFixed(2))} onChange={(e) => setPlacementPosition(building.id, placement.id, { y: Number(e.target.value) })} />
            <Input label="Z" type="number" step={0.1} value={Number(placement.z.toFixed(2))} onChange={(e) => setPlacementPosition(building.id, placement.id, { z: Number(e.target.value) })} />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Input label="회전" type="number" step={15} value={rotDeg} onChange={(e) => updatePlacementRotation(building.id, placement.id, (Number(e.target.value) || 0) * (Math.PI / 180))} suffix="°" />
            <Input label="크기" type="number" step={0.1} min={0.1} value={placement.scale} onChange={(e) => updatePlacementScale(building.id, placement.id, Number(e.target.value) || 1)} />
          </div>
        </div>
      </InspectorSection>

      <InspectorSection title="라벨" defaultOpen>
        <div className="flex flex-col gap-2">
          <Input label="텍스트" value={placement.label} onChange={(e) => updatePlacementLabel(building.id, placement.id, e.target.value)} />
          <Input label="오프셋Y" type="number" step={0.1} value={placement.labelOffsetY} onChange={(e) => updatePlacementLabelOffsetY(building.id, placement.id, Number(e.target.value))} suffix="m" />
        </div>
      </InspectorSection>

      <InspectorSection title="데이터 바인딩" defaultOpen>
        <Input label="키" value={placement.dataBinding?.bindingKey || ''} onChange={(e) => updatePlacementDataBinding(building.id, placement.id, { bindingKey: e.target.value })} placeholder="pump_01" />
        <div className="mt-1 text-[10px] text-zinc-600">실시간 데이터 매칭에 사용되는 키입니다.</div>
      </InspectorSection>

      {/* ── Built-in Animation ── */}
      {(() => {
        const preset = findBuiltInPreset(placement.assetName);
        if (!preset) return null;
        const isActive = anim?.type === preset.animation.type && anim?.type !== 'none';
        return (
          <InspectorSection title="내장 애니메이션" defaultOpen>
            <div className="rounded-lg bg-purple-500/5 px-2.5 py-2 ring-1 ring-purple-500/10">
              <div className="flex items-center justify-between mb-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-purple-300">
                  <Zap className="h-3 w-3" /> {preset.label}
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => {
                      if (e.target.checked) {
                        updatePlacementAnimation(building.id, placement.id, {
                          type: preset.animation.type,
                          speed: preset.animation.speed,
                          loop: preset.animation.loop,
                          playbackMode: preset.animation.playbackMode,
                          axis: preset.animation.axis,
                        });
                      } else {
                        updatePlacementAnimation(building.id, placement.id, {
                          type: 'none', speed: 1, loop: false, playbackMode: 'loop', axis: 'y',
                        });
                      }
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-8 h-4 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-zinc-400 after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-purple-500 peer-checked:after:bg-white" />
                </label>
              </div>
              <p className="text-[9px] text-zinc-500 leading-relaxed">{preset.description}</p>
              {isActive && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[9px] text-zinc-500">속도</span>
                  <input
                    type="range"
                    min={0.1}
                    max={5}
                    step={0.1}
                    value={anim?.speed ?? preset.animation.speed}
                    onChange={(e) => updatePlacementAnimation(building.id, placement.id, { speed: Number(e.target.value) })}
                    className="flex-1 h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                  <span className="text-[9px] text-zinc-400 tabular-nums w-6 text-right">{(anim?.speed ?? preset.animation.speed).toFixed(1)}</span>
                </div>
              )}
            </div>
          </InspectorSection>
        );
      })()}

      {/* ── Animation ── */}
      <InspectorSection title="애니메이션" defaultOpen>
        <div className="flex flex-col gap-2">
          {/* Type selector */}
          <div className="flex flex-wrap gap-1">
            {ANIMATION_TYPES.map(({ id, label }) => (
              <Chip key={id} active={anim?.type === id} onClick={() => updatePlacementAnimation(building.id, placement.id, { type: id })}>
                {label}
              </Chip>
            ))}
          </div>

          {/* Basic animation (route/rotate/bounce) */}
          {anim?.type && anim.type !== 'none' && anim.type !== 'keyframe' && anim.type !== 'pipeline' && (
            <div className="flex flex-col gap-2 mt-1">
              <Input label="속도" type="number" step={0.1} min={0.1} value={anim.speed ?? 1} onChange={(e) => updatePlacementAnimation(building.id, placement.id, { speed: Number(e.target.value) || 1 })} />
              <div className="flex gap-1">
                {(['loop', 'once', 'ping-pong'] as const).map((mode) => (
                  <Chip key={mode} active={anim.playbackMode === mode} onClick={() => updatePlacementAnimation(building.id, placement.id, { playbackMode: mode })}>
                    {mode === 'loop' ? '반복' : mode === 'once' ? '한번' : '왕복'}
                  </Chip>
                ))}
              </div>
              {anim.type === 'route' && (
                <div>
                  <div className="text-[10px] text-zinc-500 mb-1">경로</div>
                  <div className="flex flex-wrap gap-1">
                    {animRoutes.filter((r) => r.floor === placement.floor).map((route) => (
                      <Chip key={route.id} active={anim.routeId === route.id} onClick={() => updatePlacementAnimation(building.id, placement.id, { routeId: route.id })}>
                        {route.name}
                      </Chip>
                    ))}
                    {animRoutes.filter((r) => r.floor === placement.floor).length === 0 && (
                      <span className="text-[10px] text-zinc-600">이 층에 경로가 없습니다.</span>
                    )}
                  </div>
                </div>
              )}
              {anim.type === 'rotate' && (
                <div className="flex gap-1">
                  {(['x', 'y', 'z'] as const).map((axis) => (
                    <Chip key={axis} active={anim.axis === axis} onClick={() => updatePlacementAnimation(building.id, placement.id, { axis })}>
                      {axis.toUpperCase()}축
                    </Chip>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Keyframe Editor ── */}
          {anim?.type === 'keyframe' && (
            <div className="flex flex-col gap-2 mt-1 rounded-lg bg-white/[0.02] p-2 ring-1 ring-white/[0.04]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-zinc-400 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> 키프레임 트랙
                </span>
                <span className="text-[9px] text-zinc-600 tabular-nums">{keyframeTrack.keyframes.length}개</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <Input label="전체시간" type="number" step={0.5} min={0.5} value={keyframeTrack.duration} onChange={(e) => updatePlacementAnimation(building.id, placement.id, { keyframeTrack: { ...keyframeTrack, duration: Number(e.target.value) || 4 } })} suffix="초" />
                <div className="flex gap-1 items-end">
                  {(['loop', 'once', 'ping-pong'] as const).map((mode) => (
                    <Chip key={mode} active={keyframeTrack.playbackMode === mode} onClick={() => updatePlacementAnimation(building.id, placement.id, { keyframeTrack: { ...keyframeTrack, playbackMode: mode } })}>
                      {mode === 'loop' ? '∞' : mode === 'once' ? '1×' : '↔'}
                    </Chip>
                  ))}
                </div>
              </div>

              {/* Keyframe list */}
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                {keyframeTrack.keyframes.map((kf, idx) => (
                  <div key={kf.id} className="rounded-lg bg-white/[0.02] p-2 ring-1 ring-white/[0.03]">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-medium text-zinc-300">#{idx + 1}</span>
                      <div className="flex items-center gap-1">
                        <Input label="" type="number" step={0.1} min={0} value={kf.time} onChange={(e) => updateKeyframe(kf.id, { time: Number(e.target.value) || 0 })} suffix="초" className="w-14" />
                        <button type="button" onClick={() => deleteKeyframe(kf.id)} className="text-red-400/60 hover:text-red-400 p-0.5 cursor-pointer">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1 mb-1">
                      <Input label="X" type="number" step={0.5} value={kf.position?.[0] ?? 0} onChange={(e) => updateKeyframe(kf.id, { position: [Number(e.target.value), kf.position?.[1] ?? 0, kf.position?.[2] ?? 0] })} />
                      <Input label="Y" type="number" step={0.5} value={kf.position?.[1] ?? 0} onChange={(e) => updateKeyframe(kf.id, { position: [kf.position?.[0] ?? 0, Number(e.target.value), kf.position?.[2] ?? 0] })} />
                      <Input label="Z" type="number" step={0.5} value={kf.position?.[2] ?? 0} onChange={(e) => updateKeyframe(kf.id, { position: [kf.position?.[0] ?? 0, kf.position?.[1] ?? 0, Number(e.target.value)] })} />
                    </div>
                    <div className="flex gap-1">
                      {EASING_OPTIONS.map(({ id, label }) => (
                        <Chip key={id} active={kf.easing === id} onClick={() => updateKeyframe(kf.id, { easing: id as any })}>
                          {label}
                        </Chip>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <Button size="sm" onClick={addKeyframe} className="gap-1">
                <Plus className="h-3 w-3" /> 키프레임 추가
              </Button>

              <div className="text-[9px] text-zinc-600 leading-relaxed">
                각 키프레임에 시간(초)과 위치를 설정합니다. 재생 모드에서 ∞는 무한 반복, ↔는 왕복입니다.
              </div>
            </div>
          )}

          {/* ── Pipeline Editor ── */}
          {anim?.type === 'pipeline' && (
            <div className="flex flex-col gap-2 mt-1 rounded-lg bg-white/[0.02] p-2 ring-1 ring-white/[0.04]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-zinc-400 flex items-center gap-1">
                  <Route className="h-3 w-3" /> 파이프라인
                </span>
                <label className="flex items-center gap-1 text-[9px] text-zinc-500">
                  <input type="checkbox" checked={pipeline.loop} onChange={(e) => updatePlacementAnimation(building.id, placement.id, { pipeline: { ...pipeline, loop: e.target.checked } })} className="rounded" />
                  무한 반복
                </label>
              </div>

              {/* Stage list */}
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                {pipeline.stages.map((stage, idx) => (
                  <div key={stage.id} className="rounded-lg bg-white/[0.02] p-2 ring-1 ring-white/[0.03]">
                    <div className="flex items-center justify-between mb-1.5">
                      <Input label="" value={stage.name} onChange={(e) => updatePipelineStage(stage.id, { name: e.target.value })} className="flex-1" />
                      <button type="button" onClick={() => deletePipelineStage(stage.id)} className="text-red-400/60 hover:text-red-400 p-0.5 ml-1 cursor-pointer">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex gap-1 mb-1.5">
                      {PIPELINE_ACTIONS.map(({ id, label }) => (
                        <Chip key={id} active={stage.action === id} onClick={() => updatePipelineStage(stage.id, { action: id as any })}>
                          {label}
                        </Chip>
                      ))}
                    </div>
                    {stage.action === 'move' && (
                      <div className="mb-1">
                        <div className="text-[9px] text-zinc-600 mb-0.5">경로</div>
                        <div className="flex flex-wrap gap-1">
                          {animRoutes.filter((r) => r.floor === placement.floor).map((route) => (
                            <Chip key={route.id} active={stage.routeId === route.id} onClick={() => updatePipelineStage(stage.id, { routeId: route.id })}>
                              {route.name}
                            </Chip>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input label="속도" type="number" step={0.1} min={0.1} value={stage.speed} onChange={(e) => updatePipelineStage(stage.id, { speed: Number(e.target.value) || 1 })} />
                      <Input label="대기" type="number" step={0.5} min={0} value={stage.waitTime} onChange={(e) => updatePipelineStage(stage.id, { waitTime: Number(e.target.value) || 0 })} suffix="초" />
                    </div>
                    {idx < pipeline.stages.length - 1 && (
                      <div className="flex justify-center mt-1.5">
                        <ChevronDown className="h-3 w-3 text-zinc-600" />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <Button size="sm" onClick={addPipelineStage} className="gap-1">
                <Plus className="h-3 w-3" /> 스테이지 추가
              </Button>

              <div className="text-[9px] text-zinc-600 leading-relaxed">
                스테이지를 순서대로 실행합니다. 각 스테이지에서 경로를 따라 이동하거나, 회전/대기/공정 작업을 수행합니다.
              </div>
            </div>
          )}
        </div>
      </InspectorSection>

      <InspectorSection title="공정">
        <label className="flex items-center gap-2 text-[11px] text-zinc-400">
          <input type="checkbox" checked={placement.process?.enabled || false} onChange={(e) => updatePlacementProcess(building.id, placement.id, { enabled: e.target.checked })} className="rounded" />
          공정 활성화
        </label>
        {placement.process?.enabled && (
          <div className="mt-2 text-[10px] text-zinc-500">
            스테이션: {placement.process.stations?.length || 0}개 · {placement.process.type}
          </div>
        )}
      </InspectorSection>

      <InspectorSection title="액션" defaultOpen>
        <div className="flex gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => {
            pushState(plan, '오브젝트 복제');
            const id = duplicatePlacement(building.id, placement.id);
            if (id) setSelectedPlacementId(id);
          }} className="flex-1 gap-1">
            <Copy className="h-3 w-3" /> 복제
          </Button>
          <Button size="sm" variant="danger" onClick={() => {
            pushState(plan, '오브젝트 삭제');
            deletePlacement(building.id, placement.id);
            setSelectedPlacementId(null);
          }} className="flex-1 gap-1">
            <Trash2 className="h-3 w-3" /> 삭제
          </Button>
        </div>
      </InspectorSection>
    </div>
  );
}
