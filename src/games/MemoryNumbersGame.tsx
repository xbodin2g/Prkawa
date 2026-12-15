import React, { useEffect, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { GameResult } from '../types/brain';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';

interface CardSlot {
  slotIndex: number;
  number: number | null; // null = empty cell
  revealed: boolean;
  found: boolean;
}

function buildRoundGrid(count: number): CardSlot[] {
  const totalCells = 12; // 3 cols x 4 rows (ergonomic on portrait phone!)
  const chosenPositions = new Set<number>();
  while (chosenPositions.size < count) {
    chosenPositions.add(Math.floor(Math.random() * totalCells));
  }
  const positions = Array.from(chosenPositions);
  const slots: CardSlot[] = Array.from({ length: totalCells }, (_, i) => ({
    slotIndex: i,
    number: null,
    revealed: false,
    found: false,
  }));
  positions.forEach((pos, idx) => {
    slots[pos] = {
      slotIndex: pos,
      number: idx + 1,
      revealed: true,
      found: false,
    };
  });
  return slots;
}

interface MemoryNumbersGameProps {
  onFinish: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
  embeddedInBrainTest?: boolean;
}

export const MemoryNumbersGame: React.FC<MemoryNumbersGameProps> = ({
  onFinish,
  onTickTime,
  embeddedInBrainTest = false,
}) => {
  const roundCounts = embeddedInBrainTest ? [4, 5, 6, 7] : [4, 5, 6, 7, 8, 9];
  const [roundIdx, setRoundIdx] = useState(0);
  const [cards, setCards] = useState<CardSlot[]>(() => buildRoundGrid(roundCounts[0]));
  const [phase, setPhase] = useState<'memorize' | 'recall' | 'feedback'>('memorize');
  const [nextExpected, setNextExpected] = useState(1);
  const [roundsWon, setRoundsWon] = useState(0);
  const [mistakeSlot, setMistakeSlot] = useState<number | null>(null);
  const startRef = useRef(Date.now());

  const currentCount = roundCounts[roundIdx];

  useEffect(() => {
    const t = setInterval(() => {
      onTickTime?.(Date.now() - startRef.current, `Manche ${roundIdx + 1}/${roundCounts.length}`);
    }, 100);
    return () => clearInterval(t);
  }, [roundIdx, roundCounts.length, onTickTime]);

  useEffect(() => {
    if (phase !== 'memorize') return;
    const studyMs = Math.max(1500, currentCount * 380);
    const timer = setTimeout(() => {
      setCards((prev) => prev.map((c) => ({ ...c, revealed: false })));
      setPhase('recall');
    }, studyMs);
    return () => clearTimeout(timer);
  }, [phase, currentCount, roundIdx]);

  const finishOrNext = (wonThisRound: boolean) => {
    const updatedWon = roundsWon + (wonThisRound ? 1 : 0);
    setRoundsWon(updatedWon);
    setPhase('feedback');

    setTimeout(() => {
      if (roundIdx + 1 >= roundCounts.length) {
        const elapsed = Date.now() - startRef.current;
        const accuracy = updatedWon / roundCounts.length;
        const grade = computeSpeedGrade(elapsed / (roundCounts.length * 2), accuracy);
        soundFx.playVictory();
        onFinish({
          exerciseId: 'memory_numbers',
          score: updatedWon,
          maxScore: roundCounts.length,
          timeMs: elapsed,
          grade,
          summaryText: `${updatedWon}/${roundCounts.length} séries mémorisées jusqu'à ${roundCounts[roundCounts.length - 1]} chiffres !`,
        });
      } else {
        const nextIdx = roundIdx + 1;
        setRoundIdx(nextIdx);
        setCards(buildRoundGrid(roundCounts[nextIdx]));
        setNextExpected(1);
        setMistakeSlot(null);
        setPhase('memorize');
      }
    }, 700);
  };

  const handleCardTap = (slot: CardSlot) => {
    if (phase !== 'recall' || slot.number === null || slot.found) return;

    if (slot.number === nextExpected) {
      soundFx.playCorrect(nextExpected - 1);
      const updated = cards.map((c) =>
        c.slotIndex === slot.slotIndex ? { ...c, revealed: true, found: true } : c
      );
      setCards(updated);
      if (nextExpected === currentCount) {
        finishOrNext(true);
      } else {
        setNextExpected((n) => n + 1);
      }
    } else {
      soundFx.playWrong();
      setMistakeSlot(slot.slotIndex);
      setCards((prev) => prev.map((c) => (c.number !== null ? { ...c, revealed: true } : c)));
      finishOrNext(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
        <span>Manche {roundIdx + 1} sur {roundCounts.length}</span>
        <span>{currentCount} chiffres à retenir</span>
      </div>

      <div className="my-auto py-3 space-y-4">
        <div className="text-center h-7 flex items-center justify-center">
          {phase === 'memorize' && (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
              <Eye className="w-4 h-4" /> Mémorisez les positions…
            </span>
          )}
          {phase === 'recall' && (
            <span className="text-sm font-semibold text-[#1C1917]">
              Touchez le chiffre <span className="font-mono-tabular text-[#E14D3B] text-base font-bold">{nextExpected}</span>
            </span>
          )}
          {phase === 'feedback' && (
            <span className={`text-sm font-bold ${mistakeSlot === null ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>
              {mistakeSlot === null ? 'Parfait ! Suite au niveau suivant…' : 'Oups ! Voici où étaient les cartes.'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
          {cards.map((slot) => {
            if (slot.number === null) {
              return <div key={slot.slotIndex} className="aspect-square rounded-2xl bg-[#EFE9DE]/40 border border-dashed border-[#E7E2D8]" />;
            }
            const showNumber = slot.revealed || slot.found;
            const isMistake = mistakeSlot === slot.slotIndex;

            return (
              <button
                key={slot.slotIndex}
                type="button"
                disabled={phase !== 'recall' || slot.found}
                onClick={() => handleCardTap(slot)}
                className={`tactile-btn aspect-square rounded-2xl font-mono-tabular text-3xl font-bold flex items-center justify-center transition-all ${
                  isMistake
                    ? 'bg-[#FEE2E2] border-2 border-[#DC2626] text-[#DC2626]'
                    : slot.found
                      ? 'bg-[#DCFCE7] border-2 border-[#15803D] text-[#15803D]'
                      : showNumber
                        ? 'bg-white border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] text-[#1C1917]'
                        : 'bg-[#2563EB] border border-[#1D4ED8] shadow-[0_4px_0_#1E40AF] text-white'
                }`}
              >
                {showNumber ? slot.number : '?'}
              </button>
            );
          })}
        </div>
      </div>

      <div className="text-center text-xs text-[#57534E] pb-safe">
        {phase === 'memorize'
          ? 'Les cartes vont se retourner automatiquement.'
          : 'Touchez les cartes face cachée de 1 jusqu’à ' + currentCount + '.'}
      </div>
    </div>
  );
};
