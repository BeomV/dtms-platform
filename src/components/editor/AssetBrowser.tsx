'use client';

import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import {
  Search, Grid3X3, List, Box, Wrench, ShieldCheck, Fence,
  Armchair, Container, Cctv, Truck, Factory, CircuitBoard, Pipette,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { OBJECT_GROUPS, OBJECT_LIBRARY } from '@/lib/catalog';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import type { Asset } from '@/types';
import ModelGenerator from './ModelGenerator';
import { DRAG_ASSET_TYPE } from './DragDropOverlay';

const AssetPreviewCanvas = dynamic(() => import('./AssetPreviewCanvas'), { ssr: false });

/* ── 에셋 이름으로 아이콘 매핑 ── */
function getAssetIcon(asset: Asset) {
  const n = asset.id.toLowerCase();
  if (n.includes('conveyor')) return <Factory className="h-5 w-5" />;
  if (n.includes('forklift') || n.includes('worker')) return <Truck className="h-5 w-5" />;
  if (n.includes('container') || n.includes('pallet') || n.includes('drum')) return <Container className="h-5 w-5" />;
  if (n.includes('cctv') || n.includes('exit')) return <Cctv className="h-5 w-5" />;
  if (n.includes('robot') || n.includes('tool') || n.includes('wrench') || n.includes('runner') || n.includes('scanner') || n.includes('printer') || n.includes('pliers')) return <Wrench className="h-5 w-5" />;
  if (n.includes('pipe') || n.includes('pump') || n.includes('beam') || n.includes('module') || n.includes('jig')) return <Pipette className="h-5 w-5" />;
  if (n.includes('barrier')) return <Fence className="h-5 w-5" />;
  if (n.includes('sofa') || n.includes('chair') || n.includes('desk') || n.includes('table') || n.includes('bookshelf')) return <Armchair className="h-5 w-5" />;
  if (n.includes('plant') || n.includes('recycle') || n.includes('extinguisher') || n.includes('light')) return <ShieldCheck className="h-5 w-5" />;
  if (n.includes('ecos') || n.includes('pe_') || n.includes('electric')) return <CircuitBoard className="h-5 w-5" />;
  if (asset.kind === 'procedural') return <Fence className="h-5 w-5" />;
  return <Box className="h-5 w-5" />;
}

export default function AssetBrowser() {
  const [selectedGroupId, setSelectedGroupId] = useState('industrial');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);
  const [previewPos, setPreviewPos] = useState<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const plan = usePlanStore((s) => s.plan);
  const addPlacementFromAsset = usePlanStore((s) => s.addPlacementFromAsset);
  const { selectedBuildingId, selectedFloor, setSelectedPlacementId, setEditMode, setFloorFocusMode, setShowExterior, resetView } = useEditorStore();
  const pushState = useHistoryStore((s) => s.pushState);

  const filteredAssets = useMemo(() => {
    let assets = OBJECT_LIBRARY.filter((a) => a.group === selectedGroupId);
    if (search) {
      const q = search.toLowerCase();
      assets = assets.filter((a) => a.name.toLowerCase().includes(q) || a.id.toLowerCase().includes(q));
    }
    return assets;
  }, [selectedGroupId, search]);

  const handlePlace = (asset: Asset) => {
    pushState(plan, `${asset.name} 배치`);
    const id = addPlacementFromAsset(selectedBuildingId, selectedFloor, asset, 0, 0);
    setSelectedPlacementId(id);
    setEditMode('move');
    setPreviewAsset(null);
  };

  const handleHover = (asset: Asset, e: React.MouseEvent) => {
    if (!asset.path) { setPreviewAsset(null); return; }
    const cardRect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setPreviewAsset(asset);
    setPreviewPos({
      x: cardRect.left + cardRect.width / 2,
      y: cardRect.top,
    });
  };

  return (
    <div ref={containerRef} className="relative flex h-full flex-col bg-[#1a1d2a] border-t border-white/[0.04]">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-white/[0.04]">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-600 shrink-0">에셋</span>
        <ModelGenerator />
        <div className="flex items-center gap-0.5 rounded-md bg-white/[0.02] p-0.5 ring-1 ring-white/[0.03]">
          {OBJECT_GROUPS.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => { setSelectedGroupId(group.id); setSearch(''); setPreviewAsset(null); }}
              className={cn(
                'rounded px-2 py-0.5 text-[10px] font-medium cursor-pointer transition-all duration-200',
                selectedGroupId === group.id ? 'bg-accent/12 text-accent' : 'text-zinc-500 hover:text-zinc-300',
              )}
            >
              {group.name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 rounded-md bg-white/[0.03] px-2 py-1 ring-1 ring-white/[0.04] flex-1 max-w-xs ml-auto">
          <Search className="h-3 w-3 text-zinc-600" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="에셋 검색..."
            className="flex-1 bg-transparent text-[11px] text-zinc-300 placeholder:text-zinc-700 outline-none" />
        </div>
        <div className="flex gap-0.5">
          <button type="button" onClick={() => setViewMode('grid')} className={cn('rounded p-1 cursor-pointer', viewMode === 'grid' ? 'text-accent bg-accent/10' : 'text-zinc-600 hover:text-zinc-400')}>
            <Grid3X3 className="h-3 w-3" />
          </button>
          <button type="button" onClick={() => setViewMode('list')} className={cn('rounded p-1 cursor-pointer', viewMode === 'list' ? 'text-accent bg-accent/10' : 'text-zinc-600 hover:text-zinc-400')}>
            <List className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Asset grid */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden px-3 py-2">
        {viewMode === 'grid' ? (
          <div className="flex gap-2 h-full">
            {filteredAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(DRAG_ASSET_TYPE, asset.id);
                  e.dataTransfer.effectAllowed = 'copy';
                  setPreviewAsset(null);
                }}
                onClick={() => handlePlace(asset)}
                onMouseEnter={(e) => handleHover(asset, e)}
                onMouseLeave={() => setPreviewAsset((p) => p?.id === asset.id ? null : p)}
                title={`${asset.name} — 클릭하거나 뷰포트로 드래그`}
                className={cn(
                  'group flex w-[100px] shrink-0 flex-col items-center gap-1 rounded-xl p-1.5 cursor-grab active:cursor-grabbing',
                  'ring-1 ring-white/[0.04] bg-white/[0.02]',
                  'transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                  'hover:ring-accent/30 hover:bg-accent/5 hover:scale-[1.04] active:scale-[0.96]',
                )}
              >
                <div className="flex h-12 w-full items-center justify-center rounded-lg bg-white/[0.03] text-zinc-600 group-hover:text-accent/60 transition-colors">
                  {getAssetIcon(asset)}
                </div>
                <span className="text-[9px] font-medium text-zinc-500 group-hover:text-zinc-200 text-center leading-tight line-clamp-2 w-full">
                  {asset.name}
                </span>
              </button>
            ))}
            {filteredAssets.length === 0 && (
              <div className="flex items-center text-[11px] text-zinc-600">검색 결과가 없습니다.</div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1 h-full content-start overflow-y-auto">
            {filteredAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(DRAG_ASSET_TYPE, asset.id);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => handlePlace(asset)}
                onMouseEnter={(e) => handleHover(asset, e)}
                onMouseLeave={() => setPreviewAsset((p) => p?.id === asset.id ? null : p)}
                className="flex items-center gap-2 rounded-lg px-2 py-1 cursor-grab active:cursor-grabbing ring-1 ring-white/[0.04] bg-white/[0.02] transition-all duration-200 hover:ring-accent/30 hover:bg-accent/5 active:scale-[0.97]"
              >
                <span className="text-zinc-600">{getAssetIcon(asset)}</span>
                <span className="text-[10px] text-zinc-400">{asset.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Floating 3D preview — portal to body for z-index */}
      {typeof document !== 'undefined' && previewAsset && previewAsset.path && previewPos && createPortal(
        <div
          className="fixed pointer-events-none"
          style={{
            left: previewPos.x - 110,
            top: previewPos.y - 195,
            width: 220,
            height: 190,
            zIndex: 9999,
          }}
        >
          <div className="w-full h-[155px] rounded-xl overflow-hidden ring-1 ring-white/[0.08] shadow-[0_16px_48px_rgba(0,0,0,0.7)] bg-[#222638]">
            <AssetPreviewCanvas
              path={previewAsset.path}
              scale={previewAsset.defaultScale}
              kind={previewAsset.kind}
              proceduralType={previewAsset.proceduralType}
            />
          </div>
          <div className="mt-1.5 text-center">
            <span className="rounded-md bg-black/80 px-2.5 py-1 text-[11px] font-medium text-zinc-200 backdrop-blur-sm ring-1 ring-white/[0.06]">
              {previewAsset.name}
            </span>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
