import { useState } from 'react';
import { Plot } from '../components/Plot';
import { Readout, Slider, Callout } from '../components/ui';
import { eng } from '../lib/format';
import { M } from '../components/Math';

export function CsAmpSim() {
  const [vdd, setVdd] = useState(5);
  const [rd, setRd] = useState(5); // kΩ
  const [vgs, setVgs] = useState(1.1);
  const [k, setK] = useState(2); // mA/V² (kn'W/L)
  const vt = 0.7;

  const vov = vgs - vt;
  const idSat = vov > 0 ? 0.5 * k * vov * vov : 0; // mA
  // find intersection of device curve with load line: VDS from VDD - ID·RD
  const idOf = (vdsX: number) => {
    if (vov <= 0) return 0;
    if (vdsX < vov) return k * (vov * vdsX - vdsX * vdsX / 2);
    return idSat;
  };
  // solve: ID(VDS) = (VDD - VDS)/RD by bisection
  let lo = 0, hi = vdd;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (idOf(mid) > (vdd - mid) / rd) lo = mid; else hi = mid;
  }
  const vdsQ = (lo + hi) / 2;
  const idQ = idOf(vdsQ);
  const region = vov <= 0 ? 'cutoff' : vdsQ < vov ? 'triode' : 'saturation';
  const gm = vov > 0 ? k * vov : 0; // mA/V
  const av = region === 'saturation' ? -gm * rd : 0;
  const swingUp = vdd - vdsQ;
  const swingDown = vdsQ - vov;

  const idMax = Math.max(vdd / rd, idSat) * 1.15;
  return (
    <div className="grid2">
      <div>
        <Slider label={<M>{'V_{GS}'}</M>} value={vgs} min={0.5} max={1.8} step={0.01} onChange={setVgs} fmt={(v) => `${v.toFixed(2)} V`} />
        <Slider label={<M>{'R_D'}</M>} value={rd} min={0.5} max={20} step={0.1} onChange={setRd} fmt={(v) => `${v.toFixed(1)} kΩ`} />
        <Slider label={<M>{'V_{DD}'}</M>} value={vdd} min={2} max={10} step={0.1} onChange={setVdd} fmt={(v) => `${v.toFixed(1)} V`} />
        <Slider label={<M>{"k_n'W/L"}</M>} value={k} min={0.5} max={5} step={0.1} onChange={setK} fmt={(v) => `${v.toFixed(1)} mA/V²`} />
        <Readout items={[
          { label: 'Region', value: region, tone: region === 'saturation' ? 'ok' : 'warn' },
          { label: <M>{'I_D'}</M>, value: eng(idQ * 1e-3, 'A') },
          { label: <M>{'V_{DS}'}</M>, value: `${vdsQ.toFixed(2)} V` },
          { label: <M>{'A_v'}</M>, value: region === 'saturation' ? `${av.toFixed(1)} V/V` : '≈0 (wrong region!)', tone: region === 'saturation' ? 'accent' : 'bad' },
          { label: 'Swing +/−', value: region === 'saturation' ? `${swingUp.toFixed(1)}/${swingDown.toFixed(1)} V` : '—' },
        ]} />
        <Callout kind="insight" title="Reading the load line">
          The straight line is everything the resistor allows (<M>{'I_D = (V_{DD}-V_{DS})/R_D'}</M>); the curve is everything the transistor allows. The circuit must satisfy both — the intersection is the Q-point. Gain and swing both live on this picture: steeper load line (small R_D) → less gain but more swing headroom.
        </Callout>
      </div>
      <div>
        <Plot
          xMin={0} xMax={Math.max(vdd, 3)} yMin={0} yMax={idMax}
          height={330}
          xLabel="v_DS (V)" yLabel="i_D (mA)"
          regions={vov > 0 ? [
            { x0: 0, x1: Math.min(vov, vdd), color: 'var(--warn)', label: 'triode' },
            { x0: Math.min(vov, vdd), x1: Math.max(vdd, 3), color: 'var(--ok)', label: 'saturation' },
          ] : []}
          series={[
            { points: sweep(0, Math.max(vdd, 3), 160, idOf), color: 'var(--accent)', width: 2.4, label: 'device' },
            { points: [[0, vdd / rd], [vdd, 0]], color: 'var(--accent-2)', width: 2.2, label: 'load line' },
          ]}
          markers={[{ x: vdsQ, y: idQ, label: 'Q', color: 'var(--warn)' }]}
          ariaLabel="Load line and Q point"
        />
        <div className="small faint" style={{ textAlign: 'center' }}>Push V_GS up until Q slides into triode — watch the gain die</div>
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
