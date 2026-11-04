'use client';

import { createContext, useCallback, useContext, useState } from 'react';
import { X, CheckCircle, AlertCircle, Info, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type ToastType = 'success' | 'error' | 'info' | 'warning';
interface Toast { id: string; message: string; type: ToastType; undoAction?: () => void; }

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
  toastWithUndo: (message: string, undoAction: () => void) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {}, toastWithUndo: () => {} });
export const useToast = () => useContext(ToastContext);

const ICONS: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle className="h-4 w-4 text-green-400" />,
  error: <AlertCircle className="h-4 w-4 text-red-400" />,
  info: <Info className="h-4 w-4 text-blue-400" />,
  warning: <AlertCircle className="h-4 w-4 text-amber-400" />,
};

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message: string, type: ToastType = 'info', undoAction?: () => void) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((prev) => [...prev.slice(-4), { id, message, type, undoAction }]);
    setTimeout(() => removeToast(id), 4000);
  }, [removeToast]);

  const toast = useCallback((message: string, type?: ToastType) => addToast(message, type), [addToast]);
  const toastWithUndo = useCallback((message: string, undoAction: () => void) => addToast(message, 'info', undoAction), [addToast]);

  return (
    <ToastContext.Provider value={{ toast, toastWithUndo }}>
      {children}
      {/* Toast container */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 items-center pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-2.5',
              'bg-[#242840]/95 text-zinc-200 backdrop-blur-xl',
              'ring-1 shadow-[0_8px_32px_rgba(0,0,0,0.5)]',
              'animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)]',
              t.type === 'success' && 'ring-green-500/20',
              t.type === 'error' && 'ring-red-500/20',
              t.type === 'info' && 'ring-blue-500/20',
              t.type === 'warning' && 'ring-amber-500/20',
            )}
          >
            {ICONS[t.type]}
            <span className="text-[12px] font-medium">{t.message}</span>
            {t.undoAction && (
              <button
                type="button"
                onClick={() => { t.undoAction?.(); removeToast(t.id); }}
                className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-accent hover:bg-white/20 cursor-pointer transition-colors"
              >
                되돌리기
              </button>
            )}
            <button type="button" onClick={() => removeToast(t.id)} className="text-zinc-500 hover:text-zinc-300 cursor-pointer ml-1">
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
      <style jsx global>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </ToastContext.Provider>
  );
}
