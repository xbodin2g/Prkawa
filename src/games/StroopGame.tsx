import React, { useEffect, useRef, useState } from 'react';
import { GameResult } from '../types/brain';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';

interface StroopColor {
  id: 'red' | 'blue' | 'green' | 'yellow';
  label: string;
  hex: string;
  bgClass: string;
  borderClass: string;
}

const COLORS: StroopColor[] = [
  { id: 'red', label: 'ROUGE', hex: '#DC2626', bgClass: 'bg-[#DC2626] text-white', borderClass: 'shadow-[0_3px_0_#991B1B]' },
  { id: 'blue', label: 'BLEU', hex: '#2563EB', bgClass: 'bg-[#2563EB] text-white', borderClass: 'shadow-[0_3px_0_#1E40AF]' },
  { id: 'green', label: 'VERT', hex: '#15803D', bgClass: 'bg-[#15803D] text-white', borderClass: 'shadow-[0_3px_0_#14532D]' },
  { id: 'yellow', label: 'JAUNE', hex: '#D97706', bgClass: 'bg-[#D97706] text-white', borderClass: 'shadow-[0_3px_0_#92400E]' },
];

interface StroopRound {
  word: StroopColor;
  ink: StroopColor;
}

function generateRounds(count: number): StroopRound[] {
  const rounds: StroopRound[] = [];
  for (let i = 0; i < count; i++) {
    const word = COLORS[Math.floor(Math.random() * COLORS.length)];
    // 80% mismatch for true Stroop interference
    const others = COLORS.filter((c) => c.id !== word.id);
    const ink = Math.random() < 0.85 ? others[Math.floor(Math.random() * others.length)] : word;
    rounds.push({ word, ink });
  }
  return rounds;
}

interface StroopGameProps {
  onFinish: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
  embeddedInBrainTest?: boolean;
}

export const StroopGame: React.FC<StroopGameProps> = ({
  onFinish,
  onTickTime,
  embeddedInBrainTest = false,
}) => {
  const total = embeddedInBrainTest ? 12 : 16;
  const [rounds] = useState<StroopRound[]>(() => generateRounds(total));
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<'none' | 'good' | 'bad'>('none');
  const startRef = useRef(Date.now());
  const lockedRef = useRef(false);

  const current = rounds[index];

  useEffect(() => {
    const t = setInterval(() => {
      onTickTime?.(Date.now() - startRef.current, `${index + 1}/${total}`);
    }, 100);
    return () => clearInterval(t);
  }, [index, total, onTickTime]);

  const handlePick = (chosen: StroopColor) => {
    if (lockedRef.current || !current) return;
    lockedRef.current = true;
    const ok = chosen.id === current.ink.id;
    const nextScore = score + (ok ? 1 : 0);

    if (ok) {
      soundFx.playCorrect(combo);
      setCombo((c) => c + 1);
      setScore(nextScore);
      setFlash('good');
    } else {
      soundFx.playWrong();
      setCombo(0);
      setFlash('bad');
    }

    setTimeout(() => {
      setFlash('none');
      lockedRef.current = false;
      if (index + 1 >= total) {
        const elapsed = Date.now() - startRef.current;
        const grade = computeSpeedGrade(elapsed / total, nextScore / total);
        soundFx.playVictory();
        onFinish({
          exerciseId: 'stroop',
          score: nextScore,
          maxScore: total,
          timeMs: elapsed,
          grade,
          summaryText: `${nextScore}/${total} couleurs d’encre identifiées sans tomber dans le piège en ${(elapsed / 1000).toFixed(1)}s.`,
        });
      } else {
        setIndex((i) => i + 1);
      }
    }, ok ? 160 : 320);
  };

  if (!current) return null;

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      <div className="w-full h-1.5 bg-[#E7E2D8] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#2563EB] transition-all duration-150"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>

      <div className="my-auto py-4 flex flex-col items-center space-y-4">
        <p className="text-sm font-medium text-[#57534E] text-center">
          Touchez la <strong className="text-[#1C1917]">couleur de l’encre</strong>, pas le mot écrit !
        </p>

        <div
          className={`tactile-card w-full rounded-3xl py-12 px-6 flex flex-col items-center justify-center transition-colors ${
            flash === 'good'
              ? 'bg-[#DCFCE7] border-[#15803D]'
              : flash === 'bad'
                ? 'bg-[#FEE2E2] border-[#DC2626]'
                : 'bg-white'
          }`}
        >
          <span
            className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight select-none"
            style={{ color: current.ink.hex }}
          >
            {current.word.label}
          </span>
          <span className="mt-4 text-xs text-[#57534E] font-mono-tabular">
            Épreuve {index + 1} / {total}
          </span>
        </div>
      </div>

      {/* 2x2 large thumb buttons */}
      <div className="grid grid-cols-2 gap-3 pb-safe">
        {COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => handlePick(c)}
            className={`tactile-btn min-h-[64px] rounded-2xl font-display font-bold text-lg tracking-wide flex items-center justify-center gap-2 ${c.bgClass} ${c.borderClass}`}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
};
