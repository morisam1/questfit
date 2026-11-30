# Questfit

A personal, fully offline PWA that turns a short setup wizard (age, height, weight, goal, equipment, schedule)
into a weekly training plan plus daily quests with XP, levels, streaks and boosts.

- **Stack:** Preact + @preact/signals, Vite, vite-plugin-pwa (Workbox). No UI or icon libraries.
- **Data:** [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain), slimmed to 716 exercises
  and bundled into the app. Photos are converted to small WebP files in `public/ex/`.
- **Storage:** `localStorage` only. No account and no server.
- **Themes:** light and dark, following the OS by default (Body › Appearance to override). Colors are CSS tokens in `src/styles.css`; the dark set lives under `:root[data-theme="dark"]`.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs dist/
npm run preview    # serve dist/ to test the service worker
```

To install on iPhone, serve `dist/` over **HTTPS**, open it in Safari, then choose Share › Add to Home Screen.

## Deploy (GitHub Pages)

Every push to `main` builds and deploys through `.github/workflows/pages.yml`.
One-time setup: repo **Settings › Pages › Build and deployment › Source: GitHub Actions**.
The app is then live at `https://morisam1.github.io/questfit/`.

## Deploy (Docker)

```bash
docker build -t questfit .
docker run -d -p 8080:80 --name questfit questfit
```

Put it behind your reverse proxy or Cloudflare for HTTPS. `nginx.conf` makes sure `sw.js` is never cached,
so updates reach the phone.

## How it works

| Piece | File |
| --- | --- |
| Formulas: BMI, BMR (Mifflin-St Jeor), TDEE, calorie target, protein, water, HR max (Tanaka), zones | `src/lib/calc.ts` |
| Plan generator: split by days per week, slot templates, equipment/level/limit filters, seeded picks, dosage | `src/lib/generator.ts` |
| State, quests, XP, levels, streaks, boost | `src/lib/store.ts` |
| Screens | `src/screens/` (Wizard, Today, Session, ExerciseSheet, Plan, Body) |

**Offline:** the app shell, font and exercise data are precached (about 900 KB). The full photo set (about 15 MB)
is *not* precached. Instead, the photos for your plan are written to the `ex-img` cache as soon as the plan is
built or an exercise is swapped.

**XP:** easy habit 10, medium 20, workout bonus 50, 15 per main exercise, 5 per warm-up/cool-down item.
Every 3 days of streak adds a 0.1× boost (max 1.5×). Level *n* needs 50·(n−1)·n total XP.

## Rebuild the exercise data

```bash
curl -L https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json -o raw/exercises.json
npm run data                                   # writes src/data/exercises.json and raw/curated.json
python3 scripts/fetch_images.py raw/curated.json public/ex   # needs Pillow
```

## Ideas for later

- wger sync, HealthKit via a native wrapper, weight log with a trend line
- Progressive overload: remember the weight used per exercise and suggest +2.5 kg
- Local notifications for the daily quests (iOS 16.4+ web push needs a server, so this would need wger or similar)
