import { useState } from 'preact/hooks';
import { alternatives } from '../lib/generator';
import { cacheImages, equipName, exName, exSteps, getEx, muscle } from '../lib/exercises';
import { t } from '../lib/i18n';
import { plan, profile, swapExercise } from '../lib/store';
import { ExImg, Frames, Icon, sheet, toast } from '../ui';
import { Prescription } from './Session';

export function ExerciseSheet() {
  const s = sheet.value;
  const [swapping, setSwapping] = useState(false);
  if (!s) return null;
  const item = 'wd' in s ? plan.value!.week[s.wd].items[s.idx] : null;
  const id = item ? item.ex : (s as { ex: string }).ex;
  const ex = getEx(id);
  if (!ex) return null;
  const name = exName(id);
  const close = () => { sheet.value = null; setSwapping(false); };

  const alts = swapping && item && 'wd' in s
    ? alternatives(profile.value!, item, new Set(plan.value!.week[s.wd].items.map((i) => i.ex)))
    : [];

  const choose = (newId: string) => {
    if (!('wd' in s)) return;
    swapExercise(s.wd, s.idx, newId);
    cacheImages([newId]);
    setSwapping(false);
    toast(t('toast.swapped', exName(newId)));
  };

  return (
    <>
      <div class="scrim" onClick={close} />
      <div class="sheet" role="dialog" aria-label={name}>
        <div class="sheet-inner">
          {!swapping ? (
            <>
              <Frames id={id} />
              <div class="sheet-head">
                <h2 class="h2">{name}</h2>
                <button class="icon-btn" onClick={close} aria-label={t('close')}><Icon.close /></button>
              </div>
              {item && <Prescription it={item} />}
              <div class="tags">
                {ex.p.map((m) => <span key={m} class="tag main">{muscle(m)}</span>)}
                {ex.s.slice(0, 3).map((m) => <span key={m} class="tag">{muscle(m)}</span>)}
                <span class="tag">{equipName(ex.q)}</span>
              </div>
              <ol class="steps">
                {exSteps(id).map((step, i) => <li key={i}>{step}</li>)}
              </ol>
              {item && <button class="btn ghost" onClick={() => setSwapping(true)}><Icon.swap /> {t('swap.cta')}</button>}
            </>
          ) : (
            <>
              <div class="sheet-head">
                <h2 class="h2">{t('swap.title', name)}</h2>
                <button class="icon-btn" onClick={() => setSwapping(false)} aria-label={t('back')}><Icon.back /></button>
              </div>
              <p class="small muted" style={{ marginBottom: 'var(--s4)' }}>{t('swap.hint')}</p>
              {alts.length === 0 && <p class="small">{t('swap.none')}</p>}
              {alts.map((a) => (
                <button key={a.id} class="alt" onClick={() => choose(a.id)}>
                  <span class="ex-media"><ExImg id={a.id} /></span>
                  <span>
                    <div class="ex-name">{exName(a.id)}</div>
                    <div class="tiny muted" style={{ marginTop: 4 }}>{t('swap.with', a.p.map(muscle).join(', '), equipName(a.q))}</div>
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}
