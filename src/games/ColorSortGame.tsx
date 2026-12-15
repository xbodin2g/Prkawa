import React, { useEffect, useRef, useState } from 'react';
import { Plus, RotateCcw, Undo2 } from 'lucide-react';
import { GameResult } from '../types/brain';
import { computeSpeedGrade } from '../utils/storage';
import { soundFx } from '../utils/soundFx';

interface LiquidTheme {
  id: number;
  label: string;
  fill: string;
  shade: string;
  symbol: string;
}

const LIQUIDS: LiquidTheme[] = [
  { id: 0, label: 'Corail', fill: '#E14D3B', shade: '#B33627', symbol: '●' },
  { id: 1, label: 'Cobalt', fill: '#2563EB', shade: '#1D4ED8', symbol: '▲' },
  { id: 2, label: 'Miel', fill: '#F59E0B', shade: '#D97706', symbol: '★' },
  { id: 3, label: 'Menthe', fill: '#16A34A', shade: '#15803D', symbol: '■' },
  { id: 4, label: 'Prune', fill: '#9333EA', shade: '#7E22CE', symbol: '◆' },
  { id: 5, label: 'Lagon', fill: '#0D9488', shade: '#0F766E', symbol: '✚' },
];

const CAPACITY = 4;

function isTubeComplete(tube: number[]): boolean {
  return tube.length === CAPACITY && tube.every((c) => c === tube[0]);
}

function isBoardSolved(tubes: number[][]): boolean {
  return tubes.every((t) => t.length === 0 || isTubeComplete(t));
}

function isUniform(tube: number[]): boolean {
  return tube.length > 0 && tube.every((c) => c === tube[0]);
}

function canPour(from: number[], to: number[]): boolean {
  if (from.length === 0 || to.length >= CAPACITY) return false;
  if (isTubeComplete(from)) return false;
  if (to.length === 0) return !isUniform(from); // pointless to move uniform stack to empty tube
  return from[from.length - 1] === to[to.length - 1];
}

function applyPour(tubes: number[][], fromIdx: number, toIdx: number): number[][] {
  const next = tubes.map((t) => [...t]);
  const src = next[fromIdx];
  const dst = next[toIdx];
  const color = src[src.length - 1];
  while (src.length > 0 && src[src.length - 1] === color && dst.length < CAPACITY) {
    dst.push(src.pop()!);
  }
  return next;
}

function isSolvable(initial: number[][]): boolean {
  const visited = new Set<string>();
  let steps = 0;
  const maxSteps = 2500;

  function dfs(state: number[][]): boolean {
    if (isBoardSolved(state)) return true;
    if (++steps > maxSteps) return false;

    const key = state
      .map((t) => t.join(','))
      .sort()
      .join('|');
    if (visited.has(key)) return false;
    visited.add(key);

    let usedEmpty = false;
    for (let i = 0; i < state.length; i++) {
      if (state[i].length === 0 || isTubeComplete(state[i])) continue;
      for (let j = 0; j < state.length; j++) {
        if (i === j) continue;
        if (state[j].length === 0) {
          if (usedEmpty) continue;
          if (!canPour(state[i], state[j])) continue;
          usedEmpty = true;
        } else if (!canPour(state[i], state[j])) {
          continue;
        }
        if (dfs(applyPour(state, i, j))) return true;
      }
    }
    return false;
  }

  return dfs(initial);
}

function generateLevel(numColors: number): number[][] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const pool: number[] = [];
    for (let c = 0; c < numColors; c++) {
      for (let k = 0; k < CAPACITY; k++) pool.push(c);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const tubes: number[][] = [];
    for (let c = 0; c < numColors; c++) {
      tubes.push(pool.slice(c * CAPACITY, (c + 1) * CAPACITY));
    }
    tubes.push([], []);

    const hasPreSolved = tubes.some((t) => isTubeComplete(t));
    if (!hasPreSolved && isSolvable(tubes)) {
      return tubes;
    }
  }

  // Deterministic fallback solvable layout
  const fallback: number[][] = [];
  for (let c = 0; c < numColors; c++) {
    fallback.push([c, (c + 1) % numColors, (c + 2) % numColors, c]);
  }
  fallback.push([], []);
  return fallback;
}

interface ColorSortGameProps {
  onFinish: (result: GameResult) => void;
  onTickTime?: (ms: number, progress: string) => void;
}

export const ColorSortGame: React.FC<ColorSortGameProps> = ({
  onFinish,
  onTickTime,
}) => {
  const stageColors = [4, 5, 6];
  const [stageIdx, setStageIdx] = useState(0);
  const [initialBoard, setInitialBoard] = useState<number[][]>(() => generateLevel(stageColors[0]));
  const [tubes, setTubes] = useState<number[][]>(() => initialBoard.map((t) => [...t]));
  const [undoStack, setUndoStack] = useState<number[][][]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [movesCount, setMovesCount] = useState(0);
  const [extraUsed, setExtraUsed] = useState(false);
  const [stageCleared, setStageCleared] = useState(false);
  const startRef = useRef(Date.now());

  useEffect(() => {
    const t = setInterval(() => {
      onTickTime?.(
        Date.now() - startRef.current,
        `Fiole ${stageIdx + 1}/${stageColors.length}`
      );
    }, 100);
    return () => clearInterval(t);
  }, [stageIdx, stageColors.length, onTickTime]);

  const handleTubeTap = (idx: number) => {
    if (stageCleared) return;

    if (selectedIdx === null) {
      if (tubes[idx].length === 0 || isTubeComplete(tubes[idx])) return;
      soundFx.playTap();
      setSelectedIdx(idx);
      return;
    }

    if (selectedIdx === idx) {
      soundFx.playTap();
      setSelectedIdx(null);
      return;
    }

    const src = tubes[selectedIdx];
    const dst = tubes[idx];
    const valid =
      src.length > 0 &&
      dst.length < CAPACITY &&
      (dst.length === 0 || dst[dst.length - 1] === src[src.length - 1]);

    if (!valid) {
      // Switch selection cleanly if tapped another non-empty tube, else error buzz
      if (dst.length > 0 && !isTubeComplete(dst)) {
        soundFx.playTap();
        setSelectedIdx(idx);
      } else {
        soundFx.playWrong();
        setSelectedIdx(null);
      }
      return;
    }

    const nextBoard = applyPour(tubes, selectedIdx, idx);
    setUndoStack((prev) => [...prev, tubes.map((t) => [...t])]);
    setTubes(nextBoard);
    setSelectedIdx(null);
    setMovesCount((m) => m + 1);

    if (isTubeComplete(nextBoard[idx])) {
      soundFx.playCorrect(2);
    } else {
      soundFx.playTap();
    }

    if (isBoardSolved(nextBoard)) {
      setStageCleared(true);
      soundFx.playVictory();
      setTimeout(() => {
        if (stageIdx + 1 >= stageColors.length) {
          const elapsed = Date.now() - startRef.current;
          const accuracy = extraUsed ? 0.85 : 1;
          const grade = computeSpeedGrade(elapsed / 32, accuracy);
          onFinish({
            exerciseId: 'color_sort',
            score: stageColors.length,
            maxScore: stageColors.length,
            timeMs: elapsed,
            grade,
            summaryText: `3 séries d’élixirs triées en ${movesCount + 1} coups et ${(elapsed / 1000).toFixed(1)}s !`,
          });
        } else {
          const nextIdx = stageIdx + 1;
          const nextInit = generateLevel(stageColors[nextIdx]);
          setStageIdx(nextIdx);
          setInitialBoard(nextInit);
          setTubes(nextInit.map((t) => [...t]));
          setUndoStack([]);
          setSelectedIdx(null);
          setExtraUsed(false);
          setStageCleared(false);
        }
      }, 850);
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || stageCleared) return;
    soundFx.playTap();
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setTubes(prev);
    setSelectedIdx(null);
  };

  const handleReset = () => {
    if (stageCleared) return;
    soundFx.playTap();
    setTubes(initialBoard.map((t) => [...t]));
    setUndoStack([]);
    setSelectedIdx(null);
    setExtraUsed(false);
  };

  const handleAddExtraTube = () => {
    if (extraUsed || stageCleared) return;
    soundFx.playStamp();
    setUndoStack((prev) => [...prev, tubes.map((t) => [...t])]);
    setTubes((prev) => [...prev, []]);
    setExtraUsed(true);
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 max-w-xl mx-auto w-full">
      <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
        <span>
          Niveau {stageIdx + 1}/{stageColors.length} · {stageColors[stageIdx]} couleurs
        </span>
        <span className="font-mono-tabular">
          Coups : <strong className="text-[#1C1917]">{movesCount}</strong>
        </span>
      </div>

      {/* Vials Stage */}
      <div className="my-auto py-4">
        <div
          className={`tactile-card rounded-3xl px-4 py-8 bg-white transition-colors ${
            stageCleared ? 'bg-[#DCFCE7] border-[#15803D]' : ''
          }`}
        >
          <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-5">
            {tubes.map((tube, tIdx) => {
              const isSelected = selectedIdx === tIdx;
              const complete = isTubeComplete(tube);

              // Identify contiguous top group if selected so it visibly lifts slightly
              let topBlockSize = 0;
              if (isSelected && tube.length > 0) {
                const topColor = tube[tube.length - 1];
                for (let k = tube.length - 1; k >= 0 && tube[k] === topColor; k--) {
                  topBlockSize++;
                }
              }

              return (
                <button
                  key={tIdx}
                  type="button"
                  onClick={() => handleTubeTap(tIdx)}
                  aria-label={`Fiole ${tIdx + 1}`}
                  className="group relative flex flex-col items-center focus:outline-none min-w-[54px] pt-4"
                >
                  {/* Cork stopper when complete */}
                  {complete && (
                    <div className="w-8 h-3.5 rounded-t-md bg-[#C28E5C] border border-[#8C5E35] -mb-1 z-10 shadow-sm" />
                  )}

                  {/* Glass Vial */}
                  <div
                    className={`w-13 sm:w-14 h-40 sm:h-44 rounded-b-full rounded-t-lg border-2 p-1 flex flex-col-reverse gap-1 transition-transform duration-150 relative overflow-hidden ${
                      isSelected
                        ? '-translate-y-3 border-[#E14D3B] bg-[#FFF5F3] shadow-md'
                        : complete
                          ? 'border-[#15803D] bg-[#FAF7F2]'
                          : 'border-[#C7BFB1] bg-[#FAF7F2]/70'
                    }`}
                  >
                    {/* Subtle glass sheen */}
                    <div className="pointer-events-none absolute top-2 bottom-4 left-1.5 w-1 rounded-full bg-white/55 z-10" />

                    {tube.map((colorId, layerIdx) => {
                      const theme = LIQUIDS[colorId] || LIQUIDS[0];
                      const isLiftedLayer =
                        isSelected && layerIdx >= tube.length - topBlockSize;
                      const isBottom = layerIdx === 0;
                      return (
                        <div
                          key={layerIdx}
                          className={`w-full h-8 sm:h-9 flex items-center justify-center text-xs font-bold text-white/75 transition-transform ${
                            isBottom ? 'rounded-b-full rounded-t-sm' : 'rounded-sm'
                          } ${isLiftedLayer ? '-translate-y-1 brightness-105' : ''}`}
                          style={{
                            backgroundColor: theme.fill,
                            borderBottom: `3px solid ${theme.shade}`,
                          }}
                        >
                          <span aria-hidden="true">{theme.symbol}</span>
                        </div>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-center text-xs text-[#57534E] mt-5">
            {stageCleared
              ? 'Élixirs parfaitement triés !'
              : selectedIdx !== null
                ? 'Touchez une fiole vide ou de même couleur en haut pour verser.'
                : 'Touchez une fiole pour soulever la couleur du dessus.'}
          </p>
        </div>
      </div>

      {/* Bottom Thumb Controls */}
      <div className="grid grid-cols-3 gap-2.5 pb-safe">
        <button
          type="button"
          onClick={handleUndo}
          disabled={undoStack.length === 0 || stageCleared}
          className="tactile-btn min-h-[52px] rounded-2xl bg-white border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] text-[#1C1917] font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <Undo2 className="w-4 h-4" />
          <span>Annuler</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          disabled={stageCleared}
          className="tactile-btn min-h-[52px] rounded-2xl bg-[#F4EFE6] border border-[#E7E2D8] shadow-[0_3px_0_#E7E2D8] text-[#57534E] font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Recommencer</span>
        </button>

        <button
          type="button"
          onClick={handleAddExtraTube}
          disabled={extraUsed || stageCleared}
          className="tactile-btn min-h-[52px] rounded-2xl bg-[#1C1917] text-white shadow-[0_3px_0_#000000] font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <Plus className="w-4 h-4" />
          <span>+1 Fiole</span>
        </button>
      </div>
    </div>
  );
};
