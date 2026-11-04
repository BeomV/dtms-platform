'use client';

import {
  MousePointer2, Move, RotateCw, Maximize2, Hand,
  Undo2, Redo2, Save, Download, FolderOpen, Grid3X3,
  Magnet, Eye, EyeOff, Play, Square, Home, Route,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEditorStore, type EditMode } from '@/stores/useEditorStore';
import { usePlanStore } from '@/stores/usePlanStore';
import { useProjectStore } from '@/stores/useProjectStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useToast } from '@/components/ui/ToastProvider';
import { openJsonFile, applyLoadResult, exportJson, saveToLocalStorage } from '@/lib/fileIO';

const MODES: { id: EditMode; label: string; icon: typeof MousePointer2; key: string }[] = [
  { id: 'select', label: '선택', icon: MousePointer2, key: 'Q' },
  { id: 'move', label: '이동', icon: Move, key: 'W' },
  { id: 'rotate', label: '회전', icon: RotateCw, key: 'E' },
  { id: 'scale', label: '크기', icon: Maximize2, key: 'R' },
  { id: 'place', label: '배치', icon: Hand, key: 'T' },
  { id: 'route-draw', label: '경로', icon: Route, key: 'G' },
];

export default function Toolbar({ onShowTemplates }: { onShowTemplates?: () => void }) {
  const { toast } = useToast();

  const editMode = useEditorStore((s) => s.editMode);
  const setEditMode = useEditorStore((s) => s.setEditMode);
  const showGrid = useEditorStore((s) => s.showGrid);
  const setShowGrid = useEditorStore((s) => s.setShowGrid);
  const showSnap = useEditorStore((s) => s.showSnap);
  const setShowSnap = useEditorStore((s) => s.setShowSnap);
  const showExterior = useEditorStore((s) => s.showExterior);
  const setShowExterior = useEditorStore((s) => s.setShowExterior);
  const isSimulating = useEditorStore((s) => s.isSimulating);
  const setSimulating = useEditorStore((s) => s.setSimulating);

  const plan = usePlanStore((s) => s.plan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const projectName = useProjectStore((s) => s.projectName);

  const canUndo = useHistoryStore((s) => s.canUndo);
  const canRedo = useHistoryStore((s) => s.canRedo);
  const undo = useHistoryStore((s) => s.undo);
  const redo = useHistoryStore((s) => s.redo);

  const handleSave = () => {
    const ok = saveToLocalStorage();
    toast(ok ? `✅ "${projectName}" 저장 완료` : '❌ 저장 실패', ok ? 'success' : 'error');
  };

  const handleExport = () => {
    exportJson();
    toast(`📥 "${projectName}.json" 내보내기 완료`, 'success');
  };

  const handleImport = async () => {
    const result = await openJsonFile();
    if (!result) return;
    applyLoadResult(result);
    const totalAssets = result.plan.buildings.reduce((s, b) => s + b.placements.length, 0);
    toast(`📂 "${result.name}" 불러오기 완료 (에셋 ${totalAssets}개)`, 'success');
  };

  const handleUndo = () => { const p = undo(); if (p) { setPlan(p); toast('↩️ 실행 취소', 'info'); } };
  const handleRedo = () => { const p = redo(); if (p) { setPlan(p); toast('↪️ 다시 실행', 'info'); } };

  return (
    <div className="flex h-12 shrink-0 items-center gap-1.5 border-b border-white/[0.04] bg-[#171b27] px-3">
      {/* Logo */}
      <button type="button" onClick={onShowTemplates} title="홈 / 템플릿" className="flex items-center gap-2 pr-3 border-r border-white/[0.06] mr-1 cursor-pointer hover:opacity-80 transition-opacity">
        <Home className="h-4 w-4 text-accent" />
        <span className="text-[11px] font-bold tracking-tight text-zinc-300">DTMS</span>
      </button>

      {/* Mode buttons */}
      <div className="flex items-center gap-0.5 rounded-lg bg-white/[0.02] p-0.5 ring-1 ring-white/[0.04]">
        {MODES.map(({ id, label, icon: Icon, key }) => (
          <button
            key={id}
            type="button"
            onClick={() => setEditMode(id)}
            title={`${label} (${key})`}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-semibold cursor-pointer',
              'transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
              editMode === id
                ? 'bg-accent/20 text-white shadow-[0_0_12px_rgba(59,130,246,0.15)] ring-1 ring-accent/30'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]',
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
            <kbd className="text-[10px] opacity-40 ml-0.5 hidden lg:inline">{key}</kbd>
          </button>
        ))}
      </div>

      <div className="h-5 w-px bg-white/[0.06] mx-1" />

      {/* Undo / Redo */}
      <div className="flex items-center gap-0.5">
        <button type="button" onClick={handleUndo} disabled={!canUndo()} title="실행 취소 (Ctrl+Z)" className="rounded-md p-1.5 text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer transition-colors">
          <Undo2 className="h-4 w-4" />
        </button>
        <button type="button" onClick={handleRedo} disabled={!canRedo()} title="다시 실행 (Ctrl+Y)" className="rounded-md p-1.5 text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer transition-colors">
          <Redo2 className="h-4 w-4" />
        </button>
      </div>

      <div className="h-5 w-px bg-white/[0.06] mx-1" />

      {/* View toggles */}
      <div className="flex items-center gap-0.5">
        <button type="button" onClick={() => setShowGrid(!showGrid)} title="그리드" className={cn('rounded-md p-1.5 cursor-pointer transition-colors', showGrid ? 'text-accent bg-accent/10' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04]')}>
          <Grid3X3 className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => setShowSnap(!showSnap)} title="스냅" className={cn('rounded-md p-1.5 cursor-pointer transition-colors', showSnap ? 'text-accent bg-accent/10' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04]')}>
          <Magnet className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => setShowExterior(!showExterior)} title="외벽 표시" className={cn('rounded-md p-1.5 cursor-pointer transition-colors', showExterior ? 'text-accent bg-accent/10' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04]')}>
          {showExterior ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>
      </div>

      <div className="h-5 w-px bg-white/[0.06] mx-1" />

      {/* Simulation */}
      <button
        type="button"
        onClick={() => {
          setSimulating(!isSimulating);
          toast(isSimulating ? '⏹ 시뮬레이션 정지' : '▶️ 시뮬레이션 시작', 'info');
        }}
        className={cn(
          'flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-semibold cursor-pointer transition-all duration-300',
          isSimulating
            ? 'bg-green-500/20 text-green-300 ring-1 ring-green-500/30'
            : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]',
        )}
      >
        {isSimulating ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        <span className="hidden lg:inline">{isSimulating ? '정지' : '시뮬레이션'}</span>
      </button>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Project name */}
      <span className="text-[11px] text-zinc-500 hidden lg:inline mr-3">{projectName}</span>

      {/* File actions */}
      <div className="flex items-center gap-1">
        <button type="button" onClick={handleSave} title="저장 (Ctrl+S)" className="rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer transition-colors flex items-center gap-1.5">
          <Save className="h-3.5 w-3.5" /> <span className="hidden md:inline">저장</span>
        </button>
        <button type="button" onClick={handleExport} title="내보내기" className="rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer transition-colors flex items-center gap-1.5">
          <Download className="h-3.5 w-3.5" /> <span className="hidden md:inline">내보내기</span>
        </button>
        <button type="button" onClick={handleImport} title="불러오기 (JSON)" className="rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer transition-colors flex items-center gap-1.5">
          <FolderOpen className="h-3.5 w-3.5" /> <span className="hidden md:inline">불러오기</span>
        </button>
      </div>
    </div>
  );
}
