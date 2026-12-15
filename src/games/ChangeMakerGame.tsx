import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Check } from 'lucide-react';
import { GameResult } from '../types/brain';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';

interface ChangeRound {
  item: string;
  priceCents: number;
  paidCents: number;
  changeCents: number;
}

const ITEMS = [
  'Espresso & Croissant',
  'Carnet à carreaux',
  'Baguette & Fromage',
  'Vinyle d’occasion',
  'Bouquet du marché',
  'Stylo plume',
  'Jus d’orange pressé',
  'Part de tarte tatin',
];

const DENOMINATIONS = [
  { cents: 200, label: '2 €', kind: 'coin' },
  { cents: 100, label: '1 €', kind: 'coin' },
  { cents: 50, label: '50 c', kind: 'coin' },
  { cents: 20, label: '20 c', kind: 'coin' },
  { cents: 10, label: '10 c', kind: 'coin' },
  { cents: 5, label: '5 c', kind: 'coin' },
];

function generateChangeRounds(count: number): ChangeRound[] {
  const paidPool = [200, 500, 500, 1000];
  const rounds: ChangeRound[] = [];
  for (let i = 0; i < count; i++) {
    const paid = paidPool[Math.floor(Math.random() * paidPool.length)];
    // Change between 15c and 485c in multiples of 5c
    const maxChangeSteps = Math.min(85, Math.floor((paid - 50) / 5));
    const changeCents = (Math.floor(Math.random() * maxChangeSteps) + 3) * 5;
    const priceCents = paid - changeCents;
    rounds.push({
      item: ITEMS[i % ITEMS.length],
      priceCents,
      paidCents: paid,
      changeCents,
    });
  }
  return rounds;
}

function formatEuro(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',') + ' €';
}

interface ChangeMakerGameProps {
  onFinish: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
}

export const ChangeMakerGame: React.FC<ChangeMakerGameProps> = ({
  onFinish,
  onTickTime,
}) => {
  const total = 7;
  const [rounds] = useState<ChangeRound[]>(() => generateChangeRounds(total));
  const [index, setIndex] = useState(0);
  const [trayCents, setTrayCents] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<'none' | 'good' | 'bad'>('none');
  const startRef = useRef(Date.now());

  const current = rounds[index];

  useEffect(() => {
    const t = setInterval(() => {
      onTickTime?.(Date.now() - startRef.current, `Client ${index + 1}/${total}`);
    }, 100);
    return () => clearInterval(t);
  }, [index, onTickTime]);

  const handleAddCoin = (cents: number) => {
    if (feedback !== 'none') return;
    soundFx.playTap();
    setTrayCents((t) => t + cents);
  };

  const handleValidate = () => {
    if (feedback !== 'none' || !current) return;
    const ok = trayCents === current.changeCents;
    const nextScore = score + (ok ? 1 : 0);

    if (ok) {
      soundFx.playCorrect(nextScore);
      setScore(nextScore);
      setFeedback('good');
    } else {
      soundFx.playWrong();
      setFeedback('bad');
    }

    setTimeout(() => {
      setFeedback('none');
      setTrayCents(0);
      if (index + 1 >= total) {
        const elapsed = Date.now() - startRef.current;
        const grade = computeSpeedGrade(elapsed / (total * 2.5), nextScore / total);
        soundFx.playVictory();
        onFinish({
          exerciseId: 'change_maker',
          score: nextScore,
          maxScore: total,
          timeMs: elapsed,
          grade,
          summaryText: `${nextScore}/${total} rendus de monnaie exacts en ${(elapsed / 1000).toFixed(1)}s.`,
        });
      } else {
        setIndex((i) => i + 1);
      }
    }, ok ? 400 : 950);
  };

  if (!current) return null;

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      <div className="w-full h-1.5 bg-[#E7E2D8] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#D97706] transition-all duration-150"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>

      <div className="my-auto py-3 space-y-4">
        <div
          className={`tactile-card rounded-3xl p-5 space-y-4 transition-colors ${
            feedback === 'good'
              ? 'bg-[#DCFCE7] border-[#15803D]'
              : feedback === 'bad'
                ? 'bg-[#FEE2E2] border-[#DC2626]'
                : 'bg-white'
          }`}
        >
          <div className="text-xs font-medium text-[#57534E]">
            Client {index + 1} sur {total} · {current.item}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#FAF7F2] rounded-2xl p-3 border border-[#E7E2D8]">
              <div className="text-xs text-[#57534E]">Prix à payer</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#1C1917] mt-0.5">
                {formatEuro(current.priceCents)}
              </div>
            </div>
            <div className="bg-[#FAF7F2] rounded-2xl p-3 border border-[#E7E2D8]">
              <div className="text-xs text-[#57534E]">Billet donné</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#2563EB] mt-0.5">
                {formatEuro(current.paidCents)}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E7E2D8] flex items-center justify-between">
            <span className="text-sm font-medium text-[#57534E]">Votre plateau :</span>
            <span className="font-mono-tabular text-3xl font-bold text-[#1C1917]">
              {feedback === 'bad'
                ? `Fallait ${formatEuro(current.changeCents)}`
                : formatEuro(trayCents)}
            </span>
          </div>
        </div>
      </div>

      {/* Tactile Euro Coins + Actions in Thumb Zone */}
      <div className="space-y-3 pb-safe">
        <div className="grid grid-cols-3 gap-2.5">
          {DENOMINATIONS.map((d) => (
            <button
              key={d.cents}
              type="button"
              onClick={() => handleAddCoin(d.cents)}
              className="tactile-btn min-h-[56px] rounded-2xl bg-white border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] font-mono-tabular text-lg font-bold text-[#1C1917] active:bg-[#FAF7F2] flex items-center justify-center"
            >
              +{d.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              setTrayCents(0);
            }}
            className="tactile-btn min-h-[52px] rounded-2xl bg-[#F4EFE6] border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] text-[#57534E] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Vider</span>
          </button>
          <button
            type="button"
            onClick={handleValidate}
            className="tactile-btn min-h-[52px] rounded-2xl bg-[#E14D3B] text-white shadow-[0_3px_0_#B33627] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Check className="w-5 h-5" />
            <span>Rendre la monnaie</span>
          </button>
        </div>
      </div>
    </div>
  );
};
