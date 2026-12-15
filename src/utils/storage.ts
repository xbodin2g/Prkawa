import {
  BrainAgeEntry,
  DailyStamp,
  ExerciseId,
  GameResult,
  PlayerProfile,
  SpeedGrade,
  StampId,
} from '../types/brain';

const STORAGE_KEY = 'professeur_kawa_save_v1';

interface SaveStore {
  activeProfileId: string;
  profiles: PlayerProfile[];
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createProfile(name: string, stamp: StampId = 'brain'): PlayerProfile {
  return {
    id: `prof_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || 'Joueur 1',
    preferredStamp: stamp,
    createdAt: new Date().toISOString(),
    currentBrainAge: null,
    brainAgeHistory: [],
    stamps: {},
    records: {},
    totalExercisesCompleted: 0,
    soundEnabled: true,
  };
}

export function loadStore(): SaveStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SaveStore;
      if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  const defaultProfile = createProfile('Alex', 'brain');
  return {
    activeProfileId: defaultProfile.id,
    profiles: [defaultProfile],
  };
}

export function saveStore(store: SaveStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

const GRADE_RANK: Record<SpeedGrade, number> = {
  Piéton: 1,
  Vélo: 2,
  Voiture: 3,
  TGV: 4,
  Fusée: 5,
};

export function computeSpeedGrade(
  avgMsPerQuestion: number,
  accuracyRatio: number
): SpeedGrade {
  const penaltyMs = (1 - accuracyRatio) * 3500;
  const effectiveMs = avgMsPerQuestion + penaltyMs;
  if (effectiveMs <= 1650 && accuracyRatio >= 0.9) return 'Fusée';
  if (effectiveMs <= 2500 && accuracyRatio >= 0.8) return 'TGV';
  if (effectiveMs <= 3800 && accuracyRatio >= 0.65) return 'Voiture';
  if (effectiveMs <= 5500) return 'Vélo';
  return 'Piéton';
}

export function recordGameCompletion(
  profile: PlayerProfile,
  result: GameResult
): { updatedProfile: PlayerProfile; isNewBest: boolean } {
  const prev = profile.records[result.exerciseId];
  const scoreRatio = result.maxScore > 0 ? result.score / result.maxScore : 0;
  const prevBestScore = prev?.bestScore ?? -1;

  let isNewBest = false;
  if (!prev) {
    isNewBest = true;
  } else if (result.score > prevBestScore) {
    isNewBest = true;
  } else if (
    result.score === prevBestScore &&
    scoreRatio >= 0.8 &&
    (prev.bestTimeMs === null || result.timeMs < prev.bestTimeMs)
  ) {
    isNewBest = true;
  }

  const bestGrade =
    prev && GRADE_RANK[prev.bestGrade] > GRADE_RANK[result.grade]
      ? prev.bestGrade
      : result.grade;

  const nextRecords: PlayerProfile['records'] = {
    ...profile.records,
    [result.exerciseId]: {
      plays: (prev?.plays ?? 0) + 1,
      bestScore: Math.max(prevBestScore, result.score),
      bestTimeMs:
        prev?.bestTimeMs != null
          ? Math.min(prev.bestTimeMs, result.timeMs)
          : result.timeMs,
      bestGrade,
      lastPlayedAt: new Date().toISOString(),
    },
  };

  const today = getTodayKey();
  const existingStamp = profile.stamps[today];
  const nextStamps = { ...profile.stamps };
  if (existingStamp) {
    nextStamps[today] = {
      ...existingStamp,
      exercisesCount: existingStamp.exercisesCount + 1,
    };
  }

  return {
    isNewBest,
    updatedProfile: {
      ...profile,
      records: nextRecords,
      stamps: nextStamps,
      totalExercisesCompleted: profile.totalExercisesCompleted + 1,
    },
  };
}

export function applyTodayStamp(
  profile: PlayerProfile,
  stampId?: StampId
): PlayerProfile {
  const today = getTodayKey();
  const chosen = stampId || profile.preferredStamp;
  const existing = profile.stamps[today];
  return {
    ...profile,
    preferredStamp: chosen,
    stamps: {
      ...profile.stamps,
      [today]: {
        date: today,
        stampId: chosen,
        exercisesCount: Math.max(1, existing?.exercisesCount ?? 1),
        stampedAt: new Date().toISOString(),
      },
    },
  };
}

export function recordBrainAgeTest(
  profile: PlayerProfile,
  entry: BrainAgeEntry
): PlayerProfile {
  const nextHistory = [...profile.brainAgeHistory, entry].slice(-60);
  return {
    ...profile,
    currentBrainAge: entry.age,
    brainAgeHistory: nextHistory,
  };
}

export function getStreakCount(stamps: Record<string, DailyStamp>): number {
  const today = new Date();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getTodayKey(d);
    if (stamps[key]) {
      streak++;
    } else if (i === 0) {
      // Today not stamped yet; check yesterday so active streak isn't broken before today's session
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function formatTimeMs(ms: number): string {
  const totalSeconds = Math.max(0, ms / 1000);
  if (totalSeconds < 60) {
    return `${totalSeconds.toFixed(1)}s`;
  }
  const mins = Math.floor(totalSeconds / 60);
  const secs = (totalSeconds % 60).toFixed(1).padStart(4, '0');
  return `${mins}m ${secs}s`;
}
