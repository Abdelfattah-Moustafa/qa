import { useId, useState, type ReactNode } from 'react';
import { eng } from '../lib/format';

export function Slider({
  label, value, min, max, step, onChange, unit = '', fmt, log = false,
}: {
  label: ReactNode; value: number; min: number; max: number; step?: number;
  onChange: (v: number) => void; unit?: string; fmt?: (v: number) => string; log?: boolean;
}) {
  const id = useId();
  // logarithmic sliders map slider position 0..1000 to log range
  const toPos = (v: number) => log ? 1000 * (Math.log10(v) - Math.log10(min)) / (Math.log10(max) - Math.log10(min)) : v;
  const fromPos = (p: number) => log ? Math.pow(10, Math.log10(min) + (p / 1000) * (Math.log10(max) - Math.log10(min))) : p;
  const pos = toPos(value);
  const pMin = log ? 0 : min, pMax = log ? 1000 : max;
  const fill = ((pos - pMin) / (pMax - pMin)) * 100;
  return (
    <div className="slider-row">
      <label htmlFor={id} className="slider-label">{label}</label>
      <input
        id={id}
        type="range"
        min={pMin}
        max={pMax}
        step={log ? 1 : (step ?? (max - min) / 200)}
        value={pos}
        style={{ ['--fill' as string]: `${fill}%` }}
        onChange={(e) => onChange(fromPos(parseFloat(e.target.value)))}
      />
      <span className="slider-val">{fmt ? fmt(value) : eng(value, unit)}</span>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, active, onChange }: {
  tabs: { id: T; label: string }[]; active: T; onChange: (t: T) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={active === t.id}
          className={`tab ${active === t.id ? 'active' : ''}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'ok' | 'warn' | 'bad' | 'accent' }) {
  const color = tone === 'ok' ? 'var(--ok)' : tone === 'warn' ? 'var(--warn)' : tone === 'bad' ? 'var(--bad)' : tone === 'accent' ? 'var(--accent-strong)' : 'var(--text)';
  return (
    <div className="card tight">
      <div className="small faint" style={{ fontWeight: 650, textTransform: 'uppercase', letterSpacing: '0.07em', fontSize: 10.5 }}>{label}</div>
      <div className="stat-num" style={{ color }}>{value}</div>
      {sub && <div className="small muted">{sub}</div>}
    </div>
  );
}

export function Bar({ value, thin }: { value: number; thin?: boolean }) {
  return (
    <div className={`bar ${thin ? 'thin' : ''}`}>
      <div style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} />
    </div>
  );
}

export function Callout({ kind, title, children }: { kind: 'why' | 'warning' | 'insight' | 'whatif'; title: string; children: ReactNode }) {
  const icons = { why: '🤔', warning: '⚠️', insight: '💡', whatif: '🔀' };
  return (
    <div className={`callout ${kind}`}>
      <span className="co-icon" aria-hidden>{icons[kind]}</span>
      <div>
        <div className="callout-title">{title}</div>
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Readout({ items }: { items: { label: ReactNode; value: string; tone?: 'ok' | 'warn' | 'bad' | 'accent' }[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8, margin: '10px 0' }}>
      {items.map((it, i) => {
        const color = it.tone === 'ok' ? 'var(--ok)' : it.tone === 'warn' ? 'var(--warn)' : it.tone === 'bad' ? 'var(--bad)' : 'var(--accent-strong)';
        return (
          <div key={i} style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '8px 12px', border: '1px solid var(--border)' }}>
            <div className="small faint" style={{ fontSize: 11 }}>{it.label}</div>
            <div className="mono" style={{ fontSize: 14.5, fontWeight: 700, color }}>{it.value}</div>
          </div>
        );
      })}
    </div>
  );
}

export function Collapsible({ title, children, defaultOpen }: { title: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <details className="acc" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>{title}</summary>
      <div className="acc-body">{open ? children : null}</div>
    </details>
  );
}
