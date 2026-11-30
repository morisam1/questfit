import type { Quest } from '../lib/types';
import { boost, fromKey, level, logs, plan, profile, questImage, questsFor, questStreak, streak, today, toggleQuest, totalXp, weekday } from '../lib/store';
import { Chip, ExImg, fmt, Icon, sessionDate, toast } from '../ui';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function WorkoutCard({ q, k }: { q: Quest; k: string }) {
  const day = plan.value!.week[weekday(fromKey(k))];
  const log = logs.value[k];
  const total = day.items.length;
  const doneN = day.items.filter((_, i) => log?.done[`ex:${i}`] != null).length;
  const finished = log?.done.workout != null;
  const pics = day.items.filter((i) => i.kind === 'main').slice(0, 4);
  return (
    <button class={`workout ${finished ? 'done' : ''}`} onClick={() => (sessionDate.value = k)}>
      <div class="workout-strip" aria-hidden="true">
        {pics.map((it) => <ExImg key={it.ex} id={it.ex} />)}
      </div>
      <div class="workout-body">
        <div class="workout-row">
          <div>
            <div class="small muted">Today's workout</div>
            <div class="h2">{q.title}</div>
            <div class="small muted" style={{ marginTop: 4 }}>{q.detail}</div>
          </div>
          {finished
            ? <Chip tone="mint"><Icon.check /> Done</Chip>
            : <span class="btn-sun" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon.play />{doneN ? 'Continue' : 'Start'}</span>}
        </div>
        <div class="bar" aria-label={`${doneN} of ${total} exercises done`}><i style={{ width: `${(doneN / total) * 100}%` }} /></div>
        <div class="chips" style={{ marginTop: 12 }}>
          <Chip sm tone="sun"><Icon.bolt /> {q.xp} XP bonus</Chip>
          <Chip sm tone="ghost">{doneN}/{total} exercises</Chip>
        </div>
      </div>
    </button>
  );
}

function QuestCard({ q, k }: { q: Quest; k: string }) {
  const done = logs.value[k]?.done[q.key] != null;
  const st = questStreak(q.key);
  const img = questImage(q);
  const onToggle = () => {
    const d = toggleQuest(k, q);
    if (d > 0) toast(`${q.title} done`, d);
  };
  return (
    <div class={`quest ${done ? 'done' : ''}`}>
      <div class={`thumb ${q.key === 'water' ? 'water' : ''}`} aria-hidden="true">
        {q.key === 'water' ? <Icon.drop /> : img ? <ExImg id={q.image} /> : null}
      </div>
      <div style={{ minWidth: 0 }}>
        <div class="quest-title">{q.title}</div>
        <div class="quest-detail">{q.detail}</div>
        <div class="chips">
          {st > 0 && <Chip sm tone="sun"><Icon.flame />{st}d</Chip>}
          {!done && <Chip sm tone="ghost">{q.diff}</Chip>}
          <Chip sm tone={done ? 'mint' : 'ghost'}>{done ? `+${logs.value[k].done[q.key]} XP` : `${Math.round(q.xp * boost.value)} XP`}</Chip>
        </div>
      </div>
      <button class={`check ${done ? 'on' : ''}`} onClick={onToggle} aria-pressed={done} aria-label={`Mark "${q.title}" ${done ? 'not done' : 'done'}`}>
        <Icon.check />
      </button>
    </div>
  );
}

export function Today() {
  const k = today.value;
  const p = profile.value!;
  const qs = questsFor(k);
  const workout = qs.find((q) => q.kind === 'workout');
  const habits = qs.filter((q) => q.kind === 'habit');
  const lv = level.value;
  const allDone = qs.every((q) => logs.value[k]?.done[q.key] != null);
  const date = fromKey(k).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' });

  return (
    <>
      <header class="hero">
        <div class="hero-top">
          <div>
            <div class="small muted">{date}</div>
            <h1 class="h1">{greeting()}{p.name ? `, ${p.name}` : ''}</h1>
          </div>
          <div class="level-badge" aria-label={`Level ${lv.n}`}><b>{lv.n}</b><span>level</span></div>
        </div>
        <div class="xp-row">
          <span class="big-num">{fmt(totalXp.value)}</span>
          <span class="unit">XP</span>
        </div>
        <div class="bar" role="progressbar" aria-valuemin={0} aria-valuemax={lv.span} aria-valuenow={lv.into}>
          <i style={{ width: `${(lv.into / lv.span) * 100}%` }} />
        </div>
        <div class="chips">
          <span class="small muted" style={{ marginRight: 'auto', alignSelf: 'center' }}>{fmt(lv.span - lv.into)} XP to level {lv.n + 1}</span>
          <Chip tone="sun"><Icon.flame />{streak.value ? `${streak.value} day streak` : 'Start a streak'}</Chip>
          {boost.value > 1 && <Chip tone="violet"><Icon.bolt />{boost.value.toFixed(1)}× boost</Chip>}
        </div>
      </header>

      {workout ? <WorkoutCard q={workout} k={k} /> : (
        <div class="rest-card">
          <div class="icon"><Icon.moon /></div>
          <div>
            <div class="h3">Rest day</div>
            <div class="small muted">No workout today. A longer walk and a stretch keep the streak going.</div>
          </div>
        </div>
      )}

      <section class="section">
        <div class="section-head"><h2 class="h3">Daily quests</h2><span class="small muted">{habits.filter((q) => logs.value[k]?.done[q.key] != null).length} of {habits.length}</span></div>
        <div class="quests">
          {habits.map((q) => <QuestCard key={q.key} q={q} k={k} />)}
        </div>
        {allDone && <div class="all-done">Every quest is done for today. See you tomorrow.</div>}
      </section>
    </>
  );
}
