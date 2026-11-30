import type { Exercise } from './types';
import data from '../data/exercises.json';
import textEn from '../data/text-en.json';
import textPt from '../data/text-pt.json';
import { lang, t, type Key } from './i18n';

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

const TEXT: Record<string, Record<string, string[]>> = { en: textEn, pt: textPt };

/** Exercise name in the current language. */
export const exName = (id: string) => TEXT[lang.value][id]?.[0] ?? id.replace(/_/g, ' ');
/** Short how-to steps in the current language. */
export const exSteps = (id: string) => TEXT[lang.value][id]?.slice(1) ?? [];

export const muscle = (m: string) => t(`m.${m}` as Key);
export const equipName = (q: string) => t(`eq.${q}` as Key);
