import { useState } from 'react';
import { Plot } from '../components/Plot';
import { Readout, Slider, Callout, Tabs } from '../components/ui';
import { eng } from '../lib/format';

type Kind = 'lpf' | 'hpf' | 'bpf';

export function FilterSim() {
  const [kind, setKind] = useState<Kind>('lpf');
  const [rk, setRk] = useState(10); // kΩ
  const [cn, setCn] = useState(100); // nF
  const [c2n, setC2n] = useState(2); // nF (BPF LP section)
  const [order2, setOrder2] = useState(false);
  const [fSig, setFSig] = useState(500); // Hz test signal

  const f1 = 1 / (2 * Math.PI * rk * 1e3 * cn * 1e-9);
  const f2 = 1 / (2 * Math.PI * rk * 1e3 * c2n * 1e-9);
  const n = order2 ? 2 : 1;

  const mag = (f: number): number => {
    const wl = f / f1;
    switch (kind) {
      case 'lpf': return Math.pow(1 / Math.sqrt(1 + wl * wl), n);
      case 'hpf': return Math.pow(wl / Math.sqrt(1 + wl * wl), n);
      case 'bpf': {
        const hp = (f / f1) / Math.sqrt(1 + (f / f1) ** 2);
        const lp = 1 / Math.sqrt(1 + (f / f2) ** 2);
        return hp * lp;
      }
    }
  };
  const magDb = (f: number) => 20 * Math.log10(Math.max(mag(f), 1e-9));
  const atSig = mag(fSig);

  const fMin = 1, fMax = 1e6;
  const tabs: { id: Kind; label: string }[] = [
    { id: 'lpf', label: 'Low-pass' },
    { id: 'hpf', label: 'High-pass' },
    { id: 'bpf', label: 'Band-pass' },
  ];

  return (
    <div className="grid2">
      <div>
        <Tabs tabs={tabs} active={kind} onChange={setKind} />
        <div style={{ height: 10 }} />
        <Slider label="R" value={rk} min={0.5} max={100} onChange={setRk} log fmt={(v) => eng(v * 1e3, 'Ω')} />
        <Slider label={kind === 'bpf' ? 'C (HPF)' : 'C'} value={cn} min={1} max={1000} onChange={setCn} log fmt={(v) => eng(v * 1e-9, 'F')} />
        {kind === 'bpf' && <Slider label="C₂ (LPF)" value={c2n} min={0.1} max={100} onChange={setC2n} log fmt={(v) => eng(v * 1e-9, 'F')} />}
        {kind !== 'bpf' && (
          <label className="row small" style={{ cursor: 'pointer', margin: '6px 0' }}>
            <input type="checkbox" checked={order2} onChange={(e) => setOrder2(e.target.checked)} />
            Second order (two RC sections) — −40 dB/dec
          </label>
        )}
        <Slider label="test f" value={fSig} min={1} max={1e6} onChange={setFSig} log fmt={(v) => eng(v, 'Hz')} />
        <Readout items={[
          { label: kind === 'hpf' ? 'f_OL' : 'f_OH', value: eng(f1, 'Hz'), tone: 'accent' },
          ...(kind === 'bpf' ? [{ label: 'f_OH (LP)', value: eng(f2, 'Hz'), tone: 'accent' as const }] : []),
          { label: `|T| @ ${eng(fSig, 'Hz')}`, value: `${(20 * Math.log10(Math.max(atSig, 1e-9))).toFixed(1)} dB` },
          { label: 'output/input', value: `${(atSig * 100).toFixed(1)}%` },
          { label: 'slope', value: kind === 'bpf' ? '±20 dB/dec' : `−${20 * n} dB/dec` },
        ]} />
        <Callout kind="insight" title="The −3 dB point is a definition, not an accident">
          At f = 1/2πRC the capacitor's impedance magnitude equals R — the divider splits evenly in power terms: half the power passes (−3 dB, 70.7% voltage). Everything about a first-order filter hangs on this single frequency.
        </Callout>
      </div>
      <div>
        <Plot
          xMin={fMin} xMax={fMax} yMin={-60} yMax={5} logX
          height={280}
          xLabel="frequency (Hz)" yLabel="|T| (dB)"
          series={[{ points: logSweep(fMin, fMax, 240, magDb), color: 'var(--accent)', width: 2.5, fill: true }]}
          hLines={[{ y: -3, color: 'var(--warn)', label: '−3 dB' }]}
          vLines={[
            { x: f1, color: 'var(--accent-2)', label: kind === 'hpf' ? 'f_OL' : 'f_c' },
            ...(kind === 'bpf' ? [{ x: f2, color: 'var(--accent-2)', label: 'f_OH' }] : []),
            { x: fSig, color: 'var(--warn)', label: 'test', dash: '2 3' },
          ]}
          markers={[{ x: fSig, y: 20 * Math.log10(Math.max(atSig, 1e-9)), color: 'var(--warn)' }]}
          onDrag={(x) => setFSig(Math.max(fMin, Math.min(fMax, x)))}
          ariaLabel="Filter Bode magnitude"
        />
        <div style={{ marginTop: 6 }}>
          <WavePair f={fSig} gain={atSig} />
        </div>
      </div>
    </div>
  );
}

function WavePair({ f, gain }: { f: number; gain: number }) {
  const pts = (g: number): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = 0; i <= 200; i++) {
      const t = i / 100;
      out.push([t, g * Math.sin(2 * Math.PI * 2 * t)]);
    }
    return out;
  };
  void f;
  return (
    <Plot
      xMin={0} xMax={2} yMin={-1.2} yMax={1.2}
      height={140}
      series={[
        { points: pts(1), color: 'var(--text-3)', width: 1.4, label: 'in' },
        { points: pts(gain), color: 'var(--accent)', width: 2.4, label: 'out' },
      ]}
      xTicks={[]} yTicks={[-1, 0, 1]}
      ariaLabel="Input and output waveforms"
    />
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
