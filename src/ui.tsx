import { signal } from '@preact/signals';
import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { getEx, imgUrl } from './lib/exercises';

/* ---------- app-level UI state ---------- */
export type Tab = 'today' | 'plan' | 'body';
export const tab = signal<Tab>('today');
export const sessionDate = signal<string | null>(null);
/** Exercise detail: which weekday's plan item (for swapping) or a bare exercise id */
export const sheet = signal<{ wd: number; idx: number } | { ex: string } | null>(null);
export const editing = signal(false);

const toastMsg = signal<{ text: string; xp: number; id: number } | null>(null);
export function toast(text: string, xp = 0) {
  toastMsg.value = { text, xp, id: Date.now() };
}
export function Toast() {
  const t = toastMsg.value;
  useEffect(() => {
    if (!t) return;
    const h = setTimeout(() => { if (toastMsg.value?.id === t.id) toastMsg.value = null; }, 1900);
    return () => clearTimeout(h);
  }, [t?.id]);
  if (!t) return null;
  return (
    <div class="toast" key={t.id} role="status">
      {t.xp > 0 && <span class="xp">+{t.xp} XP</span>}
      {t.text}
    </div>
  );
}

/* ---------- icons (inline, no icon library) ---------- */
const s = { fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;
export const Icon = {
  check: () => <svg viewBox="0 0 24 24" {...s} stroke-width={3}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
  back: () => <svg viewBox="0 0 24 24" {...s}><path d="M15 5l-7 7 7 7" /></svg>,
  close: () => <svg viewBox="0 0 24 24" {...s}><path d="M6 6l12 12M18 6L6 18" /></svg>,
  flame: () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.5 3.3 4.9 5.6 4.9 11a4.9 4.9 0 0 1-9.8 0c0-2.4 1-3.9 2.2-5.1.2 1.6.9 2.7 2 3.1C10.9 8 11 4.8 12 2z" /></svg>,
  bolt: () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h6.5L10 22l9-12h-6.5L13 2z" /></svg>,
  today: () => <svg viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="8.5" /><path d="M8.5 12.2l2.4 2.4 4.6-4.8" /></svg>,
  plan: () => <svg viewBox="0 0 24 24" {...s}><rect x="3.5" y="5" width="17" height="15" rx="3.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  body: () => <svg viewBox="0 0 24 24" {...s}><circle cx="12" cy="5.5" r="2.5" /><path d="M5 10l7 1.5 7-1.5M12 11.5V15m0 0l-3 6m3-6l3 6" /></svg>,
  drop: () => <svg viewBox="0 0 24 24" {...s}><path d="M12 3.5s6 6.4 6 10.6a6 6 0 0 1-12 0C6 9.9 12 3.5 12 3.5z" /></svg>,
  moon: () => <svg viewBox="0 0 24 24" {...s}><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" /></svg>,
  swap: () => <svg viewBox="0 0 24 24" {...s}><path d="M7 4L4 7l3 3M4 7h12M17 20l3-3-3-3M20 17H8" /></svg>,
  play: () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z" /></svg>,
};

/* ---------- exercise photo with offline fallback ---------- */
export function ExImg({ id, frame = 0, alt = '' }: { id?: string; frame?: number; alt?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [id, frame]);
  if (!id || failed) {
    const n = id ? getEx(id)?.n ?? '' : '';
    return <span class="h3 muted" aria-hidden="true">{n.slice(0, 1)}</span>;
  }
  return <img src={imgUrl(id, frame)} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

/** Alternates the start/end photos so the movement reads like a flipbook. */
export function Frames({ id }: { id: string }) {
  const ex = getEx(id);
  const [f, setF] = useState(0);
  useEffect(() => {
    if (!ex || ex.g < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const h = setInterval(() => setF((x) => 1 - x), 1100);
    return () => clearInterval(h);
  }, [id]);
  if (!ex) return null;
  return (
    <div class="frames">
      {Array.from({ length: ex.g }, (_, i) => (
        <img key={i} src={imgUrl(id, i)} alt={i === 0 ? ex.n : ''} style={{ opacity: i === f ? 1 : 0 }} />
      ))}
    </div>
  );
}

export function Chip({ children, tone = '', sm = false }: { children: ComponentChildren; tone?: string; sm?: boolean }) {
  return <span class={`chip ${tone} ${sm ? 'sm' : ''}`}>{children}</span>;
}

export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
