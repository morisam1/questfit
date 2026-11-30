import type { Quest } from '../lib/types';
import { boost, fromKey, level, logs, plan, profile, questImage, questsFor, questStreak, streak, today, toggleQuest, totalXp, weekday } from '../lib/store';
import { cap, fmt, locale, t } from '../lib/i18n';
import { ExImg, Icon, Rarity, RARITY, sessionDate, toast, useJustDone } from '../ui';

function greeting() {
  const h = new Date().getHours();
  return t(h < 12 ? 'greet.morning' : h < 18 ? 'greet.afternoon' : 'greet.evening');
}

function LevelRing({ n, pct }: { n: number; pct: number }) {
  const r = 37, c = 2 * Math.PI * r;
  return (
    <div class="lv-ring" aria-label={t('level.aria', n)}>
      <svg viewBox="0 0 84 84" aria-hidden="true">
        <circle class="track" cx="42" cy="42" r={r} fill="none" stroke-width="6" />
        <circle class="prog" cx="42" cy="42" r={r} fill="none" stroke-width="6" stroke-dasharray={c} stroke-dashoffset={c * (1 - pct)} />
      </svg>
      <div class="lv"><small>{t('lv')}</small><b>{n}</b></div>
    </div>
  );
}

function MainQuest({ q, k }: { q: Quest; k: string }) {
  const day = plan.value!.week[weekday(fromKey(k))];
  const log = logs.value[k];
  const total = day.items.length;
  const doneN = day.items.filter((_, i) => log?.done[`ex:${i}`] != null).length;
  const finished = log?.done.workout != null;
  const flash = useJustDone(finished);
  return (
    <button class={`boss brackets r-${RARITY[q.diff]} ${finished ? 'done' : ''} ${flash ? 'just-done' : ''}`} onClick={() => (sessionDate.value = k)}>
      <div class="boss-media" aria-hidden="true"><ExImg id={q.image} /></div>
      <div class="boss-body">
        <div class="boss-top">
          <Rarity diff={q.diff} done={finished} />
          <span class="reward"><Icon.gem />+{q.xp} XP</span>
        </div>
        <div>
          <div class="small" style={{ color: 'rgba(255,255,255,.7)', marginBottom: 4 }}>{t('quest.main')}</div>
          <h2 class="boss-title">{q.title}</h2>
        </div>
        <div class="boss-meta">
          <span><b>{total}</b> {t('u.exercises')}</span>
          <span><b>~{profile.value!.minutes}</b> min</span>
          <span><b>{doneN}/{total}</b></span>
        </div>
        <div class="boss-foot">
          <div class={`seg-bar ${finished ? 'done' : ''}`} aria-label={t('workout.progress', doneN, total)}><i style={{ width: `${(doneN / total) * 100}%` }} /></div>
          {!finished && <span class="btn"><Icon.play />{doneN ? t('workout.continue') : t('workout.start')}</span>}
        </div>
      </div>
    </button>
  );
}

function QuestCard({ q, k }: { q: Quest; k: string }) {
  const xpGot = logs.value[k]?.done[q.key];
  const done = xpGot != null;
  const flash = useJustDone(done);
  const st = questStreak(q.key);
  const img = questImage(q);
  const onToggle = () => {
    const d = toggleQuest(k, q);
    if (d > 0) toast(t('toast.questDone'), d);
  };
  return (
    <article class={`quest brackets r-${RARITY[q.diff]} ${done ? 'done' : ''} ${flash ? 'just-done' : ''}`}>
      <div class="quest-media" aria-hidden="true">
        {q.key === 'water' ? <Icon.drop /> : img ? <ExImg id={q.image} /> : null}
      </div>
      <div class="quest-body">
        <div><Rarity diff={q.diff} done={done} /></div>
        <h3 class="quest-title">{q.title}</h3>
        <p class="quest-detail">{q.detail}</p>
        <div class="quest-meta">
          <span class="xp"><Icon.gem />{done ? `+${xpGot}` : Math.round(q.xp * boost.value)} XP</span>
          {st > 0 && <span class="streak"><Icon.flame />{st}</span>}
        </div>
      </div>
      <div class="quest-side">
        <button class={`check ${done ? 'on' : ''}`} onClick={onToggle} aria-pressed={done}
          aria-label={done ? t('quest.unmark', q.title) : t('quest.mark', q.title)}>
          <Icon.check />
        </button>
      </div>
    </article>
  );
}

export function Today() {
  const k = today.value;
  const p = profile.value!;
  const qs = questsFor(k);
  const workout = qs.find((q) => q.kind === 'workout');
  const habits = qs.filter((q) => q.kind === 'habit');
  const lv = level.value;
  const habitsDone = habits.filter((q) => logs.value[k]?.done[q.key] != null).length;
  const allDone = qs.every((q) => logs.value[k]?.done[q.key] != null);
  const date = cap(fromKey(k).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'short' }));

  return (
    <>
      <header class="hud">
        <div class="hud-top">
          <span class="hud-greet">{greeting()}{p.name ? `, ${p.name}` : ''}</span>
          <span class="hud-date">{date}</span>
        </div>
        <div class="hud-main">
          <LevelRing n={lv.n} pct={lv.into / lv.span} />
          <div>
            <div class="xp-total">{fmt(totalXp.value)}<span>XP</span></div>
            <div class="seg-bar" style={{ marginTop: 10 }} role="progressbar" aria-valuemin={0} aria-valuemax={lv.span} aria-valuenow={lv.into}>
              <i style={{ width: `${(lv.into / lv.span) * 100}%` }} />
            </div>
            <div class="xp-next">{t('xp.toNext', fmt(lv.span - lv.into), lv.n + 1)}</div>
          </div>
        </div>
        <div class="hud-stats">
          <div class="stat-pill flame"><Icon.flame /><b>{streak.value}</b><span class="k">{t('hud.streak')}</span></div>
          <div class="stat-pill boost"><Icon.bolt /><b>×{fmt(boost.value, 1)}</b><span class="k">{t('hud.boost')}</span></div>
        </div>
      </header>

      {workout ? <MainQuest q={workout} k={k} /> : (
        <div class="rest-card">
          <div class="icon"><Icon.moon /></div>
          <div>
            <h2 class="h3">{t('rest.title')}</h2>
            <p class="small muted" style={{ marginTop: 4 }}>{t('rest.body')}</p>
          </div>
        </div>
      )}

      <section class="section">
        <div class="section-head">
          <h2 class="h3">{t('quests.title')}</h2>
          <span class="count">{habitsDone}/{habits.length}</span>
        </div>
        <div class="quests">
          {habits.map((q) => <QuestCard key={q.key} q={q} k={k} />)}
        </div>
        {allDone && <div class="all-done"><Icon.trophy />{t('quests.allDone')}</div>}
      </section>
    </>
  );
}
