import { useEffect, useState } from 'preact/hooks';
import type { PlanItem } from '../lib/types';
import { exName } from '../lib/exercises';
import { t } from '../lib/i18n';
import { finishWorkout, fromKey, logs, plan, questsFor, tickSet, weekday } from '../lib/store';
import { Chip, ExImg, Icon, sessionDate, sheet, toast } from '../ui';

const GROUPS: PlanItem['kind'][] = ['warmup', 'main', 'finisher', 'cooldown'];

export function Prescription({ it }: { it: PlanItem }) {
  return (
    <div class="ex-meta">
      <Chip sm tone="ghost">{t('presc.sets', it.sets)}</Chip>
      <Chip sm tone="ghost">{it.reps ? t('presc.reps', it.reps) : t('presc.secs', it.secs ?? 0)}</Chip>
      {it.kind === 'main' && <Chip sm tone="ghost">{t('presc.rest', it.rest)}</Chip>}
    </div>
  );
}

function RestTimer({ until, onDone }: { until: number; onDone: () => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const h = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(h);
  }, []);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  useEffect(() => { if (left === 0) onDone(); }, [left]);
  return (
    <div class="rest-timer" role="timer">
      <span>{t('rest')}</span>
      <span class="t">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
      <button class="btn sm secondary" onClick={onDone}>{t('skip')}</button>
    </div>
  );
}

export function Session({ k }: { k: string }) {
  const wd = weekday(fromKey(k));
  const day = plan.value!.week[wd];
  const log = logs.value[k];
  const q = questsFor(k).find((x) => x.key === 'workout')!;
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const finished = log?.done.workout != null;
  const doneN = day.items.filter((_, i) => log?.done[`ex:${i}`] != null).length;

  const onSet = (idx: number, it: PlanItem, s: number) => {
    const cur = log?.sets[idx] ?? 0;
    const to = s + 1 === cur ? s : s + 1; // tapping the last ticked set unticks it
    const d = tickSet(k, idx, it, to);
    if (d > 0) toast(exName(it.ex), d);
    if (to > cur && it.kind === 'main' && to < it.sets) setRestUntil(Date.now() + it.rest * 1000);
  };

  const finish = () => {
    const d = finishWorkout(k, q);
    if (d > 0) toast(t('toast.workoutDone'), d);
    sessionDate.value = null;
  };

  return (
    <div class="screen" role="dialog" aria-label={q.title}>
      <div class="screen-inner">
        <div class="topbar">
          <button class="wiz-back" onClick={() => (sessionDate.value = null)} aria-label={t('session.close')}><Icon.back /></button>
          <Chip tone={finished ? 'mint' : 'ghost'}>{t('session.done', doneN, day.items.length)}</Chip>
        </div>
        <h1 class="h1">{q.title}</h1>
        <div class="bar"><i style={{ width: `${(doneN / day.items.length) * 100}%` }} /></div>

        {GROUPS.map((kind) => {
          const rows = day.items.map((it, idx) => ({ it, idx })).filter((r) => r.it.kind === kind);
          if (!rows.length) return null;
          return (
            <section key={kind}>
              <h2 class="group-title">{t(`group.${kind}`)}</h2>
              {rows.map(({ it, idx }) => {
                const name = exName(it.ex);
                const ticked = log?.sets[idx] ?? 0;
                const done = ticked >= it.sets;
                return (
                  <div key={idx} class={`ex-row ${done ? 'done' : ''}`}>
                    <button class="thumb" onClick={() => (sheet.value = { wd, idx })} aria-label={t('howTo', name)}>
                      <ExImg id={it.ex} />
                    </button>
                    <div>
                      <button class="ex-name" onClick={() => (sheet.value = { wd, idx })}>{name}</button>
                      <Prescription it={it} />
                    </div>
                    <div class="sets">
                      {Array.from({ length: it.sets }, (_, s) => (
                        <button key={s} class={`set ${s < ticked ? 'on' : ''}`} onClick={() => onSet(idx, it, s)}
                          aria-label={t('set.aria', s + 1, s < ticked)}>
                          {s < ticked ? '✓' : it.sets === 1 ? t('set.single') : t('set.n', s + 1)}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
      <div class="dock">
        <div class="dock-inner">
          {restUntil && <RestTimer until={restUntil} onDone={() => setRestUntil(null)} />}
          {finished
            ? <button class="btn dark" onClick={() => (sessionDate.value = null)}>{t('finish.back')}</button>
            : <button class="btn" disabled={doneN === 0} onClick={finish}>
                {doneN === day.items.length ? t('finish.all', q.xp) : t('finish.left', day.items.length - doneN)}
              </button>}
        </div>
      </div>
    </div>
  );
}
