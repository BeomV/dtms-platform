'use client';

import { Upload, Download, Save, Trash2, Rocket, ArrowRight } from 'lucide-react';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useProjectStore } from '@/stores/useProjectStore';
import { useLayoutStore } from '@/stores/useLayoutStore';
import CollapsiblePanel from '@/components/layout/CollapsiblePanel';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

export default function ProjectSidebar() {
  const open = useLayoutStore((s) => s.rightPanelOpen);
  const toggle = useLayoutStore((s) => s.toggleRightPanel);

  const plan = usePlanStore((s) => s.plan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const { selectedBuildingId, selectedFloor, setSelectedBuildingId, setSelectedFloor, clearSelection } =
    useEditorStore();
  const {
    projectName, setProjectName, savedProjects,
    saveProject, exportProjectJson, importProjectJson,
    loadProject, deleteProject, setDeployedProject,
  } = useProjectStore();

  const selectedBuilding = plan.buildings.find((b) => b.id === selectedBuildingId);

  const handleSave = () => saveProject(plan, selectedBuildingId, selectedFloor);
  const handleExport = () => exportProjectJson(plan, selectedBuildingId, selectedFloor);
  const handleImport = async (file: File) => {
    const result = await importProjectJson(file);
    setPlan(result.plan);
    setSelectedBuildingId(result.selectedBuildingId);
    setSelectedFloor(result.selectedFloor);
    clearSelection();
  };
  const handleLoad = (projectId: string) => {
    const result = loadProject(projectId);
    if (!result) return;
    setPlan(result.plan);
    setSelectedBuildingId(result.selectedBuildingId);
    setSelectedFloor(result.selectedFloor);
    clearSelection();
  };

  return (
    <CollapsiblePanel
      side="right"
      open={open}
      onToggle={toggle}
      width="w-80"
      label="프로젝트 숨기기"
      collapsedLabel="프로젝트 보기"
    >
      <div className="flex h-full flex-col border-l border-white/[0.04] bg-panel p-4">
        {/* Header with eyebrow */}
        <div className="mb-4">
          <span className="rounded-full bg-accent/8 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
            프로젝트
          </span>
        </div>

        {/* Current info */}
        <div className="mb-4 text-[11px] text-zinc-600">
          현재: {selectedBuilding?.name || '-'} / {selectedFloor}층
        </div>

        {/* Project name */}
        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">
          프로젝트 이름
        </div>
        <Input
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="공장 안전 프로젝트 A"
        />

        {/* Save CTA — Supanova pill button */}
        <button
          type="button"
          onClick={handleSave}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-[13px] font-semibold text-white shadow-[0_0_24px_rgba(59,130,246,0.2)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.02] hover:shadow-[0_0_32px_rgba(59,130,246,0.3)] active:scale-[0.97] cursor-pointer"
        >
          <Save className="h-4 w-4" />
          저장하기
          <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
            <ArrowRight className="h-3 w-3" />
          </span>
        </button>

        {/* Export / Import */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={handleExport} className="gap-1.5">
            <Download className="h-3.5 w-3.5" />
            내보내기
          </Button>
          <div className="relative">
            <input
              id="ps-import-json"
              type="file"
              accept=".json,application/json"
              style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImport(file);
                e.target.value = '';
              }}
            />
            <label htmlFor="ps-import-json" className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/[0.04] px-3 py-2.5 text-[13px] font-medium text-foreground ring-1 ring-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-white/[0.07] hover:ring-white/[0.1] hover:scale-[1.01] active:scale-[0.97]">
              <Upload className="h-3.5 w-3.5" />
              가져오기
            </label>
          </div>
        </div>

        {/* Saved projects */}
        <div className="mt-6 mb-2">
          <span className="rounded-full bg-accent/8 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
            저장된 레이아웃
          </span>
        </div>

        {savedProjects.length === 0 && (
          <div className="rounded-xl bg-white/[0.02] p-4 text-xs text-zinc-600 ring-1 ring-white/[0.04]">
            아직 저장된 레이아웃이 없습니다.
          </div>
        )}

        <div className="flex flex-col gap-3 pb-8">
          {savedProjects.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-white/[0.02] p-[4px] ring-1 ring-white/[0.04] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:ring-white/[0.08]"
            >
              <div className="rounded-[calc(1rem-2px)] bg-card p-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.03)]">
                <div className="mb-1 text-[13px] font-semibold">{item.name}</div>
                <div className="mb-2.5 text-[11px] text-zinc-600">
                  빌딩 {item.plan.buildings.length}개 · {item.updatedAt}
                </div>
                <label className="mb-2.5 flex items-center gap-2 text-[11px] text-zinc-400">
                  <input
                    type="checkbox"
                    checked={!!item.isDeployed}
                    onChange={() => setDeployedProject(item.id)}
                    className="rounded"
                  />
                  <Rocket className="h-3 w-3" />
                  배포
                </label>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleLoad(item.id)} className="flex-1">
                    불러오기
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => deleteProject(item.id)} className="gap-1">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </CollapsiblePanel>
  );
}
