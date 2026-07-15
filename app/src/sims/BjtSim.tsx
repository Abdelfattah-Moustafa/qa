import { useState } from 'react';
import { Plot } from '../components/Plot';
import { Readout, Slider, Callout } from '../components/ui';
import { eng, sig } from '../lib/format';
import { M } from '../components/Math';

export function BjtSim() {
  const [ib, setIb] = useState(10); // µA
  const [vce, setVce] = useState(3);
  const [beta, setBeta] = useState(100);
  const [va, setVa] = useState(80);

  const vceSat = 0.2;
  const icOf = (ibU: number, v: number) => {
    const icActive = beta * ibU * 1e-6 * (1 + v / va);
    if (v < vceSat) return icActive * (v / vceSat); // crude saturation rolloff
    return icActive;
  };
  const region = vce < vceSat ? 'saturation' : ib <= 0 ? 'cutoff' : 'active';
  const ic = icOf(ib, vce);
  const gm = ic / 0.025;
  const rpi = beta / gm;
  const ro = va / ic;

  const icMax = beta * 30e-6 * 1.4;
  return (
    <div className="grid2">
      <div>
        <Slider label={<M>{'I_B'}</M>} value={ib} min={0} max={30} step={0.5} onChange={setIb} fmt={(v) => `${v.toFixed(1)} µA`} />
        <Slider label={<M>{'V_{CE}'}</M>} value={vce} min={0} max={10} step={0.05} onChange={setVce} fmt={(v) => `${v.toFixed(2)} V`} />
        <Slider label="β" value={beta} min={50} max={300} step={5} onChange={setBeta} fmt={(v) => v.toFixed(0)} />
        <Slider label={<M>{'V_A'}</M>} value={va} min={20} max={150} step={5} onChange={setVa} fmt={(v) => `${v.toFixed(0)} V`} />
        <Readout items={[
          { label: 'Mode', value: region, tone: region === 'active' ? 'ok' : region === 'saturation' ? 'warn' : 'bad' },
          { label: <M>{'I_C'}</M>, value: eng(ic, 'A') },
          { label: <M>{'g_m'}</M>, value: region === 'active' ? eng(gm, 'A/V') : '—' },
          { label: <M>{'r_\\pi'}</M>, value: region === 'active' && ic > 0 ? eng(rpi, 'Ω') : '—' },
          { label: <M>{'r_o'}</M>, value: region === 'active' && ic > 0 ? eng(ro, 'Ω') : '—' },
        ]} />
        <Callout kind="why" title={`Why ${region}?`}>
          {region === 'active' && <span>EBJ forward-biased (base current flows) and V<sub>CE</sub> = {vce.toFixed(2)} V &gt; V<sub>CE,sat</sub> ≈ 0.2 V keeps the CBJ reverse-biased. The collector collects everything: I<sub>C</sub> = βI<sub>B</sub>, with a slight upward tilt from the Early effect (slope I<sub>C</sub>/V<sub>A</sub>).</span>}
          {region === 'saturation' && <span>V<sub>CE</sub> &lt; 0.2 V: the CBJ is also forward-biased, the collector can no longer collect efficiently, and I<sub>C</sub>/I<sub>B</sub> drops below β (β<sub>forced</sub>). The curves collapse toward the origin.</span>}
          {region === 'cutoff' && <span>No base current → no injection → I<sub>C</sub> ≈ 0.</span>}
        </Callout>
      </div>
      <div>
        <Plot
          xMin={0} xMax={10} yMin={0} yMax={icMax * 1e3}
          height={330}
          xLabel="v_CE (V)" yLabel="i_C (mA)"
          regions={[
            { x0: 0, x1: vceSat, color: 'var(--warn)', label: 'sat' },
            { x0: vceSat, x1: 10, color: 'var(--ok)', label: 'active' },
          ]}
          series={[
            ...[5, 10, 15, 20, 25].map((b) => ({
              points: sweep(0, 10, 140, (x) => icOf(b, x) * 1e3),
              color: Math.abs(b - ib) < 0.26 ? 'var(--accent)' : 'var(--text-3)',
              width: Math.abs(b - ib) < 0.26 ? 2.6 : 1.2,
              label: `I_B=${b}µA`,
            })),
            { points: sweep(0, 10, 140, (x) => icOf(ib, x) * 1e3), color: 'var(--accent)', width: 2.6 },
          ]}
          markers={[{ x: vce, y: ic * 1e3, label: 'Q', color: 'var(--warn)' }]}
          onDrag={(x) => setVce(sig(Math.max(0.01, x), 3))}
          ariaLabel="BJT output characteristics"
        />
        <div className="small faint" style={{ textAlign: 'center' }}>Extrapolate the active-region slopes backwards and they meet at −V_A (the Early voltage)</div>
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
