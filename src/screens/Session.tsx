import { useEffect, useState } from 'preact/hooks';
import type { PlanItem } from '../lib/types';
import { getEx } from '../lib/exercises';
import { finishWorkout, fromKey, logs, plan, questsFor, tickSet, weekday } from '../lib/store';
import { Chip, ExImg, Icon, sessionDate, sheet, toast } from '../ui';

const GROUPS: [PlanItem['kind'], string][] = [
  ['warmup', 'Warm-up'], ['main', 'Workout'], ['finisher', 'Finisher'], ['cooldown', 'Cool-down'],
];

export function Prescription({ it }: { it: PlanItem }) {
  return (
    <div class="ex-meta">
      <Chip sm tone="ghost">{it.sets} {it.sets === 1 ? 'set' : 'sets'}</Chip>
      <Chip sm tone="ghost">{it.reps ? `${it.reps} reps` : `${it.secs} s`}</Chip>
      {it.kind === 'main' && <Chip sm tone="ghost">{it.rest} s rest</Chip>}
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
      <span>Rest</span>
      <span class="t">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
      <button class="btn sm secondary" onClick={onDone}>Skip</button>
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
    if (d > 0) toast(getEx(it.ex)?.n ?? 'Exercise done', d);
    if (to > cur && it.kind === 'main' && to < it.sets) setRestUntil(Date.now() + it.rest * 1000);
  };

  const finish = () => {
    const d = finishWorkout(k, q);
    if (d > 0) toast('Workout finished', d);
    sessionDate.value = null;
  };

  return (
    <div class="screen" role="dialog" aria-label={day.focus ?? 'Workout'}>
      <div class="screen-inner">
        <div class="topbar">
          <button class="wiz-back" onClick={() => (sessionDate.value = null)} aria-label="Close workout"><Icon.back /></button>
          <Chip tone={finished ? 'mint' : 'ghost'}>{doneN}/{day.items.length} done</Chip>
        </div>
        <h1 class="h1">{day.focus}</h1>
        <div class="bar"><i style={{ width: `${(doneN / day.items.length) * 100}%` }} /></div>

        {GROUPS.map(([kind, label]) => {
          const rows = day.items.map((it, idx) => ({ it, idx })).filter((r) => r.it.kind === kind);
          if (!rows.length) return null;
          return (
            <section key={kind}>
              <h2 class="group-title">{label}</h2>
              {rows.map(({ it, idx }) => {
                const ex = getEx(it.ex);
                const ticked = log?.sets[idx] ?? 0;
                const done = ticked >= it.sets;
                return (
                  <div key={idx} class={`ex-row ${done ? 'done' : ''}`}>
                    <button class="thumb" onClick={() => (sheet.value = { wd, idx })} aria-label={`How to do ${ex?.n}`}>
                      <ExImg id={it.ex} />
                    </button>
                    <div>
                      <button class="ex-name" onClick={() => (sheet.value = { wd, idx })}>{ex?.n ?? it.ex}</button>
                      <Prescription it={it} />
                    </div>
                    <div class="sets">
                      {Array.from({ length: it.sets }, (_, s) => (
                        <button key={s} class={`set ${s < ticked ? 'on' : ''}`} onClick={() => onSet(idx, it, s)}
                          aria-label={`Set ${s + 1}${s < ticked ? ', done' : ''}`}>
                          {s < ticked ? '✓' : it.sets === 1 ? 'Done' : `Set ${s + 1}`}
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
            ? <button class="btn dark" onClick={() => (sessionDate.value = null)}>Back to today</button>
            : <button class="btn" disabled={doneN === 0} onClick={finish}>
                {doneN === day.items.length ? `Finish workout, +${q.xp} XP` : `Finish workout (${day.items.length - doneN} left)`}
              </button>}
        </div>
      </div>
    </div>
  );
}
