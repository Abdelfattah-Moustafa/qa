import { useState } from 'react';
import { Plot } from '../components/Plot';
import { Readout, Slider, Callout, Tabs } from '../components/ui';
import { M } from '../components/Math';

type Cfg = 'inverting' | 'noninverting' | 'summer' | 'integrator' | 'comparator';

export function OpampSim() {
  const [cfg, setCfg] = useState<Cfg>('inverting');
  const [r1, setR1] = useState(10); // kΩ
  const [r2, setR2] = useState(47); // kΩ
  const [amp, setAmp] = useState(0.5); // V
  const [v2amp, setV2amp] = useState(0.3);
  const rails = 12;

  const gain = cfg === 'inverting' ? -r2 / r1 : cfg === 'noninverting' ? 1 + r2 / r1 : 0;
  const T = 2; // two periods displayed, normalized time 0..2
  const N = 400;

  const vin = (t: number) => cfg === 'integrator' ? (Math.sin(2 * Math.PI * t) >= 0 ? amp : -amp) : amp * Math.sin(2 * Math.PI * t);
  const vin2 = (t: number) => v2amp * Math.sin(4 * Math.PI * t);

  const vout = (t: number): number => {
    let v: number;
    switch (cfg) {
      case 'inverting': v = -r2 / r1 * vin(t); break;
      case 'noninverting': v = (1 + r2 / r1) * vin(t); break;
      case 'summer': v = -(r2 / r1) * vin(t) - (r2 / 10) * vin2(t); break;
      case 'integrator': {
        // integral of square wave: triangle. RC = r1·C with C chosen so RC = 0.15 of period
        const rcN = 0.15 * (r1 / 10);
        const phase = t % 1;
        const half = phase < 0.5;
        const base = half ? phase : phase - 0.5;
        const slope = amp / rcN;
        const peak = slope * 0.5;
        v = half ? -(-peak / 2 + slope * base) : -(peak / 2 - slope * base);
        break;
      }
      case 'comparator': v = vin(t) > 0 ? rails : -rails; break;
    }
    return Math.max(-rails, Math.min(rails, v));
  };

  const clipped = cfg !== 'comparator' && sweep(0, T, N, vout).some(([, y]) => Math.abs(y) >= rails - 0.01);
  const yMax = cfg === 'comparator' ? rails * 1.2 : Math.max(2, Math.min(rails * 1.2, Math.max(...sweep(0, T, N, vout).map(([, y]) => Math.abs(y))) * 1.3), amp * 1.4);

  const tabs: { id: Cfg; label: string }[] = [
    { id: 'inverting', label: 'Inverting' },
    { id: 'noninverting', label: 'Non-inverting' },
    { id: 'summer', label: 'Summer' },
    { id: 'integrator', label: 'Integrator' },
    { id: 'comparator', label: 'Comparator' },
  ];

  return (
    <div className="grid2">
      <div>
        <Tabs tabs={tabs} active={cfg} onChange={setCfg} />
        <div style={{ height: 10 }} />
        <Slider label={<M>{'R_1'}</M>} value={r1} min={1} max={100} step={1} onChange={setR1} fmt={(v) => `${v.toFixed(0)} kΩ`} />
        {cfg !== 'comparator' && cfg !== 'integrator' && <Slider label={<M>{'R_2\\ (R_f)'}</M>} value={r2} min={1} max={200} step={1} onChange={setR2} fmt={(v) => `${v.toFixed(0)} kΩ`} />}
        <Slider label={cfg === 'summer' ? <M>{'v_1'}</M> : <M>{'v_I'}</M>} value={amp} min={0.05} max={3} step={0.05} onChange={setAmp} fmt={(v) => `${v.toFixed(2)} V pk`} />
        {cfg === 'summer' && <Slider label={<M>{'v_2\\ (2f)'}</M>} value={v2amp} min={0} max={2} step={0.05} onChange={setV2amp} fmt={(v) => `${v.toFixed(2)} V pk`} />}
        <Readout items={[
          ...(cfg === 'inverting' || cfg === 'noninverting' ? [
            { label: 'Gain', value: `${gain.toFixed(2)} V/V`, tone: 'accent' as const },
            { label: <M>{'R_{in}'}</M>, value: cfg === 'inverting' ? `${r1} kΩ` : '∞' },
          ] : []),
          ...(cfg === 'summer' ? [{ label: 'v_O', value: `−(${(r2 / r1).toFixed(1)}·v₁ + ${(r2 / 10).toFixed(1)}·v₂)` }] : []),
          ...(cfg === 'integrator' ? [{ label: 'Behavior', value: 'square → triangle', tone: 'accent' as const }] : []),
          ...(cfg === 'comparator' ? [{ label: 'Feedback?', value: 'NONE — rails only', tone: 'warn' as const }] : []),
          { label: 'v₋ node', value: cfg === 'comparator' ? 'NOT virtual gnd' : cfg === 'noninverting' ? '= v_I' : '≈ 0 (virtual gnd)' },
          ...(clipped ? [{ label: 'Output', value: 'CLIPPING!', tone: 'bad' as const }] : []),
        ]} />
        <Callout kind={cfg === 'comparator' ? 'warning' : clipped ? 'warning' : 'why'} title={
          cfg === 'comparator' ? 'No feedback = no virtual short' : clipped ? 'The supply is the ceiling' : 'Where the behavior comes from'}>
          {cfg === 'comparator' && <span>Open-loop, the gain ~10⁵ slams the output to ±{rails} V for microvolts of difference. The golden rule v₊ = v₋ is illegal here — it only holds under negative feedback.</span>}
          {cfg !== 'comparator' && clipped && <span>The ideal formula predicts more than ±{rails} V, but the op-amp cannot exceed its supplies. The waveform flattens — distortion. Reduce the gain or the input.</span>}
          {cfg === 'inverting' && !clipped && <span>Virtual ground at v₋: input current v_I/R₁ has nowhere to go but through R₂, so v_O = −(R₂/R₁)v_I. The output is inverted (180° shift).</span>}
          {cfg === 'noninverting' && !clipped && <span>The divider R₁-R₂ must reproduce v_I at v₋, so v_O must be (1+R₂/R₁) times larger. Gain never below 1.</span>}
          {cfg === 'summer' && !clipped && <span>Each source pushes its own current into the virtual ground — they can't see each other. Currents add: weighted summation for free.</span>}
          {cfg === 'integrator' && !clipped && <span>The capacitor in feedback accumulates the input current: constant input → ramp output. A square wave alternates the ramp direction → triangle. R₁ sets the slope (1/R₁C).</span>}
        </Callout>
      </div>
      <div>
        <Plot
          xMin={0} xMax={T} yMin={-yMax} yMax={yMax}
          height={330}
          xLabel="time (periods)" yLabel="voltage (V)"
          hLines={cfg === 'comparator' || clipped ? [
            { y: rails, color: 'var(--bad)', label: '+V_CC' },
            { y: -rails, color: 'var(--bad)', label: '−V_EE' },
          ] : []}
          series={[
            { points: sweep(0, T, N, vin), color: 'var(--text-3)', width: 1.6, label: cfg === 'summer' ? 'v₁' : 'v_in' },
            ...(cfg === 'summer' ? [{ points: sweep(0, T, N, vin2), color: 'var(--info)', width: 1.4, label: 'v₂' }] : []),
            { points: sweep(0, T, N, vout), color: 'var(--accent)', width: 2.5, label: 'v_out' },
          ]}
          ariaLabel="Op-amp waveforms"
        />
        <div className="small faint" style={{ textAlign: 'center' }}>Crank the gain until the output hits the rails — see what "ideal" analysis hides</div>
      </div>
    </div>
  );
}

function sweep(a: number, b: number, n: number, f: (x: number) => number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = a + (i / n) * (b - a);
    out.push([x, f(x)]);
  }
  return out;
}
