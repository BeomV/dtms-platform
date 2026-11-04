'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, Loader2, Check, AlertCircle, X, Cpu, Server, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useToast } from '@/components/ui/ToastProvider';
import type { Asset } from '@/types';

type Status = 'idle' | 'generating' | 'success' | 'error';
type Backend = 'checking' | 'local-blender' | 'server-nodejs' | 'server-blender';

const AGENT_URL = 'http://localhost:8399';

const QUICK_PROMPTS = [
  '컨베이어 벨트', '로봇 암', '산업용 탱크', '제어 패널',
  '배관 랙', '작업대', '전기 캐비닛', '크레인',
  '책상', '의자', '선반', '소파',
  'AGV', 'CNC 기계', '프레스', '용접기',
  '박스', '파티션', '안전 콘', '팔레트',
];

export default function ModelGenerator() {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [lastAsset, setLastAsset] = useState<Asset | null>(null);
  const [backend, setBackend] = useState<Backend>('checking');
  const [genMethod, setGenMethod] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const plan = usePlanStore((s) => s.plan);
  const addPlacementFromAsset = usePlanStore((s) => s.addPlacementFromAsset);
  const pushState = useHistoryStore((s) => s.pushState);
  const { selectedBuildingId, selectedFloor, setSelectedPlacementId, setEditMode } = useEditorStore();

  // Detect backend on open
  useEffect(() => {
    if (!open) return;
    setBackend('checking');
    setTimeout(() => inputRef.current?.focus(), 50);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);

    fetch(AGENT_URL, { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        clearTimeout(timeout);
        setBackend(data.agent === 'dtms-blender-agent' && data.blenderInstalled ? 'local-blender' : 'server-nodejs');
      })
      .catch(() => {
        clearTimeout(timeout);
        fetch('/api/generate-model')
          .then((r) => r.json())
          .then((data) => setBackend(data.blenderInstalled ? 'server-blender' : 'server-nodejs'))
          .catch(() => setBackend('server-nodejs'));
      });
  }, [open]);

  const handleGenerate = async (promptText: string) => {
    const text = promptText.trim();
    if (!text || status === 'generating') return;
    setStatus('generating');
    setError('');
    setPrompt(text);
    setLastAsset(null);

    try {
      let assetData: any;

      if (backend === 'local-blender') {
        const res = await fetch(AGENT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: text }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '로컬 에이전트 오류');

        const saveRes = await fetch('/api/generate-model', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: text, glbBase64: data.glb, name: data.name, fromAgent: true }),
        });
        assetData = (await saveRes.json()).asset;
        setGenMethod('Blender (로컬)');
      } else {
        const res = await fetch('/api/generate-model', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: text }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '생성 실패');
        assetData = data.asset;
        setGenMethod(data.method === 'blender' ? 'Blender (서버)' : 'Node.js');
      }

      setLastAsset({
        id: assetData.id, name: assetData.name, group: 'generated',
        path: assetData.path, defaultScale: assetData.defaultScale || 1,
        labelOffsetY: 0, legacyIds: [],
      });
      setStatus('success');
    } catch (err: any) {
      setError(err.message);
      setStatus('error');
    }
  };

  const handlePlace = () => {
    if (!lastAsset) return;
    pushState(plan, `${lastAsset.name} 배치`);
    const id = addPlacementFromAsset(selectedBuildingId, selectedFloor, lastAsset, 0, 0);
    setSelectedPlacementId(id);
    setEditMode('move');
    toast(`✨ ${lastAsset.name} 배치됨`, 'success');
    setOpen(false);
    setStatus('idle');
    setLastAsset(null);
    setPrompt('');
  };

  const handleClose = () => {
    if (status === 'generating') return;
    setOpen(false);
    setStatus('idle');
    setLastAsset(null);
    setError('');
  };

  const modal = (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={handleClose} />

      {/* Modal */}
      <div className="relative w-full max-w-lg rounded-2xl bg-[#1a1e2c] ring-1 ring-white/[0.08] shadow-[0_32px_80px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 p-1.5">
              <Sparkles className="h-4 w-4 text-purple-300" />
            </div>
            <div>
              <h2 className="text-[14px] font-semibold text-zinc-100">AI 모델 생성</h2>
              <p className="text-[11px] text-zinc-600">프롬프트로 3D 오브젝트를 만듭니다</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={status === 'generating'}
            className="rounded-lg p-1.5 text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.06] cursor-pointer transition-colors disabled:opacity-30"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Backend badge */}
          <div className="flex items-center gap-2">
            {backend === 'checking' && (
              <span className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                <Loader2 className="h-3 w-3 animate-spin" /> 엔진 감지 중...
              </span>
            )}
            {backend === 'local-blender' && (
              <span className="flex items-center gap-1.5 rounded-full bg-green-500/10 px-2.5 py-1 text-[10px] text-green-400 ring-1 ring-green-500/20">
                <Cpu className="h-3 w-3" /> 로컬 Blender 연결됨 (고품질)
              </span>
            )}
            {backend === 'server-blender' && (
              <span className="flex items-center gap-1.5 rounded-full bg-blue-500/10 px-2.5 py-1 text-[10px] text-blue-400 ring-1 ring-blue-500/20">
                <Server className="h-3 w-3" /> 서버 Blender
              </span>
            )}
            {backend === 'server-nodejs' && (
              <span className="flex items-center gap-1.5 rounded-full bg-white/[0.04] px-2.5 py-1 text-[10px] text-zinc-400 ring-1 ring-white/[0.06]">
                <Server className="h-3 w-3" /> 기본 생성 (Node.js)
              </span>
            )}
          </div>

          {/* Prompt input */}
          <div className="space-y-2">
            <label className="text-[11px] font-medium text-zinc-400">프롬프트</label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerate(prompt)}
                placeholder="예: 빨간 의자, 나무 책상, 컨베이어 벨트..."
                disabled={status === 'generating'}
                className="flex-1 rounded-xl bg-white/[0.05] px-4 py-2.5 text-[13px] text-zinc-200 placeholder:text-zinc-600 outline-none ring-1 ring-white/[0.07] focus:ring-purple-500/40 disabled:opacity-50 transition-all"
              />
              <button
                type="button"
                onClick={() => handleGenerate(prompt)}
                disabled={status === 'generating' || !prompt.trim() || backend === 'checking'}
                className={cn(
                  'rounded-xl px-4 py-2.5 text-[13px] font-semibold cursor-pointer transition-all duration-300',
                  'disabled:opacity-40 disabled:cursor-not-allowed',
                  status === 'generating'
                    ? 'bg-purple-500/20 text-purple-300'
                    : 'bg-gradient-to-r from-purple-500/30 to-blue-500/30 text-white hover:from-purple-500/50 hover:to-blue-500/50 ring-1 ring-purple-500/20',
                )}
              >
                {status === 'generating' ? <Loader2 className="h-4 w-4 animate-spin" /> : '생성'}
              </button>
            </div>
          </div>

          {/* Quick prompts */}
          <div>
            <div className="text-[10px] font-medium text-zinc-600 mb-2">빠른 선택</div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => handleGenerate(qp)}
                  disabled={status === 'generating' || backend === 'checking'}
                  className="rounded-lg bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.08] cursor-pointer transition-all duration-150 disabled:opacity-30"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          {/* Status */}
          {status === 'generating' && (
            <div className="flex items-center gap-3 rounded-xl bg-purple-500/10 px-4 py-3 ring-1 ring-purple-500/15">
              <Loader2 className="h-4 w-4 animate-spin text-purple-400 shrink-0" />
              <div>
                <div className="text-[12px] font-medium text-purple-300">생성 중...</div>
                <div className="text-[10px] text-purple-400/60 mt-0.5">
                  {backend === 'local-blender' ? 'Blender에서 고품질 모델을 만들고 있습니다' : '오브젝트 형태를 계산하고 있습니다'}
                </div>
              </div>
            </div>
          )}

          {status === 'success' && lastAsset && (
            <div className="rounded-xl bg-green-500/10 ring-1 ring-green-500/20 overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3">
                <div className="rounded-lg bg-green-500/20 p-1.5 shrink-0">
                  <Check className="h-4 w-4 text-green-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-semibold text-green-300 truncate">{lastAsset.name}</div>
                  <div className="text-[10px] text-green-400/60 mt-0.5">생성 방식: {genMethod}</div>
                </div>
              </div>
              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={handlePlace}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-green-500/20 hover:bg-green-500/30 py-2.5 text-[13px] font-semibold text-green-200 cursor-pointer transition-colors ring-1 ring-green-500/20"
                >
                  <Plus className="h-4 w-4" />
                  씬에 배치하기
                </button>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="flex items-center gap-3 rounded-xl bg-red-500/10 px-4 py-3 ring-1 ring-red-500/15">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
              <div>
                <div className="text-[12px] font-medium text-red-300">생성 실패</div>
                <div className="text-[10px] text-red-400/60 mt-0.5">{error}</div>
              </div>
              <button
                type="button"
                onClick={() => handleGenerate(prompt)}
                className="ml-auto text-[11px] text-red-400 hover:text-red-300 cursor-pointer underline"
              >
                재시도
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold cursor-pointer bg-gradient-to-r from-purple-500/20 to-blue-500/20 text-purple-300 ring-1 ring-purple-500/20 hover:ring-purple-500/40 hover:from-purple-500/30 hover:to-blue-500/30 transition-all duration-300"
      >
        <Sparkles className="h-3.5 w-3.5" />
        AI 생성
      </button>

      {open && typeof document !== 'undefined' && createPortal(modal, document.body)}
    </>
  );
}
