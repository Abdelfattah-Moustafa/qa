import { useState } from 'react';
import { Plot } from '../components/Plot';
import { Readout, Slider, Callout, Tabs } from '../components/ui';
import { eng } from '../lib/format';
import { M } from '../components/Math';

export function Timer555Sim() {
  const [mode, setMode] = useState<'astable' | 'monostable'>('astable');
  const [ra, setRa] = useState(20); // kΩ
  const [rb, setRb] = useState(80);
  const [cn, setCn] = useState(10); // nF
  const vcc = 5;

  const thS = 0.693 * (ra + rb) * 1e3 * cn * 1e-9;
  const tlS = 0.693 * rb * 1e3 * cn * 1e-9;
  const T = thS + tlS;
  const f = 1 / T;
  const duty = thS / T;
  const tMono = 1.1 * ra * 1e3 * cn * 1e-9;

  // waveform generation
  const capWave: [number, number][] = [];
  const outWave: [number, number][] = [];
  if (mode === 'astable') {
    const rcUp = (ra + rb) * 1e3 * cn * 1e-9;
    const rcDn = rb * 1e3 * cn * 1e-9;
    const cycles = 3;
    const dt = T / 260;
    let t = 0;
    for (let c = 0; c < cycles; c++) {
      for (let x = 0; x < thS; x += dt) {
        const v = vcc + (vcc / 3 - vcc) * Math.exp(-x / rcUp);
        capWave.push([t + x, v]);
        outWave.push([t + x, vcc]);
      }
      t += thS;
      for (let x = 0; x < tlS; x += dt) {
        const v = (2 * vcc / 3) * Math.exp(-x / rcDn);
        capWave.push([t + x, v]);
        outWave.push([t + x, 0]);
      }
      t += tlS;
    }
  } else {
    const rc = ra * 1e3 * cn * 1e-9;
    const span = tMono * 2;
    const dt = span / 400;
    for (let x = 0; x <= span; x += dt) {
      const trig = 0.15 * tMono;
      if (x < trig) { capWave.push([x, 0]); outWave.push([x, 0]); }
      else if (x < trig + tMono) {
        capWave.push([x, vcc * (1 - Math.exp(-(x - trig) / rc))]);
        outWave.push([x, vcc]);
      } else { capWave.push([x, 0]); outWave.push([x, 0]); }
    }
  }
  const xMax = mode === 'astable' ? 3 * T : tMono * 2;

  return (
    <div className="grid2">
      <div>
        <Tabs tabs={[{ id: 'astable' as const, label: 'Astable (free-running)' }, { id: 'monostable' as const, label: 'Monostable (one-shot)' }]} active={mode} onChange={setMode} />
        <div style={{ height: 10 }} />
        <Slider label={<M>{'R_A'}</M>} value={ra} min={1} max={200} onChange={setRa} log fmt={(v) => eng(v * 1e3, 'Ω')} />
        {mode === 'astable' && <Slider label={<M>{'R_B'}</M>} value={rb} min={1} max={200} onChange={setRb} log fmt={(v) => eng(v * 1e3, 'Ω')} />}
        <Slider label="C" value={cn} min={1} max={1000} onChange={setCn} log fmt={(v) => eng(v * 1e-9, 'F')} />
        {mode === 'astable' ? (
          <Readout items={[
            { label: 'T_high', value: eng(thS, 's') },
            { label: 'T_low', value: eng(tlS, 's') },
            { label: 'frequency', value: eng(f, 'Hz'), tone: 'accent' },
            { label: 'duty cycle', value: `${(duty * 100).toFixed(1)}%`, tone: duty > 0.5 ? 'ok' : 'bad' },
          ]} />
        ) : (
          <Readout items={[
            { label: 'pulse width', value: eng(tMono, 's'), tone: 'accent' },
            { label: 'T = 1.1·R_A·C', value: `ln3 · RC` },
          ]} />
        )}
        <Callout kind="why" title={mode === 'astable' ? 'Why the sawtooth ping-pongs' : 'Why exactly 1.1·RC'}>
          {mode === 'astable'
            ? <span>The capacitor charges toward V<sub>CC</sub> through R<sub>A</sub>+R<sub>B</sub> until it hits ⅔V<sub>CC</sub> (comparator 1 flips the flip-flop, output LOW, discharge transistor ON), then discharges through R<sub>B</sub> until ⅓V<sub>CC</sub> (comparator 2 flips it back). Charging path is longer than discharge → duty &gt; 50% always. Note both times take ln 2 = 0.693 time constants: the remaining voltage gap halves.</span>
            : <span>The trigger releases the discharge transistor; C charges from 0 toward V<sub>CC</sub> and the pulse ends at ⅔V<sub>CC</sub>: t = RC·ln(1/(1−⅔)) = RC·ln 3 ≈ 1.1RC. Change the thresholds and you change the log — derive, don't memorize.</span>}
        </Callout>
      </div>
      <div>
        <Plot
          xMin={0} xMax={xMax} yMin={-0.3} yMax={vcc * 1.15}
          height={330}
          xLabel="time (s)" yLabel="volts"
          hLines={[
            { y: 2 * vcc / 3, color: 'var(--warn)', label: '⅔V_CC (threshold)' },
            { y: vcc / 3, color: 'var(--info)', label: '⅓V_CC (trigger)' },
          ]}
          series={[
            { points: outWave, color: 'var(--text-3)', width: 1.6, label: 'output (pin 3)' },
            { points: capWave, color: 'var(--accent)', width: 2.5, label: 'v_C (cap)' },
          ]}
          xFmt={(v) => eng(v, 's', 2)}
          ariaLabel="555 timer waveforms"
        />
        <div className="small faint" style={{ textAlign: 'center' }}>The capacitor voltage bounces between the two comparator thresholds — that bounce IS the oscillation</div>
      </div>
    </div>
  );
}
