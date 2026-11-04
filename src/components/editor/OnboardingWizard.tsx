'use client';

import { useState, useEffect } from 'react';
import { ChevronRight, X, Layers, Box, Move, Play, Download } from 'lucide-react';
import { cn } from '@/lib/utils';

const ONBOARDING_KEY = 'dtms-onboarding-v2-done';

interface Step {
  icon: React.ReactNode;
  title: string;
  description: string;
  hint: string;
  highlight: 'left' | 'bottom' | 'toolbar-left' | 'toolbar-sim' | 'toolbar-save';
}

const STEPS: Step[] = [
  {
    icon: <Layers className="h-5 w-5 text-blue-400" />,
    title: '씬 아웃라이너',
    description: '왼쪽 패널에서 빌딩과 오브젝트를 선택합니다. 클릭하면 해당 항목이 선택됩니다.',
    hint: '← 왼쪽 패널을 클릭해보세요',
    highlight: 'left',
  },
  {
    icon: <Box className="h-5 w-5 text-amber-400" />,
    title: '에셋 배치',
    description: '아래 에셋 브라우저에서 클릭하거나 드래그하여 씬에 배치합니다.',
    hint: '↓ 아래 에셋 브라우저에서 드래그해보세요',
    highlight: 'bottom',
  },
  {
    icon: <Move className="h-5 w-5 text-green-400" />,
    title: 'Transform 기즈모',
    description: 'W=이동, E=회전, R=크기. 오브젝트를 선택하면 기즈모가 나타납니다.',
    hint: '키보드 W/E/R로 모드를 전환하세요',
    highlight: 'toolbar-left',
  },
  {
    icon: <Play className="h-5 w-5 text-green-400" />,
    title: '시뮬레이션',
    description: '상단 툴바의 시뮬레이션 버튼으로 애니메이션을 미리볼 수 있습니다.',
    hint: '↑ 상단 툴바 → 시뮬레이션 버튼',
    highlight: 'toolbar-sim',
  },
  {
    icon: <Download className="h-5 w-5 text-accent" />,
    title: '저장 & 내보내기',
    description: 'Ctrl+S 또는 상단 툴바의 저장 버튼으로 프로젝트를 저장합니다.',
    hint: '↑ 상단 툴바 → 저장 / 내보내기',
    highlight: 'toolbar-save',
  },
];

export default function OnboardingWizard() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const done = localStorage.getItem(ONBOARDING_KEY);
    if (!done) setVisible(true);
  }, []);

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      handleClose();
    }
  };

  const handleClose = () => {
    localStorage.setItem(ONBOARDING_KEY, '1');
    setVisible(false);
  };

  if (!visible) return null;

  const current = STEPS[step];

  return (
    <>
      {/* Backdrop highlight */}
      <div className="fixed inset-0 z-[150] pointer-events-none">
        {/* Highlight pulse based on current step */}
        {current.highlight === 'left' && (
          <div className="absolute left-0 top-12 bottom-0 w-[260px] ring-2 ring-inset ring-blue-400/30 rounded-r-lg pointer-events-none animate-pulse" />
        )}
        {current.highlight === 'bottom' && (
          <div className="absolute bottom-0 left-0 right-0 h-32 ring-2 ring-inset ring-amber-400/30 rounded-t-lg pointer-events-none animate-pulse" />
        )}
        {current.highlight === 'toolbar-left' && (
          <div className="absolute top-0 left-0 right-0 h-12 ring-2 ring-inset ring-green-400/30 rounded-b-lg pointer-events-none animate-pulse" />
        )}
        {current.highlight === 'toolbar-sim' && (
          <div className="absolute top-0 left-0 right-0 h-12 ring-2 ring-inset ring-green-400/30 rounded-b-lg pointer-events-none animate-pulse" />
        )}
        {current.highlight === 'toolbar-save' && (
          <div className="absolute top-0 right-0 h-12 w-64 ring-2 ring-inset ring-accent/30 rounded-bl-lg pointer-events-none animate-pulse" />
        )}
      </div>

      {/* Wizard card */}
      <div className="fixed bottom-20 right-4 z-[160] w-72 rounded-2xl bg-[#1a1e2c] ring-1 ring-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* Progress bar */}
        <div className="h-0.5 bg-white/[0.06]">
          <div
            className="h-full bg-accent transition-all duration-500"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        {/* Content */}
        <div className="p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-white/[0.06] p-1.5">
                {current.icon}
              </div>
              <div>
                <div className="text-[10px] text-zinc-600 font-medium">
                  {step + 1} / {STEPS.length}
                </div>
                <h3 className="text-[13px] font-semibold text-zinc-100">{current.title}</h3>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-md p-1 text-zinc-600 hover:text-zinc-400 cursor-pointer transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="text-[12px] text-zinc-400 leading-relaxed mb-3">
            {current.description}
          </p>

          <div className="rounded-lg bg-accent/5 px-3 py-2 text-[11px] text-accent/80 mb-4">
            {current.hint}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleClose}
              className="text-[11px] text-zinc-600 hover:text-zinc-400 cursor-pointer transition-colors"
            >
              건너뛰기
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1.5 rounded-lg bg-accent/20 px-3 py-1.5 text-[12px] font-medium text-accent hover:bg-accent/30 cursor-pointer transition-colors"
            >
              {step < STEPS.length - 1 ? '다음' : '시작하기'}
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Step dots */}
        <div className="flex items-center justify-center gap-1.5 pb-3">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={cn(
                'rounded-full transition-all duration-300',
                i === step ? 'w-4 h-1.5 bg-accent' : 'w-1.5 h-1.5 bg-white/10',
              )}
            />
          ))}
        </div>
      </div>
    </>
  );
}
