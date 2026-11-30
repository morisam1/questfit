// Builds the app's exercise data.
//
// Inputs
//   raw/exercises.json   free-exercise-db (public domain, github.com/yuhonas/free-exercise-db)
//   content/*.txt        our own short, clear text in English and Brazilian Portuguese.
//                        Only exercises written there are included in the app.
// Outputs
//   src/data/exercises.json   metadata used by the plan generator
//   src/data/text-en.json     { id: [name, step, step, …] }
//   src/data/text-pt.json     same, in Portuguese
//   raw/curated.json          source records for the included exercises (used by fetch_images.py)
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const raw = JSON.parse(readFileSync(new URL('raw/exercises.json', root)));
const byName = new Map(raw.map((x) => [x.name, x]));

/* ---------- parse content/*.txt ---------- */
const text = new Map(); // source name -> { en: [...], pt: [...] }
const errors = [];
for (const file of readdirSync(new URL('content/', root)).filter((f) => f.endsWith('.txt')).sort()) {
  let cur = null, lang = null;
  readFileSync(new URL(`content/${file}`, root), 'utf8').split('\n').forEach((line, i) => {
    const where = `${file}:${i + 1}`;
    line = line.trimEnd();
    if (!line || line.startsWith('#')) return;
    if (line.startsWith('@ ')) {
      const name = line.slice(2).trim();
      if (!byName.has(name)) errors.push(`${where} unknown exercise "${name}"`);
      if (text.has(name)) errors.push(`${where} duplicate "${name}"`);
      cur = { en: [], pt: [] };
      text.set(name, cur);
      lang = null;
    } else if (/^(en|pt): /.test(line)) {
      lang = line.slice(0, 2);
      cur[lang].push(line.slice(4).trim());
    } else if (line.startsWith('- ') && cur && lang) {
      cur[lang].push(line.slice(2).trim());
    } else {
      errors.push(`${where} can't read line: ${line}`);
    }
  });
}
for (const [name, t] of text) {
  for (const l of ['en', 'pt']) {
    if (t[l].length < 3) errors.push(`"${name}" needs a ${l} name and at least 2 steps`);
  }
  if (t.en.length !== t.pt.length) errors.push(`"${name}" has ${t.en.length - 1} en steps but ${t.pt.length - 1} pt steps`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

/* ---------- metadata ---------- */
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

const picked = [...text.keys()].map((n) => byName.get(n));
const meta = picked.map((x) => ({
  id: x.id,
  c: x.category === 'powerlifting' ? 'strength' : x.category,
  l: x.level[0], // b | i | e
  m: x.mechanic === 'compound' ? 1 : 0,
  f: x.force ?? 'static',
  q: eq(x.equipment),
  p: x.primaryMuscles,
  s: x.secondaryMuscles,
  g: Math.min(2, x.images.length),
}));

const out = (lang) => Object.fromEntries(picked.map((x) => [x.id, text.get(x.name)[lang]]));

mkdirSync(new URL('src/data/', root), { recursive: true });
writeFileSync(new URL('src/data/exercises.json', root), JSON.stringify(meta));
writeFileSync(new URL('src/data/text-en.json', root), JSON.stringify(out('en')));
writeFileSync(new URL('src/data/text-pt.json', root), JSON.stringify(out('pt')));
writeFileSync(new URL('raw/curated.json', root), JSON.stringify(picked));
console.log(`${meta.length} exercises written in English and Portuguese`);
