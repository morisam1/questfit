import { computed, effect, signal } from '@preact/signals';
import type { DayLog, Plan, PlanItem, Profile, Quest } from './types';
import { exName, getEx, imgUrl } from './exercises';
import { generatePlan, mobilityFor, SESSIONS, walkMinutes } from './generator';
import { waterL } from './calc';
import { fmt, t, type Key } from './i18n';

/* ---------- persistence (localStorage, fully offline) ---------- */
const KEY = 'questfit.v1';
interface Saved { profile: Profile | null; plan: Plan | null; logs: Record<string, DayLog> }

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* private mode or corrupted data: start fresh */ }
  return { profile: null, plan: null, logs: {} };
}

/**
 * Bring older saves up to date:
 * - v0.1 stored the English workout title in `focus`; now it's the session key.
 * - The exercise list was curated; a plan that uses removed exercises is rebuilt with the same seed.
 */
const OLD_TITLES: Record<string, string> = {
  'Full body A': 'fullA', 'Full body B': 'fullB', 'Upper body': 'upper', 'Lower body': 'lower',
  Push: 'push', Pull: 'pull', Legs: 'legs',
};
function migrate(s: Saved): Saved {
  if (!s.plan || !s.profile) return s;
  const week = s.plan.week.map((d) => ({ ...d, focus: d.focus && !SESSIONS[d.focus] ? OLD_TITLES[d.focus] ?? null : d.focus }));
  const stale = week.some((d) => d.items.some((i) => !getEx(i.ex)));
  return { ...s, plan: stale ? generatePlan(s.profile, s.plan.seed) : { ...s.plan, week } };
}

const initial = migrate(load());
export const profile = signal<Profile | null>(initial.profile);
export const plan = signal<Plan | null>(initial.plan);
export const logs = signal<Record<string, DayLog>>(initial.logs ?? {});

effect(() => {
  const data: Saved = { profile: profile.value, plan: plan.value, logs: logs.value };
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
});

export function resetAll() {
  profile.value = null;
  plan.value = null;
  logs.value = {};
}

export function exportData() {
  return JSON.stringify({ profile: profile.value, plan: plan.value, logs: logs.value }, null, 2);
}

/* ---------- dates ---------- */
export const dateKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const weekday = (d = new Date()) => (d.getDay() + 6) % 7; // Monday = 0
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = signal(dateKey());
// roll over at midnight while the app stays open
setInterval(() => { const k = dateKey(); if (k !== today.value) today.value = k; }, 30_000);

/* ---------- XP ---------- */
export const XP = { Easy: 10, Medium: 20, Hard: 50 } as const;
export const itemXp = (it: PlanItem) => (it.kind === 'main' || it.kind === 'finisher' ? 15 : 5);

export const totalXp = computed(() =>
  Object.values(logs.value).reduce((s, l) => s + Object.values(l.done).reduce((a, b) => a + b, 0), 0),
);

/** XP needed to *reach* level n: 0, 100, 300, 600, 1000 … */
export const xpForLevel = (n: number) => 50 * (n - 1) * n;
export const level = computed(() => {
  let n = 1;
  while (totalXp.value >= xpForLevel(n + 1)) n++;
  const from = xpForLevel(n), to = xpForLevel(n + 1);
  return { n, into: totalXp.value - from, span: to - from };
});

const dayHasQuest = (k: string) => {
  const l = logs.value[k];
  return !!l && Object.keys(l.done).some((x) => !x.startsWith('ex:'));
};

function streakOf(test: (k: string) => boolean) {
  let d = fromKey(today.value);
  if (!test(dateKey(d))) d = addDays(d, -1); // today still open
  let n = 0;
  while (test(dateKey(d))) { n++; d = addDays(d, -1); }
  return n;
}

/** Days in a row with at least one finished quest. */
export const streak = computed(() => streakOf(dayHasQuest));
export const questStreak = (key: string) => streakOf((k) => key in (logs.value[k]?.done ?? {}));

/** Every 3 streak days adds 0.1×, up to 1.5×. */
export const boost = computed(() => 1 + Math.min(5, Math.floor(streak.value / 3)) * 0.1);

/* ---------- quests for a day ---------- */
export function questsFor(k: string): Quest[] {
  const p = profile.value, pl = plan.value;
  if (!p || !pl) return [];
  const wd = weekday(fromKey(k));
  const day = pl.week[wd];
  const rest = !day.focus;
  const out: Quest[] = [];
  if (day.focus) {
    const mins = p.minutes;
    out.push({
      key: 'workout', kind: 'workout', title: t(`session.${day.focus}` as Key), diff: 'Hard', xp: XP.Hard,
      detail: t('workout.detail', day.items.length, mins),
      image: day.items.find((i) => i.kind === 'main')?.ex,
    });
  }
  const walk = walkMinutes(p, rest);
  out.push({ key: 'walk', kind: 'habit', title: t('quest.walk', walk), detail: t('quest.walk.detail'), diff: walk >= 25 ? 'Medium' : 'Easy', xp: walk >= 25 ? XP.Medium : XP.Easy, image: 'Trail_Running_Walking' });
  const mob = mobilityFor(p, fromKey(k).getTime() / 864e5 | 0);
  out.push({ key: 'stretch', kind: 'habit', title: t('quest.stretch'), detail: mob.map(exName).join(', '), diff: 'Easy', xp: XP.Easy, image: mob[0] });
  out.push({ key: 'water', kind: 'habit', title: t('quest.water', fmt(waterL(p), 1)), detail: t('quest.water.detail'), diff: 'Easy', xp: XP.Easy });
  return out;
}

export const questImage = (q: Quest) => (q.image && getEx(q.image) ? imgUrl(q.image, 0) : undefined);

/* ---------- mutations ---------- */
function update(k: string, fn: (l: DayLog) => void) {
  const cur = logs.value[k] ?? { done: {}, sets: {} };
  const next: DayLog = { done: { ...cur.done }, sets: { ...cur.sets } };
  fn(next);
  logs.value = { ...logs.value, [k]: next };
}

/** Returns the XP gained (negative when undone). */
export function toggleQuest(k: string, q: Quest): number {
  let delta = 0;
  update(k, (l) => {
    if (q.key in l.done) { delta = -l.done[q.key]; delete l.done[q.key]; }
    else { delta = Math.round(q.xp * boost.value); l.done[q.key] = delta; }
  });
  return delta;
}

/** Tick the next set of an exercise (wraps back to 0). Returns XP gained. */
export function tickSet(k: string, idx: number, item: PlanItem, setTo?: number): number {
  let delta = 0;
  update(k, (l) => {
    const cur = l.sets[idx] ?? 0;
    const next = setTo ?? (cur >= item.sets ? 0 : cur + 1);
    l.sets[idx] = next;
    const key = `ex:${idx}`;
    if (next >= item.sets && !(key in l.done)) { delta = Math.round(itemXp(item) * boost.value); l.done[key] = delta; }
    if (next < item.sets && key in l.done) { delta = -l.done[key]; delete l.done[key]; }
  });
  return delta;
}

export function finishWorkout(k: string, q: Quest): number {
  if (logs.value[k]?.done.workout != null) return 0;
  return toggleQuest(k, q);
}

export function swapExercise(weekdayIdx: number, itemIdx: number, exId: string) {
  const pl = plan.value;
  if (!pl) return;
  const week = pl.week.map((d, i) =>
    i !== weekdayIdx ? d : { ...d, items: d.items.map((it, j) => (j === itemIdx ? { ...it, ex: exId } : it)) },
  );
  plan.value = { ...pl, week };
}

/** XP per day for the last n days, oldest first. */
export function xpHistory(n: number) {
  const out: { k: string; xp: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const k = dateKey(addDays(fromKey(today.value), -i));
    out.push({ k, xp: Object.values(logs.value[k]?.done ?? {}).reduce((a, b) => a + b, 0) });
  }
  return out;
}
