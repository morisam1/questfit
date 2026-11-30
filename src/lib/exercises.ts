import type { Exercise } from './types';
import data from '../data/exercises.json';

export const EXERCISES = data as Exercise[];
const byId = new Map(EXERCISES.map((e) => [e.id, e]));

export function getEx(id: string): Exercise | undefined {
  return byId.get(id);
}

export function imgUrl(id: string, frame = 0) {
  return `${import.meta.env.BASE_URL}ex/${id}-${frame}.webp`;
}

/** Store every photo the plan uses in the offline cache. */
export async function cacheImages(ids: string[]) {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open('ex-img');
    const urls = [...new Set(ids)].flatMap((id) => {
      const ex = byId.get(id);
      return ex ? Array.from({ length: ex.g }, (_, i) => new URL(imgUrl(id, i), location.href).href) : [];
    });
    const missing: string[] = [];
    for (const u of urls) if (!(await cache.match(u))) missing.push(u);
    // small batches keep mobile Safari happy
    for (let i = 0; i < missing.length; i += 8) {
      await Promise.all(missing.slice(i, i + 8).map((u) => cache.add(u).catch(() => {})));
    }
  } catch {
    /* offline cache is best-effort */
  }
}

const MUSCLE_LABEL: Record<string, string> = {
  abdominals: 'Abs', abductors: 'Outer thighs', adductors: 'Inner thighs', biceps: 'Biceps',
  calves: 'Calves', chest: 'Chest', forearms: 'Forearms', glutes: 'Glutes', hamstrings: 'Hamstrings',
  lats: 'Lats', 'lower back': 'Lower back', 'middle back': 'Mid back', neck: 'Neck',
  quadriceps: 'Quads', shoulders: 'Shoulders', traps: 'Traps', triceps: 'Triceps',
};
export const muscle = (m: string) => MUSCLE_LABEL[m] ?? m;

export const EQUIP_LABEL: Record<string, string> = {
  body: 'Bodyweight', bar: 'Pull-up bar', dumbbell: 'Dumbbells', kettlebell: 'Kettlebell', bands: 'Bands',
  barbell: 'Barbell', gym: 'Gym machines', foam: 'Foam roller', ball: 'Exercise ball',
};
