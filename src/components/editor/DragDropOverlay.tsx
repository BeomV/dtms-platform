'use client';

import { useRef, useState } from 'react';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useToast } from '@/components/ui/ToastProvider';
import { OBJECT_LIBRARY_BY_ID } from '@/lib/catalog';

export const DRAG_ASSET_TYPE = 'application/x-dtms-asset';

export default function DragDropOverlay() {
  const [isDragOver, setIsDragOver] = useState(false);
  const dragCount = useRef(0);
  const { toast } = useToast();

  const plan = usePlanStore((s) => s.plan);
  const addPlacementFromAsset = usePlanStore((s) => s.addPlacementFromAsset);
  const { selectedBuildingId, selectedFloor, setSelectedPlacementId, setEditMode } = useEditorStore();
  const pushState = useHistoryStore((s) => s.pushState);

  const handleDragEnter = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes(DRAG_ASSET_TYPE)) return;
    dragCount.current += 1;
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    dragCount.current -= 1;
    if (dragCount.current <= 0) {
      dragCount.current = 0;
      setIsDragOver(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes(DRAG_ASSET_TYPE)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    dragCount.current = 0;
    setIsDragOver(false);

    const assetId = e.dataTransfer.getData(DRAG_ASSET_TYPE);
    if (!assetId) return;
    e.preventDefault();

    const asset = OBJECT_LIBRARY_BY_ID[assetId];
    if (!asset) return;

    pushState(plan, `${asset.name} 배치`);
    const id = addPlacementFromAsset(selectedBuildingId, selectedFloor, asset, 0, 0);
    setSelectedPlacementId(id);
    setEditMode('move');
    toast(`📦 ${asset.name} 배치됨 — W키 또는 기즈모로 이동하세요`, 'success');
  };

  return (
    <div
      className={`absolute inset-0 z-20 transition-all duration-150 ${
        isDragOver
          ? 'bg-accent/8 ring-2 ring-inset ring-accent/40'
          : 'pointer-events-none'
      }`}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {isDragOver && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="rounded-2xl bg-black/80 px-8 py-5 text-center backdrop-blur-sm ring-1 ring-accent/30 shadow-[0_16px_48px_rgba(0,0,0,0.6)]">
            <div className="text-3xl mb-2">📦</div>
            <div className="text-sm font-semibold text-accent">여기에 드롭</div>
            <div className="text-[11px] text-zinc-500 mt-1">씬 중앙에 배치됩니다</div>
          </div>
        </div>
      )}
    </div>
  );
}
