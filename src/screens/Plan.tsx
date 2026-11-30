import { useState } from 'preact/hooks';
import { getEx } from '../lib/exercises';
import { generatePlan, walkMinutes } from '../lib/generator';
import { fromKey, plan, profile, today, weekday } from '../lib/store';
import { cacheImages } from '../lib/exercises';
import { ExImg, Icon, sheet, toast } from '../ui';
import { Prescription } from './Session';

const SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function PlanScreen() {
  const todayWd = weekday(fromKey(today.value));
  const [sel, setSel] = useState(todayWd);
  const p = profile.value!;
  const pl = plan.value!;
  const day = pl.week[sel];

  const rebuild = () => {
    const next = generatePlan(p);
    plan.value = next;
    cacheImages(next.week.flatMap((d) => d.items.map((i) => i.ex)));
    toast('New exercises picked for your week');
  };

  return (
    <>
      <header class="hero" style={{ paddingBottom: 14 }}>
        <h1 class="h1">This week</h1>
        <p class="small muted" style={{ margin: '6px 0 0' }}>{p.days.length} workouts of {p.minutes} min. Tap an exercise to see how it's done or swap it.</p>
      </header>
      <div class="week" role="tablist">
        {SHORT.map((d, i) => (
          <button key={i} role="tab" aria-selected={sel === i} aria-label={LONG[i]}
            class={`day ${pl.week[i].focus ? 'train' : ''} ${i === todayWd ? 'today' : ''} ${sel === i ? 'on' : ''}`}
            onClick={() => setSel(i)}>
            {d}<span class="dot" />
          </button>
        ))}
      </div>

      <section class="section">
        <div class="section-head">
          <h2 class="h2">{day.focus ?? 'Rest day'}</h2>
          <span class="small muted">{LONG[sel]}</span>
        </div>
        {day.focus ? day.items.map((it, idx) => {
          const ex = getEx(it.ex);
          return (
            <button key={idx} class="ex-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => (sheet.value = { wd: sel, idx })}>
              <span class="thumb"><ExImg id={it.ex} /></span>
              <span>
                <div class="ex-name">{ex?.n}</div>
                <Prescription it={it} />
              </span>
            </button>
          );
        }) : (
          <div class="rest-card">
            <div class="icon"><Icon.moon /></div>
            <div class="small muted">Recovery is where you get stronger. Today's quests are a {walkMinutes(p, true)} min walk, a stretch and water.</div>
          </div>
        )}
      </section>

      <section class="section">
        <button class="btn secondary" onClick={rebuild}><Icon.swap /> Pick new exercises</button>
        <p class="fine">Keeps your answers and your XP. Only the exercises change.</p>
      </section>
    </>
  );
}
