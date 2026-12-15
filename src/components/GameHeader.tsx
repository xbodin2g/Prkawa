import React from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { soundFx } from '../utils/soundFx';

interface GameHeaderProps {
  title: string;
  progressText?: string;
  elapsedMs?: number;
  onExit: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  title,
  progressText,
  elapsedMs,
  onExit,
  soundEnabled,
  onToggleSound,
}) => {
  return (
    <header className="sticky top-0 z-30 h-14 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E7E2D8] px-3 sm:px-6 flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={() => {
          soundFx.playTap();
          onExit();
        }}
        className="min-h-[44px] min-w-[44px] -ml-1 px-2 flex items-center gap-1.5 text-sm font-semibold text-[#57534E] hover:text-[#1C1917] rounded-xl active:bg-[#EFE9DE] transition-colors whitespace-nowrap shrink-0"
      >
        <ArrowLeft className="w-5 h-5" />
        <span className="hidden sm:inline">Quitter</span>
      </button>

      <div className="flex flex-col items-center min-w-0">
        <span className="font-display font-bold text-base text-[#1C1917] truncate max-w-[180px] sm:max-w-xs">
          {title}
        </span>
        {(progressText || typeof elapsedMs === 'number') && (
          <div className="flex items-center gap-2 text-xs text-[#57534E] font-mono-tabular">
            {progressText && <span>{progressText}</span>}
            {progressText && typeof elapsedMs === 'number' && <span aria-hidden="true">·</span>}
            {typeof elapsedMs === 'number' && (
              <span>{(elapsedMs / 1000).toFixed(1)}s</span>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onToggleSound}
        aria-label={soundEnabled ? 'Couper le son' : 'Activer le son'}
        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#57534E] hover:text-[#1C1917] rounded-xl active:bg-[#EFE9DE] transition-colors shrink-0"
      >
        {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
      </button>
    </header>
  );
};
