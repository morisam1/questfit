import type { Quest } from '../lib/types';
import { boost, fromKey, level, logs, plan, profile, questImage, questsFor, questStreak, streak, today, toggleQuest, totalXp, weekday } from '../lib/store';
import { Chip, ExImg, Icon, sessionDate, toast } from '../ui';
import { cap, fmt, locale, t } from '../lib/i18n';

function greeting() {
  const h = new Date().getHours();
  return t(h < 12 ? 'greet.morning' : h < 18 ? 'greet.afternoon' : 'greet.evening');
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
            <div class="small muted">{t('workout.today')}</div>
            <div class="h2">{q.title}</div>
            <div class="small muted" style={{ marginTop: 4 }}>{q.detail}</div>
          </div>
          {finished
            ? <Chip tone="mint"><Icon.check /> {t('workout.done')}</Chip>
            : <span class="btn-sun" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon.play />{doneN ? t('workout.continue') : t('workout.start')}</span>}
        </div>
        <div class="bar" aria-label={t('workout.progress', doneN, total)}><i style={{ width: `${(doneN / total) * 100}%` }} /></div>
        <div class="chips" style={{ marginTop: 12 }}>
          <Chip sm tone="sun"><Icon.bolt /> {t('workout.bonus', q.xp)}</Chip>
          <Chip sm tone="ghost">{t('workout.progress', doneN, total)}</Chip>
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
    if (d > 0) toast(t('toast.questDone'), d);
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
          {!done && <Chip sm tone="ghost">{t(`diff.${q.diff}`)}</Chip>}
          <Chip sm tone={done ? 'mint' : 'ghost'}>{done ? `+${logs.value[k].done[q.key]} XP` : `${Math.round(q.xp * boost.value)} XP`}</Chip>
        </div>
      </div>
      <button class={`check ${done ? 'on' : ''}`} onClick={onToggle} aria-pressed={done} aria-label={done ? t('quest.unmark', q.title) : t('quest.mark', q.title)}>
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
  const date = cap(fromKey(k).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'short' }));

  return (
    <>
      <header class="hero">
        <div class="hero-top">
          <div>
            <div class="small muted">{date}</div>
            <h1 class="h1">{greeting()}{p.name ? `, ${p.name}` : ''}</h1>
          </div>
          <div class="level-badge" aria-label={t('level.aria', lv.n)}><b>{lv.n}</b><span>{t('level')}</span></div>
        </div>
        <div class="xp-row">
          <span class="big-num">{fmt(totalXp.value)}</span>
          <span class="unit">XP</span>
        </div>
        <div class="bar" role="progressbar" aria-valuemin={0} aria-valuemax={lv.span} aria-valuenow={lv.into}>
          <i style={{ width: `${(lv.into / lv.span) * 100}%` }} />
        </div>
        <div class="chips">
          <span class="small muted" style={{ marginRight: 'auto', alignSelf: 'center' }}>{t('xp.toNext', fmt(lv.span - lv.into), lv.n + 1)}</span>
          <Chip tone="sun"><Icon.flame />{t('streak', streak.value)}</Chip>
          {boost.value > 1 && <Chip tone="violet"><Icon.bolt />{t('boost', fmt(boost.value, 1))}</Chip>}
        </div>
      </header>

      {workout ? <WorkoutCard q={workout} k={k} /> : (
        <div class="rest-card">
          <div class="icon"><Icon.moon /></div>
          <div>
            <div class="h3">{t('rest.title')}</div>
            <div class="small muted">{t('rest.body')}</div>
          </div>
        </div>
      )}

      <section class="section">
        <div class="section-head"><h2 class="h3">{t('quests.title')}</h2><span class="small muted">{t('quests.count', habits.filter((q) => logs.value[k]?.done[q.key] != null).length, habits.length)}</span></div>
        <div class="quests">
          {habits.map((q) => <QuestCard key={q.key} q={q} k={k} />)}
        </div>
        {allDone && <div class="all-done">{t('quests.allDone')}</div>}
      </section>
    </>
  );
}
