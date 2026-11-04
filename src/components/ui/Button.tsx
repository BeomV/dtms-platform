'use client';

import { cn } from '@/lib/utils';
import { forwardRef } from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        className={cn(
          'inline-flex items-center justify-center font-medium cursor-pointer',
          'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
          'active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100',
          size === 'sm' ? 'rounded-lg px-3 py-1.5 text-xs gap-1.5' : 'rounded-xl px-4 py-2.5 text-[13px] gap-2',
          variant === 'primary' &&
            'bg-accent text-white shadow-[0_0_20px_rgba(59,130,246,0.15)] hover:shadow-[0_0_30px_rgba(59,130,246,0.25)] hover:scale-[1.02]',
          variant === 'secondary' &&
            'bg-white/[0.04] text-foreground ring-1 ring-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] hover:bg-white/[0.07] hover:ring-white/[0.1] hover:scale-[1.01]',
          variant === 'danger' &&
            'bg-danger/10 text-danger ring-1 ring-danger/20 hover:bg-danger/15 hover:ring-danger/30 hover:scale-[1.01]',
          variant === 'ghost' &&
            'text-muted hover:text-foreground hover:bg-white/[0.04]',
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';

export default Button;
