import { useState } from 'preact/hooks';
import { alternatives } from '../lib/generator';
import { cacheImages, EQUIP_LABEL, getEx, muscle } from '../lib/exercises';
import { plan, profile, swapExercise } from '../lib/store';
import { Chip, ExImg, Frames, Icon, sheet, toast } from '../ui';
import { Prescription } from './Session';

export function ExerciseSheet() {
  const s = sheet.value;
  const [swapping, setSwapping] = useState(false);
  if (!s) return null;
  const item = 'wd' in s ? plan.value!.week[s.wd].items[s.idx] : null;
  const id = item ? item.ex : (s as { ex: string }).ex;
  const ex = getEx(id);
  if (!ex) return null;
  const close = () => { sheet.value = null; setSwapping(false); };

  const alts = swapping && item && 'wd' in s
    ? alternatives(profile.value!, item, new Set(plan.value!.week[s.wd].items.map((i) => i.ex)))
    : [];

  const choose = (newId: string) => {
    if (!('wd' in s)) return;
    swapExercise(s.wd, s.idx, newId);
    cacheImages([newId]);
    setSwapping(false);
    toast(`Swapped in ${getEx(newId)?.n}`);
  };

  return (
    <>
      <div class="scrim" onClick={close} />
      <div class="sheet" role="dialog" aria-label={ex.n}>
        <div class="sheet-inner">
          <div class="grip" />
          {!swapping ? (
            <>
              <Frames id={id} />
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'start', marginTop: 16 }}>
                <h2 class="h2">{ex.n}</h2>
                <button class="wiz-back" onClick={close} aria-label="Close"><Icon.close /></button>
              </div>
              {item && <Prescription it={item} />}
              <div class="chips" style={{ marginTop: 10 }}>
                {ex.p.map((m) => <Chip key={m} sm tone="violet">{muscle(m)}</Chip>)}
                {ex.s.slice(0, 3).map((m) => <Chip key={m} sm>{muscle(m)}</Chip>)}
                <Chip sm tone="ghost">{EQUIP_LABEL[ex.q]}</Chip>
              </div>
              <ol class="steps">
                {ex.i.map((t, i) => <li key={i}>{t}</li>)}
              </ol>
              {item && (
                <button class="btn secondary" style={{ marginTop: 20 }} onClick={() => setSwapping(true)}>
                  <Icon.swap /> Swap exercise
                </button>
              )}
            </>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <h2 class="h2">Swap {ex.n}</h2>
                <button class="wiz-back" onClick={() => setSwapping(false)} aria-label="Back"><Icon.back /></button>
              </div>
              <p class="small muted" style={{ margin: '0 0 14px' }}>Same movement, using equipment you have. The swap applies every week.</p>
              {alts.length === 0 && <p class="small">No other matches for your equipment. Add equipment in your answers to see more.</p>}
              {alts.map((a) => (
                <button key={a.id} class="alt" onClick={() => choose(a.id)}>
                  <span class="thumb"><ExImg id={a.id} /></span>
                  <span>
                    <div class="h3" style={{ fontSize: 15.5 }}>{a.n}</div>
                    <div class="tiny muted" style={{ marginTop: 3 }}>{a.p.map(muscle).join(', ')} with {EQUIP_LABEL[a.q].toLowerCase()}</div>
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
