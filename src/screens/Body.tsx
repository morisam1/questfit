import { useState } from 'preact/hooks';
import { exportData, fromKey, level, profile, resetAll, streak, today, totalXp, xpHistory, logs } from '../lib/store';
import { editing, fmt } from '../ui';
import { themePref, type ThemePref } from '../lib/theme';
import { Results } from './Wizard';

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
        <h1 class="h1">{p.name ? `${p.name}'s body` : 'Your body'}</h1>
        <p class="small muted" style={{ margin: '6px 0 0' }}>{p.age} years, {p.heightCm} cm, {p.weightKg} kg</p>
      </header>

      <Results p={p} />

      <section class="section">
        <div class="section-head"><h2 class="h3">Last 14 days</h2><span class="small muted">XP per day</span></div>
        <div class="chart" role="img" aria-label="XP earned per day over the last 14 days">
          {hist.map((h) => (
            <div key={h.k} class={`col ${h.xp === 0 ? 'zero' : ''} ${h.k === today.value ? 'today' : ''}`} title={`${h.k}: ${h.xp} XP`}>
              <i style={{ height: `${(h.xp / max) * 100}%` }} />
              <span>{fromKey(h.k).toLocaleDateString('en-US', { weekday: 'narrow' })}</span>
            </div>
          ))}
        </div>
        <div class="stats" style={{ marginTop: 10 }}>
          <div class="stat"><div class="k">Level</div><div class="v">{level.value.n}</div><div class="s">{fmt(totalXp.value)} XP total</div></div>
          <div class="stat"><div class="k">Active days</div><div class="v">{daysActive}</div><div class="s">Current streak {streak.value}</div></div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="h3">Appearance</h2><span class="small muted">System follows your phone</span></div>
        <div class="seg three" role="radiogroup" aria-label="Theme">
          {([['system', 'System'], ['light', 'Light'], ['dark', 'Dark']] as [ThemePref, string][]).map(([v, label]) => (
            <button key={v} role="radio" aria-checked={themePref.value === v} class={themePref.value === v ? 'on' : ''}
              onClick={() => (themePref.value = v)}>{label}</button>
          ))}
        </div>
      </section>

      <section class="section">
        <div class="list">
          <button onClick={() => (editing.value = true)}>Update my answers<span class="muted small">Weight, goal, days</span></button>
          <button onClick={download}>Export my data<span class="muted small">JSON file</span></button>
          {!confirm
            ? <button class="danger" onClick={() => setConfirm(true)}>Reset everything</button>
            : <button class="danger" onClick={() => { resetAll(); setConfirm(false); }}>Tap again to delete all XP and answers</button>}
        </div>
        <p class="fine">Questfit works offline and keeps everything on this device. Exercise data from free-exercise-db (public domain).</p>
      </section>
    </>
  );
}
