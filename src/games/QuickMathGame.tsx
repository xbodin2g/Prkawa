import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameResult } from '../types/brain';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';
import { ThumbNumpad } from '../components/ThumbNumpad';

interface Equation {
  a: number;
  b: number;
  op: '+' | '-' | '×';
  answer: number;
}

function generateEquations(count: number): Equation[] {
  const list: Equation[] = [];
  for (let i = 0; i < count; i++) {
    const roll = Math.random();
    if (roll < 0.42) {
      const a = Math.floor(Math.random() * 25) + 3;
      const b = Math.floor(Math.random() * 25) + 2;
      list.push({ a, b, op: '+', answer: a + b });
    } else if (roll < 0.78) {
      const b = Math.floor(Math.random() * 19) + 2;
      const answer = Math.floor(Math.random() * 22) + 1;
      const a = b + answer;
      list.push({ a, b, op: '-', answer });
    } else {
      const a = Math.floor(Math.random() * 9) + 2;
      const b = Math.floor(Math.random() * 9) + 2;
      list.push({ a, b, op: '×', answer: a * b });
    }
  }
  return list;
}

interface QuickMathGameProps {
  mode: 'calc20' | 'calc100';
  onFinish: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
  embeddedInBrainTest?: boolean;
}

export const QuickMathGame: React.FC<QuickMathGameProps> = ({
  mode,
  onFinish,
  onTickTime,
  embeddedInBrainTest = false,
}) => {
  const totalQuestions = embeddedInBrainTest ? 15 : mode === 'calc20' ? 20 : 50;
  const [equations] = useState<Equation[]>(() => generateEquations(totalQuestions));
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState<'none' | 'good' | 'bad'>('none');
  const startTimeRef = useRef<number>(Date.now());
  const lockedRef = useRef(false);

  const current = equations[index];
  const nextEq = equations[index + 1];

  useEffect(() => {
    const interval = setInterval(() => {
      if (onTickTime) {
        onTickTime(Date.now() - startTimeRef.current, `${index + 1}/${totalQuestions}`);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [index, totalQuestions, onTickTime]);

  const advance = useCallback(
    (wasCorrect: boolean) => {
      lockedRef.current = true;
      const nextCorrect = correctCount + (wasCorrect ? 1 : 0);
      if (wasCorrect) {
        soundFx.playCorrect(combo);
        setCombo((c) => c + 1);
        setCorrectCount(nextCorrect);
        setFeedback('good');
      } else {
        soundFx.playWrong();
        setCombo(0);
        setFeedback('bad');
      }

      setTimeout(() => {
        setFeedback('none');
        setInput('');
        lockedRef.current = false;
        if (index + 1 >= totalQuestions) {
          const totalMs = Date.now() - startTimeRef.current;
          const accuracy = nextCorrect / totalQuestions;
          const grade = computeSpeedGrade(totalMs / totalQuestions, accuracy);
          soundFx.playVictory();
          onFinish({
            exerciseId: mode,
            score: nextCorrect,
            maxScore: totalQuestions,
            timeMs: totalMs,
            grade,
            summaryText: `${nextCorrect} bonnes réponses sur ${totalQuestions} en ${(totalMs / 1000).toFixed(1)}s (${Math.round((totalMs / totalQuestions) / 100) / 10}s / calcul).`,
          });
        } else {
          setIndex((i) => i + 1);
        }
      }, wasCorrect ? 130 : 320);
    },
    [combo, correctCount, index, mode, onFinish, totalQuestions]
  );

  const handleDigit = useCallback(
    (d: string) => {
      if (lockedRef.current || !current) return;
      const nextVal = input.length < 3 ? input + d : input;
      setInput(nextVal);
      if (Number(nextVal) === current.answer) {
        advance(true);
      }
    },
    [advance, current, input]
  );

  const handleBackspace = useCallback(() => {
    if (lockedRef.current) return;
    setInput((prev) => prev.slice(0, -1));
  }, []);

  const handleSubmit = useCallback(() => {
    if (lockedRef.current || !current || !input) return;
    advance(Number(input) === current.answer);
  }, [advance, current, input]);

  if (!current) return null;

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      {/* Progress bar */}
      <div className="w-full h-1.5 bg-[#E7E2D8] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#E14D3B] transition-all duration-150"
          style={{ width: `${((index + 1) / totalQuestions) * 100}%` }}
        />
      </div>

      {/* Play prompt zone */}
      <div className="my-auto py-4 flex flex-col items-center space-y-5">
        <div className="text-xs font-medium text-[#57534E]">
          <span>Calcul {index + 1} sur {totalQuestions}</span>
          {combo >= 3 && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="text-[#D97706] font-bold">Série ×{combo}</span>
            </>
          )}
        </div>

        <div
          className={`tactile-card w-full rounded-3xl px-6 py-7 flex flex-col items-center justify-center transition-colors duration-150 ${
            feedback === 'good'
              ? 'bg-[#DCFCE7] border-[#15803D]'
              : feedback === 'bad'
                ? 'bg-[#FEE2E2] border-[#DC2626]'
                : 'bg-white'
          }`}
        >
          <div className="font-mono-tabular text-4xl sm:text-5xl font-bold tracking-tight text-[#1C1917] flex items-center gap-3">
            <span>{current.a}</span>
            <span className="text-[#E14D3B]">{current.op}</span>
            <span>{current.b}</span>
            <span className="text-[#57534E]">=</span>
            <span
              className={`min-w-[68px] h-14 px-3 rounded-2xl border-2 flex items-center justify-center ${
                feedback === 'good'
                  ? 'border-[#15803D] text-[#15803D] bg-white'
                  : feedback === 'bad'
                    ? 'border-[#DC2626] text-[#DC2626] bg-white'
                    : 'border-[#1C1917] bg-[#FAF7F2] text-[#1C1917]'
              }`}
            >
              {feedback === 'bad' ? current.answer : input || '?'}
            </span>
          </div>

          {nextEq && (
            <div className="mt-5 text-sm font-mono-tabular text-[#57534E]/75">
              Suivant : {nextEq.a} {nextEq.op} {nextEq.b} = ?
            </div>
          )}
        </div>
      </div>

      {/* Thumb numpad */}
      <ThumbNumpad
        onDigit={handleDigit}
        onBackspace={handleBackspace}
        onSubmit={handleSubmit}
        disabled={feedback !== 'none'}
      />
    </div>
  );
};
