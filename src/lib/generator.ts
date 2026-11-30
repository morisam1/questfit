import type { DayPlan, Exercise, Plan, PlanItem, Profile, SlotKey } from './types';
import { EXERCISES, getEx } from './exercises';
import { bmi, lowImpact } from './calc';

/* ---------- seeded randomness so a plan is stable but varied ---------- */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- what each slot in a session accepts ---------- */
const has = (e: Exercise, ...m: string[]) => e.p.some((x) => m.includes(x));
/** Source name from free-exercise-db (the id), used for rule matching in any language. */
const nm = (e: Exercise) => e.id.replace(/_/g, ' ');
const strength = (e: Exercise) => e.c === 'strength';

/** Light, whole-body moves that work as a 1-minute warm-up. Cardio machines also qualify. */
const WARMUPS = new Set([
  'Fast_Skipping', 'Mountain_Climbers', 'Star_Jump', 'Carioca_Quick_Step', 'Double_Leg_Butt_Kick',
  'Inchworm', 'Arm_Circles', 'Shoulder_Circles', 'Standing_Hip_Circles', 'Dynamic_Chest_Stretch', 'Worlds_Greatest_Stretch',
]);

const SLOTS: Record<SlotKey, (e: Exercise) => boolean> = {
  squat: (e) => strength(e) && has(e, 'quadriceps'),
  hinge: (e) => strength(e) && has(e, 'hamstrings', 'glutes'),
  hpush: (e) => strength(e) && has(e, 'chest') && e.f === 'push',
  vpush: (e) => strength(e) && has(e, 'shoulders') && e.f === 'push',
  pull: (e) => strength(e) && has(e, 'lats', 'middle back') && e.f === 'pull',
  biceps: (e) => strength(e) && has(e, 'biceps'),
  triceps: (e) => strength(e) && has(e, 'triceps'),
  core: (e) => strength(e) && has(e, 'abdominals'),
  calves: (e) => strength(e) && has(e, 'calves'),
  cardio: (e) => e.c === 'cardio' || e.c === 'plyometrics',
  warmup: (e) => e.c === 'cardio' || WARMUPS.has(e.id),
  stretch: (e) => e.c === 'stretching',
};

export const SESSIONS: Record<string, { slots: SlotKey[]; muscles: string[] }> = {
  fullA: { slots: ['squat', 'hpush', 'pull', 'hinge', 'core', 'vpush'], muscles: ['quadriceps', 'chest', 'lats', 'hamstrings'] },
  fullB: { slots: ['hinge', 'vpush', 'pull', 'squat', 'core', 'hpush'], muscles: ['hamstrings', 'shoulders', 'middle back', 'quadriceps'] },
  upper: { slots: ['hpush', 'pull', 'vpush', 'pull', 'triceps', 'biceps'], muscles: ['chest', 'lats', 'shoulders', 'triceps'] },
  lower: { slots: ['squat', 'hinge', 'core', 'squat', 'calves', 'hinge'], muscles: ['quadriceps', 'hamstrings', 'glutes', 'calves'] },
  push: { slots: ['hpush', 'vpush', 'triceps', 'hpush', 'core', 'vpush'], muscles: ['chest', 'shoulders', 'triceps'] },
  pull: { slots: ['pull', 'pull', 'biceps', 'hinge', 'core', 'biceps'], muscles: ['lats', 'middle back', 'biceps'] },
  legs: { slots: ['squat', 'hinge', 'calves', 'squat', 'core', 'hinge'], muscles: ['quadriceps', 'hamstrings', 'glutes'] },
};

function split(p: Profile): string[] {
  const n = p.days.length;
  if (p.goal === 'habit' || n <= 3) return ['fullA', 'fullB'];
  if (n === 4) return ['upper', 'lower'];
  if (n === 5) return ['push', 'pull', 'legs', 'upper', 'lower'];
  return ['push', 'pull', 'legs'];
}

/* ---------- filtering by profile ---------- */
const LEVELS = [['b'], ['b', 'i'], ['b', 'i', 'e']];
const AVOID: Record<string, RegExp> = {
  knees: /jump|lunge|pistol|sissy|bound|hop|box|skater|split squat/i,
  back: /deadlift|good ?morning|bent.over|hyperextension|superman|clean|snatch/i,
  shoulders: /overhead|military|snatch|upright row|behind.the.neck|handstand|\bdips?\b|jerk/i,
  wrists: /handstand|wrist|front squat|clean|push.?up/i,
};

export function pool(p: Profile): Exercise[] {
  const eq = new Set([...p.equipment, 'body']);
  const lv = LEVELS[p.level];
  const soft = lowImpact(p);
  return EXERCISES.filter((e) => {
    if (!eq.has(e.q)) return false;
    if (!lv.includes(e.l) && e.c !== 'stretching') return false;
    if (soft && e.c === 'plyometrics') return false;
    if (p.limits.includes('back') && e.c !== 'stretching' && has(e, 'lower back')) return false;
    for (const l of p.limits) if (AVOID[l].test(nm(e))) return false;
    const needsBar = /pull.?up|chin.?up|muscle.?up|hanging|\bdips?\b|toes to bar/i.test(nm(e));
    if (needsBar && !p.equipment.includes('bar') && !p.equipment.includes('gym')) return false;
    if (/chains|with bands|partner|sled|tire|board press/i.test(nm(e))) return false;
    if (p.level === 0 && /chin.?up|pull.?up|muscle.?up|handstand|clean|snatch|one.?leg|single.?leg squat|pistol/i.test(nm(e))) return false;
    return true;
  });
}

function score(e: Exercise, p: Profile, slot: SlotKey) {
  let s = 0;
  const main = !['core', 'biceps', 'triceps', 'calves', 'stretch', 'warmup', 'cardio'].includes(slot);
  if (main && e.m === 1) s += 2;
  if (!main && e.m === 0) s += 0.5;
  if (LEVELS[p.level].at(-1) === e.l) s += 1;
  if (e.q !== 'body' && p.equipment.includes(e.q)) s += 1; // use the gear you said you have
  if (slot === 'warmup' && e.q === 'body') s += 1.5;
  if (/machine|smith|cable/i.test(nm(e)) && !p.equipment.includes('gym')) s -= 5;
  return s;
}

export function pick(
  p: Profile, slot: SlotKey, r: () => number, avoid: Set<string>, prefer: string[] = [],
  weekUse: Map<string, number> = new Map(),
) {
  let cands = pool(p).filter((e) => SLOTS[slot](e) && !avoid.has(e.id));
  if (prefer.length) {
    const pref = cands.filter((e) => has(e, ...prefer));
    if (pref.length >= 3) cands = pref;
  }
  if (!cands.length) return undefined;
  const ranked = cands
    .map((e) => ({ e, s: score(e, p, slot) + r() * 2.5 - (weekUse.get(e.id) ?? 0) * 2 }))
    .sort((a, b) => b.s - a.s);
  return ranked[0].e;
}

export function alternatives(p: Profile, item: PlanItem, inPlan: Set<string>) {
  const cur = getEx(item.ex);
  return pool(p)
    .filter((e) => SLOTS[item.slot](e) && !inPlan.has(e.id))
    .map((e) => ({ e, s: score(e, p, item.slot) + (cur && e.p[0] === cur.p[0] ? 2 : 0) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 12)
    .map((x) => x.e);
}

/* ---------- dosage ---------- */
function dose(p: Profile, e: Exercise, slot: SlotKey, kind: PlanItem['kind']): Omit<PlanItem, 'ex' | 'slot' | 'kind'> {
  if (kind === 'warmup') return { sets: 1, secs: 60, rest: 15 };
  if (kind === 'cooldown') return { sets: 1, secs: 30, rest: 10 };
  if (kind === 'finisher') return { sets: p.level === 0 ? 2 : 3, secs: 30, rest: 30 };
  const baseSets = { lose: 3, muscle: 4, fit: 3, habit: 2 }[p.goal];
  const sets = Math.max(2, baseSets - (p.level === 0 && p.goal !== 'habit' ? 1 : 0) - (p.minutes <= 15 ? 1 : 0));
  const rest = { lose: 45, muscle: 90, fit: 60, habit: 60 }[p.goal];
  const isHold = e.f === 'static' || /plank|hold|wall sit|bridge/i.test(nm(e));
  if (isHold) return { sets, secs: p.level === 0 ? 20 : p.level === 1 ? 30 : 45, rest };
  const reps = { lose: '12–15', muscle: slot === 'core' ? '12–15' : '8–12', fit: '10–12', habit: '8–10' }[p.goal];
  return { sets, reps, rest };
}

/* ---------- plan ---------- */
const MAIN_COUNT = { 15: 3, 30: 4, 45: 5, 60: 6 } as const;

export function session(p: Profile, key: string, r: () => number, weekUse = new Map<string, number>()): DayPlan {
  const s = SESSIONS[key];
  const used = new Set<string>();
  const items: PlanItem[] = [];
  const add = (slot: SlotKey, kind: PlanItem['kind'], prefer?: string[]) => {
    const e = pick(p, slot, r, used, prefer, weekUse);
    if (!e) return;
    used.add(e.id);
    weekUse.set(e.id, (weekUse.get(e.id) ?? 0) + 1);
    items.push({ ex: e.id, slot, kind, ...dose(p, e, slot, kind) });
  };

  if (p.minutes >= 30) add('warmup', 'warmup');
  const n = Math.max(2, MAIN_COUNT[p.minutes] - (p.goal === 'habit' ? 1 : 0));
  for (const slot of s.slots.slice(0, n)) add(slot, 'main');
  // Strict equipment + joint limits can empty some slots; top up with moves that are always available.
  for (const slot of ['core', 'hinge', 'squat', 'core'] as SlotKey[]) {
    if (items.filter((i) => i.kind === 'main').length >= Math.min(n, 3)) break;
    add(slot, 'main');
  }
  if (p.goal === 'lose' && p.minutes >= 30) add(lowImpact(p) ? 'core' : 'cardio', 'finisher');
  add('stretch', 'cooldown', s.muscles);
  if (p.minutes >= 45) add('stretch', 'cooldown', s.muscles);

  return { focus: key, items };
}

export function generatePlan(p: Profile, seed = Date.now() % 100000): Plan {
  const keys = split(p);
  const days = [...p.days].sort();
  const week: DayPlan[] = Array.from({ length: 7 }, () => ({ focus: null, items: [] }));
  const weekUse = new Map<string, number>();
  days.forEach((d, i) => {
    week[d] = session(p, keys[i % keys.length], rng(seed + d * 977), weekUse);
  });
  return { createdAt: new Date().toISOString(), seed, week };
}

/* ---------- daily habits ---------- */
export function walkMinutes(p: Profile, restDay: boolean) {
  let m = { lose: 30, fit: 20, muscle: 15, habit: 10 }[p.goal];
  if (bmi(p) >= 30 || p.age >= 65) m = Math.min(m, 15);
  return restDay ? m + 10 : m;
}

/** Three gentle stretches for the daily mobility quest, rotating by date. */
export function mobilityFor(p: Profile, dayIndex: number): string[] {
  const r = rng(dayIndex * 31 + 7);
  const used = new Set<string>();
  const out: string[] = [];
  const focus = [['hamstrings', 'lower back'], ['shoulders', 'chest'], ['quadriceps', 'glutes', 'calves']];
  for (const f of focus) {
    const e = pick({ ...p, level: 0 }, 'stretch', r, used, f);
    if (e) { used.add(e.id); out.push(e.id); }
  }
  return out;
}
