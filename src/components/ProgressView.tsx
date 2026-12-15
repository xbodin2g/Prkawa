import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Award, Calendar as CalendarIcon, TrendingDown } from 'lucide-react';
import { ExerciseId, PlayerProfile, StampId } from '../types/brain';
import { EXERCISES_CATALOG, GRADE_DESCRIPTIONS } from '../data/doctorQuotes';
import { formatTimeMs, getStreakCount, getTodayKey } from '../utils/storage';
import { STAMP_OPTIONS, StampBadge } from './StampBadge';
import { soundFx } from '../utils/soundFx';

interface ProgressViewProps {
  profile: PlayerProfile;
  onStampToday: (stampId: StampId) => void;
  onLaunchExercise: (id: ExerciseId) => void;
}

const MONTH_NAMES = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export const ProgressView: React.FC<ProgressViewProps> = ({
  profile,
  onStampToday,
  onLaunchExercise,
}) => {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [justStamped, setJustStamped] = useState(false);

  const todayKey = getTodayKey();
  const hasTodayStamp = Boolean(profile.stamps[todayKey]);
  const streak = getStreakCount(profile.stamps);
  const totalStamps = Object.keys(profile.stamps).length;

  // Calendar math (Monday-first)
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const handlePrevMonth = () => {
    soundFx.playTap();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    soundFx.playTap();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleStampClick = (stampId: StampId) => {
    soundFx.playStamp();
    setJustStamped(true);
    onStampToday(stampId);
    setTimeout(() => setJustStamped(false), 700);
  };

  // Brain Age SVG Graph data (last 10 tests)
  const history = profile.brainAgeHistory.slice(-10);

  return (
    <div className="space-y-6 pb-24 lg:pb-8">
      {/* Top KPI summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="tactile-card rounded-2xl p-4 bg-white">
          <div className="text-xs text-[#57534E]">Âge Cérébral</div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-[#E14D3B] mt-1">
            {profile.currentBrainAge !== null ? `${profile.currentBrainAge} ans` : '—'}
          </div>
        </div>
        <div className="tactile-card rounded-2xl p-4 bg-white">
          <div className="text-xs text-[#57534E]">Tampons</div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-[#1C1917] mt-1">
            {totalStamps}
          </div>
        </div>
        <div className="tactile-card rounded-2xl p-4 bg-white">
          <div className="text-xs text-[#57534E]">Série</div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-[#15803D] mt-1">
            {streak} j
          </div>
        </div>
      </div>

      {/* Desktop 2-column split: Calendar Stamps + Brain Age Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Monthly Stamp Calendar */}
        <section className="tactile-card rounded-3xl p-5 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-[#E14D3B]" />
              <h2 className="font-display text-lg font-bold text-[#1C1917]">
                Calendrier à Tampons
              </h2>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Mois précédent"
                className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-[#FAF7F2] flex items-center justify-center text-[#57534E]"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold text-[#1C1917] min-w-[110px] text-center">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Mois suivant"
                className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-[#FAF7F2] flex items-center justify-center text-[#57534E]"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS.map((wd, idx) => (
              <div key={idx} className="text-xs font-semibold text-[#57534E] py-1">
                {wd}
              </div>
            ))}

            {Array.from({ length: startOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const stamp = profile.stamps[key];
              const isToday = key === todayKey;

              return (
                <div
                  key={key}
                  className={`aspect-square rounded-xl flex flex-col items-center justify-center relative border ${
                    isToday
                      ? 'border-[#E14D3B] bg-[#FAF7F2]'
                      : 'border-[#EFE9DE] bg-[#FAF7F2]/40'
                  }`}
                >
                  {stamp ? (
                    <div className={`transition-transform ${isToday && justStamped ? 'scale-125' : 'scale-100'}`}>
                      <StampBadge stampId={stamp.stampId} size="sm" />
                    </div>
                  ) : (
                    <span
                      className={`font-mono-tabular text-xs ${
                        isToday ? 'font-bold text-[#E14D3B]' : 'text-[#57534E]'
                      }`}
                    >
                      {day}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Stamp Selector & Today's Stamp CTA */}
          <div className="pt-3 border-t border-[#E7E2D8] space-y-3">
            <div className="flex items-center justify-between text-xs text-[#57534E]">
              <span>Choisissez votre motif d’encre :</span>
              <span>{hasTodayStamp ? 'Case du jour tamponnée ✓' : 'À tamponner aujourd’hui'}</span>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {STAMP_OPTIONS.map((opt) => {
                const isSelected = profile.preferredStamp === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleStampClick(opt.id)}
                    title={`Tamponner avec ${opt.label}`}
                    className={`tactile-btn min-h-[48px] rounded-2xl border flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'border-[#E14D3B] bg-[#E14D3B]/10'
                        : 'border-[#E7E2D8] bg-white hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <StampBadge stampId={opt.id} size="sm" />
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Brain Age Evolution Chart */}
        <section className="tactile-card rounded-3xl p-5 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-[#2563EB]" />
              <h2 className="font-display text-lg font-bold text-[#1C1917]">
                Courbe d’Âge Cérébral
              </h2>
            </div>
            <span className="text-xs text-[#57534E]">Objectif : 20 ans</span>
          </div>

          {history.length === 0 ? (
            <div className="py-10 text-center space-y-2 bg-[#FAF7F2] rounded-2xl border border-dashed border-[#E7E2D8]">
              <p className="text-sm font-medium text-[#1C1917]">
                Aucun test d’âge cérébral enregistré
              </p>
              <p className="text-xs text-[#57534E] max-w-xs mx-auto">
                Passez votre premier Test d’Âge Cérébral depuis l’accueil pour tracer votre courbe !
              </p>
            </div>
          ) : (
            <div className="bg-[#FAF7F2] rounded-2xl p-4 border border-[#E7E2D8]">
              <svg viewBox="0 0 320 150" className="w-full h-40 overflow-visible">
                {/* Horizontal guide lines: 20 (top), 50 (mid), 80 (bottom) */}
                {[20, 50, 80].map((ageLine) => {
                  const y = 16 + ((ageLine - 20) / 60) * 112;
                  return (
                    <g key={ageLine}>
                      <line
                        x1="28"
                        y1={y}
                        x2="306"
                        y2={y}
                        stroke="#E7E2D8"
                        strokeDasharray="4 4"
                      />
                      <text
                        x="0"
                        y={y + 4}
                        fontSize="10"
                        fill="#57534E"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {ageLine}
                      </text>
                    </g>
                  );
                })}

                {/* Polyline */}
                {history.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#E14D3B"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={history
                      .map((pt, i) => {
                        const x =
                          history.length === 1
                            ? 167
                            : 36 + (i / (history.length - 1)) * 260;
                        const y = 16 + ((pt.age - 20) / 60) * 112;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                )}

                {/* Points */}
                {history.map((pt, i) => {
                  const x =
                    history.length === 1
                      ? 167
                      : 36 + (i / (history.length - 1)) * 260;
                  const y = 16 + ((pt.age - 20) / 60) * 112;
                  return (
                    <g key={pt.timestamp}>
                      <circle cx={x} cy={y} r="5" fill="#FFFFFF" stroke="#E14D3B" strokeWidth="2.5" />
                      <text
                        x={x}
                        y={y - 10}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#1C1917"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.age}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>
      </div>

      {/* All Mini-Game Records */}
      <section className="tactile-card rounded-3xl p-5 bg-white space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#D97706]" />
          <h2 className="font-display text-lg font-bold text-[#1C1917]">
            Tableau des Grades & Records
          </h2>
        </div>

        <div className="divide-y divide-[#EFE9DE]">
          {EXERCISES_CATALOG.map((ex) => {
            const rec = profile.records[ex.id];
            const gradeInfo = rec ? GRADE_DESCRIPTIONS[rec.bestGrade] : null;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => onLaunchExercise(ex.id)}
                className="w-full py-3 px-2 -mx-2 rounded-xl hover:bg-[#FAF7F2] flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[#1C1917] truncate">{ex.title}</div>
                  <div className="text-xs text-[#57534E]">
                    {rec ? `${rec.plays} partie${rec.plays > 1 ? 's' : ''}` : 'Pas encore joué'}
                    {rec?.bestTimeMs ? ` · Meilleur temps ${formatTimeMs(rec.bestTimeMs)}` : ''}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {rec && gradeInfo ? (
                    <span className="font-display font-bold text-sm text-[#1C1917]">
                      {gradeInfo.emoji} {rec.bestGrade}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-[#E14D3B]">Jouer</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
