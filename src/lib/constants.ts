export const SPACING = 60;
export const STORAGE_KEY = 'factory-safety-editor-projects';
export const LEGACY_STORAGE_KEYS = ['factory-layout-mvp-projects'];

export const NAV_ITEMS = [
  { id: 'building', href: '/editor/building', label: '빌딩 편집' },
  { id: 'placement', href: '/editor/placement', label: '배치 편집' },
  { id: 'animation', href: '/editor/animation', label: '애니메이션' },
  { id: 'process', href: '/editor/process', label: '공정 편집' },
  { id: 'preview', href: '/editor/preview', label: '미리보기' },
  { id: 'safety', href: '/editor/safety', label: '안전 이벤트' },
  { id: 'dashboard', href: '/editor', label: '대시보드' },
] as const;
