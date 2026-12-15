import React, { useEffect, useRef, useState } from 'react';
import { GameResult } from '../types/brain';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';
import { ThumbNumpad } from '../components/ThumbNumpad';

interface PyramidPuzzle {
  rows: number[][]; // rows[0] is top (len 1), rows[last] is base
  editable: boolean[][];
  inputs: string[][];
}

function buildPyramid(baseSize: number): PyramidPuzzle {
  const base = Array.from({ length: baseSize }, () => Math.floor(Math.random() * 9) + 1);
  const rows: number[][] = [base];
  while (rows[0].length > 1) {
    const top = rows[0];
    const next: number[] = [];
    for (let i = 0; i < top.length - 1; i++) {
      next.push(top[i] + top[i + 1]);
    }
    rows.unshift(next);
  }
  const editable = rows.map((row, rIdx) => row.map(() => rIdx < rows.length - 1));
  const inputs = rows.map((row, rIdx) =>
    row.map((val) => (rIdx === rows.length - 1 ? String(val) : ''))
  );
  return { rows, editable, inputs };
}

interface PyramidGameProps {
  onFinish: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
}

export const PyramidGame: React.FC<PyramidGameProps> = ({
  onFinish,
  onTickTime,
}) => {
  const sizes = [3, 3, 4, 4];
  const [roundIdx, setRoundIdx] = useState(0);
  const [puzzle, setPuzzle] = useState<PyramidPuzzle>(() => buildPyramid(sizes[0]));
  const [activeCell, setActiveCell] = useState<{ r: number; c: number }>({ r: 1, c: 0 });
  const [score, setScore] = useState(0);
  const [flash, setFlash] = useState<'none' | 'good' | 'bad'>('none');
  const startRef = useRef(Date.now());

  useEffect(() => {
    const t = setInterval(() => {
      onTickTime?.(Date.now() - startRef.current, `Pyramide ${roundIdx + 1}/${sizes.length}`);
    }, 100);
    return () => clearInterval(t);
  }, [roundIdx, sizes.length, onTickTime]);

  const selectNextEmpty = (inputs: string[][], editable: boolean[][], fromR: number, fromC: number) => {
    // Search bottom-up for next empty editable cell
    for (let r = editable.length - 2; r >= 0; r--) {
      for (let c = 0; c < editable[r].length; c++) {
        if (r === fromR && c === fromC) continue;
        if (editable[r][c] && !inputs[r][c]) {
          return { r, c };
        }
      }
    }
    return null;
  };

  const handleDigit = (d: string) => {
    if (flash !== 'none') return;
    const { r, c } = activeCell;
    const currentVal = puzzle.inputs[r][c];
    if (currentVal.length >= 3) return;
    const nextVal = currentVal + d;

    const nextInputs = puzzle.inputs.map((row, ri) =>
      row.map((cell, ci) => (ri === r && ci === c ? nextVal : cell))
    );
    setPuzzle((p) => ({ ...p, inputs: nextInputs }));

    // Auto-advance cell if it matches target value
    if (Number(nextVal) === puzzle.rows[r][c]) {
      soundFx.playCorrect(0);
      const nextTarget = selectNextEmpty(nextInputs, puzzle.editable, r, c);
      if (nextTarget) {
        setActiveCell(nextTarget);
      } else {
        // Whole pyramid completed!
        validateFullPyramid(nextInputs);
      }
    }
  };

  const handleBackspace = () => {
    if (flash !== 'none') return;
    const { r, c } = activeCell;
    setPuzzle((p) => ({
      ...p,
      inputs: p.inputs.map((row, ri) =>
        row.map((cell, ci) => (ri === r && ci === c ? cell.slice(0, -1) : cell))
      ),
    }));
  };

  const validateFullPyramid = (inputsToCheck = puzzle.inputs) => {
    let allCorrect = true;
    for (let r = 0; r < puzzle.rows.length - 1; r++) {
      for (let c = 0; c < puzzle.rows[r].length; c++) {
        if (Number(inputsToCheck[r][c]) !== puzzle.rows[r][c]) {
          allCorrect = false;
        }
      }
    }
    const nextScore = score + (allCorrect ? 1 : 0);
    if (allCorrect) {
      soundFx.playCorrect(2);
      setScore(nextScore);
      setFlash('good');
    } else {
      soundFx.playWrong();
      setFlash('bad');
    }

    setTimeout(() => {
      setFlash('none');
      if (roundIdx + 1 >= sizes.length) {
        const elapsed = Date.now() - startRef.current;
        const grade = computeSpeedGrade(elapsed / (sizes.length * 4), nextScore / sizes.length);
        soundFx.playVictory();
        onFinish({
          exerciseId: 'pyramid',
          score: nextScore,
          maxScore: sizes.length,
          timeMs: elapsed,
          grade,
          summaryText: `${nextScore}/${sizes.length} pyramides additives résolues en ${(elapsed / 1000).toFixed(1)}s.`,
        });
      } else {
        const nextIdx = roundIdx + 1;
        const nextP = buildPyramid(sizes[nextIdx]);
        setRoundIdx(nextIdx);
        setPuzzle(nextP);
        setActiveCell({ r: nextP.rows.length - 2, c: 0 });
      }
    }, 550);
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
        <span>Pyramide {roundIdx + 1} sur {sizes.length}</span>
        <span>Chaque case = somme des 2 en dessous</span>
      </div>

      <div className="my-auto py-3">
        <div
          className={`tactile-card rounded-3xl p-4 sm:p-6 flex flex-col items-center gap-2 transition-colors ${
            flash === 'good'
              ? 'bg-[#DCFCE7] border-[#15803D]'
              : flash === 'bad'
                ? 'bg-[#FEE2E2] border-[#DC2626]'
                : 'bg-white'
          }`}
        >
          {puzzle.rows.map((row, rIdx) => (
            <div key={rIdx} className="flex items-center justify-center gap-2">
              {row.map((val, cIdx) => {
                const isEditable = puzzle.editable[rIdx][cIdx];
                const isActive = activeCell.r === rIdx && activeCell.c === cIdx;
                const display = isEditable ? puzzle.inputs[rIdx][cIdx] || '?' : String(val);

                return (
                  <button
                    key={`${rIdx}-${cIdx}`}
                    type="button"
                    disabled={!isEditable}
                    onClick={() => {
                      soundFx.playTap();
                      setActiveCell({ r: rIdx, c: cIdx });
                    }}
                    className={`w-14 h-12 sm:w-16 sm:h-13 rounded-xl font-mono-tabular text-xl font-bold flex items-center justify-center transition-all ${
                      !isEditable
                        ? 'bg-[#F4EFE6] text-[#1C1917] border border-[#E7E2D8]'
                        : isActive
                          ? 'bg-[#FAF7F2] text-[#E14D3B] border-2 border-[#E14D3B] shadow-sm'
                          : 'bg-white text-[#1C1917] border border-[#D6CFC2]'
                    }`}
                  >
                    {display}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <ThumbNumpad
        onDigit={handleDigit}
        onBackspace={handleBackspace}
        onSubmit={() => validateFullPyramid()}
        disabled={flash !== 'none'}
      />
    </div>
  );
};
