import { useState } from 'react';
import { Plot } from '../components/Plot';
import { Readout, Slider, Callout } from '../components/ui';
import { eng } from '../lib/format';
import { M } from '../components/Math';

export function DiffPairSim() {
  const [iTail, setITail] = useState(1); // mA
  const [rc, setRc] = useState(10); // kΩ
  const [re, setRe] = useState(0); // Ω degeneration
  const [vid, setVid] = useState(10); // mV
  const VT = 25; // mV

  // with emitter degeneration, effective VT' ≈ VT(1+gm·Re); solve steering iteratively
  const split = (vidMv: number): [number, number] => {
    // solve i1 with degeneration: vid = VT ln(i1/i2) + (i1-i2)Re  (currents mA, Re in Ω → mV = mA·Ω)
    let i1 = iTail / 2;
    for (let k = 0; k < 80; k++) {
      const i2 = iTail - i1;
      const f = VT * Math.log(Math.max(i1, 1e-9) / Math.max(i2, 1e-9)) + (i1 - i2) * re - vidMv;
      const df = VT * (1 / Math.max(i1, 1e-9) + 1 / Math.max(i2, 1e-9)) + 2 * re;
      i1 = Math.min(iTail - 1e-9, Math.max(1e-9, i1 - f / df));
    }
    return [i1, iTail - i1];
  };
  const [i1, i2] = split(vid);
  const gm = (iTail / 2) / (VT / 1000); // mA/V at balance
  const gmEff = gm / (1 + gm * re / 1000);
  const ad = gmEff * rc;
  const linRange = (VT / 2) * (1 + gm * re / 1000);

  return (
    <div className="grid2">
      <div>
        <Slider label={<M>{'v_{id}'}</M>} value={vid} min={-150} max={150} step={1} onChange={setVid} fmt={(v) => `${v.toFixed(0)} mV`} />
        <Slider label={<M>{'I_{tail}'}</M>} value={iTail} min={0.2} max={4} step={0.1} onChange={setITail} fmt={(v) => `${v.toFixed(1)} mA`} />
        <Slider label={<M>{'R_C'}</M>} value={rc} min={1} max={20} step={0.5} onChange={setRc} fmt={(v) => `${v.toFixed(1)} kΩ`} />
        <Slider label={<M>{'R_e'}</M>} value={re} min={0} max={200} step={5} onChange={setRe} fmt={(v) => `${v.toFixed(0)} Ω`} />
        <Readout items={[
          { label: <M>{'i_{C1}'}</M>, value: eng(i1 * 1e-3, 'A'), tone: 'accent' },
          { label: <M>{'i_{C2}'}</M>, value: eng(i2 * 1e-3, 'A') },
          { label: 'split', value: `${(100 * i1 / iTail).toFixed(1)}% / ${(100 * i2 / iTail).toFixed(1)}%` },
          { label: <M>{'|A_d|'}</M>, value: `${ad.toFixed(0)} V/V` },
          { label: '≈linear range', value: `±${linRange.toFixed(0)} mV`, tone: Math.abs(vid) <= linRange ? 'ok' : 'bad' },
        ]} />
        <Callout kind={Math.abs(vid) > linRange ? 'warning' : 'why'} title={Math.abs(vid) > linRange ? 'Outside the linear range' : 'Why does the current steer?'}>
          {Math.abs(vid) > linRange
            ? <span>At v<sub>id</sub> = {vid} mV the tanh has flattened — the pair is switching, not amplifying. At ±4V<sub>T</sub> ≈ ±100 mV the steering is essentially complete. Add R<sub>e</sub> to stretch the linear range (watch the gain drop as you do — nothing is free).</span>
            : <span>Both emitters share one node: raising v<sub>B1</sub> increases v<sub>BE1</sub> and simultaneously squeezes v<sub>BE2</sub>. The exponential ratio i<sub>1</sub>/i<sub>2</sub> = e^(v_id/V_T) does the rest. The tail current is only *divided*, never changed — that is why common-mode inputs do nothing.</span>}
        </Callout>
      </div>
      <div>
        <Plot
          xMin={-150} xMax={150} yMin={0} yMax={iTail * 1.08}
          height={330}
          xLabel="v_id (mV)" yLabel="collector currents (mA)"
          regions={[{ x0: -linRange, x1: linRange, color: 'var(--ok)', label: 'linear' }]}
          series={[
            { points: sweep(-150, 150, 200, (x) => split(x)[0]), color: 'var(--accent)', width: 2.4, label: 'i_C1' },
            { points: sweep(-150, 150, 200, (x) => split(x)[1]), color: 'var(--accent-2)', width: 2.4, label: 'i_C2' },
          ]}
          markers={[
            { x: vid, y: i1, color: 'var(--accent)' },
            { x: vid, y: i2, color: 'var(--accent-2)' },
          ]}
          onDrag={(x) => setVid(Math.round(Math.max(-150, Math.min(150, x))))}
          ariaLabel="Differential pair steering characteristic"
        />
        <div className="small faint" style={{ textAlign: 'center' }}>Drag to steer. The crossing point (v_id = 0) is where small-signal gain is measured — the slope there IS g_m.</div>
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
