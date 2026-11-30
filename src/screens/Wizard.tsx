import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Equip, Goal, Level, Limit, Profile, Sex } from '../lib/types';
import { bmi, bmiBand, calorieTarget, cautions, hrMax, hrZone, proteinG, round, tdee, waterL } from '../lib/calc';
import { generatePlan } from '../lib/generator';
import { cacheImages, equipName } from '../lib/exercises';
import { plan, profile } from '../lib/store';
import { dayName, fmt, lang, setLang, t, type Key, type Lang } from '../lib/i18n';
import { editing, ExImg, Icon, tab, toast } from '../ui';

const DEFAULT: Profile = {
  name: '', sex: 'x', age: 30, heightCm: 172, weightKg: 75, activity: 1,
  goal: 'fit', level: 0, equipment: [], days: [0, 2, 4], minutes: 30, limits: [],
};

function Option(props: { on: boolean; onClick: () => void; title: string; hint?: string; icon?: ComponentChildren }) {
  return (
    <button class={`option ${props.on ? 'on brackets' : ''}`} onClick={props.onClick} aria-pressed={props.on}>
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
        <button class="nf-btn" onClick={() => set(p.value - p.step)} aria-label={t('decrease', p.label)}>−</button>
        <div class="nf-val" aria-live="polite">
          <span class="big">{fmt(p.value, p.step < 1 ? 1 : 0)}</span>
          <span class="unit">{p.unit}</span>
        </div>
        <button class="nf-btn" onClick={() => set(p.value + p.step)} aria-label={t('increase', p.label)}>+</button>
      </div>
      <input
        type="range" min={p.min} max={p.max} step={p.step} value={p.value} aria-label={p.label}
        style={{ '--fill': `${fill}%` }}
        onInput={(e) => set(Number((e.target as HTMLInputElement).value))}
      />
    </div>
  );
}

/** EN / PT switch, used on the welcome screen and the Body tab. */
export function LangSwitch({ compact = false }: { compact?: boolean }) {
  const opts: [Lang, string][] = compact ? [['en', 'EN'], ['pt', 'PT']] : [['en', 'English'], ['pt', 'Português (Brasil)']];
  return (
    <div class={`seg ${compact ? 'compact' : 'two'}`} role="radiogroup" aria-label={t('language')}>
      {opts.map(([v, label]) => (
        <button key={v} role="radio" aria-checked={lang.value === v} class={lang.value === v ? 'on' : ''} lang={v === 'pt' ? 'pt-BR' : 'en'}
          onClick={() => setLang(v)}>{label}</button>
      ))}
    </div>
  );
}

export function Results({ p }: { p: Profile }) {
  const b = bmi(p);
  const z2 = hrZone(p, 0.6, 0.7);
  const warn = cautions(p);
  const perKg = p.goal === 'muscle' || p.goal === 'lose' ? 1.6 : 1.2;
  return (
    <>
      <div class="stats">
        <div class="stat"><div class="k">{t('stat.bmi')}</div><div class="v">{fmt(b, 1)}</div><div class="s">{t(`bmi.${bmiBand(b)}` as Key)}</div></div>
        <div class="stat"><div class="k">{t('stat.energy')}</div><div class="v">{fmt(round(tdee(p), 10))}<small>kcal</small></div><div class="s">{t('stat.energy.sub')}</div></div>
        <div class="stat"><div class="k">{t('stat.target')}</div><div class="v">{fmt(round(calorieTarget(p), 10))}<small>kcal</small></div><div class="s">{t(p.goal === 'lose' ? 'stat.target.lose' : p.goal === 'muscle' ? 'stat.target.muscle' : 'stat.target.keep')}</div></div>
        <div class="stat"><div class="k">{t('stat.protein')}</div><div class="v">{fmt(proteinG(p))}<small>{t('unit.gday')}</small></div><div class="s">{t('stat.protein.sub', fmt(perKg, 1))}</div></div>
        <div class="stat"><div class="k">{t('stat.water')}</div><div class="v">{fmt(waterL(p), 1)}<small>{t('unit.lday')}</small></div><div class="s">{t('stat.water.sub')}</div></div>
        <div class="stat"><div class="k">{t('stat.hr')}</div><div class="v">{fmt(hrMax(p))}<small>bpm</small></div><div class="s">{t('stat.hr.sub', z2[0], z2[1])}</div></div>
      </div>
      {warn.length > 0 && (
        <div class="note">
          <b>{t('caution.title')}</b>
          {warn.map((k) => t(k)).join(' ')} {t('caution.tail')}
        </div>
      )}
      <p class="fine">{t('results.fine')}</p>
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
    toast(t('toast.planReady', p.name));
    cacheImages(next.week.flatMap((d) => d.items.map((i) => i.ex)).concat('Trail_Running_Walking'));
  };

  const steps: { q: string; hint?: string; body: ComponentChildren; ok?: boolean; cta?: string; action?: () => void }[] = [
    {
      q: t('wiz.welcome.q'),
      hint: t('wiz.welcome.hint'),
      body: (
        <>
          <div class="collage" aria-hidden="true">
            <div class="r-epic"><ExImg id="Dumbbell_Shoulder_Press" /><span class="rarity">{t('wiz.collage.press')}</span></div>
            <div class="r-rare"><ExImg id="Trail_Running_Walking" /><span class="rarity">{t('wiz.collage.walk')}</span></div>
            <div class="r-common"><ExImg id="Cat_Stretch" /><span class="rarity">{t('wiz.collage.stretch')}</span></div>
          </div>
          <div class="label">{t('wiz.name.label')}</div>
          <input class="text-input" placeholder={t('wiz.name.placeholder')} value={p.name} maxLength={24}
            onInput={(e) => up({ name: (e.target as HTMLInputElement).value })} />
        </>
      ),
      cta: t('wiz.welcome.cta'),
    },
    {
      q: t('wiz.sex.q'),
      hint: t('wiz.sex.hint'),
      body: (
        <div class="options">
          {(['m', 'f', 'x'] as Sex[]).map((v) => (
            <Option key={v} on={p.sex === v} onClick={() => up({ sex: v })} title={t(`sex.${v}`)} hint={v === 'x' ? t('sex.x.hint') : undefined} />
          ))}
        </div>
      ),
    },
    { q: t('wiz.age.q'), body: <NumberField label={t('wiz.age.label')} value={p.age} min={14} max={90} step={1} unit={t('unit.years')} onChange={(age) => up({ age })} /> },
    { q: t('wiz.height.q'), body: <NumberField label={t('wiz.height.label')} value={p.heightCm} min={130} max={215} step={1} unit="cm" onChange={(heightCm) => up({ heightCm })} /> },
    { q: t('wiz.weight.q'), hint: t('wiz.weight.hint'), body: <NumberField label={t('wiz.weight.label')} value={p.weightKg} min={35} max={200} step={0.5} unit="kg" onChange={(weightKg) => up({ weightKg })} /> },
    {
      q: t('wiz.activity.q'),
      body: (
        <div class="options">
          {([0, 1, 2, 3] as const).map((i) => (
            <Option key={i} on={p.activity === i} onClick={() => up({ activity: i })} title={t(`activity.${i}`)} hint={t(`activity.${i}.hint`)} />
          ))}
        </div>
      ),
    },
    {
      q: t('wiz.goal.q'),
      body: (
        <div class="options">
          {([['lose', '🔥'], ['muscle', '💪'], ['fit', '🌿'], ['habit', '🌱']] as [Goal, string][]).map(([v, i]) => (
            <Option key={v} on={p.goal === v} onClick={() => up({ goal: v })} title={t(`goal.${v}`)} hint={t(`goal.${v}.hint`)} icon={i} />
          ))}
        </div>
      ),
    },
    {
      q: t('wiz.level.q'),
      body: (
        <div class="options">
          {([0, 1, 2] as Level[]).map((v) => (
            <Option key={v} on={p.level === v} onClick={() => up({ level: v })} title={t(`level.${v}`)} hint={t(`level.${v}.hint`)} />
          ))}
        </div>
      ),
    },
    {
      q: t('wiz.equip.q'),
      hint: t('wiz.equip.hint'),
      body: (
        <div class="options two">
          {(['bar', 'dumbbell', 'kettlebell', 'bands', 'barbell', 'gym', 'foam', 'ball'] as Equip[]).map((v) => (
            <Option key={v} on={p.equipment.includes(v)} onClick={() => up({ equipment: toggle(p.equipment, v) })} title={equipName(v)} />
          ))}
        </div>
      ),
    },
    {
      q: t('wiz.days.q'),
      hint: t('wiz.days.hint'),
      ok: p.days.length >= 2,
      body: (
        <>
          <div class="weekdays" role="group" aria-label={t('wiz.days.label')}>
            {Array.from({ length: 7 }, (_, i) => (
              <button key={i} class={`wd ${p.days.includes(i) ? 'on' : ''}`} aria-pressed={p.days.includes(i)} aria-label={dayName(i, 'long')}
                onClick={() => up({ days: toggle(p.days, i).sort() })}>{dayName(i, 'narrow').toUpperCase()}</button>
            ))}
          </div>
          <p class="hint-line">{p.days.length < 2 ? t('wiz.days.min') : t('wiz.days.count', p.days.length)}</p>
          <div class="label">{t('wiz.minutes')}</div>
          <div class="seg">
            {([15, 30, 45, 60] as const).map((m) => (
              <button key={m} class={p.minutes === m ? 'on' : ''} onClick={() => up({ minutes: m })}>{m}</button>
            ))}
          </div>
        </>
      ),
    },
    {
      q: t('wiz.limits.q'),
      hint: t('wiz.limits.hint'),
      body: (
        <div class="options two">
          {(['knees', 'back', 'shoulders', 'wrists'] as Limit[]).map((v) => (
            <Option key={v} on={p.limits.includes(v)} onClick={() => up({ limits: toggle(p.limits, v) })} title={t(`limit.${v}`)} />
          ))}
        </div>
      ),
      cta: p.limits.length ? t('continue') : t('wiz.limits.none'),
    },
    {
      q: t('wiz.results.q', p.name),
      body: <Results p={p} />,
      cta: profile.value ? t('wiz.rebuild') : t('wiz.build'),
      action: build,
    },
  ];

  const cur = steps[step];
  const next = () => (cur.action ? cur.action() : setStep(step + 1));
  const canCancel = !!profile.value && step === 1;
  const back = () => (canCancel ? (editing.value = false) : step > 0 && setStep(step - 1));

  return (
    <div class="app wiz">
      <div class="wiz-top">
        {(step > 0 || profile.value) && (
          <button class="icon-btn" onClick={back} aria-label={canCancel ? t('cancel') : t('back')}>
            {canCancel ? <Icon.close /> : <Icon.back />}
          </button>
        )}
        {step > 0
          ? <div class="pips" aria-hidden="true">{steps.slice(1).map((_, i) => <i key={i} class={i < step ? 'on' : ''} />)}</div>
          : <div style={{ marginLeft: 'auto' }}><LangSwitch compact /></div>}
      </div>
      <div class="wiz-body" key={step}>
        <h1 class="wiz-q">{cur.q}</h1>
        {cur.hint ? <p class="wiz-hint">{cur.hint}</p> : <div class="wiz-gap" />}
        {cur.body}
      </div>
      <div class="wiz-foot">
        <button class="btn" disabled={cur.ok === false} onClick={next}>{cur.cta ?? t('continue')}</button>
      </div>
    </div>
  );
}
