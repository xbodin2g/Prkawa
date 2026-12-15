import React, { useEffect, useRef, useState } from 'react';
import { GameResult } from '../types/brain';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';

type Op = '+' | '−' | '×';

interface MissingOpItem {
  a: number;
  b: number;
  op: Op;
  result: number;
}

function generateItems(count: number): MissingOpItem[] {
  const items: MissingOpItem[] = [];
  for (let i = 0; i < count; i++) {
    const roll = Math.random();
    if (roll < 0.34) {
      const a = Math.floor(Math.random() * 20) + 4;
      const b = Math.floor(Math.random() * 19) + 2;
      // Ensure a + b !== a * b (avoid 2+2=2*2)
      items.push({ a, b, op: '+', result: a + b });
    } else if (roll < 0.68) {
      const b = Math.floor(Math.random() * 18) + 2;
      const res = Math.floor(Math.random() * 20) + 1;
      items.push({ a: b + res, b, op: '−', result: res });
    } else {
      const a = Math.floor(Math.random() * 8) + 3;
      const b = Math.floor(Math.random() * 8) + 3;
      items.push({ a, b, op: '×', result: a * b });
    }
  }
  return items;
}

interface MissingOpGameProps {
  onFinish: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
}

export const MissingOpGame: React.FC<MissingOpGameProps> = ({
  onFinish,
  onTickTime,
}) => {
  const total = 18;
  const [items] = useState<MissingOpItem[]>(() => generateItems(total));
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<'none' | 'good' | 'bad'>('none');
  const startRef = useRef(Date.now());
  const lockedRef = useRef(false);

  const current = items[index];

  useEffect(() => {
    const t = setInterval(() => {
      onTickTime?.(Date.now() - startRef.current, `${index + 1}/${total}`);
    }, 100);
    return () => clearInterval(t);
  }, [index, onTickTime]);

  const handleChoice = (op: Op) => {
    if (lockedRef.current || !current) return;
    lockedRef.current = true;

    // Also validate mathematical truth in case e.g. a - b happens to equal something else
    const actualValue =
      op === '+' ? current.a + current.b : op === '−' ? current.a - current.b : current.a * current.b;
    const isCorrect = actualValue === current.result;
    const nextScore = score + (isCorrect ? 1 : 0);

    if (isCorrect) {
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
          exerciseId: 'missing_op',
          score: nextScore,
          maxScore: total,
          timeMs: elapsed,
          grade,
          summaryText: `${nextScore}/${total} symboles retrouvés en ${(elapsed / 1000).toFixed(1)}s.`,
        });
      } else {
        setIndex((i) => i + 1);
      }
    }, isCorrect ? 150 : 320);
  };

  if (!current) return null;

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      <div className="w-full h-1.5 bg-[#E7E2D8] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#E14D3B] transition-all duration-150"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>

      <div className="my-auto py-6 flex flex-col items-center space-y-4">
        <span className="text-sm font-medium text-[#57534E]">
          Quel signe complète l’équation ?
        </span>

        <div
          className={`tactile-card w-full rounded-3xl py-10 px-5 flex items-center justify-center gap-3 font-mono-tabular text-4xl sm:text-5xl font-bold transition-colors ${
            flash === 'good'
              ? 'bg-[#DCFCE7] border-[#15803D]'
              : flash === 'bad'
                ? 'bg-[#FEE2E2] border-[#DC2626]'
                : 'bg-white'
          }`}
        >
          <span>{current.a}</span>
          <span className="w-14 h-14 rounded-2xl border-2 border-dashed border-[#E14D3B] bg-[#FAF7F2] text-[#E14D3B] flex items-center justify-center">
            {flash === 'none' ? '?' : current.op}
          </span>
          <span>{current.b}</span>
          <span className="text-[#57534E]">=</span>
          <span>{current.result}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 pb-safe">
        {(['+', '−', '×'] as Op[]).map((op) => (
          <button
            key={op}
            type="button"
            onClick={() => handleChoice(op)}
            className="tactile-btn min-h-[72px] rounded-2xl bg-white border border-[#E7E2D8] shadow-[0_4px_0_#E7E2D8] font-mono-tabular text-4xl font-bold text-[#1C1917] active:bg-[#FAF7F2] flex items-center justify-center"
          >
            {op}
          </button>
        ))}
      </div>
    </div>
  );
};
