'use client';

import { useState } from 'react';
import { Plus, Trash2, Route, MousePointerClick, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useToast } from '@/components/ui/ToastProvider';

const ROUTE_COLORS = ['#42a5f5', '#66bb6a', '#ffa726', '#ef5350', '#ab47bc', '#26c6da'];

/**
 * RouteEditorPanel — 경로 그리기 모드에서 표시되는 패널
 * 경로 생성, 선택, 삭제를 담당합니다.
 * 실제 포인트 추가는 뷰포트 클릭 (onPickPoint) 으로 이루어집니다.
 */
export default function RouteEditorPanel() {
  const { toast } = useToast();
  const [colorPick, setColorPick] = useState(false);

  const plan = usePlanStore((s) => s.plan);
  const addAnimationRoute = usePlanStore((s) => s.addAnimationRoute);
  const deleteAnimationRoute = usePlanStore((s) => s.deleteAnimationRoute);
  const deleteRoutePoint = usePlanStore((s) => s.deleteRoutePoint);
  const updateAnimationRoute = usePlanStore((s) => s.updateAnimationRoute);
  const pushState = useHistoryStore((s) => s.pushState);

  const {
    selectedBuildingId, selectedFloor,
    activeRouteId, setActiveRouteId,
    setEditMode,
  } = useEditorStore();

  const building = plan.buildings.find((b) => b.id === selectedBuildingId);
  const routes = (building?.animationRoutes || []).filter((r) => r.floor === selectedFloor);
  const activeRoute = routes.find((r) => r.id === activeRouteId);

  const handleCreateRoute = () => {
    pushState(plan, '경로 생성');
    const id = addAnimationRoute(selectedBuildingId, selectedFloor);
    setActiveRouteId(id);
    toast('✏️ 새 경로 생성됨 — 뷰포트를 클릭하여 포인트를 추가하세요', 'success');
  };

  const handleDeleteRoute = (routeId: string) => {
    pushState(plan, '경로 삭제');
    deleteAnimationRoute(selectedBuildingId, routeId);
    if (activeRouteId === routeId) setActiveRouteId(null);
    toast('🗑️ 경로 삭제됨', 'info');
  };

  const handleDeletePoint = (pointIndex: number) => {
    if (!activeRouteId) return;
    if ((activeRoute?.points.length ?? 0) <= 2) {
      toast('최소 2개 포인트가 필요합니다', 'warning');
      return;
    }
    deleteRoutePoint(selectedBuildingId, activeRouteId, pointIndex);
  };

  const handleExit = () => {
    setEditMode('select');
    setActiveRouteId(null);
  };

  return (
    <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 w-80 rounded-xl bg-[#1a1e2c]/95 ring-1 ring-white/[0.08] shadow-[0_16px_48px_rgba(0,0,0,0.7)] backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <Route className="h-4 w-4 text-accent" />
          <span className="text-[12px] font-semibold text-zinc-200">경로 편집기</span>
          <span className="text-[10px] text-zinc-600 bg-white/[0.04] px-1.5 py-0.5 rounded">{selectedFloor}층</span>
        </div>
        <button
          type="button"
          onClick={handleExit}
          className="rounded-md p-1 text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.06] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Instructions */}
      <div className="px-3 py-2 border-b border-accent/10 bg-accent/5">
        {activeRouteId ? (
          <div className="flex items-center gap-2">
            <MousePointerClick className="h-3.5 w-3.5 text-green-400 shrink-0" />
            <span className="text-[11px] text-green-400 font-medium">3D 뷰포트의 바닥면을 클릭하면 포인트가 추가됩니다</span>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wide mb-1.5">사용 방법</p>
            <div className="flex items-start gap-1.5">
              <span className="text-[9px] text-accent/70 bg-accent/10 rounded px-1 py-0.5 shrink-0 font-bold">1</span>
              <span className="text-[11px] text-zinc-400">아래 버튼으로 새 경로 추가</span>
            </div>
            <div className="flex items-start gap-1.5">
              <span className="text-[9px] text-accent/70 bg-accent/10 rounded px-1 py-0.5 shrink-0 font-bold">2</span>
              <span className="text-[11px] text-zinc-400">경로 목록에서 경로를 클릭해 선택</span>
            </div>
            <div className="flex items-start gap-1.5">
              <span className="text-[9px] text-accent/70 bg-accent/10 rounded px-1 py-0.5 shrink-0 font-bold">3</span>
              <span className="text-[11px] text-zinc-400">3D 뷰포트 바닥면을 클릭하여 포인트 추가</span>
            </div>
          </div>
        )}
      </div>

      {/* No building selected warning */}
      {!building && (
        <div className="px-3 py-2 bg-yellow-500/10 border-b border-yellow-500/20">
          <p className="text-[11px] text-yellow-400">⚠ 먼저 씬 아웃라이너에서 건물을 선택하세요</p>
        </div>
      )}

      {/* Route list */}
      <div className="px-3 py-2 space-y-1 max-h-40 overflow-y-auto">
        {routes.length === 0 && building && (
          <p className="text-[11px] text-zinc-600 text-center py-2">이 층에 경로가 없습니다</p>
        )}
        {routes.map((route) => (
          <div
            key={route.id}
            className={cn(
              'flex items-center gap-2 rounded-lg px-2 py-1.5 cursor-pointer transition-all duration-150',
              activeRouteId === route.id
                ? 'bg-accent/10 ring-1 ring-accent/25'
                : 'hover:bg-white/[0.04]',
            )}
            onClick={() => setActiveRouteId(route.id)}
          >
            <div
              className="w-3 h-3 rounded-full shrink-0 ring-1 ring-white/10"
              style={{ backgroundColor: route.color }}
            />
            <span className="flex-1 text-[11px] text-zinc-300 truncate">{route.name}</span>
            <span className="text-[10px] text-zinc-600">{route.points.length}pt</span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleDeleteRoute(route.id); }}
              className="rounded p-0.5 text-zinc-600 hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Active route points */}
      {activeRoute && activeRoute.points.length > 0 && (
        <div className="px-3 py-2 border-t border-white/[0.04]">
          <div className="text-[10px] text-zinc-600 mb-1.5">포인트 ({activeRoute.points.length}개)</div>
          <div className="flex flex-wrap gap-1">
            {activeRoute.points.map((pt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleDeletePoint(i)}
                title="클릭하여 삭제"
                className="group flex items-center gap-1 rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-500 hover:bg-red-500/10 hover:text-red-400 cursor-pointer transition-colors"
              >
                P{i + 1}
                <X className="h-2.5 w-2.5 hidden group-hover:block" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Color picker for active route */}
      {activeRoute && (
        <div className="px-3 py-2 border-t border-white/[0.04] flex items-center gap-2">
          <span className="text-[10px] text-zinc-600">색상</span>
          <div className="flex gap-1">
            {ROUTE_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => updateAnimationRoute(selectedBuildingId, activeRoute.id, { color })}
                className={cn(
                  'w-4 h-4 rounded-full ring-1 cursor-pointer transition-transform hover:scale-110',
                  activeRoute.color === color ? 'ring-white scale-110' : 'ring-white/10',
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <input
            type="text"
            value={activeRoute.name}
            onChange={(e) => updateAnimationRoute(selectedBuildingId, activeRoute.id, { name: e.target.value })}
            className="flex-1 bg-white/[0.03] rounded px-1.5 py-0.5 text-[11px] text-zinc-300 outline-none focus:ring-1 focus:ring-accent/40 min-w-0"
            placeholder="경로 이름"
          />
        </div>
      )}

      {/* Footer */}
      <div className="px-3 py-2 border-t border-white/[0.04]">
        <button
          type="button"
          onClick={handleCreateRoute}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-accent/10 py-1.5 text-[11px] font-medium text-accent hover:bg-accent/20 cursor-pointer transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          새 경로 추가
        </button>
      </div>
    </div>
  );
}
