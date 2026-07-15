import { useState } from 'react';
import { Plot } from '../components/Plot';
import { Readout, Slider, Callout } from '../components/ui';
import { eng } from '../lib/format';
import { M } from '../components/Math';

export function FreqRespSim() {
  const [gm, setGm] = useState(1); // mA/V
  const [rd, setRd] = useState(15); // kΩ
  const [rsig, setRsig] = useState(100); // kΩ
  const [rs] = useState(10); // kΩ source resistor (bypassed)
  const [cc, setCc] = useState(100); // nF coupling caps (both)
  const [cs, setCs] = useState(1750); // nF bypass
  const [cgs, setCgs] = useState(50); // fF... use pF scale for visibility: pF
  const [cgd, setCgd] = useState(5); // pF
  const rg = 4700; // kΩ
  const rl = 15;

  // midband gain
  const rdl = (rd * rl) / (rd + rl);
  const am = gm * rdl * (rg / (rg + rsig));
  const amDb = 20 * Math.log10(Math.max(am, 1e-9));

  // fL: short-circuit time constants
  const rc1 = (rsig + rg) * 1e3; // seen by CC1
  const rc2 = (rd + rl) * 1e3; // seen by CC2
  const rcs = (rs * 1e3) * (1 / (gm * 1e-3)) / (rs * 1e3 + 1 / (gm * 1e-3)); // Rs ∥ 1/gm
  const wL = 1 / (rc1 * cc * 1e-9) + 1 / (rc2 * cc * 1e-9) + 1 / (rcs * cs * 1e-9);
  const fL = wL / (2 * Math.PI);

  // fH: Miller
  const k = gm * rdl;
  const cin = (cgs + cgd * (1 + k)) * 1e-12;
  const rsigEff = (rsig * rg) / (rsig + rg) * 1e3;
  const fH = 1 / (2 * Math.PI * rsigEff * cin);

  const magDb = (f: number): number => {
    // 3 HP poles + 1 LP pole approximation
    const hp = (fp: number) => (f / fp) / Math.sqrt(1 + (f / fp) ** 2);
    const lp = 1 / Math.sqrt(1 + (f / fH) ** 2);
    const p1 = 1 / (2 * Math.PI * rc1 * cc * 1e-9);
    const p2 = 1 / (2 * Math.PI * rc2 * cc * 1e-9);
    const p3 = 1 / (2 * Math.PI * rcs * cs * 1e-9);
    return 20 * Math.log10(Math.max(am * hp(p1) * hp(p2) * hp(p3) * lp, 1e-9));
  };

  return (
    <div className="grid2">
      <div>
        <Slider label={<M>{'g_m'}</M>} value={gm} min={0.2} max={5} step={0.1} onChange={setGm} fmt={(v) => `${v.toFixed(1)} mA/V`} />
        <Slider label={<M>{'R_D'}</M>} value={rd} min={2} max={50} step={1} onChange={setRd} fmt={(v) => `${v} kΩ`} />
        <Slider label={<M>{'R_{sig}'}</M>} value={rsig} min={1} max={500} onChange={setRsig} log fmt={(v) => eng(v * 1e3, 'Ω')} />
        <Slider label={<M>{'C_{C1,2}'}</M>} value={cc} min={10} max={10000} onChange={setCc} log fmt={(v) => eng(v * 1e-9, 'F')} />
        <Slider label={<M>{'C_S'}</M>} value={cs} min={100} max={20000} onChange={setCs} log fmt={(v) => eng(v * 1e-9, 'F')} />
        <Slider label={<M>{'C_{gs}'}</M>} value={cgs} min={1} max={100} step={1} onChange={setCgs} fmt={(v) => `${v} pF`} />
        <Slider label={<M>{'C_{gd}'}</M>} value={cgd} min={0.5} max={20} step={0.5} onChange={setCgd} fmt={(v) => `${v} pF`} />
        <Readout items={[
          { label: '|A_M|', value: `${am.toFixed(1)} V/V (${amDb.toFixed(1)} dB)`, tone: 'accent' },
          { label: 'f_L', value: eng(fL, 'Hz'), tone: 'warn' },
          { label: 'f_H', value: eng(fH, 'Hz'), tone: 'warn' },
          { label: 'Miller C_in', value: eng(cin, 'F') },
          { label: 'GB', value: eng(am * (fH - fL), 'Hz') },
        ]} />
        <Callout kind="insight" title="Watch the two knobs fight">
          Raise the gain (g<sub>m</sub> or R<sub>D</sub>) and f<sub>H</sub> falls — the Miller capacitance C<sub>gd</sub>(1+g<sub>m</sub>R'<sub>L</sub>) grows with the gain it bridges. Meanwhile f<sub>L</sub> belongs entirely to the big coupling/bypass caps. The flat middle is the midband — where all the Lecture 1 gain formulas silently assumed you were.
        </Callout>
      </div>
      <div>
        <Plot
          xMin={1} xMax={1e9} yMin={-10} yMax={Math.max(amDb + 8, 20)} logX
          height={330}
          xLabel="frequency (Hz)" yLabel="|gain| (dB)"
          series={[{ points: logSweep(1, 1e9, 300, magDb), color: 'var(--accent)', width: 2.5, fill: true }]}
          hLines={[{ y: amDb - 3, color: 'var(--warn)', label: '−3 dB' }]}
          vLines={[
            { x: fL, color: 'var(--accent-2)', label: 'f_L' },
            { x: fH, color: 'var(--accent-2)', label: 'f_H' },
          ]}
          ariaLabel="CS amplifier frequency response"
        />
        <div className="small faint" style={{ textAlign: 'center' }}>Low band: coupling/bypass caps still impede · Midband: flat · High band: Miller-multiplied C_gd shunts the input</div>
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
