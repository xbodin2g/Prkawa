export type StampId = 'brain' | 'star' | 'coffee' | 'music' | 'rocket' | 'heart';

export type SpeedGrade = 'Fusée' | 'TGV' | 'Voiture' | 'Vélo' | 'Piéton';

export type ExerciseId =
  | 'calc20'
  | 'calc100'
  | 'missing_op'
  | 'stroop'
  | 'memory_numbers'
  | 'passengers'
  | 'change_maker'
  | 'memory_words'
  | 'pyramid'
  | 'lyrics_yt'
  | 'meowdoku'
  | 'color_sort';

export type ExerciseCategory = 'calcul' | 'memoire' | 'logique' | 'musique';

export interface ExerciseRecord {
  plays: number;
  bestScore: number; // higher is better (accuracy/points) or lower timeMs
  bestTimeMs: number | null;
  bestGrade: SpeedGrade;
  lastPlayedAt: string;
}

export interface BrainAgeEntry {
  date: string; // YYYY-MM-DD
  timestamp: string;
  age: number; // 20..80
  details: {
    stroopAccuracy: number;
    mathTimeMs: number;
    memoryLevel: number;
  };
}

export interface DailyStamp {
  date: string; // YYYY-MM-DD
  stampId: StampId;
  exercisesCount: number;
  stampedAt: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  preferredStamp: StampId;
  createdAt: string;
  currentBrainAge: number | null;
  brainAgeHistory: BrainAgeEntry[];
  stamps: Record<string, DailyStamp>;
  records: Partial<Record<ExerciseId, ExerciseRecord>>;
  totalExercisesCompleted: number;
  soundEnabled: boolean;
}

export interface ExerciseMeta {
  id: ExerciseId;
  title: string;
  shortTitle: string;
  category: ExerciseCategory;
  subtitle: string;
  dsOrigin: string;
  durationLabel: string;
  unlockRequirement?: number; // number of daily stamps needed (0 = unlocked immediately; we keep all core unlocked or easy unlock!)
}

export interface GameResult {
  exerciseId: ExerciseId;
  score: number;
  maxScore: number;
  timeMs: number;
  grade: SpeedGrade;
  summaryText: string;
  isNewBest?: boolean;
}
