'use client';

import { cn } from '@/lib/utils';
import { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  suffix?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, suffix, className, disabled, ...props }, ref) => {
    return (
      <div className="flex items-center gap-2">
        {label && (
          <span className="shrink-0 text-[11px] font-medium text-zinc-500">{label}</span>
        )}
        <input
          ref={ref}
          disabled={disabled}
          className={cn(
            'w-full rounded-lg bg-white/[0.03] px-3 py-2 text-[13px] text-foreground',
            'ring-1 ring-white/[0.06] shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)]',
            'placeholder:text-zinc-600',
            'focus:ring-accent/40 focus:outline-none focus:bg-white/[0.05]',
            'transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
            'disabled:opacity-35',
            className,
          )}
          {...props}
        />
        {suffix && (
          <span className="shrink-0 text-[11px] text-zinc-500">{suffix}</span>
        )}
      </div>
    );
  },
);
Input.displayName = 'Input';

export default Input;
