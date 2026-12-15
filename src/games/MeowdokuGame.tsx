import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Pencil } from 'lucide-react';
import { GameResult } from '../types/brain';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';

interface CatToken {
  num: number;
  name: string;
  accent: string;
  bg: string;
  earColor: string;
}

const CAT_TOKENS: CatToken[] = [
  { num: 1, name: 'Roux', accent: '#E14D3B', bg: '#FEE2E2', earColor: '#B33627' },
  { num: 2, name: 'Siamois', accent: '#2563EB', bg: '#DBEAFE', earColor: '#1E40AF' },
  { num: 3, name: 'Miel', accent: '#D97706', bg: '#FEF3C7', earColor: '#92400E' },
  { num: 4, name: 'Sauge', accent: '#15803D', bg: '#DCFCE7', earColor: '#14532D' },
  { num: 5, name: 'Prune', accent: '#9333EA', bg: '#F3E8FF', earColor: '#6B21A8' },
  { num: 6, name: 'Cacao', accent: '#57534E', bg: '#EFE9DE', earColor: '#1C1917' },
];

const CatBadgeSvg: React.FC<{ num: number; compact?: boolean }> = ({ num, compact = false }) => {
  const token = CAT_TOKENS[num - 1] || CAT_TOKENS[0];
  return (
    <div className="relative flex flex-col items-center justify-center leading-none">
      <svg
        viewBox="0 0 36 32"
        className={compact ? 'w-6 h-5' : 'w-7 h-6 sm:w-8 sm:h-7'}
        aria-hidden="true"
      >
        {/* Left & Right cat ears */}
        <path
          d="M6 14 L8 4 L15 10 Z"
          fill={token.bg}
          stroke={token.accent}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M30 14 L28 4 L21 10 Z"
          fill={token.bg}
          stroke={token.accent}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Cat head */}
        <ellipse
          cx="18"
          cy="19"
          rx="12"
          ry="10"
          fill={token.bg}
          stroke={token.accent}
          strokeWidth="2"
        />
        {/* Whiskers */}
        <line x1="4" y1="18" x2="9" y2="19" stroke={token.earColor} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="4" y1="22" x2="9" y2="21" stroke={token.earColor} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="32" y1="18" x2="27" y2="19" stroke={token.earColor} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="32" y1="22" x2="27" y2="21" stroke={token.earColor} strokeWidth="1.2" strokeLinecap="round" />
        {/* Eyes */}
        <circle cx="13.5" cy="17.5" r="1.4" fill={token.earColor} />
        <circle cx="22.5" cy="17.5" r="1.4" fill={token.earColor} />
        {/* Nose */}
        <path d="M16.8 20.5 L19.2 20.5 L18 22 Z" fill={token.accent} />
      </svg>
      <span
        className={`font-mono-tabular font-extrabold ${compact ? 'text-xs -mt-0.5' : 'text-xs sm:text-sm -mt-0.5'}`}
        style={{ color: token.earColor }}
      >
        {num}
      </span>
    </div>
  );
};

interface SudokuPuzzle {
  size: 4 | 6;
  boxRows: number;
  boxCols: number;
  solution: number[][];
  fixed: boolean[][];
  board: number[][];
  notes: number[][][];
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateSudoku(size: 4 | 6): SudokuPuzzle {
  const boxRows = 2;
  const boxCols = size === 4 ? 2 : 3;

  // Base valid Latin square pattern for boxRows x boxCols
  const basePattern = (r: number, c: number) =>
    (boxCols * (r % boxRows) + Math.floor(r / boxRows) + c) % size;

  const digits = shuffleArr(Array.from({ length: size }, (_, i) => i + 1));

  // Permute rows within bands and columns within stacks
  const bands = shuffleArr(Array.from({ length: size / boxRows }, (_, i) => i));
  const rowOrder: number[] = [];
  for (const b of bands) {
    const inner = shuffleArr(Array.from({ length: boxRows }, (_, i) => b * boxRows + i));
    rowOrder.push(...inner);
  }

  const stacks = shuffleArr(Array.from({ length: size / boxCols }, (_, i) => i));
  const colOrder: number[] = [];
  for (const s of stacks) {
    const inner = shuffleArr(Array.from({ length: boxCols }, (_, i) => s * boxCols + i));
    colOrder.push(...inner);
  }

  const solution = rowOrder.map((r) =>
    colOrder.map((c) => digits[basePattern(r, c)])
  );

  const totalCells = size * size;
  const blanksTarget = size === 4 ? 7 : 16;
  const allCoords: Array<[number, number]> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) allCoords.push([r, c]);
  }
  const blankSet = new Set(
    shuffleArr(allCoords)
      .slice(0, Math.min(blanksTarget, totalCells - 4))
      .map(([r, c]) => `${r},${c}`)
  );

  const fixed = solution.map((row, r) =>
    row.map((_, c) => !blankSet.has(`${r},${c}`))
  );
  const board = solution.map((row, r) =>
    row.map((val, c) => (fixed[r][c] ? val : 0))
  );
  const notes = solution.map((row) => row.map(() => [] as number[]));

  return { size, boxRows, boxCols, solution, fixed, board, notes };
}

interface MeowdokuGameProps {
  onFinish: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
}

export const MeowdokuGame: React.FC<MeowdokuGameProps> = ({
  onFinish,
  onTickTime,
}) => {
  const stages: Array<4 | 6> = [4, 6];
  const [stageIdx, setStageIdx] = useState(0);
  const [puzzle, setPuzzle] = useState<SudokuPuzzle>(() => generateSudoku(stages[0]));
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [noteMode, setNoteMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [errorCell, setErrorCell] = useState<string | null>(null);
  const [stageCleared, setStageCleared] = useState(false);
  const startRef = useRef(Date.now());

  useEffect(() => {
    const t = setInterval(() => {
      onTickTime?.(
        Date.now() - startRef.current,
        `Grille ${stageIdx + 1}/${stages.length} (${puzzle.size}×${puzzle.size})`
      );
    }, 100);
    return () => clearInterval(t);
  }, [stageIdx, stages.length, puzzle.size, onTickTime]);

  const checkSolved = (board: number[][], sol: number[][]): boolean => {
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board[r].length; c++) {
        if (board[r][c] !== sol[r][c]) return false;
      }
    }
    return true;
  };

  const handleNumberInput = (num: number) => {
    if (!selectedCell || stageCleared) return;
    const [r, c] = selectedCell;
    if (puzzle.fixed[r][c]) return;

    if (noteMode) {
      soundFx.playTap();
      setPuzzle((prev) => {
        const nextNotes = prev.notes.map((row, ri) =>
          row.map((cellNotes, ci) => {
            if (ri !== r || ci !== c) return cellNotes;
            return cellNotes.includes(num)
              ? cellNotes.filter((n) => n !== num)
              : [...cellNotes, num].sort((a, b) => a - b);
          })
        );
        return { ...prev, notes: nextNotes };
      });
      return;
    }

    const isCorrect = puzzle.solution[r][c] === num;
    if (!isCorrect) {
      soundFx.playWrong();
      setMistakes((m) => m + 1);
      setErrorCell(`${r},${c}`);
      setTimeout(() => setErrorCell(null), 450);
      return;
    }

    soundFx.playCorrect(0);
    const nextBoard = puzzle.board.map((row, ri) =>
      row.map((val, ci) => (ri === r && ci === c ? num : val))
    );
    const nextNotes = puzzle.notes.map((row, ri) =>
      row.map((cellNotes, ci) => (ri === r && ci === c ? [] : cellNotes))
    );
    setPuzzle((prev) => ({ ...prev, board: nextBoard, notes: nextNotes }));

    if (checkSolved(nextBoard, puzzle.solution)) {
      setStageCleared(true);
      soundFx.playVictory();
      setTimeout(() => {
        if (stageIdx + 1 >= stages.length) {
          const elapsed = Date.now() - startRef.current;
          const totalBlanks = 7 + 16;
          const accuracy = Math.max(0.4, 1 - mistakes / totalBlanks);
          const grade = computeSpeedGrade(elapsed / 26, accuracy);
          onFinish({
            exerciseId: 'meowdoku',
            score: Math.max(1, totalBlanks - mistakes),
            maxScore: totalBlanks,
            timeMs: elapsed,
            grade,
            summaryText: `2 grilles Miaou-doku résolues en ${(elapsed / 1000).toFixed(1)}s avec ${mistakes} erreur${mistakes > 1 ? 's' : ''}.`,
          });
        } else {
          const nextIdx = stageIdx + 1;
          setStageIdx(nextIdx);
          setPuzzle(generateSudoku(stages[nextIdx]));
          setSelectedCell(null);
          setStageCleared(false);
        }
      }, 850);
    }
  };

  const handleErase = () => {
    if (!selectedCell || stageCleared) return;
    const [r, c] = selectedCell;
    if (puzzle.fixed[r][c]) return;
    soundFx.playTap();
    setPuzzle((prev) => ({
      ...prev,
      board: prev.board.map((row, ri) =>
        row.map((val, ci) => (ri === r && ci === c ? 0 : val))
      ),
      notes: prev.notes.map((row, ri) =>
        row.map((n, ci) => (ri === r && ci === c ? [] : n))
      ),
    }));
  };

  // Count how many of each digit are left to place
  const remainingCounts = Array.from({ length: puzzle.size }, (_, idx) => {
    const n = idx + 1;
    let placed = 0;
    puzzle.board.forEach((row) =>
      row.forEach((v) => {
        if (v === n) placed++;
      })
    );
    return puzzle.size - placed;
  });

  const selectedValue = selectedCell ? puzzle.board[selectedCell[0]][selectedCell[1]] : 0;

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
        <span>
          Grille {stageIdx + 1}/{stages.length} · Format {puzzle.size}×{puzzle.size}
        </span>
        <span className="font-mono-tabular">
          Erreurs : <strong className="text-[#1C1917]">{mistakes}</strong>
        </span>
      </div>

      {/* Board */}
      <div className="my-auto py-3 flex flex-col items-center">
        <div
          className={`tactile-card rounded-3xl p-3 sm:p-4 bg-white transition-colors ${
            stageCleared ? 'bg-[#DCFCE7] border-[#15803D]' : ''
          }`}
        >
          <div
            className="grid gap-1"
            style={{
              gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
            }}
          >
            {puzzle.board.map((row, r) =>
              row.map((val, c) => {
                const isSelected = selectedCell?.[0] === r && selectedCell?.[1] === c;
                const isSameZone =
                  selectedCell !== null &&
                  (selectedCell[0] === r ||
                    selectedCell[1] === c ||
                    (Math.floor(selectedCell[0] / puzzle.boxRows) ===
                      Math.floor(r / puzzle.boxRows) &&
                      Math.floor(selectedCell[1] / puzzle.boxCols) ===
                        Math.floor(c / puzzle.boxCols)));
                const isSameVal = val !== 0 && selectedValue === val;
                const isFixed = puzzle.fixed[r][c];
                const isErr = errorCell === `${r},${c}`;
                const cellNotes = puzzle.notes[r][c];

                // Block dividers
                const rightGap =
                  (c + 1) % puzzle.boxCols === 0 && c + 1 < puzzle.size ? 'mr-1.5' : '';
                const bottomGap =
                  (r + 1) % puzzle.boxRows === 0 && r + 1 < puzzle.size ? 'mb-1.5' : '';

                const cellSize =
                  puzzle.size === 4
                    ? 'w-16 h-16 sm:w-20 sm:h-20'
                    : 'w-12 h-12 sm:w-14 sm:h-14';

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => {
                      soundFx.playTap();
                      setSelectedCell([r, c]);
                    }}
                    className={`${cellSize} ${rightGap} ${bottomGap} rounded-xl border flex items-center justify-center transition-all select-none ${
                      isErr
                        ? 'bg-[#FEE2E2] border-[#DC2626] scale-95'
                        : isSelected
                          ? 'bg-[#FFF5F3] border-2 border-[#E14D3B] shadow-sm'
                          : isSameVal
                            ? 'bg-[#FEF3C7] border-[#D97706]'
                            : isSameZone
                              ? 'bg-[#FAF7F2] border-[#E7E2D8]'
                              : isFixed
                                ? 'bg-[#F4EFE6]/80 border-[#E7E2D8]'
                                : 'bg-white border-[#E7E2D8]'
                    }`}
                  >
                    {val !== 0 ? (
                      <CatBadgeSvg num={val} compact={puzzle.size === 6} />
                    ) : cellNotes.length > 0 ? (
                      <div className="grid grid-cols-3 gap-0.5 text-[9px] font-mono-tabular text-[#57534E] leading-none p-0.5">
                        {cellNotes.map((n) => (
                          <span key={n}>{n}</span>
                        ))}
                      </div>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bottom Thumb Zone: Cat Number Buttons + Notes/Erase */}
      <div className="space-y-2.5 pb-safe">
        <div
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: puzzle.size }, (_, idx) => {
            const num = idx + 1;
            const left = remainingCounts[idx];
            return (
              <button
                key={num}
                type="button"
                disabled={left <= 0 && !noteMode}
                onClick={() => handleNumberInput(num)}
                className="tactile-btn min-h-[60px] rounded-2xl bg-white border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] flex flex-col items-center justify-center py-1 disabled:opacity-35"
              >
                <CatBadgeSvg num={num} compact />
                <span className="text-[10px] font-mono-tabular text-[#57534E]">
                  ×{Math.max(0, left)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              setNoteMode((n) => !n);
            }}
            className={`tactile-btn min-h-[48px] rounded-2xl border font-semibold text-sm flex items-center justify-center gap-2 ${
              noteMode
                ? 'bg-[#2563EB] text-white border-[#1D4ED8] shadow-[0_3px_0_#1E40AF]'
                : 'bg-white text-[#1C1917] border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8]'
            }`}
          >
            <Pencil className="w-4 h-4" />
            <span>{noteMode ? 'Notes activées' : 'Mode Notes'}</span>
          </button>
          <button
            type="button"
            onClick={handleErase}
            className="tactile-btn min-h-[48px] rounded-2xl bg-[#F4EFE6] border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] text-[#57534E] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Eraser className="w-4 h-4" />
            <span>Effacer</span>
          </button>
        </div>
      </div>
    </div>
  );
};
