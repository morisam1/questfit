export type Sex = 'm' | 'f' | 'x';
export type Goal = 'lose' | 'muscle' | 'fit' | 'habit';
export type Level = 0 | 1 | 2;
export type Equip = 'body' | 'bar' | 'dumbbell' | 'kettlebell' | 'bands' | 'barbell' | 'gym' | 'foam' | 'ball';
export type Limit = 'knees' | 'back' | 'shoulders' | 'wrists';

export interface Profile {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: 0 | 1 | 2 | 3;
  goal: Goal;
  level: Level;
  equipment: Equip[];
  /** Training weekdays, 0 = Monday … 6 = Sunday */
  days: number[];
  minutes: 15 | 30 | 45 | 60;
  limits: Limit[];
}

/** Compact exercise record (see scripts/build-exercises.mjs) */
export interface Exercise {
  id: string;
  c: 'strength' | 'stretching' | 'plyometrics' | 'cardio';
  l: 'b' | 'i' | 'e';
  m: 0 | 1;
  f: 'push' | 'pull' | 'static';
  q: Equip;
  p: string[];
  s: string[];
  g: number;
}

export type SlotKey =
  | 'squat' | 'hinge' | 'hpush' | 'vpush' | 'pull' | 'biceps' | 'triceps'
  | 'core' | 'calves' | 'cardio' | 'warmup' | 'stretch';

export interface PlanItem {
  ex: string;
  slot: SlotKey;
  sets: number;
  reps?: string;
  secs?: number;
  rest: number;
  kind: 'warmup' | 'main' | 'finisher' | 'cooldown';
}

export interface DayPlan {
  /** Session key (fullA, upper, push …), or null on rest days. Older saves stored the English title. */
  focus: string | null;
  items: PlanItem[];
}

export interface Plan {
  createdAt: string;
  seed: number;
  week: DayPlan[]; // index 0 = Monday
}

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface Quest {
  key: string;
  title: string;
  detail: string;
  diff: Difficulty;
  xp: number;
  image?: string;
  kind: 'habit' | 'workout';
}

export interface DayLog {
  /** quest key or `ex:<index>` → XP awarded */
  done: Record<string, number>;
  /** sets ticked per plan item index */
  sets: Record<number, number>;
}
