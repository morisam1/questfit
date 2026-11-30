import { useState } from 'preact/hooks';
import { cacheImages, exName } from '../lib/exercises';
import { generatePlan, walkMinutes } from '../lib/generator';
import { fromKey, plan, profile, today, weekday } from '../lib/store';
import { dayName, t, type Key } from '../lib/i18n';
import { ExImg, Icon, sheet, toast } from '../ui';
import { Prescription } from './Session';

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
    toast(t('toast.rebuilt'));
  };

  return (
    <>
      <header class="page-head">
        <h1 class="h1">{t('plan.title')}</h1>
        <p class="small muted">{t('plan.sub', p.days.length, p.minutes)}</p>
      </header>
      <div class="week" role="tablist">
        {pl.week.map((d, i) => (
          <button key={i} role="tab" aria-selected={sel === i} aria-label={dayName(i, 'long')}
            class={`day ${d.focus ? 'train' : ''} ${i === todayWd ? 'today' : ''} ${sel === i ? 'on brackets' : ''}`}
            onClick={() => setSel(i)}>
            <span>{dayName(i, 'short')}</span><span class="pip" />
          </button>
        ))}
      </div>

      <section class="section">
        <div class="section-head">
          <h2 class="h2">{day.focus ? t(`session.${day.focus}` as Key) : t('plan.restDay')}</h2>
          <span class="count">{dayName(sel, 'long')}</span>
        </div>
        {day.focus ? day.items.map((it, idx) => (
          <button key={idx} class="ex" style={{ width: '100%', gridTemplateColumns: '72px 1fr' }} onClick={() => (sheet.value = { wd: sel, idx })}>
            <span class="ex-media"><ExImg id={it.ex} /></span>
            <span class="ex-info">
              <span class="ex-name">{exName(it.ex)}</span>
              <Prescription it={it} />
            </span>
          </button>
        )) : (
          <div class="rest-card">
            <div class="icon"><Icon.moon /></div>
            <p class="small muted">{t('plan.rest', walkMinutes(p, true))}</p>
          </div>
        )}
      </section>

      <section class="section">
        <button class="btn ghost" onClick={rebuild}><Icon.swap /> {t('plan.rebuild')}</button>
        <p class="fine">{t('plan.rebuild.hint')}</p>
      </section>
    </>
  );
}
