import { useMemo, useState } from 'react';
import { Plot, logTicks } from '../components/Plot';
import { Slider, Callout, Readout } from '../components/ui';
import { eng } from '../lib/format';

interface PZ { id: number; f: number; type: 'pole' | 'zero' }
let pzId = 10;

export default function BodeBuilder() {
  const [gainDb, setGainDb] = useState(40);
  const [items, setItems] = useState<PZ[]>([
    { id: 1, f: 1e3, type: 'pole' },
    { id: 2, f: 1e6, type: 'pole' },
  ]);
  const [selected, setSelected] = useState<number | null>(1);
  const fMin = 1, fMax = 1e9;

  const magDb = useMemo(() => (f: number) => {
    let db = gainDb;
    for (const it of items) {
      const term = 10 * Math.log10(1 + (f / it.f) ** 2);
      db += it.type === 'pole' ? -term : term;
    }
    return db;
  }, [gainDb, items]);

  const phase = useMemo(() => (f: number) => {
    let ph = 0;
    for (const it of items) {
      const t = Math.atan(f / it.f) * 180 / Math.PI;
      ph += it.type === 'pole' ? -t : t;
    }
    return ph;
  }, [items]);

  // find 3dB frequency (first crossing below gainDb-3)
  const f3db = useMemo(() => {
    let lo = fMin, hi = fMax;
    if (magDb(fMin) < gainDb - 3) return null;
    for (let i = 0; i < 60; i++) {
      const mid = Math.sqrt(lo * hi);
      if (magDb(mid) > gainDb - 3) lo = mid; else hi = mid;
    }
    return Math.sqrt(lo * hi);
  }, [magDb, gainDb]);

  // unity crossing
  const fUnity = useMemo(() => {
    if (magDb(fMax) > 0) return null;
    let lo = fMin, hi = fMax;
    for (let i = 0; i < 60; i++) {
      const mid = Math.sqrt(lo * hi);
      if (magDb(mid) > 0) lo = mid; else hi = mid;
    }
    return Math.sqrt(lo * hi);
  }, [magDb]);

  const sel = items.find((i) => i.id === selected);

  function add(type: 'pole' | 'zero') {
    const it = { id: ++pzId, f: 10 ** (2 + Math.random() * 4), type };
    setItems([...items, it]);
    setSelected(it.id);
  }

  return (
    <div className="content wide fade-up">
      <div className="page-title">Bode Plot Builder</div>
      <div className="page-sub">Drag poles and zeros along the frequency axis (or drag directly on the magnitude plot) and watch magnitude and phase respond. Build the CS amplifier response, a filter, an op-amp — any transfer function.</div>

      <div className="grid2">
        <div className="card">
          <div className="card-title">Magnitude</div>
          <Plot
            xMin={fMin} xMax={fMax} yMin={-60} yMax={80} logX
            height={280}
            xLabel="frequency (Hz)" yLabel="|T| (dB)"
            series={[{ points: logSweep(fMin, fMax, 280, magDb), color: 'var(--accent)', width: 2.5 }]}
            hLines={[
              { y: 0, color: 'var(--text-3)', label: '0 dB', dash: '2 4' },
              ...(f3db ? [{ y: gainDb - 3, color: 'var(--warn)', label: '−3 dB', dash: '5 4' }] : []),
            ]}
            vLines={items.map((it) => ({
              x: it.f,
              color: it.id === selected ? 'var(--warn)' : it.type === 'pole' ? 'var(--bad)' : 'var(--ok)',
              label: `${it.type === 'pole' ? '×' : '○'} ${eng(it.f, 'Hz', 2)}`,
            }))}
            onDrag={(x) => {
              if (sel) setItems(items.map((i) => (i.id === sel.id ? { ...i, f: Math.max(fMin, Math.min(fMax, x)) } : i)));
            }}
            ariaLabel="Bode magnitude plot"
          />
          <div className="card-title" style={{ marginTop: 10 }}>Phase</div>
          <Plot
            xMin={fMin} xMax={fMax} yMin={-270} yMax={100} logX
            height={200}
            xLabel="frequency (Hz)" yLabel="∠T (°)"
            yTicks={[-270, -180, -90, -45, 0, 90]}
            series={[{ points: logSweep(fMin, fMax, 280, phase), color: 'var(--accent-2)', width: 2.4 }]}
            hLines={[{ y: -45, color: 'var(--text-3)', dash: '2 4', label: '−45°' }]}
            vLines={items.map((it) => ({ x: it.f, color: it.type === 'pole' ? 'var(--bad)' : 'var(--ok)', dash: '3 4' }))}
            xTicks={logTicks(fMin, fMax)}
            ariaLabel="Bode phase plot"
          />
        </div>

        <div className="stack">
          <div className="card tight">
            <div className="card-title">Transfer function pieces</div>
            <Slider label="DC gain" value={gainDb} min={-20} max={80} step={1} onChange={setGainDb} fmt={(v) => `${v} dB`} />
            {items.map((it) => (
              <div key={it.id} className="row" style={{ marginBottom: 6, padding: '6px 10px', borderRadius: 9, background: it.id === selected ? 'var(--accent-soft)' : 'var(--surface-2)', cursor: 'pointer' }} onClick={() => setSelected(it.id)}>
                <span className="chip" style={{ background: it.type === 'pole' ? 'var(--bad-soft)' : 'var(--ok-soft)', color: it.type === 'pole' ? 'var(--bad)' : 'var(--ok)' }}>
                  {it.type === 'pole' ? '× pole' : '○ zero'}
                </span>
                <input
                  type="range" min={0} max={1000} step={1}
                  style={{ flex: 1 }}
                  value={1000 * Math.log10(it.f / fMin) / Math.log10(fMax / fMin)}
                  onChange={(e) => {
                    const f = fMin * Math.pow(fMax / fMin, parseFloat(e.target.value) / 1000);
                    setItems(items.map((i) => (i.id === it.id ? { ...i, f } : i)));
                    setSelected(it.id);
                  }}
                  aria-label={`${it.type} frequency`}
                />
                <span className="mono small" style={{ width: 74, textAlign: 'right' }}>{eng(it.f, 'Hz', 2)}</span>
                <button className="btn ghost small" onClick={(e) => { e.stopPropagation(); setItems(items.filter((i) => i.id !== it.id)); }} aria-label="remove">✕</button>
              </div>
            ))}
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn small" onClick={() => add('pole')}>+ Pole</button>
              <button className="btn small" onClick={() => add('zero')}>+ Zero</button>
              <span className="small faint">select one, then drag on the magnitude plot</span>
            </div>
          </div>

          <div className="card tight">
            <Readout items={[
              { label: 'DC gain', value: `${gainDb} dB` },
              { label: 'f −3dB', value: f3db ? eng(f3db, 'Hz') : '—', tone: 'warn' },
              { label: 'unity-gain f', value: fUnity ? eng(fUnity, 'Hz') : '—' },
              { label: 'poles / zeros', value: `${items.filter((i) => i.type === 'pole').length} / ${items.filter((i) => i.type === 'zero').length}` },
            ]} />
          </div>

          <Callout kind="insight" title="Reading rules (worth memorizing)">
            Each pole: −20 dB/dec after its corner, −45° at the corner, −90° total. Each zero: the mirror image. Slopes add. A dominant pole exists when the lowest pole sits ≥4× (two octaves) below its nearest neighbor — then the −3 dB point ≈ the dominant pole. Try rebuilding the CS amplifier: 40 dB midband, poles at 1 kHz-ish (f_L region behaves like zeros+poles) and 1 MHz (Miller).
          </Callout>
        </div>
      </div>
    </div>
  );
}

function logSweep(a: number, b: number, n: number, f: (x: number) => number): [number, number][] {
  const out: [number, number][] = [];
  const la = Math.log10(a), lb = Math.log10(b);
  for (let i = 0; i <= n; i++) {
    const x = Math.pow(10, la + (i / n) * (lb - la));
    out.push([x, f(x)]);
  }
  return out;
}
