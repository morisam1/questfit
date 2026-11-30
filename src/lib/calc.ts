import type { Profile } from './types';

/**
 * Standard estimation formulas. These are population averages, not a medical
 * assessment — the UI says so wherever the numbers are shown.
 */
/** Activity multipliers for TDEE, index = Profile.activity. Labels live in i18n (activity.N). */
export const ACTIVITY = [1.2, 1.375, 1.55, 1.725] as const;

export function bmi(p: Pick<Profile, 'heightCm' | 'weightKg'>) {
  const m = p.heightCm / 100;
  return p.weightKg / (m * m);
}

/** WHO band index 0–5 (labels in i18n: bmi.N). */
export function bmiBand(v: number) {
  return v < 18.5 ? 0 : v < 25 ? 1 : v < 30 ? 2 : v < 35 ? 3 : v < 40 ? 4 : 5;
}

/** Mifflin-St Jeor. "Prefer not to say" uses the midpoint of both constants. */
export function bmr(p: Profile) {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return base + (p.sex === 'm' ? 5 : p.sex === 'f' ? -161 : -78);
}

export function tdee(p: Profile) {
  return bmr(p) * ACTIVITY[p.activity];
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
  const out: ('caution.age' | 'caution.bmiHigh' | 'caution.bmiLow' | 'caution.joints')[] = [];
  const b = bmi(p);
  if (p.age >= 60) out.push('caution.age');
  if (b >= 35) out.push('caution.bmiHigh');
  if (b < 18.5) out.push('caution.bmiLow');
  if (p.limits.length) out.push('caution.joints');
  return out;
}

export function round(n: number, step = 1) {
  return Math.round(n / step) * step;
}
