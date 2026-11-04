'use client';

import { useMemo, useState } from 'react';
import {
  ChevronRight, ChevronDown, Building2, Layers, Box, ShieldAlert,
  Search, Route,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePlanStore } from '@/stores/usePlanStore';
import { useEditorStore } from '@/stores/useEditorStore';

interface TreeNodeProps {
  label: string;
  icon?: React.ReactNode;
  depth?: number;
  active?: boolean;
  onClick?: () => void;
  children?: React.ReactNode;
  defaultOpen?: boolean;
  badge?: string | number;
}

function TreeNode({ label, icon, depth = 0, active, onClick, children, defaultOpen = false, badge }: TreeNodeProps) {
  const [open, setOpen] = useState(defaultOpen);
  const hasChildren = !!children;

  return (
    <div>
      <button
        type="button"
        onClick={(e) => {
          if (hasChildren) setOpen(!open);
          onClick?.();
        }}
        className={cn(
          'flex w-full items-center gap-1 rounded-md px-1.5 py-1 text-[11px] cursor-pointer',
          'transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
          active
            ? 'bg-accent/12 text-accent'
            : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200',
        )}
        style={{ paddingLeft: `${depth * 12 + 6}px` }}
      >
        {hasChildren ? (
          open ? <ChevronDown className="h-3 w-3 shrink-0 text-zinc-600" /> : <ChevronRight className="h-3 w-3 shrink-0 text-zinc-600" />
        ) : (
          <span className="w-3 shrink-0" />
        )}
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="truncate flex-1 text-left">{label}</span>
        {badge !== undefined && (
          <span className="ml-auto text-[9px] text-zinc-600 tabular-nums">{badge}</span>
        )}
      </button>
      {hasChildren && open && <div>{children}</div>}
    </div>
  );
}

export default function SceneOutliner() {
  const plan = usePlanStore((s) => s.plan);
  const {
    selectedBuildingId, selectBuilding,
    selectedFloor, selectFloor,
    selectedPlacementId, setSelectedPlacementId,
    selectedScenarioId, setSelectedScenarioId,
    setFloorFocusMode, setShowExterior, resetView,
    activeRouteId, setActiveRouteId, setEditMode,
  } = useEditorStore();

  const [search, setSearch] = useState('');

  return (
    <div className="flex h-full flex-col bg-[#1a1d2a] border-r border-white/[0.04]">
      {/* Header */}
      <div className="flex items-center justify-between px-2 py-2 border-b border-white/[0.04]">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-600">씬</span>
      </div>

      {/* Search */}
      <div className="px-2 py-1.5">
        <div className="flex items-center gap-1.5 rounded-md bg-white/[0.03] px-2 py-1 ring-1 ring-white/[0.04]">
          <Search className="h-3 w-3 text-zinc-600" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="검색..."
            className="flex-1 bg-transparent text-[11px] text-zinc-300 placeholder:text-zinc-700 outline-none"
          />
        </div>
      </div>

      {/* Tree */}
      <div className="flex-1 overflow-y-auto px-1 py-1">
        {/* Buildings */}
        {plan.buildings.map((building) => {
          const isSelectedBuilding = selectedBuildingId === building.id;
          const filteredPlacements = search
            ? building.placements.filter((p) => (p.label || p.assetName).toLowerCase().includes(search.toLowerCase()))
            : building.placements;

          return (
            <TreeNode
              key={building.id}
              label={building.name}
              icon={<Building2 className="h-3 w-3 text-blue-400/70" />}
              active={isSelectedBuilding && !selectedPlacementId}
              onClick={() => { selectBuilding(building.id); setSelectedScenarioId(null); setFloorFocusMode('all'); setShowExterior(true); resetView(); }}
              defaultOpen={isSelectedBuilding}
              badge={`${building.floors}층`}
            >
              {Array.from({ length: building.floors }).map((_, i) => {
                const floor = i + 1;
                const floorPlacements = filteredPlacements.filter((p) => p.floor === floor);
                const isSelectedFloor = isSelectedBuilding && selectedFloor === floor;

                return (
                  <TreeNode
                    key={`${building.id}-f${floor}`}
                    label={`${floor}층`}
                    icon={<Layers className="h-3 w-3 text-emerald-400/60" />}
                    depth={1}
                    active={isSelectedFloor && !selectedPlacementId}
                    onClick={() => { selectBuilding(building.id); selectFloor(floor); setSelectedScenarioId(null); }}
                    defaultOpen={isSelectedFloor}
                    badge={floorPlacements.length || undefined}
                  >
                    {floorPlacements.map((placement) => (
                      <TreeNode
                        key={placement.id}
                        label={placement.label || placement.assetName}
                        icon={<Box className="h-3 w-3 text-amber-400/60" />}
                        depth={2}
                        active={selectedPlacementId === placement.id}
                        onClick={() => {
                          selectBuilding(building.id);
                          selectFloor(floor);
                          setSelectedPlacementId(placement.id);
                          setSelectedScenarioId(null);
                          setFloorFocusMode('selected-only');
                          setShowExterior(false);
                        }}
                      />
                    ))}
                  </TreeNode>
                );
              })}
            </TreeNode>
          );
        })}

        {/* Animation Routes (per building) */}
        {plan.buildings.map((building) => {
          const routes = building.animationRoutes || [];
          if (routes.length === 0) return null;
          return (
            <TreeNode
              key={`routes-${building.id}`}
              label={`${building.name} 경로`}
              icon={<Route className="h-3 w-3 text-cyan-400/70" />}
              defaultOpen={selectedBuildingId === building.id && !!activeRouteId}
              badge={routes.length}
            >
              {routes.map((route) => (
                <TreeNode
                  key={route.id}
                  label={route.name}
                  icon={
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: route.color, display: 'inline-block' }}
                    />
                  }
                  depth={1}
                  active={activeRouteId === route.id}
                  onClick={() => {
                    selectBuilding(building.id);
                    selectFloor(route.floor);
                    setActiveRouteId(route.id);
                    setEditMode('route-draw');
                  }}
                  badge={`${route.points.length}pt`}
                />
              ))}
            </TreeNode>
          );
        })}

        {/* Scenarios */}
        {plan.scenarios.length > 0 && (
          <TreeNode
            label="시나리오"
            icon={<ShieldAlert className="h-3 w-3 text-red-400/70" />}
            defaultOpen={!!selectedScenarioId}
            badge={plan.scenarios.length}
          >
            {plan.scenarios.map((scenario) => (
              <TreeNode
                key={scenario.id}
                label={scenario.name}
                icon={<ShieldAlert className={`h-3 w-3 ${scenario.type === 'fire' ? 'text-red-400/60' : 'text-orange-400/60'}`} />}
                depth={1}
                active={selectedScenarioId === scenario.id}
                onClick={() => {
                  setSelectedPlacementId(null);
                  setSelectedScenarioId(scenario.id);
                }}
              />
            ))}
          </TreeNode>
        )}
      </div>
    </div>
  );
}
