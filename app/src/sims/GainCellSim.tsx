import { useState } from 'react';
import { Readout, Slider, Callout, Tabs } from '../components/ui';
import { eng } from '../lib/format';
import { M } from '../components/Math';

type Load = 'resistor' | 'ideal' | 'mirror' | 'cascode-load';

export function GainCellSim() {
  const [gm, setGm] = useState(1); // mA/V
  const [ro, setRo] = useState(40); // kΩ
  const [rd, setRd] = useState(10); // kΩ
  const [load, setLoad] = useState<Load>('resistor');
  const [cascodeAmp, setCascodeAmp] = useState(false);

  const gmro = gm * ro;
  const rAmp = cascodeAmp ? gmro * ro : ro; // kΩ output resistance of amplifying side
  const rLoad = load === 'resistor' ? rd : load === 'ideal' ? Infinity : load === 'mirror' ? ro : gmro * ro;
  const rTot = isFinite(rLoad) ? (rAmp * rLoad) / (rAmp + rLoad) : rAmp;
  const gain = gm * rTot;
  const gainDb = 20 * Math.log10(Math.max(gain, 1e-9));

  const configs: { id: Load; label: string }[] = [
    { id: 'resistor', label: 'Resistor R_D' },
    { id: 'ideal', label: 'Ideal source' },
    { id: 'mirror', label: 'Mirror load' },
    { id: 'cascode-load', label: 'Cascode load' },
  ];

  const bars: { name: string; value: number }[] = [
    { name: 'R_D load', value: gm * ((ro * rd) / (ro + rd)) },
    { name: 'Mirror load', value: gm * (ro / 2) },
    { name: 'Ideal load (A₀)', value: gmro },
    { name: 'Cascode + cascode load', value: gm * ((gmro * ro) / 2) },
  ];
  const maxDb = 20 * Math.log10(bars[3].value);

  return (
    <div className="grid2">
      <div>
        <Tabs tabs={configs} active={load} onChange={setLoad} />
        <div style={{ height: 8 }} />
        <label className="row small" style={{ cursor: 'pointer', marginBottom: 8 }}>
          <input type="checkbox" checked={cascodeAmp} onChange={(e) => setCascodeAmp(e.target.checked)} />
          Cascode the amplifying transistor too
        </label>
        {load === 'resistor' && <Slider label={<M>{'R_D'}</M>} value={rd} min={1} max={100} step={1} onChange={setRd} fmt={(v) => `${v.toFixed(0)} kΩ`} />}
        <Slider label={<M>{'g_m'}</M>} value={gm} min={0.2} max={5} step={0.1} onChange={setGm} fmt={(v) => `${v.toFixed(1)} mA/V`} />
        <Slider label={<M>{'r_o'}</M>} value={ro} min={10} max={200} step={5} onChange={setRo} fmt={(v) => `${v.toFixed(0)} kΩ`} />
        <Readout items={[
          { label: 'Amp-side R_out', value: eng(rAmp * 1e3, 'Ω') },
          { label: 'Load-side R', value: isFinite(rLoad) ? eng(rLoad * 1e3, 'Ω') : '∞' },
          { label: 'Node resistance', value: eng(rTot * 1e3, 'Ω') },
          { label: '|A_v|', value: `${gain >= 1000 ? eng(gain, '') : gain.toFixed(1)} V/V`, tone: 'accent' },
          { label: 'in dB', value: `${gainDb.toFixed(1)} dB` },
        ]} />
        <Callout kind="insight" title="The whole game in one sentence">
          Gain = g<sub>m</sub> × (parallel combination of BOTH sides at the output node). The weaker side dominates — cascoding only one side wastes the effort. Try: cascode load + plain amplifier, then tick the box.
        </Callout>
      </div>
      <div>
        <div className="card flat tight" style={{ background: 'var(--surface-2)' }}>
          <div className="card-title small">Gain ladder (log scale)</div>
          {bars.map((b) => {
            const db = 20 * Math.log10(b.value);
            const active = Math.abs(b.value - gain) / b.value < 0.02;
            return (
              <div key={b.name} style={{ marginBottom: 10 }}>
                <div className="spread small">
                  <span style={{ fontWeight: active ? 750 : 550, color: active ? 'var(--accent-strong)' : undefined }}>{b.name}</span>
                  <span className="mono">{b.value >= 1000 ? eng(b.value, '') : b.value.toFixed(0)} V/V · {db.toFixed(0)} dB</span>
                </div>
                <div className="bar thin">
                  <div style={{ width: `${Math.max(3, (db / maxDb) * 100)}%`, background: active ? 'var(--grad)' : 'var(--surface-3)', borderRight: active ? 'none' : '1px solid var(--border-strong)' }} />
                </div>
              </div>
            );
          })}
          <div className="small faint" style={{ marginTop: 12 }}>
            Each rung ≈ one factor of g<sub>m</sub>r<sub>o</sub>/2. From tens (resistor) → A₀/2 (mirror) → A₀ (ideal) → A₀²/2 (full cascode). The BJT starts higher because A₀ = V_A/V_T is a technology constant.
          </div>
        </div>
      </div>
    </div>
  );
}
