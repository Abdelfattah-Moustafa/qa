import { useState } from 'react';
import { Plot } from '../components/Plot';
import { Readout, Slider, Callout } from '../components/ui';
import { eng } from '../lib/format';
import { M } from '../components/Math';

export function MirrorSim() {
  const [iref, setIref] = useState(100); // µA
  const [ratio, setRatio] = useState(1); // (W/L)2/(W/L)1
  const [vaL, setVaL] = useState(20); // V_A = V_A'·L
  const [vo, setVo] = useState(1.5);
  const vt = 0.7;
  const kwl1 = 2; // mA/V² for Q1

  const vov = Math.sqrt(2 * iref * 1e-3 / kwl1); // V
  const vgs = vt + vov;
  const ioNom = iref * ratio;
  const ro = vaL / (ioNom * 1e-6); // Ω
  const ioOf = (v: number) => {
    if (v <= 0) return 0;
    if (v < vov) {
      // triode collapse of the copy
      const kwl2 = kwl1 * ratio;
      return kwl2 * (vov * v - v * v / 2) * 1e3; // µA
    }
    return ioNom * (1 + (v - vgs) / vaL);
  };
  const io = ioOf(vo);
  const errPct = (io / ioNom - 1) * 100;

  return (
    <div className="grid2">
      <div>
        <Slider label={<M>{'I_{REF}'}</M>} value={iref} min={10} max={500} step={5} onChange={setIref} fmt={(v) => `${v.toFixed(0)} µA`} />
        <Slider label={<M>{'(W/L)_2/(W/L)_1'}</M>} value={ratio} min={0.25} max={4} step={0.25} onChange={setRatio} fmt={(v) => `× ${v}`} />
        <Slider label={<M>{'V_A'}</M>} value={vaL} min={5} max={100} step={1} onChange={setVaL} fmt={(v) => `${v.toFixed(0)} V`} />
        <Slider label={<M>{'V_O'}</M>} value={vo} min={0} max={5} step={0.02} onChange={setVo} fmt={(v) => `${v.toFixed(2)} V`} />
        <Readout items={[
          { label: <M>{'V_{OV}'}</M>, value: `${vov.toFixed(2)} V` },
          { label: <M>{'V_{GS}'}</M>, value: `${vgs.toFixed(2)} V` },
          { label: <M>{'I_O'}</M>, value: eng(io * 1e-6, 'A'), tone: vo < vov ? 'bad' : 'accent' },
          { label: 'copy error', value: vo < vov ? 'collapsed!' : `${errPct >= 0 ? '+' : ''}${errPct.toFixed(1)}%`, tone: vo < vov ? 'bad' : Math.abs(errPct) < 2 ? 'ok' : 'warn' },
          { label: <M>{'R_O = r_{o2}'}</M>, value: eng(ro, 'Ω') },
        ]} />
        <Callout kind={vo < vov ? 'warning' : 'insight'} title={vo < vov ? 'Below compliance!' : 'The two imperfections, live'}>
          {vo < vov
            ? <span>V<sub>O</sub> = {vo.toFixed(2)} V &lt; V<sub>OV</sub> = {vov.toFixed(2)} V: the output device fell into triode and the "current source" is now just a resistor. Every mirror needs its compliance voltage.</span>
            : <span>The copy is exact only where V<sub>O</sub> = V<sub>GS</sub> = {vgs.toFixed(2)} V (matched V<sub>DS</sub>). Away from it, the current tilts with slope 1/r<sub>o2</sub>. Longer channels (bigger V<sub>A</sub>) flatten the curve — try the V_A slider.</span>}
        </Callout>
      </div>
      <div>
        <Plot
          xMin={0} xMax={5} yMin={0} yMax={ioNom * 1.6}
          height={330}
          xLabel="V_O (V)" yLabel="I_O (µA)"
          regions={[
            { x0: 0, x1: vov, color: 'var(--bad)', label: 'triode' },
            { x0: vov, x1: 5, color: 'var(--ok)', label: 'compliant' },
          ]}
          series={[
            { points: sweep(0, 5, 200, ioOf), color: 'var(--accent)', width: 2.4 },
          ]}
          hLines={[{ y: ioNom, color: 'var(--text-3)', label: 'nominal', dash: '4 4' }]}
          vLines={[{ x: vgs, color: 'var(--accent-2)', label: 'V_O=V_GS (exact copy)' }]}
          markers={[{ x: vo, y: io, label: 'V_O', color: 'var(--warn)' }]}
          onDrag={(x) => setVo(Math.max(0, Math.min(5, x)))}
          ariaLabel="Mirror output current vs output voltage"
        />
        <div className="small faint" style={{ textAlign: 'center' }}>The slope in the compliant region is 1/r_o2 — the mirror's finite output resistance</div>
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
