import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Equip, Goal, Level, Limit, Profile, Sex } from '../lib/types';
import { ACTIVITY, bmi, bmiBand, calorieTarget, cautions, hrMax, hrZone, proteinG, round, tdee, waterL } from '../lib/calc';
import { generatePlan } from '../lib/generator';
import { cacheImages, EQUIP_LABEL } from '../lib/exercises';
import { plan, profile } from '../lib/store';
import { editing, ExImg, fmt, Icon, tab, toast } from '../ui';

const DEFAULT: Profile = {
  name: '', sex: 'x', age: 30, heightCm: 172, weightKg: 75, activity: 1,
  goal: 'fit', level: 0, equipment: [], days: [0, 2, 4], minutes: 30, limits: [],
};

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const WEEK_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function Option(props: { on: boolean; onClick: () => void; title: string; hint?: string; icon?: ComponentChildren }) {
  return (
    <button class={`option ${props.on ? 'on' : ''}`} onClick={props.onClick} aria-pressed={props.on}>
      {props.icon != null && <span class="o-icon">{props.on ? <Icon.check /> : props.icon}</span>}
      <span>
        <div class="o-title">{props.title}</div>
        {props.hint && <div class="o-hint">{props.hint}</div>}
      </span>
    </button>
  );
}

function NumberField(p: { value: number; min: number; max: number; step: number; unit: string; label: string; onChange: (v: number) => void }) {
  const set = (v: number) => p.onChange(Math.min(p.max, Math.max(p.min, Math.round(v / p.step) * p.step)));
  const fill = ((p.value - p.min) / (p.max - p.min)) * 100;
  return (
    <div class="number-field">
      <div class="nf-row">
        <button class="nf-btn" onClick={() => set(p.value - p.step)} aria-label={`Decrease ${p.label}`}>−</button>
        <div class="nf-val" aria-live="polite">
          <span class="big-num">{p.step < 1 ? p.value.toFixed(1) : p.value}</span>
          <span class="unit">{p.unit}</span>
        </div>
        <button class="nf-btn" onClick={() => set(p.value + p.step)} aria-label={`Increase ${p.label}`}>+</button>
      </div>
      <input
        type="range" min={p.min} max={p.max} step={p.step} value={p.value} aria-label={p.label}
        style={{ '--fill': `${fill}%` }}
        onInput={(e) => set(Number((e.target as HTMLInputElement).value))}
      />
    </div>
  );
}

export function Results({ p }: { p: Profile }) {
  const b = bmi(p);
  const z2 = hrZone(p, 0.6, 0.7);
  const warn = cautions(p);
  return (
    <>
      <div class="stats">
        <div class="stat"><div class="k">BMI</div><div class="v">{b.toFixed(1)}</div><div class="s">{bmiBand(b)}</div></div>
        <div class="stat"><div class="k">Daily energy</div><div class="v">{fmt(round(tdee(p), 10))}<small>kcal</small></div><div class="s">What you burn on a normal day</div></div>
        <div class="stat"><div class="k">Calorie target</div><div class="v">{fmt(round(calorieTarget(p), 10))}<small>kcal</small></div><div class="s">{p.goal === 'lose' ? 'About 20% under, to lose fat' : p.goal === 'muscle' ? 'About 10% over, to build muscle' : 'Matches what you burn'}</div></div>
        <div class="stat"><div class="k">Protein</div><div class="v">{Math.round(proteinG(p))}<small>g/day</small></div><div class="s">{p.goal === 'muscle' || p.goal === 'lose' ? '1.6 g per kg' : '1.2 g per kg'}</div></div>
        <div class="stat"><div class="k">Water</div><div class="v">{waterL(p).toFixed(1)}<small>L/day</small></div><div class="s">35 ml per kg</div></div>
        <div class="stat"><div class="k">Max heart rate</div><div class="v">{Math.round(hrMax(p))}<small>bpm</small></div><div class="s">Easy cardio zone {z2[0]}–{z2[1]} bpm</div></div>
      </div>
      {warn.length > 0 && (
        <div class="note">
          <b>Check with a doctor before you start</b>
          {warn.join(' ')} The plan keeps things low-impact, but a quick check-up is worth it.
        </div>
      )}
      <p class="fine">
        Estimates from standard formulas (Mifflin-St Jeor for energy, Tanaka for heart rate). They describe an average person with
        your numbers, not you specifically, and they aren't medical advice.
      </p>
    </>
  );
}

export function Wizard() {
  const [p, setP] = useState<Profile>(profile.value ?? DEFAULT);
  const [step, setStep] = useState(profile.value ? 1 : 0);
  const up = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const build = () => {
    const next = generatePlan(p);
    profile.value = p;
    plan.value = next;
    editing.value = false;
    tab.value = 'today';
    toast(profile.value?.name ? `Your plan is ready, ${p.name}` : 'Your plan is ready');
    cacheImages(next.week.flatMap((d) => d.items.map((i) => i.ex)).concat('Trail_Running_Walking'));
  };

  const steps: { q: string; hint?: string; body: ComponentChildren; ok?: boolean; cta?: string; action?: () => void }[] = [
    {
      q: 'Daily quests built around your body',
      hint: 'Answer a few questions and you get a weekly training plan plus small daily habits. Everything stays on this phone.',
      body: (
        <>
          <div class="collage" aria-hidden="true">
            <div><ExImg id="Dumbbell_Shoulder_Press" /><span class="tag"><Icon.check /> Shoulder press</span></div>
            <div><ExImg id="Trail_Running_Walking" /><span class="tag"><Icon.check /> Walk</span></div>
            <div><ExImg id="Cat_Stretch" /><span class="tag"><Icon.check /> Stretch</span></div>
          </div>
          <div class="label">What should we call you?</div>
          <input class="text-input" placeholder="Your name (optional)" value={p.name} maxLength={24}
            onInput={(e) => up({ name: (e.target as HTMLInputElement).value })} />
        </>
      ),
      cta: 'Start',
    },
    {
      q: 'Which formula fits you?',
      hint: 'Only used to estimate how many calories you burn.',
      body: (
        <div class="options">
          {([['m', 'Male'], ['f', 'Female'], ['x', 'Prefer not to say', 'We average both formulas']] as [Sex, string, string?][]).map(([v, t, h]) => (
            <Option key={v} on={p.sex === v} onClick={() => up({ sex: v })} title={t} hint={h} />
          ))}
        </div>
      ),
    },
    { q: 'How old are you?', body: <NumberField label="age" value={p.age} min={14} max={90} step={1} unit="years" onChange={(age) => up({ age })} /> },
    { q: 'How tall are you?', body: <NumberField label="height" value={p.heightCm} min={130} max={215} step={1} unit="cm" onChange={(heightCm) => up({ heightCm })} /> },
    { q: 'What do you weigh?', hint: 'Use your morning weight if you know it.', body: <NumberField label="weight" value={p.weightKg} min={35} max={200} step={0.5} unit="kg" onChange={(weightKg) => up({ weightKg })} /> },
    {
      q: 'How active is a normal day?',
      body: (
        <div class="options">
          {ACTIVITY.map((a, i) => (
            <Option key={i} on={p.activity === i} onClick={() => up({ activity: i as Profile['activity'] })} title={a.label} hint={a.hint} />
          ))}
        </div>
      ),
    },
    {
      q: 'What are you training for?',
      body: (
        <div class="options">
          {([
            ['lose', 'Lose fat', 'Shorter rests, more reps, a cardio finisher', '🔥'],
            ['muscle', 'Build muscle', 'Heavier sets of 8–12 with longer rests', '💪'],
            ['fit', 'Get fit and move well', 'Balanced strength with daily mobility', '🌿'],
            ['habit', 'Just build the habit', 'Short sessions that are easy to keep', '🌱'],
          ] as [Goal, string, string, string][]).map(([v, t, h, i]) => (
            <Option key={v} on={p.goal === v} onClick={() => up({ goal: v })} title={t} hint={h} icon={i} />
          ))}
        </div>
      ),
    },
    {
      q: 'How much have you trained before?',
      body: (
        <div class="options">
          {([
            [0, 'New or coming back', 'Simple moves, fewer sets'],
            [1, 'Some experience', 'Comfortable with the basic lifts'],
            [2, 'Experienced', 'Train regularly, know your form'],
          ] as [Level, string, string][]).map(([v, t, h]) => (
            <Option key={v} on={p.level === v} onClick={() => up({ level: v })} title={t} hint={h} />
          ))}
        </div>
      ),
    },
    {
      q: 'What equipment do you have?',
      hint: 'Bodyweight moves are always included. Pick everything you can use.',
      body: (
        <div class="options two">
          {(['bar', 'dumbbell', 'kettlebell', 'bands', 'barbell', 'gym', 'foam', 'ball'] as Equip[]).map((v) => (
            <Option key={v} on={p.equipment.includes(v)} onClick={() => up({ equipment: toggle(p.equipment, v) })} title={EQUIP_LABEL[v]} />
          ))}
        </div>
      ),
    },
    {
      q: 'When can you train?',
      hint: 'Pick your workout days. Walks and stretches show up every day.',
      ok: p.days.length >= 2,
      body: (
        <>
          <div class="weekdays" role="group" aria-label="Training days">
            {WEEK.map((d, i) => (
              <button key={i} class={`wd ${p.days.includes(i) ? 'on' : ''}`} aria-pressed={p.days.includes(i)} aria-label={WEEK_FULL[i]}
                onClick={() => up({ days: toggle(p.days, i).sort() })}>{d}</button>
            ))}
          </div>
          <p class="small muted" style={{ marginTop: 10 }}>{p.days.length < 2 ? 'Pick at least 2 days.' : `${p.days.length} workouts a week`}</p>
          <div class="label">Minutes per workout</div>
          <div class="seg">
            {([15, 30, 45, 60] as const).map((m) => (
              <button key={m} class={p.minutes === m ? 'on' : ''} onClick={() => up({ minutes: m })}>{m}</button>
            ))}
          </div>
        </>
      ),
    },
    {
      q: 'Anything to go easy on?',
      hint: 'Moves that load these areas are left out of your plan.',
      body: (
        <div class="options two">
          {([['knees', 'Knees'], ['back', 'Lower back'], ['shoulders', 'Shoulders'], ['wrists', 'Wrists']] as [Limit, string][]).map(([v, t]) => (
            <Option key={v} on={p.limits.includes(v)} onClick={() => up({ limits: toggle(p.limits, v) })} title={t} />
          ))}
        </div>
      ),
      cta: p.limits.length ? 'Continue' : 'Nothing, continue',
    },
    {
      q: p.name ? `Your numbers, ${p.name}` : 'Your numbers',
      body: <Results p={p} />,
      cta: profile.value ? 'Rebuild my plan' : 'Build my plan',
      action: build,
    },
  ];

  const cur = steps[step];
  const next = () => (cur.action ? cur.action() : setStep(step + 1));
  const back = () => (step > 0 && !(profile.value && step === 1) ? setStep(step - 1) : profile.value && (editing.value = false));

  return (
    <div class="app wiz">
      <div class="wiz-top">
        {(step > 0 || profile.value) && (
          <button class="wiz-back" onClick={back} aria-label={profile.value && step === 1 ? 'Cancel' : 'Back'}>
            {profile.value && step === 1 ? <Icon.close /> : <Icon.back />}
          </button>
        )}
        {step > 0 && <div class="wiz-progress"><i style={{ width: `${(step / (steps.length - 1)) * 100}%` }} /></div>}
      </div>
      <div class="wiz-body" key={step}>
        <h1 class="wiz-q">{cur.q}</h1>
        {cur.hint && <p class="wiz-hint">{cur.hint}</p>}
        {!cur.hint && <div style={{ height: 18 }} />}
        {cur.body}
      </div>
      <div class="wiz-foot">
        <button class="btn" disabled={cur.ok === false} onClick={next}>{cur.cta ?? 'Continue'}</button>
      </div>
    </div>
  );
}
