import React, { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { BrainAgeEntry, GameResult } from '../types/brain';
import { getBrainAgeVerdict } from '../data/doctorQuotes';
import { getTodayKey } from '../utils/storage';
import { DoctorPortrait } from './DoctorPortrait';
import { StroopGame } from '../games/StroopGame';
import { QuickMathGame } from '../games/QuickMathGame';
import { MemoryNumbersGame } from '../games/MemoryNumbersGame';
import { soundFx } from '../utils/soundFx';

interface BrainAgeTestFlowProps {
  onCompleteTest: (entry: BrainAgeEntry) => void;
  onExit: () => void;
  onTickTime?: (ms: number, progress: string) => void;
}

type Stage = 'intro' | 'stroop' | 'interlude_math' | 'math' | 'interlude_mem' | 'memory' | 'verdict';

export const BrainAgeTestFlow: React.FC<BrainAgeTestFlowProps> = ({
  onCompleteTest,
  onExit,
  onTickTime,
}) => {
  const [stage, setStage] = useState<Stage>('intro');
  const [stroopRes, setStroopRes] = useState<GameResult | null>(null);
  const [mathRes, setMathRes] = useState<GameResult | null>(null);
  const [finalAge, setFinalAge] = useState<number | null>(null);

  const computeBrainAge = (s: GameResult, m: GameResult, mem: GameResult): number => {
    const stroopAcc = s.score / Math.max(1, s.maxScore);
    const stroopAvgSec = s.timeMs / Math.max(1, s.maxScore) / 1000;
    const mathAcc = m.score / Math.max(1, m.maxScore);
    const mathAvgSec = m.timeMs / Math.max(1, m.maxScore) / 1000;
    const memAcc = mem.score / Math.max(1, mem.maxScore);

    // Ideal: stroopAcc=1 (<1.2s), mathAcc=1 (<1.5s), memAcc=1 -> 20 yrs
    let age = 20;
    age += Math.max(0, (stroopAvgSec - 1.1) * 7);
    age += (1 - stroopAcc) * 28;
    age += Math.max(0, (mathAvgSec - 1.4) * 6);
    age += (1 - mathAcc) * 26;
    age += (1 - memAcc) * 22;

    return Math.min(80, Math.max(20, Math.round(age)));
  };

  if (stage === 'intro') {
    return (
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
        <div className="my-auto tactile-card rounded-3xl p-6 space-y-5 bg-white">
          <div className="flex items-start gap-4">
            <DoctorPortrait mood="happy" size="md" />
            <div className="space-y-1">
              <div className="text-xs font-medium text-[#E14D3B]">
                Examen Officiel · 3 Épreuves
              </div>
              <h2 className="font-display text-2xl font-extrabold text-[#1C1917]">
                Test d’Âge Cérébral
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Comme sur console portable, je vais mesurer votre vitesse de traitement, votre attention et votre mémoire en 3 manches rapides.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#E7E2D8]">
            <div className="flex items-center justify-between text-sm py-1.5">
              <span className="font-semibold text-[#1C1917]">01. Couleurs Trompeuses</span>
              <span className="text-xs text-[#57534E]">Attention sélective</span>
            </div>
            <div className="flex items-center justify-between text-sm py-1.5 border-t border-[#E7E2D8]/60">
              <span className="font-semibold text-[#1C1917]">02. Calcul Rapide (15)</span>
              <span className="text-xs text-[#57534E]">Cortex préfrontal</span>
            </div>
            <div className="flex items-center justify-between text-sm py-1.5 border-t border-[#E7E2D8]/60">
              <span className="font-semibold text-[#1C1917]">03. Chiffres Éclair</span>
              <span className="text-xs text-[#57534E]">Mémoire de travail</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            setStage('stroop');
          }}
          className="tactile-btn w-full min-h-[54px] rounded-2xl bg-[#E14D3B] text-white font-semibold text-base shadow-[0_3px_0_#B33627] flex items-center justify-center gap-2 pb-safe"
        >
          <span>Commencer le test</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    );
  }

  if (stage === 'stroop') {
    return (
      <StroopGame
        embeddedInBrainTest
        onTickTime={onTickTime}
        onFinish={(res) => {
          setStroopRes(res);
          setStage('interlude_math');
        }}
      />
    );
  }

  if (stage === 'interlude_math') {
    return (
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
        <div className="my-auto tactile-card rounded-3xl p-6 flex flex-col items-center text-center space-y-4 bg-white">
          <DoctorPortrait mood="happy" size="lg" />
          <div className="text-xs font-medium text-[#57534E]">Épreuve 1 terminée · {stroopRes?.score}/{stroopRes?.maxScore}</div>
          <h3 className="font-display text-2xl font-bold text-[#1C1917]">
            Bien joué ! Place au Calcul Rapide.
          </h3>
          <p className="text-sm text-[#57534E]">
            15 opérations enchaînées. Laissez votre pouce voler sur le pavé numérique !
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            setStage('math');
          }}
          className="tactile-btn w-full min-h-[54px] rounded-2xl bg-[#E14D3B] text-white font-semibold text-base shadow-[0_3px_0_#B33627] pb-safe"
        >
          Lancer le calcul (2/3)
        </button>
      </div>
    );
  }

  if (stage === 'math') {
    return (
      <QuickMathGame
        mode="calc20"
        embeddedInBrainTest
        onTickTime={onTickTime}
        onFinish={(res) => {
          setMathRes(res);
          setStage('interlude_mem');
        }}
      />
    );
  }

  if (stage === 'interlude_mem') {
    return (
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
        <div className="my-auto tactile-card rounded-3xl p-6 flex flex-col items-center text-center space-y-4 bg-white">
          <DoctorPortrait mood="teasing" size="lg" />
          <div className="text-xs font-medium text-[#57534E]">
            Épreuve 2 terminée · {(mathRes ? mathRes.timeMs / 1000 : 0).toFixed(1)}s
          </div>
          <h3 className="font-display text-2xl font-bold text-[#1C1917]">
            Dernière ligne droite : la Mémoire Éclair !
          </h3>
          <p className="text-sm text-[#57534E]">
            Retenez les positions des chiffres et touchez-les du plus petit au plus grand.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            setStage('memory');
          }}
          className="tactile-btn w-full min-h-[54px] rounded-2xl bg-[#2563EB] text-white font-semibold text-base shadow-[0_3px_0_#1E40AF] pb-safe"
        >
          Lancer la mémoire (3/3)
        </button>
      </div>
    );
  }

  if (stage === 'memory') {
    return (
      <MemoryNumbersGame
        embeddedInBrainTest
        onTickTime={onTickTime}
        onFinish={(memRes) => {
          if (stroopRes && mathRes) {
            const age = computeBrainAge(stroopRes, mathRes, memRes);
            setFinalAge(age);
            soundFx.playVictory();
            onCompleteTest({
              date: getTodayKey(),
              timestamp: new Date().toISOString(),
              age,
              details: {
                stroopAccuracy: Math.round((stroopRes.score / stroopRes.maxScore) * 100),
                mathTimeMs: mathRes.timeMs,
                memoryLevel: memRes.score,
              },
            });
            setStage('verdict');
          }
        }}
      />
    );
  }

  // Verdict screen
  const age = finalAge ?? 25;
  const verdict = getBrainAgeVerdict(age);

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      <div className="my-auto tactile-card rounded-3xl p-6 space-y-5 bg-white text-center">
        <div className="flex justify-center">
          <DoctorPortrait mood={verdict.mood} size="lg" />
        </div>

        <div className="space-y-1">
          <div className="text-xs font-medium text-[#57534E] inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#E14D3B]" />
            <span>Verdict du Professeur Kawa</span>
          </div>
          <div className="font-mono-tabular text-6xl font-extrabold text-[#E14D3B] leading-none py-2">
            {age} <span className="text-2xl font-display font-bold text-[#1C1917]">ans</span>
          </div>
          <h2 className="font-display text-xl font-bold text-[#1C1917]">{verdict.title}</h2>
          <p className="text-sm text-[#57534E] leading-relaxed max-w-sm mx-auto">
            {verdict.comment}
          </p>
        </div>

        {/* Visual 20..80 gauge */}
        <div className="pt-3 border-t border-[#E7E2D8] space-y-1.5">
          <div className="flex justify-between text-xs font-mono-tabular text-[#57534E]">
            <span>20 ans (Optimal)</span>
            <span>50 ans</span>
            <span>80 ans</span>
          </div>
          <div className="w-full h-3 rounded-full bg-[#EFE9DE] overflow-hidden relative">
            <div
              className="h-full bg-[#E14D3B] rounded-full transition-all duration-500"
              style={{ width: `${Math.max(8, 100 - ((age - 20) / 60) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          soundFx.playTap();
          onExit();
        }}
        className="tactile-btn w-full min-h-[54px] rounded-2xl bg-[#1C1917] text-white font-semibold text-base shadow-[0_3px_0_#000000] pb-safe"
      >
        Enregistrer et retourner au bureau
      </button>
    </div>
  );
};
