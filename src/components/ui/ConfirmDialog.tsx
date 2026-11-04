'use client';

import { useConfirmStore } from '@/stores/useConfirmStore';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog() {
  const { open, title, message, onConfirm, close } = useConfirmStore();

  if (!open) return null;

  const handleConfirm = () => {
    onConfirm?.();
    close();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={close} />
      <div className="relative w-full max-w-sm rounded-2xl bg-[#1f2236] p-6 ring-1 ring-white/[0.08] shadow-[0_32px_80px_rgba(0,0,0,0.7)]">
        <div className="flex items-start gap-3 mb-4">
          <div className="rounded-lg bg-red-500/10 p-2 shrink-0">
            <AlertTriangle className="h-5 w-5 text-red-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
            <p className="mt-1 text-[12px] text-zinc-500">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={close}
            className="rounded-lg px-4 py-1.5 text-[12px] font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-lg bg-red-500/20 px-4 py-1.5 text-[12px] font-medium text-red-300 hover:bg-red-500/30 ring-1 ring-red-500/30 transition-colors cursor-pointer"
          >
            삭제
          </button>
        </div>
      </div>
    </div>
  );
}
