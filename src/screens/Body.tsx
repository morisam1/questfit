import { useState } from 'preact/hooks';
import { exportData, fromKey, level, profile, resetAll, streak, today, totalXp, xpHistory, logs } from '../lib/store';
import { editing } from '../ui';
import { themePref, type ThemePref } from '../lib/theme';
import { fmt, locale, t } from '../lib/i18n';
import { LangSwitch, Results } from './Wizard';

export function Body() {
  const p = profile.value!;
  const [confirm, setConfirm] = useState(false);
  const hist = xpHistory(14);
  const max = Math.max(50, ...hist.map((h) => h.xp));
  const daysActive = Object.values(logs.value).filter((l) => Object.keys(l.done).length).length;

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `questfit-${today.value}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <header class="hero" style={{ paddingBottom: 14 }}>
        <h1 class="h1">{t('body.title', p.name)}</h1>
        <p class="small muted" style={{ margin: '6px 0 0' }}>{t('body.sub', p.age, p.heightCm, fmt(p.weightKg, p.weightKg % 1 ? 1 : 0))}</p>
      </header>

      <Results p={p} />

      <section class="section">
        <div class="section-head"><h2 class="h3">{t('hist.title')}</h2><span class="small muted">{t('hist.unit')}</span></div>
        <div class="chart" role="img" aria-label={t('hist.aria')}>
          {hist.map((h) => (
            <div key={h.k} class={`col ${h.xp === 0 ? 'zero' : ''} ${h.k === today.value ? 'today' : ''}`} title={`${h.k}: ${h.xp} XP`}>
              <i style={{ height: `${(h.xp / max) * 100}%` }} />
              <span>{fromKey(h.k).toLocaleDateString(locale(), { weekday: 'narrow' }).toUpperCase()}</span>
            </div>
          ))}
        </div>
        <div class="stats" style={{ marginTop: 10 }}>
          <div class="stat"><div class="k">{t('stat.level')}</div><div class="v">{level.value.n}</div><div class="s">{t('stat.totalXp', fmt(totalXp.value))}</div></div>
          <div class="stat"><div class="k">{t('stat.activeDays')}</div><div class="v">{daysActive}</div><div class="s">{t('stat.streak', streak.value)}</div></div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="h3">{t('language')}</h2></div>
        <LangSwitch />
      </section>

      <section class="section">
        <div class="section-head"><h2 class="h3">{t('appearance')}</h2><span class="small muted">{t('appearance.hint')}</span></div>
        <div class="seg three" role="radiogroup" aria-label={t('appearance')}>
          {(['system', 'light', 'dark'] as ThemePref[]).map((v) => (
            <button key={v} role="radio" aria-checked={themePref.value === v} class={themePref.value === v ? 'on' : ''}
              onClick={() => (themePref.value = v)}>{t(`theme.${v}`)}</button>
          ))}
        </div>
      </section>

      <section class="section">
        <div class="list">
          <button onClick={() => (editing.value = true)}>{t('edit.cta')}<span class="muted small">{t('edit.hint')}</span></button>
          <button onClick={download}>{t('export.cta')}<span class="muted small">{t('export.hint')}</span></button>
          {!confirm
            ? <button class="danger" onClick={() => setConfirm(true)}>{t('reset.cta')}</button>
            : <button class="danger" onClick={() => { resetAll(); setConfirm(false); }}>{t('reset.confirm')}</button>}
        </div>
        <p class="fine">{t('body.footer')}</p>
      </section>
    </>
  );
}
