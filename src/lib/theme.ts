import { effect, signal } from '@preact/signals';

export type ThemePref = 'system' | 'light' | 'dark';
const KEY = 'questfit.theme';
const COLORS = { light: '#ECEAF6', dark: '#120F24' };

function read(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'light' || v === 'dark') return v;
  } catch { /* storage blocked */ }
  return 'system';
}

export const themePref = signal<ThemePref>(read());

const mq = matchMedia('(prefers-color-scheme: dark)');
const systemDark = signal(mq.matches);
mq.addEventListener('change', (e) => (systemDark.value = e.matches));

effect(() => {
  const pref = themePref.value;
  const mode = pref === 'dark' || (pref === 'system' && systemDark.value) ? 'dark' : 'light';
  document.documentElement.dataset.theme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[mode]);
  try {
    if (pref === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, pref);
  } catch { /* storage blocked */ }
});
