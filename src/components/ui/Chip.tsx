'use client';

import { cn } from '@/lib/utils';

interface ChipProps {
  children: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'default' | 'danger';
  className?: string;
}

export default function Chip({
  children,
  active = false,
  onClick,
  disabled = false,
  variant = 'default',
  className,
}: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer',
        'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
        'disabled:opacity-30 disabled:cursor-not-allowed',
        variant === 'danger'
          ? active
            ? 'bg-danger/15 text-danger ring-1 ring-danger/30'
            : 'bg-danger/5 text-danger/70 ring-1 ring-danger/10 hover:bg-danger/10'
          : active
            ? 'bg-accent/12 text-accent ring-1 ring-accent/25 shadow-[0_0_12px_rgba(59,130,246,0.08)]'
            : 'bg-white/[0.03] text-zinc-400 ring-1 ring-white/[0.06] hover:bg-white/[0.06] hover:text-foreground hover:ring-white/[0.1]',
        className,
      )}
    >
      {children}
    </button>
  );
}
