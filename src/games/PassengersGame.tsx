import React, { useEffect, useRef, useState } from 'react';
import { Bus, UserPlus, UserMinus } from 'lucide-react';
import { GameResult } from '../types/brain';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';
import { ThumbNumpad } from '../components/ThumbNumpad';

interface Wave {
  delta: number; // +N boarding, -N exiting
  label: string;
}

interface PassengerRound {
  initial: number;
  waves: Wave[];
  answer: number;
}

function generateRound(roundIndex: number): PassengerRound {
  const initial = Math.floor(Math.random() * 5) + 3; // 3..7
  let current = initial;
  const waveCount = 3 + Math.min(roundIndex, 3); // 3 to 6 waves
  const waves: Wave[] = [];

  for (let i = 0; i < waveCount; i++) {
    const canExit = current >= 2;
    const isBoarding = !canExit || Math.random() < 0.55;
    if (isBoarding) {
      const n = Math.floor(Math.random() * 4) + 1;
      current += n;
      waves.push({ delta: n, label: `+${n} montent` });
    } else {
      const maxExit = Math.min(current - 1, 4);
      const n = Math.floor(Math.random() * maxExit) + 1;
      current -= n;
      waves.push({ delta: -n, label: `−${n} descendent` });
    }
  }
  return { initial, waves, answer: current };
}

interface PassengersGameProps {
  onFinish: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
}

export const PassengersGame: React.FC<PassengersGameProps> = ({
  onFinish,
  onTickTime,
}) => {
  const totalRounds = 5;
  const [roundIdx, setRoundIdx] = useState(0);
  const [round, setRound] = useState<PassengerRound>(() => generateRound(0));
  const [stepIdx, setStepIdx] = useState(-1); // -1 = initial, 0..waves-1 = wave, waves = answer
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<'none' | 'good' | 'bad'>('none');
  const startRef = useRef(Date.now());

  useEffect(() => {
    const t = setInterval(() => {
      onTickTime?.(Date.now() - startRef.current, `Trajet ${roundIdx + 1}/${totalRounds}`);
    }, 100);
    return () => clearInterval(t);
  }, [roundIdx, onTickTime]);

  useEffect(() => {
    if (stepIdx >= round.waves.length) return;
    const delay = stepIdx === -1 ? 1500 : 1250;
    const timer = setTimeout(() => {
      soundFx.playTap();
      setStepIdx((s) => s + 1);
    }, delay);
    return () => clearTimeout(timer);
  }, [stepIdx, round]);

  const answering = stepIdx >= round.waves.length;
  const activeWave = stepIdx >= 0 && stepIdx < round.waves.length ? round.waves[stepIdx] : null;

  const handleSubmit = () => {
    if (!answering || !input || feedback !== 'none') return;
    const ok = Number(input) === round.answer;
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
      setInput('');
      if (roundIdx + 1 >= totalRounds) {
        const elapsed = Date.now() - startRef.current;
        const grade = computeSpeedGrade(elapsed / (totalRounds * 3), nextScore / totalRounds);
        soundFx.playVictory();
        onFinish({
          exerciseId: 'passengers',
          score: nextScore,
          maxScore: totalRounds,
          timeMs: elapsed,
          grade,
          summaryText: `${nextScore}/${totalRounds} trajets comptés sans perdre le fil !`,
        });
      } else {
        const nextIdx = roundIdx + 1;
        setRoundIdx(nextIdx);
        setRound(generateRound(nextIdx));
        setStepIdx(-1);
      }
    }, 900);
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
        <span>Trajet {roundIdx + 1} sur {totalRounds}</span>
        <span>Score : {score}/{roundIdx + (feedback !== 'none' ? 1 : 0)}</span>
      </div>

      <div className="my-auto py-4 space-y-5">
        <div
          className={`tactile-card rounded-3xl p-6 text-center transition-colors ${
            feedback === 'good'
              ? 'bg-[#DCFCE7] border-[#15803D]'
              : feedback === 'bad'
                ? 'bg-[#FEE2E2] border-[#DC2626]'
                : 'bg-white'
          }`}
        >
          <div className="w-16 h-16 rounded-2xl bg-[#FAF7F2] border border-[#E7E2D8] mx-auto flex items-center justify-center text-[#E14D3B] mb-4">
            <Bus className="w-8 h-8" />
          </div>

          {stepIdx === -1 && (
            <div className="space-y-1">
              <div className="text-xs font-medium text-[#57534E]">Au départ</div>
              <div className="font-mono-tabular text-4xl font-bold text-[#1C1917]">
                {round.initial} passagers
              </div>
              <div className="text-xs text-[#57534E] pt-1">Gardez ce nombre en tête…</div>
            </div>
          )}

          {activeWave && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#57534E]">
                Arrêt {stepIdx + 1} / {round.waves.length}
              </div>
              <div
                className={`inline-flex items-center gap-2 font-mono-tabular text-3xl sm:text-4xl font-bold ${
                  activeWave.delta > 0 ? 'text-[#15803D]' : 'text-[#E14D3B]'
                }`}
              >
                {activeWave.delta > 0 ? (
                  <UserPlus className="w-7 h-7" />
                ) : (
                  <UserMinus className="w-7 h-7" />
                )}
                <span>{activeWave.label}</span>
              </div>
            </div>
          )}

          {answering && (
            <div className="space-y-3">
              <div className="text-sm font-semibold text-[#1C1917]">
                Terminus ! Combien reste-t-il de passagers ?
              </div>
              <div className="font-mono-tabular text-4xl font-bold text-[#1C1917] h-14 flex items-center justify-center">
                {feedback === 'bad' ? `Réponse : ${round.answer}` : input || '?'}
              </div>
            </div>
          )}
        </div>
      </div>

      {answering ? (
        <ThumbNumpad
          onDigit={(d) => setInput((p) => (p.length < 2 ? p + d : p))}
          onBackspace={() => setInput((p) => p.slice(0, -1))}
          onSubmit={handleSubmit}
          disabled={feedback !== 'none'}
        />
      ) : (
        <div className="h-[244px] flex items-center justify-center text-sm text-[#57534E] pb-safe">
          Observez bien les arrêts du bus…
        </div>
      )}
    </div>
  );
};
