'use client';

import { PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CollapsiblePanelProps {
  children: React.ReactNode;
  side: 'left' | 'right';
  open: boolean;
  onToggle: () => void;
  width?: string;
  label?: string;
  collapsedLabel?: string;
}

export default function CollapsiblePanel({
  children,
  side,
  open,
  onToggle,
  width = 'w-[500px]',
  label = '패널 숨기기',
  collapsedLabel = '패널 보기',
}: CollapsiblePanelProps) {
  const isLeft = side === 'left';
  const CloseIcon = isLeft ? PanelLeftClose : PanelRightClose;
  const OpenIcon = isLeft ? PanelLeftOpen : PanelRightOpen;

  return (
    <div className={cn('relative flex h-full shrink-0', isLeft ? 'flex-row' : 'flex-row-reverse')}>
      {/* Panel content */}
      <div
        className={cn(
          'h-full overflow-hidden',
          'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
          open ? width : 'w-0',
        )}
      >
        <div className={cn('flex h-full flex-col', width, 'overflow-y-auto overflow-x-hidden')}>
          {children}
        </div>
      </div>

      {/* Rail toggle */}
      <div
        className={cn(
          'flex h-full w-7 shrink-0 items-center justify-center',
          isLeft ? 'border-r border-white/[0.04]' : 'border-l border-white/[0.04]',
        )}
      >
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            'rounded-lg p-1.5 text-zinc-600',
            'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
            'hover:bg-white/[0.04] hover:text-zinc-400',
          )}
          title={open ? label : collapsedLabel}
        >
          {open ? (
            <CloseIcon className="h-3.5 w-3.5" />
          ) : (
            <OpenIcon className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}
