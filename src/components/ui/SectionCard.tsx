'use client';

import { cn } from '@/lib/utils';

interface SectionCardProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

/** Double-Bezel Card — Supanova Premium Aesthetic */
export default function SectionCard({ title, description, children, className }: SectionCardProps) {
  return (
    <div
      className={cn(
        'mt-4 rounded-2xl bg-white/[0.02] p-[5px] ring-1 ring-white/[0.04]',
        className,
      )}
    >
      <div className="rounded-[calc(1rem-3px)] bg-surface p-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.03)]">
        {title && (
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-full bg-accent/8 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
              {title}
            </span>
          </div>
        )}
        {description && (
          <div className="mb-3 text-[11px] leading-relaxed text-muted-foreground">
            {description}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
