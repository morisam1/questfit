import type { Profile } from './types';

/**
 * Standard estimation formulas. These are population averages, not a medical
 * assessment — the UI says so wherever the numbers are shown.
 */
export const ACTIVITY = [
  { label: 'Mostly sitting', hint: 'Desk job, little walking', factor: 1.2 },
  { label: 'Lightly active', hint: 'Some walking most days', factor: 1.375 },
  { label: 'Active', hint: 'On your feet a lot, or sport 3–5×/week', factor: 1.55 },
  { label: 'Very active', hint: 'Physical job or daily hard training', factor: 1.725 },
] as const;

export function bmi(p: Pick<Profile, 'heightCm' | 'weightKg'>) {
  const m = p.heightCm / 100;
  return p.weightKg / (m * m);
}

export function bmiBand(v: number) {
  if (v < 18.5) return 'Underweight';
  if (v < 25) return 'Healthy range';
  if (v < 30) return 'Overweight';
  if (v < 35) return 'Obesity, class 1';
  if (v < 40) return 'Obesity, class 2';
  return 'Obesity, class 3';
}

/** Mifflin-St Jeor. "Prefer not to say" uses the midpoint of both constants. */
export function bmr(p: Profile) {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return base + (p.sex === 'm' ? 5 : p.sex === 'f' ? -161 : -78);
}

export function tdee(p: Profile) {
  return bmr(p) * ACTIVITY[p.activity].factor;
}

export function calorieTarget(p: Profile) {
  const t = tdee(p);
  if (p.goal === 'lose') return Math.max(bmr(p), t * 0.8);
  if (p.goal === 'muscle') return t * 1.1;
  return t;
}

export function proteinG(p: Profile) {
  const perKg = p.goal === 'muscle' || p.goal === 'lose' ? 1.6 : 1.2;
  return p.weightKg * perKg;
}

export function waterL(p: Profile) {
  return Math.round(p.weightKg * 0.035 * 10) / 10;
}

/** Tanaka (2001): 208 − 0.7 × age */
export function hrMax(p: Profile) {
  return 208 - 0.7 * p.age;
}

export function hrZone(p: Profile, lo: number, hi: number) {
  const m = hrMax(p);
  return [Math.round(m * lo), Math.round(m * hi)] as const;
}

/** Plyometrics and jumping are skipped when this is true. */
export function lowImpact(p: Profile) {
  return p.age >= 60 || bmi(p) >= 32 || p.limits.includes('knees');
}

/** Reasons to suggest a check-up before starting. */
export function cautions(p: Profile) {
  const out: string[] = [];
  const b = bmi(p);
  if (p.age >= 60) out.push('You are 60 or older.');
  if (b >= 35) out.push('Your BMI is 35 or higher.');
  if (b < 18.5) out.push('Your BMI is under 18.5.');
  if (p.limits.length) out.push('You have joints to protect.');
  return out;
}

export function round(n: number, step = 1) {
  return Math.round(n / step) * step;
}
