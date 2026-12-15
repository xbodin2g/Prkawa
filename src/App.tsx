import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Brain,
  Calculator,
  Calendar,
  Disc3,
  Gamepad2,
  Home,
  Lightbulb,
  Music,
  Play,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  BrainAgeEntry,
  ExerciseCategory,
  ExerciseId,
  GameResult,
  PlayerProfile,
  StampId,
} from './types/brain';
import {
  BRAIN_TIPS,
  EXERCISES_CATALOG,
  GRADE_DESCRIPTIONS,
  getGreetingQuote,
} from './data/doctorQuotes';
import {
  applyTodayStamp,
  createProfile,
  getStreakCount,
  getTodayKey,
  loadStore,
  recordBrainAgeTest,
  recordGameCompletion,
  saveStore,
} from './utils/storage';
import { soundFx } from './utils/soundFx';
import { DoctorPortrait } from './components/DoctorPortrait';
import { StampBadge } from './components/StampBadge';
import { GameHeader } from './components/GameHeader';
import { GameSummaryModal } from './components/GameSummaryModal';
import { ProgressView } from './components/ProgressView';
import { ProfileModal } from './components/ProfileModal';
import { BrainAgeTestFlow } from './components/BrainAgeTestFlow';
import { QuickMathGame } from './games/QuickMathGame';
import { StroopGame } from './games/StroopGame';
import { MissingOpGame } from './games/MissingOpGame';
import { MemoryNumbersGame } from './games/MemoryNumbersGame';
import { PassengersGame } from './games/PassengersGame';
import { ChangeMakerGame } from './games/ChangeMakerGame';
import { MemoryWordsGame } from './games/MemoryWordsGame';
import { PyramidGame } from './games/PyramidGame';
import { LyricsYouTubeGame } from './games/LyricsYouTubeGame';
import { MeowdokuGame } from './games/MeowdokuGame';
import { ColorSortGame } from './games/ColorSortGame';
import brainNotebookImg from './assets/images/brain_notebook_hero_1797290982211.jpg';
import vinylBadgeImg from './assets/images/vinyl_karaoke_badge_1797290980384.jpg';

type TabKey = 'home' | 'games' | 'lyrics' | 'progress';
type ActiveActivity = ExerciseId | 'brain_test' | null;

export default function App() {
  const [store, setStore] = useState(() => loadStore());
  const [tab, setTab] = useState<TabKey>('home');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExerciseCategory>('all');
  const [activeActivity, setActiveActivity] = useState<ActiveActivity>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const [lastResult, setLastResult] = useState<GameResult | null>(null);
  const [hudTimeMs, setHudTimeMs] = useState(0);
  const [hudProgress, setHudProgress] = useState('');
  const [showProfiles, setShowProfiles] = useState(false);
  const [tipIndex, setTipIndex] = useState(() => new Date().getDate() % BRAIN_TIPS.length);
  const [stampBannerMsg, setStampBannerMsg] = useState<string | null>(null);

  const activeProfile: PlayerProfile = useMemo(() => {
    return (
      store.profiles.find((p) => p.id === store.activeProfileId) ||
      store.profiles[0]
    );
  }, [store]);

  useEffect(() => {
    soundFx.setEnabled(activeProfile.soundEnabled);
    saveStore(store);
  }, [store, activeProfile.soundEnabled]);

  const updateActiveProfile = useCallback(
    (updater: (profile: PlayerProfile) => PlayerProfile) => {
      setStore((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeProfileId ? updater(p) : p
        ),
      }));
    },
    []
  );

  const toggleSound = () => {
    const next = !activeProfile.soundEnabled;
    soundFx.setEnabled(next);
    if (next) soundFx.playTap();
    updateActiveProfile((p) => ({ ...p, soundEnabled: next }));
  };

  const todayKey = getTodayKey();
  const hasStampedToday = Boolean(activeProfile.stamps[todayKey]);
  const streak = getStreakCount(activeProfile.stamps);
  const totalStamps = Object.keys(activeProfile.stamps).length;
  const doctorState = getGreetingQuote(
    activeProfile.name,
    activeProfile.currentBrainAge,
    streak
  );

  const handleLaunch = (id: ExerciseId | 'brain_test') => {
    soundFx.playTap();
    setLastResult(null);
    setHudTimeMs(0);
    setHudProgress('');
    setSessionKey((k) => k + 1);
    setActiveActivity(id);
  };

  const handleGameFinish = useCallback(
    (result: GameResult) => {
      const wasStamped = Boolean(activeProfile.stamps[getTodayKey()]);
      let isNewBest = false;
      updateActiveProfile((p) => {
        const res = recordGameCompletion(p, result);
        isNewBest = res.isNewBest;
        // Auto-stamp first exercise of the day just like DS celebration!
        return wasStamped ? res.updatedProfile : applyTodayStamp(res.updatedProfile);
      });
      if (!wasStamped) {
        setStampBannerMsg('Tampon du jour apposé dans votre calendrier !');
        setTimeout(() => setStampBannerMsg(null), 4000);
      }
      setLastResult({ ...result, isNewBest });
    },
    [activeProfile.stamps, updateActiveProfile]
  );

  const handleBrainAgeComplete = useCallback(
    (entry: BrainAgeEntry) => {
      updateActiveProfile((p) => {
        const withAge = recordBrainAgeTest(p, entry);
        return applyTodayStamp(withAge);
      });
    },
    [updateActiveProfile]
  );

  const handleTickTime = useCallback((ms: number, progress: string) => {
    setHudTimeMs(ms);
    setHudProgress(progress);
  }, []);

  const handleStampToday = (stampId: StampId) => {
    updateActiveProfile((p) => applyTodayStamp(p, stampId));
    setStampBannerMsg('Tampon du jour enregistré !');
    setTimeout(() => setStampBannerMsg(null), 3000);
  };

  const handleSelectProfile = (id: string) => {
    setStore((prev) => ({ ...prev, activeProfileId: id }));
  };

  const handleCreateProfile = (name: string, stamp: StampId) => {
    const fresh = createProfile(name, stamp);
    setStore((prev) => ({
      activeProfileId: fresh.id,
      profiles: [...prev.profiles, fresh],
    }));
  };

  // Active Game / Brain Test View (Full single-screen focus, hides bottom nav)
  if (activeActivity !== null) {
    const meta = EXERCISES_CATALOG.find((e) => e.id === activeActivity);
    const title =
      activeActivity === 'brain_test'
        ? 'Test d’Âge Cérébral'
        : meta?.title || 'Entraînement';

    return (
      <div className="min-h-dvh flex flex-col paper-grid">
        <GameHeader
          title={title}
          progressText={lastResult ? 'Terminé' : hudProgress}
          elapsedMs={lastResult ? undefined : hudTimeMs}
          onExit={() => {
            setActiveActivity(null);
            setLastResult(null);
          }}
          soundEnabled={activeProfile.soundEnabled}
          onToggleSound={toggleSound}
        />

        {lastResult ? (
          <GameSummaryModal
            result={lastResult}
            title={title}
            onReplay={() => handleLaunch(activeActivity)}
            onExit={() => {
              setActiveActivity(null);
              setLastResult(null);
            }}
          />
        ) : activeActivity === 'brain_test' ? (
          <BrainAgeTestFlow
            key={sessionKey}
            onCompleteTest={handleBrainAgeComplete}
            onTickTime={handleTickTime}
            onExit={() => setActiveActivity(null)}
          />
        ) : activeActivity === 'calc20' || activeActivity === 'calc100' ? (
          <QuickMathGame
            key={sessionKey}
            mode={activeActivity}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        ) : activeActivity === 'stroop' ? (
          <StroopGame
            key={sessionKey}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        ) : activeActivity === 'missing_op' ? (
          <MissingOpGame
            key={sessionKey}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        ) : activeActivity === 'memory_numbers' ? (
          <MemoryNumbersGame
            key={sessionKey}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        ) : activeActivity === 'passengers' ? (
          <PassengersGame
            key={sessionKey}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        ) : activeActivity === 'change_maker' ? (
          <ChangeMakerGame
            key={sessionKey}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        ) : activeActivity === 'memory_words' ? (
          <MemoryWordsGame
            key={sessionKey}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        ) : activeActivity === 'pyramid' ? (
          <PyramidGame
            key={sessionKey}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        ) : activeActivity === 'meowdoku' ? (
          <MeowdokuGame
            key={sessionKey}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        ) : activeActivity === 'color_sort' ? (
          <ColorSortGame
            key={sessionKey}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        ) : (
          <LyricsYouTubeGame
            key={sessionKey}
            onFinish={handleGameFinish}
            onTickTime={handleTickTime}
          />
        )}
      </div>
    );
  }

  const filteredGames =
    categoryFilter === 'all'
      ? EXERCISES_CATALOG
      : EXERCISES_CATALOG.filter((e) => e.category === categoryFilter);

  const categoryIcon = (cat: ExerciseCategory) => {
    if (cat === 'calcul') return <Calculator className="w-5 h-5 text-[#E14D3B]" />;
    if (cat === 'memoire') return <Brain className="w-5 h-5 text-[#2563EB]" />;
    if (cat === 'logique') return <Zap className="w-5 h-5 text-[#15803D]" />;
    return <Music className="w-5 h-5 text-[#D97706]" />;
  };

  return (
    <div className="min-h-dvh flex flex-col paper-grid">
      {/* Top Bar (Strict 3-zone layout) */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#E7E2D8]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              setTab('home');
            }}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 text-left"
          >
            Professeur Kawa
          </button>

          {/* Zone 2: Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            {(
              [
                { id: 'home', label: 'Bureau' },
                { id: 'games', label: 'Mini-jeux' },
                { id: 'lyrics', label: 'Paroles YouTube' },
                { id: 'progress', label: 'Calendrier' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  setTab(item.id);
                }}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  tab === item.id
                    ? 'text-[#E14D3B] border-[#E14D3B]'
                    : 'text-[#57534E] border-transparent hover:text-[#1C1917]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Sound & Profile Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={activeProfile.soundEnabled ? 'Couper le son' : 'Activer le son'}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE9DE]/60 transition-colors"
            >
              {activeProfile.soundEnabled ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <VolumeX className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                setShowProfiles(true);
              }}
              className="min-h-[44px] pl-2 pr-3 rounded-xl bg-white border border-[#E7E2D8] flex items-center gap-2 text-sm font-semibold text-[#1C1917] hover:bg-[#FAF7F2] whitespace-nowrap shrink-0"
            >
              <StampBadge stampId={activeProfile.preferredStamp} size="xs" />
              <span className="max-w-[90px] truncate">{activeProfile.name}</span>
              <Users className="w-3.5 h-3.5 text-[#57534E]" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
        {stampBannerMsg && (
          <div className="mb-4 rounded-2xl bg-[#15803D] text-white px-4 py-3 text-sm font-semibold flex items-center justify-between">
            <span>{stampBannerMsg}</span>
            <StampBadge stampId={activeProfile.preferredStamp} size="xs" className="bg-white border-white" />
          </div>
        )}

        {tab === 'home' && (
          <div className="space-y-6">
            {/* Hero 2-column split on desktop */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Professeur Kawa Greeting & Primary CTA */}
              <section className="lg:col-span-7 tactile-card rounded-3xl p-5 sm:p-7 bg-white flex flex-col justify-between gap-5">
                <div className="flex items-start gap-4 sm:gap-5">
                  <DoctorPortrait mood={doctorState.mood} size="lg" />
                  <div className="space-y-2 min-w-0">
                    <div className="text-xs font-medium text-[#57534E]">
                      <span>Séance du jour</span>
                      <span aria-hidden="true"> · </span>
                      <span>{hasStampedToday ? 'Tamponné aujourd’hui' : 'En attente de tampon'}</span>
                    </div>
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917] leading-tight text-balance">
                      {doctorState.greeting}
                    </h1>
                    <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                      {doctorState.quip}
                    </p>
                  </div>
                </div>

                {/* Key Metrics Row */}
                <div className="grid grid-cols-3 gap-3 py-3 border-y border-[#EFE9DE]">
                  <div>
                    <div className="text-xs text-[#57534E]">Âge Cérébral</div>
                    <div className="font-mono-tabular text-xl sm:text-2xl font-extrabold text-[#E14D3B]">
                      {activeProfile.currentBrainAge !== null
                        ? `${activeProfile.currentBrainAge} ans`
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#57534E]">Série</div>
                    <div className="font-mono-tabular text-xl sm:text-2xl font-extrabold text-[#15803D]">
                      {streak} j
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#57534E]">Tampons</div>
                    <div className="font-mono-tabular text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                      {totalStamps}
                    </div>
                  </div>
                </div>

                {/* Primary & Secondary CTAs */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => handleLaunch('brain_test')}
                    className="tactile-btn flex-1 min-h-[52px] px-5 rounded-2xl bg-[#E14D3B] text-white font-semibold text-sm sm:text-base shadow-[0_3px_0_#B33627] flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Test d’Âge Cérébral</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playTap();
                      setTab('progress');
                    }}
                    className="tactile-btn min-h-[52px] px-5 rounded-2xl bg-[#FAF7F2] border border-[#E7E2D8] text-[#1C1917] font-semibold text-sm shadow-[0_3px_0_#E7E2D8] flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Calendar className="w-4 h-4 text-[#E14D3B]" />
                    <span>{hasStampedToday ? 'Voir le calendrier' : 'Tamponner'}</span>
                  </button>
                </div>
              </section>

              {/* Right Column: Cozy Notebook Visual & Brain Tip */}
              <section className="lg:col-span-5 tactile-card rounded-3xl overflow-hidden bg-white flex flex-col justify-between">
                <div className="aspect-[4/3] lg:aspect-auto lg:h-48 w-full overflow-hidden bg-[#FAF7F2]">
                  <img
                    src={brainNotebookImg}
                    alt="Carnet d'entraînement cérébral du Professeur Kawa"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#D97706] inline-flex items-center gap-1.5">
                        <Lightbulb className="w-4 h-4" />
                        Astuce du Professeur
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playTap();
                          setTipIndex((i) => (i + 1) % BRAIN_TIPS.length);
                        }}
                        className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] underline"
                      >
                        Autre astuce
                      </button>
                    </div>
                    <p className="text-sm text-[#1C1917] leading-relaxed">
                      {BRAIN_TIPS[tipIndex]}
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* Featured Modern Challenge: On a oublié les paroles ! */}
            <section className="tactile-card rounded-3xl p-5 sm:p-6 bg-white flex flex-col sm:flex-row items-center gap-5">
              <img
                src={vinylBadgeImg}
                alt="Illustration vinyle et micro On a oublié les paroles"
                referrerPolicy="no-referrer"
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border border-[#E7E2D8] shrink-0"
              />
              <div className="flex-1 text-center sm:text-left space-y-1.5 min-w-0">
                <div className="text-xs font-medium text-[#D97706]">
                  Nouveauté Musicale · Extraits YouTube
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                  On a oublié les paroles !
                </h2>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  L’extrait YouTube s’arrête pile avant le refrain. Retrouvez les mots manquants sur nos playlists cultes ou cherchez n’importe quel titre !
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleLaunch('lyrics_yt')}
                className="tactile-btn w-full sm:w-auto min-h-[50px] px-6 rounded-2xl bg-[#1C1917] text-white font-semibold text-sm shadow-[0_3px_0_#000000] flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Disc3 className="w-4 h-4" />
                <span>Chanter 5 titres</span>
              </button>
            </section>

            {/* Quick Start Training Strip */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#1C1917]">
                  Échauffement rapide
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    setTab('games');
                  }}
                  className="text-sm font-semibold text-[#E14D3B] hover:underline"
                >
                  Voir les 12 jeux
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(['calc20', 'meowdoku', 'color_sort', 'memory_numbers'] as ExerciseId[]).map((id) => {
                  const ex = EXERCISES_CATALOG.find((e) => e.id === id)!;
                  const rec = activeProfile.records[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleLaunch(id)}
                      className="tactile-btn tactile-card rounded-2xl p-4 bg-white text-left flex flex-col justify-between gap-3 hover:border-[#1C1917]/30"
                    >
                      <div className="flex items-center justify-between">
                        {categoryIcon(ex.category)}
                        <span className="text-xs font-mono-tabular text-[#57534E]">
                          {rec ? `${GRADE_DESCRIPTIONS[rec.bestGrade].emoji} ${rec.bestGrade}` : ex.durationLabel}
                        </span>
                      </div>
                      <div>
                        <div className="font-display font-bold text-base text-[#1C1917]">
                          {ex.title}
                        </div>
                        <div className="text-xs text-[#57534E] mt-0.5 line-clamp-2">
                          {ex.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {tab === 'games' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
                  Programme d’Entraînement
                </h1>
                <p className="text-sm text-[#57534E]">
                  12 épreuves de calcul, mémoire, logique et musique adaptées au pouce.
                </p>
              </div>

              {/* Segmented Filter Controls */}
              <div className="flex items-center gap-1 p-1 bg-[#EFE9DE] rounded-xl overflow-x-auto">
                {(
                  [
                    { id: 'all', label: 'Tous' },
                    { id: 'calcul', label: 'Calcul' },
                    { id: 'memoire', label: 'Mémoire' },
                    { id: 'logique', label: 'Logique' },
                    { id: 'musique', label: 'Musique' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      soundFx.playTap();
                      setCategoryFilter(f.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      categoryFilter === f.id
                        ? 'bg-white text-[#1C1917] shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredGames.map((ex) => {
                const rec = activeProfile.records[ex.id];
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => handleLaunch(ex.id)}
                    className="tactile-btn tactile-card rounded-3xl p-5 bg-white text-left flex flex-col justify-between gap-4 hover:border-[#1C1917]/30"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#FAF7F2] border border-[#E7E2D8] flex items-center justify-center shrink-0">
                        {categoryIcon(ex.category)}
                      </div>
                      <div className="text-xs text-[#57534E] text-right">
                        {rec ? (
                          <span className="font-semibold text-[#1C1917]">
                            {GRADE_DESCRIPTIONS[rec.bestGrade].emoji} {rec.bestGrade}
                          </span>
                        ) : (
                          <span>{ex.durationLabel}</span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs text-[#57534E]">{ex.dsOrigin}</div>
                      <h2 className="font-display text-lg font-bold text-[#1C1917]">
                        {ex.title}
                      </h2>
                      <p className="text-xs text-[#57534E] leading-relaxed">
                        {ex.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'lyrics' && (
          <div className="space-y-3">
            <div className="max-w-2xl mx-auto px-4 sm:px-6 flex items-center justify-between">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-[#1C1917]">
                  On a oublié les paroles !
                </h1>
                <p className="text-xs sm:text-sm text-[#57534E]">
                  Extraits musicaux en direct via YouTube · Choisissez une playlist ou cherchez un titre.
                </p>
              </div>
              <Sparkles className="w-6 h-6 text-[#D97706] shrink-0" />
            </div>
            <LyricsYouTubeGame standaloneMode />
          </div>
        )}

        {tab === 'progress' && (
          <ProgressView
            profile={activeProfile}
            onStampToday={handleStampToday}
            onLaunchExercise={handleLaunch}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (4 destinations, compact h-16) */}
      <nav
        aria-label="Navigation principale"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-t border-[#E7E2D8]"
      >
        <div className="grid grid-cols-4 items-center h-16 pb-safe">
          {(
            [
              { id: 'home', label: 'Bureau', Icon: Home },
              { id: 'games', label: 'Mini-jeux', Icon: Gamepad2 },
              { id: 'lyrics', label: 'Paroles', Icon: Music },
              { id: 'progress', label: 'Calendrier', Icon: Calendar },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  setTab(id);
                }}
                className={`min-h-[44px] flex flex-col items-center justify-center transition-colors ${
                  active ? 'text-[#E14D3B]' : 'text-[#57534E]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} />
                <span className="text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Profile Modal */}
      {showProfiles && (
        <ProfileModal
          profiles={store.profiles}
          activeProfileId={activeProfile.id}
          onSelectProfile={handleSelectProfile}
          onCreateProfile={handleCreateProfile}
          onClose={() => setShowProfiles(false)}
        />
      )}
    </div>
  );
}
