import React, { useEffect } from 'react';
import { Delete, Check } from 'lucide-react';
import { soundFx } from '../utils/soundFx';

interface ThumbNumpadProps {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
  disabled?: boolean;
  allowNegative?: boolean;
  onToggleMinus?: () => void;
}

export const ThumbNumpad: React.FC<ThumbNumpadProps> = ({
  onDigit,
  onBackspace,
  onSubmit,
  disabled = false,
  allowNegative = false,
  onToggleMinus,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        soundFx.playTap();
        onDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        soundFx.playTap();
        onBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onSubmit();
      } else if (allowNegative && e.key === '-' && onToggleMinus) {
        e.preventDefault();
        soundFx.playTap();
        onToggleMinus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, onDigit, onBackspace, onSubmit, allowNegative, onToggleMinus]);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="w-full max-w-md mx-auto select-none pb-safe">
      <div className="grid grid-cols-3 gap-2.5">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            disabled={disabled}
            onClick={() => {
              soundFx.playTap();
              onDigit(k);
            }}
            className="tactile-btn min-h-[54px] sm:min-h-[58px] rounded-2xl bg-white border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] font-mono-tabular text-2xl font-bold text-[#1C1917] active:bg-[#FAF7F2] disabled:opacity-50 flex items-center justify-center"
          >
            {k}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            soundFx.playTap();
            if (allowNegative && onToggleMinus) {
              onToggleMinus();
            } else {
              onBackspace();
            }
          }}
          aria-label={allowNegative ? 'Signe moins' : 'Effacer'}
          className="tactile-btn min-h-[54px] sm:min-h-[58px] rounded-2xl bg-[#F4EFE6] border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] text-[#57534E] font-bold text-lg active:bg-[#E7E2D8] disabled:opacity-50 flex items-center justify-center"
        >
          {allowNegative ? '±' : <Delete className="w-6 h-6" />}
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            soundFx.playTap();
            onDigit('0');
          }}
          className="tactile-btn min-h-[54px] sm:min-h-[58px] rounded-2xl bg-white border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] font-mono-tabular text-2xl font-bold text-[#1C1917] active:bg-[#FAF7F2] disabled:opacity-50 flex items-center justify-center"
        >
          0
        </button>

        {allowNegative ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                soundFx.playTap();
                onBackspace();
              }}
              aria-label="Effacer"
              className="tactile-btn min-h-[54px] sm:min-h-[58px] rounded-2xl bg-[#F4EFE6] border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] text-[#57534E] flex items-center justify-center"
            >
              <Delete className="w-5 h-5" />
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onSubmit}
              aria-label="Valider"
              className="tactile-btn min-h-[54px] sm:min-h-[58px] rounded-2xl bg-[#E14D3B] text-white shadow-[0_3px_0_#B33627] flex items-center justify-center"
            >
              <Check className="w-6 h-6" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={onSubmit}
            aria-label="Valider"
            className="tactile-btn min-h-[54px] sm:min-h-[58px] rounded-2xl bg-[#E14D3B] text-white shadow-[0_3px_0_#B33627] font-semibold text-base active:bg-[#C93E2D] disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            <Check className="w-6 h-6" />
          </button>
        )}
      </div>
    </div>
  );
};
