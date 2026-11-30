import { plan, profile } from './lib/store';
import { Body } from './screens/Body';
import { ExerciseSheet } from './screens/ExerciseSheet';
import { PlanScreen } from './screens/Plan';
import { Session } from './screens/Session';
import { Today } from './screens/Today';
import { Wizard } from './screens/Wizard';
import { editing, Icon, sessionDate, tab, Toast, type Tab } from './ui';
import { t } from './lib/i18n';

const TABS: [Tab, () => preact.JSX.Element][] = [
  ['today', Icon.today],
  ['plan', Icon.plan],
  ['body', Icon.body],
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
        <nav class="dock-nav">
          <div class="dock-inner-nav">
            {TABS.map(([k, I]) => (
              <button key={k} class={`tab ${tab.value === k ? 'on' : ''}`} aria-current={tab.value === k ? 'page' : undefined}
                onClick={() => { tab.value = k; scrollTo(0, 0); }}>
                <I />{t(`tab.${k}`)}
              </button>
            ))}
          </div>
        </nav>
      )}
      {sessionDate.value && <Session k={sessionDate.value} />}
      <ExerciseSheet />
      <Toast />
    </>
  );
}
