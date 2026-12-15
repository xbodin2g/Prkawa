import React from 'react';
import { RotateCcw, Home, Trophy } from 'lucide-react';
import { GameResult } from '../types/brain';
import { GRADE_DESCRIPTIONS } from '../data/doctorQuotes';
import { formatTimeMs } from '../utils/storage';
import { DoctorPortrait } from './DoctorPortrait';
import { soundFx } from '../utils/soundFx';

interface GameSummaryModalProps {
  result: GameResult;
  title: string;
  onReplay: () => void;
  onExit: () => void;
}

export const GameSummaryModal: React.FC<GameSummaryModalProps> = ({
  result,
  title,
  onReplay,
  onExit,
}) => {
  const gradeInfo = GRADE_DESCRIPTIONS[result.grade];
  const ratio = result.maxScore > 0 ? result.score / result.maxScore : 0;
  const mood =
    result.grade === 'Fusée' || result.grade === 'TGV'
      ? 'amazed'
      : ratio >= 0.65
        ? 'happy'
        : 'teasing';

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      <div className="space-y-5 my-auto">
        <div className="tactile-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-4">
            <DoctorPortrait mood={mood} size="md" />
            <div className="space-y-1.5 min-w-0">
              <div className="text-xs font-medium text-[#57534E]">
                <span>{title}</span>
                {result.isNewBest && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="text-[#E14D3B] font-bold inline-flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5" /> Nouveau record
                    </span>
                  </>
                )}
              </div>
              <h2 className="font-display text-2xl font-extrabold text-[#1C1917] leading-tight">
                {gradeInfo.emoji} {gradeInfo.label}
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {gradeInfo.quip}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#E7E2D8]">
            <div>
              <div className="text-xs text-[#57534E]">Score</div>
              <div className="font-mono-tabular text-xl font-bold text-[#1C1917] mt-0.5">
                {result.score}/{result.maxScore}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#57534E]">Temps</div>
              <div className="font-mono-tabular text-xl font-bold text-[#1C1917] mt-0.5">
                {formatTimeMs(result.timeMs)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#57534E]">Grade</div>
              <div className="font-display text-xl font-bold text-[#E14D3B] mt-0.5">
                {result.grade}
              </div>
            </div>
          </div>

          <p className="text-sm text-[#1C1917] bg-[#FAF7F2] rounded-2xl px-4 py-3 border border-[#E7E2D8]">
            {result.summaryText}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-4 pb-safe">
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            onExit();
          }}
          className="tactile-btn min-h-[52px] rounded-2xl border border-[#E7E2D8] bg-white text-[#1C1917] font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_3px_0_#E7E2D8] whitespace-nowrap"
        >
          <Home className="w-4 h-4" />
          <span>Bureau</span>
        </button>
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            onReplay();
          }}
          className="tactile-btn min-h-[52px] rounded-2xl bg-[#E14D3B] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_3px_0_#B33627] whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Rejouer</span>
        </button>
      </div>
    </div>
  );
};
