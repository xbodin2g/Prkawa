import React, { useEffect, useRef, useState } from 'react';
import { Check, Eye } from 'lucide-react';
import { GameResult } from '../types/brain';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';

const WORD_POOL = [
  'Boussole', 'Abricot', 'Lanterne', 'Violon', 'Caramel', 'Télescope',
  'Montagne', 'Écureuil', 'Parapluie', 'Crayon', 'Horloge', 'Cerise',
  'Navire', 'Écharpe', 'Papillon', 'Fromage', 'Tambour', 'Nuage',
  'Jardin', 'Fauteuil', 'Bougie', 'Valise', 'Cactus', 'Rivière',
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface MemoryWordsGameProps {
  onFinish: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
}

export const MemoryWordsGame: React.FC<MemoryWordsGameProps> = ({
  onFinish,
  onTickTime,
}) => {
  const targetCount = 8;
  const [targets] = useState<string[]>(() => shuffle(WORD_POOL).slice(0, targetCount));
  // Build deterministic 16 words containing all 8 targets + 8 distractors
  const [allOptions] = useState<string[]>(() => {
    const rest = shuffle(WORD_POOL.filter((w) => !targets.includes(w))).slice(0, 8);
    return shuffle([...targets, ...rest]);
  });

  const [phase, setPhase] = useState<'memorize' | 'recall'>('memorize');
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [selected, setSelected] = useState<string[]>([]);
  const startRef = useRef(Date.now());

  useEffect(() => {
    const t = setInterval(() => {
      onTickTime?.(
        Date.now() - startRef.current,
        phase === 'memorize' ? 'Mémorisation' : `${selected.length}/${targetCount}`
      );
    }, 100);
    return () => clearInterval(t);
  }, [phase, selected.length, onTickTime]);

  useEffect(() => {
    if (phase !== 'memorize') return;
    if (secondsLeft <= 0) {
      setPhase('recall');
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, secondsLeft]);

  const toggleWord = (word: string) => {
    soundFx.playTap();
    setSelected((prev) => {
      if (prev.includes(word)) return prev.filter((w) => w !== word);
      if (prev.length >= targetCount) return prev;
      return [...prev, word];
    });
  };

  const handleValidate = () => {
    const hits = selected.filter((w) => targets.includes(w)).length;
    const elapsed = Date.now() - startRef.current;
    const grade = computeSpeedGrade(elapsed / (targetCount * 2.5), hits / targetCount);
    soundFx.playVictory();
    onFinish({
      exerciseId: 'memory_words',
      score: hits,
      maxScore: targetCount,
      timeMs: elapsed,
      grade,
      summaryText: `Vous avez retrouvé ${hits} mots sur ${targetCount} (${targets.slice(0, 4).join(', ')}…).`,
    });
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      {phase === 'memorize' ? (
        <>
          <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
            <span className="inline-flex items-center gap-1.5 text-[#2563EB] font-semibold">
              <Eye className="w-4 h-4" /> Retenez ces 8 mots
            </span>
            <span className="font-mono-tabular font-bold text-[#E14D3B]">
              {secondsLeft}s restantes
            </span>
          </div>

          <div className="my-auto py-4">
            <div className="grid grid-cols-2 gap-3">
              {targets.map((w, i) => (
                <div
                  key={w}
                  className="tactile-card rounded-2xl px-4 py-4 flex items-center gap-3 bg-white"
                >
                  <span className="font-mono-tabular text-xs font-bold text-[#57534E]">
                    0{i + 1}
                  </span>
                  <span className="font-display font-bold text-lg text-[#1C1917]">{w}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              setPhase('recall');
            }}
            className="tactile-btn w-full min-h-[52px] rounded-2xl bg-[#1C1917] text-white font-semibold text-sm shadow-[0_3px_0_#000000] pb-safe"
          >
            Je les connais, passer au test !
          </button>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
            <span>Touchez les 8 mots de la liste précédente</span>
            <span className="font-mono-tabular font-bold text-[#1C1917]">
              {selected.length} / {targetCount}
            </span>
          </div>

          <div className="my-auto py-3">
            <div className="grid grid-cols-2 gap-2.5">
              {allOptions.map((w) => {
                const active = selected.includes(w);
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => toggleWord(w)}
                    className={`tactile-btn min-h-[48px] rounded-2xl px-3 font-semibold text-sm transition-colors flex items-center justify-between ${
                      active
                        ? 'bg-[#2563EB] text-white border border-[#1D4ED8] shadow-[0_3px_0_#1E40AF]'
                        : 'bg-white text-[#1C1917] border border-[#E7E2D8] shadow-[0_2px_0_#E7E2D8]'
                    }`}
                  >
                    <span className="truncate">{w}</span>
                    {active && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={selected.length === 0}
            onClick={handleValidate}
            className="tactile-btn w-full min-h-[52px] rounded-2xl bg-[#E14D3B] text-white font-semibold text-sm shadow-[0_3px_0_#B33627] disabled:opacity-45 pb-safe flex items-center justify-center gap-2"
          >
            <Check className="w-5 h-5" />
            <span>Valider mes {selected.length} mots</span>
          </button>
        </>
      )}
    </div>
  );
};
