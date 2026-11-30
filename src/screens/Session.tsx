import { useEffect, useState } from 'preact/hooks';
import type { PlanItem } from '../lib/types';
import { exName } from '../lib/exercises';
import { t } from '../lib/i18n';
import { finishWorkout, fromKey, logs, plan, questsFor, tickSet, weekday } from '../lib/store';
import { ExImg, Icon, Rarity, sessionDate, sheet, toast } from '../ui';

const GROUPS: PlanItem['kind'][] = ['warmup', 'main', 'finisher', 'cooldown'];

/** "4 sets  8–12 reps  90 s rest" with the numbers emphasized. One line on phones. */
export function Prescription({ it }: { it: PlanItem }) {
  return (
    <div class="ex-stats">
      <span><b>{it.sets}</b> {t('u.sets', it.sets)}</span>
      {it.reps ? <span><b>{it.reps}</b> {t('u.reps')}</span> : <span><b>{it.secs}</b> s</span>}
      {it.kind === 'main' && <span><b>{it.rest}</b> s {t('u.rest')}</span>}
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
      <span class="label-sm">{t('rest')}</span>
      <span class="t">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
      <button class="btn sm ghost" onClick={onDone}>{t('skip')}</button>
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
          <button class="icon-btn" onClick={() => (sessionDate.value = null)} aria-label={t('session.close')}><Icon.back /></button>
          <span class="reward"><Icon.gem />+{q.xp} XP</span>
        </div>
        <div class="session-head r-epic">
          <Rarity diff={q.diff} done={finished} />
          <h1 class="h1">{q.title}</h1>
          <div class={`seg-bar ${finished ? 'done' : ''}`}><i style={{ width: `${(doneN / day.items.length) * 100}%` }} /></div>
          <span class="count">{t('session.done', doneN, day.items.length)}</span>
        </div>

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
                  <div key={idx} class={`ex ${done ? 'done' : ''}`}>
                    <button class="ex-media" onClick={() => (sheet.value = { wd, idx })} aria-label={t('howTo', name)}>
                      <ExImg id={it.ex} />
                    </button>
                    <div class="ex-info">
                      <button class="ex-name" onClick={() => (sheet.value = { wd, idx })}>{name}</button>
                      <Prescription it={it} />
                    </div>
                    <div class="sets">
                      {Array.from({ length: it.sets }, (_, s) => (
                        <button key={s} class={`set ${s < ticked ? 'on' : ''}`} onClick={() => onSet(idx, it, s)}
                          aria-label={t('set.aria', s + 1, s < ticked)}>
                          {s < ticked ? <Icon.check /> : it.sets === 1 ? t('set.single') : t('set.n', s + 1)}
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
            ? <button class="btn ghost" onClick={() => (sessionDate.value = null)}>{t('finish.back')}</button>
            : <button class="btn" disabled={doneN === 0} onClick={finish}>
                {doneN === day.items.length ? t('finish.all', q.xp) : t('finish.left', day.items.length - doneN)}
              </button>}
        </div>
      </div>
    </div>
  );
}
