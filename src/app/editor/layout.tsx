'use client';

import { useProjectStore } from '@/stores/useProjectStore';
import { useEffect } from 'react';
import ToastProvider from '@/components/ui/ToastProvider';

export default function EditorLayout({ children }: { children: React.ReactNode }) {
  const loadSavedProjects = useProjectStore((s) => s.loadSavedProjects);
  useEffect(() => { loadSavedProjects(); }, [loadSavedProjects]);

  return (
    <ToastProvider>
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-background">
        {children}
      </div>
    </ToastProvider>
  );
}
