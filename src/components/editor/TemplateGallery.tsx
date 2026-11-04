'use client';

import { useEffect, useState } from 'react';
import { Building2, Box, Play, FolderOpen, Plus, Loader2 } from 'lucide-react';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useProjectStore } from '@/stores/useProjectStore';
import { useToast } from '@/components/ui/ToastProvider';
import { normalizePlan } from '@/lib/defaults';

interface TemplateInfo {
  file: string;
  label: string;
  icon: string;
  description: string;
  buildings: number;
  assets: number;
  scenarios: number;
}

interface Props {
  onClose: () => void;
}

export default function TemplateGallery({ onClose }: Props) {
  const [templates, setTemplates] = useState<TemplateInfo[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const setPlan = usePlanStore((s) => s.setPlan);
  const setProjectName = useProjectStore((s) => s.setProjectName);

  useEffect(() => {
    fetch('/templates/index.json')
      .then((r) => r.json())
      .then(setTemplates)
      .catch(() => {});
  }, []);

  const loadTemplate = async (tpl: TemplateInfo) => {
    setLoading(tpl.file);
    try {
      const res = await fetch(`/templates/${tpl.file}`);
      const data = await res.json();
      const plan = normalizePlan(data.plan);
      setPlan(plan);
      setProjectName(data.name || tpl.label);
      useEditorStore.getState().setSelectedBuildingId(data.view?.selectedBuildingId || plan.buildings[0]?.id || 'B1');
      useEditorStore.getState().setSelectedFloor(data.view?.selectedFloor || 1);
      useEditorStore.getState().clearSelection();
      useEditorStore.getState().resetView();
      toast(`📂 "${tpl.label}" 템플릿이 로드되었습니다 (빌딩 ${plan.buildings.length}개)`, 'success');
      onClose();
    } catch {
      toast('템플릿을 불러올 수 없습니다', 'error');
    }
    setLoading(null);
  };

  const startEmpty = () => {
    setPlan({
      visualPreset: 'industrial',
      groundPreset: 'none',
      buildingCount: 0,
      buildings: [],
      scenarios: [],
    });
    setProjectName('새 프로젝트');
    useEditorStore.getState().clearSelection();
    useEditorStore.getState().resetView();
    toast('빈 씬으로 시작합니다', 'info');
    onClose();
  };

  const loadFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.style.display = 'none';
    document.body.appendChild(input);
    input.onchange = async () => {
      const file = input.files?.[0];
      document.body.removeChild(input);
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const raw = parsed?.plan ? parsed : { name: file.name.replace(/\.json$/i, ''), plan: parsed, view: {} };
        const plan = normalizePlan(raw.plan);
        setPlan(plan);
        setProjectName(raw.name || file.name.replace(/\.json$/i, ''));
        useEditorStore.getState().setSelectedBuildingId(raw.view?.selectedBuildingId || plan.buildings[0]?.id || 'B1');
        useEditorStore.getState().setSelectedFloor(raw.view?.selectedFloor || 1);
        useEditorStore.getState().clearSelection();
        useEditorStore.getState().resetView();
        const totalAssets = plan.buildings.reduce((s, b) => s + b.placements.length, 0);
        toast(`📂 "${raw.name}" 프로젝트를 불러왔습니다 (에셋 ${totalAssets}개)`, 'success');
        onClose();
      } catch (err) {
        toast('JSON 파일을 읽을 수 없습니다', 'error');
      }
    };
    input.click();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-2xl bg-[#1c2030] p-8 ring-1 ring-white/[0.06] shadow-[0_32px_80px_rgba(0,0,0,0.6)]">
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight">DTMS Platform</h1>
          <p className="mt-2 text-sm text-zinc-500">디지털 트윈 씬을 만들어보세요. 템플릿을 선택하거나 빈 씬으로 시작합니다.</p>
        </div>

        {/* Templates */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-6">
          {templates.map((tpl) => (
            <button
              key={tpl.file}
              type="button"
              onClick={() => loadTemplate(tpl)}
              disabled={loading !== null}
              className="group flex flex-col items-start rounded-xl bg-white/[0.03] p-4 text-left ring-1 ring-white/[0.05] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:ring-accent/30 hover:bg-accent/5 hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
            >
              <div className="mb-2 text-2xl">{tpl.icon}</div>
              <div className="text-sm font-semibold text-zinc-200 group-hover:text-white">{tpl.label}</div>
              <div className="mt-1 text-[11px] leading-relaxed text-zinc-500">{tpl.description}</div>
              <div className="mt-3 flex gap-3 text-[10px] text-zinc-600">
                <span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{tpl.buildings}</span>
                <span className="flex items-center gap-1"><Box className="h-3 w-3" />{tpl.assets}</span>
                {tpl.scenarios > 0 && <span className="flex items-center gap-1"><Play className="h-3 w-3" />{tpl.scenarios}</span>}
              </div>
              {loading === tpl.file && (
                <div className="mt-2 flex items-center gap-1.5 text-[10px] text-accent">
                  <Loader2 className="h-3 w-3 animate-spin" /> 로딩 중...
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={startEmpty}
            className="flex items-center gap-2 rounded-lg bg-white/[0.04] px-4 py-2.5 text-[12px] font-medium text-zinc-400 ring-1 ring-white/[0.06] hover:text-zinc-200 hover:bg-white/[0.06] cursor-pointer transition-all duration-300"
          >
            <Plus className="h-4 w-4" />
            빈 씬으로 시작
          </button>
          <button
            type="button"
            onClick={loadFile}
            className="flex items-center gap-2 rounded-lg bg-white/[0.04] px-4 py-2.5 text-[12px] font-medium text-zinc-400 ring-1 ring-white/[0.06] hover:text-zinc-200 hover:bg-white/[0.06] cursor-pointer transition-all duration-300"
          >
            <FolderOpen className="h-4 w-4" />
            기존 프로젝트 불러오기
          </button>
        </div>
      </div>
    </div>
  );
}
