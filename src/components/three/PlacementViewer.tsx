'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

/**
 * PlacementViewer — factory-safety-core 3D 뷰어를 SSR 없이 로드합니다.
 */
const CorePlacementViewer = dynamic(
  () => import('@/core/scene/PlacementViewer'),
  {
    ssr: false,
    loading: () => (
      <div className="relative flex flex-1 items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted">
          <Loader2 className="h-8 w-8 animate-spin text-accent/50" />
          <div className="text-xs">3D 뷰어 로딩 중...</div>
        </div>
      </div>
    ),
  },
);

export default function PlacementViewer(props: Record<string, any>) {
  return <CorePlacementViewer {...props} />;
}
