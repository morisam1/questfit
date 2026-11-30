// Slims free-exercise-db (public domain, github.com/yuhonas/free-exercise-db)
// into a compact dataset the app bundles for offline use.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const KEEP_CATEGORIES = new Set(['strength', 'stretching', 'plyometrics', 'cardio', 'powerlifting']);
const raw = JSON.parse(readFileSync(new URL('../raw/exercises.json', import.meta.url)));

const eq = (e) => {
  switch (e) {
    case null: case undefined: case 'body only': return 'body';
    case 'dumbbell': return 'dumbbell';
    case 'kettlebells': return 'kettlebell';
    case 'bands': return 'bands';
    case 'barbell': case 'e-z curl bar': return 'barbell';
    case 'cable': case 'machine': return 'gym';
    case 'foam roll': return 'foam';
    case 'medicine ball': case 'exercise ball': return 'ball';
    default: return 'other';
  }
};

const out = raw
  .filter((x) => KEEP_CATEGORIES.has(x.category) && x.images?.length)
  .filter((x) => eq(x.equipment) !== 'other')
  .map((x) => ({
    id: x.id,
    n: x.name,
    c: x.category === 'powerlifting' ? 'strength' : x.category,
    l: x.level[0], // b | i | e
    m: x.mechanic === 'compound' ? 1 : 0,
    f: x.force ?? 'static',
    q: eq(x.equipment),
    p: x.primaryMuscles,
    s: x.secondaryMuscles,
    i: x.instructions,
    g: Math.min(2, x.images.length),
  }));

mkdirSync(new URL('../src/data/', import.meta.url), { recursive: true });
writeFileSync(new URL('../src/data/exercises.json', import.meta.url), JSON.stringify(out));
writeFileSync(new URL('../raw/curated.json', import.meta.url), JSON.stringify(raw.filter((x) => out.some((o) => o.id === x.id))));
console.log(`${out.length} exercises kept of ${raw.length}`);
