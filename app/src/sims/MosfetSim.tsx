import { useState } from 'react';
import { Plot } from '../components/Plot';
import { Readout, Slider, Callout } from '../components/ui';
import { eng, sig } from '../lib/format';
import { M } from '../components/Math';

const KN = 0.4e-3; // k'n·(W/L base) A/V² per unit W/L=... we treat knWL slider directly

export function MosfetSim() {
  const [vgs, setVgs] = useState(1.2);
  const [vds, setVds] = useState(1.5);
  const [vt, setVt] = useState(0.7);
  const [wl, setWl] = useState(10);
  const [lambda, setLambda] = useState(0.02);

  const k = KN * wl / 10;
  const vov = vgs - vt;
  const region = vov <= 0 ? 'cutoff' : vds < vov ? 'triode' : 'saturation';
  const idOf = (vgsX: number, vdsX: number) => {
    const ov = vgsX - vt;
    if (ov <= 0) return 0;
    if (vdsX < ov) return k * (ov * vdsX - vdsX * vdsX / 2) * (1 + lambda * vdsX);
    return 0.5 * k * ov * ov * (1 + lambda * vdsX);
  };
  const id = idOf(vgs, vds);
  const gm = region === 'saturation' ? k * vov : 0;
  const ro = lambda > 0 && id > 0 ? 1 / (lambda * (0.5 * k * vov * vov)) : Infinity;

  const vdsMax = 3;
  const idMax = Math.max(0.5e-3, 0.5 * k * Math.pow(Math.max(0.9 * 3 - vt, 0.3), 2) * 1.15);
  const family = [0.4, 0.7, 1.0].map((f) => vt + f * (vgs - vt > 0 ? vgs - vt : 0.6));

  return (
    <div className="grid2">
      <div>
        <Slider label={<M>{'v_{GS}'}</M>} value={vgs} min={0} max={2.5} step={0.01} onChange={setVgs} fmt={(v) => `${v.toFixed(2)} V`} />
        <Slider label={<M>{'v_{DS}'}</M>} value={vds} min={0} max={vdsMax} step={0.01} onChange={setVds} fmt={(v) => `${v.toFixed(2)} V`} />
        <Slider label={<M>{'V_t'}</M>} value={vt} min={0.3} max={1} step={0.05} onChange={setVt} fmt={(v) => `${v.toFixed(2)} V`} />
        <Slider label="W/L" value={wl} min={1} max={50} step={1} onChange={setWl} fmt={(v) => `${v.toFixed(0)}`} />
        <Slider label="λ" value={lambda} min={0} max={0.1} step={0.005} onChange={setLambda} fmt={(v) => `${v.toFixed(3)} V⁻¹`} />
        <Readout items={[
          { label: <M>{'V_{OV}'}</M>, value: vov > 0 ? `${vov.toFixed(2)} V` : 'off', tone: vov > 0 ? 'accent' : 'bad' },
          { label: 'Region', value: region, tone: region === 'saturation' ? 'ok' : region === 'triode' ? 'warn' : 'bad' },
          { label: <M>{'I_D'}</M>, value: eng(id, 'A') },
          { label: <M>{'g_m'}</M>, value: region === 'saturation' ? eng(gm, 'A/V') : '—' },
          { label: <M>{'r_o'}</M>, value: isFinite(ro) && region === 'saturation' ? eng(ro, 'Ω') : '∞' },
        ]} />
        <Callout kind="why" title={region === 'saturation' ? 'Why saturation?' : region === 'triode' ? 'Why triode?' : 'Why cutoff?'}>
          {region === 'cutoff' && <span>v<sub>GS</sub> = {vgs.toFixed(2)} V &lt; V<sub>t</sub> = {vt.toFixed(2)} V — no inversion channel exists, so no current flows.</span>}
          {region === 'triode' && <span>v<sub>DS</sub> = {vds.toFixed(2)} V &lt; V<sub>OV</sub> = {vov.toFixed(2)} V — the channel reaches the drain end; the device behaves like a gate-controlled resistor. Raise v<sub>DS</sub> past {vov.toFixed(2)} V to pinch off.</span>}
          {region === 'saturation' && <span>v<sub>DS</sub> = {vds.toFixed(2)} V ≥ V<sub>OV</sub> = {vov.toFixed(2)} V — the channel is pinched off at the drain; current is set by the gate alone (slope only from λ). This is the amplifying region.</span>}
        </Callout>
      </div>
      <div>
        <Plot
          xMin={0} xMax={vdsMax} yMin={0} yMax={idMax * 1e3}
          height={330}
          xLabel="v_DS (V)" yLabel="i_D (mA)"
          regions={vov > 0 ? [
            { x0: 0, x1: Math.min(vov, vdsMax), color: 'var(--warn)', label: 'triode' },
            { x0: Math.min(vov, vdsMax), x1: vdsMax, color: 'var(--ok)', label: 'saturation' },
          ] : []}
          series={[
            ...family.map((g) => ({
              points: sweep(0, vdsMax, 120, (x) => idOf(g, x) * 1e3),
              color: 'var(--text-3)', width: 1.2,
              label: `v_GS=${g.toFixed(2)}`,
            })),
            { points: sweep(0, vdsMax, 160, (x) => idOf(vgs, x) * 1e3), color: 'var(--accent)', width: 2.6 },
          ]}
          vLines={vov > 0 ? [{ x: vov, color: 'var(--text-3)', label: 'V_OV' }] : []}
          markers={[{ x: vds, y: id * 1e3, label: 'Q', color: 'var(--warn)' }]}
          onDrag={(x, y) => { setVds(sig(Math.max(0.01, x), 3)); void y; }}
          ariaLabel="MOSFET output characteristics"
        />
        <div className="small faint" style={{ textAlign: 'center' }}>Drag on the plot to move v_DS · thin curves show neighbouring v_GS values</div>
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
