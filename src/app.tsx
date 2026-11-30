import { plan, profile } from './lib/store';
import { Body } from './screens/Body';
import { ExerciseSheet } from './screens/ExerciseSheet';
import { PlanScreen } from './screens/Plan';
import { Session } from './screens/Session';
import { Today } from './screens/Today';
import { Wizard } from './screens/Wizard';
import { editing, Icon, sessionDate, tab, Toast, type Tab } from './ui';

const TABS: [Tab, string, () => preact.JSX.Element][] = [
  ['today', 'Today', Icon.today],
  ['plan', 'Plan', Icon.plan],
  ['body', 'Body', Icon.body],
];

export function App() {
  if (!profile.value || !plan.value || editing.value) {
    return <><Wizard key={editing.value ? 'edit' : 'new'} /><Toast /></>;
  }
  return (
    <>
      <main class="app">
        {tab.value === 'today' && <Today />}
        {tab.value === 'plan' && <PlanScreen />}
        {tab.value === 'body' && <Body />}
      </main>
      {!sessionDate.value && (
        <nav class="tabs" aria-label="Sections">
          {TABS.map(([k, label, I]) => (
            <button key={k} class={`tab ${tab.value === k ? 'on' : ''}`} aria-current={tab.value === k ? 'page' : undefined}
              onClick={() => { tab.value = k; scrollTo(0, 0); }}>
              <I />{label}
            </button>
          ))}
        </nav>
      )}
      {sessionDate.value && <Session k={sessionDate.value} />}
      <ExerciseSheet />
      <Toast />
    </>
  );
}
