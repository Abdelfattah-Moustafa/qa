import { useState } from 'react';
import { Slider, Callout, Readout, Tabs } from '../components/ui';
import { eng } from '../lib/format';
import { M } from '../components/Math';

export default function Regions() {
  const [dev, setDev] = useState<'mos' | 'bjt'>('mos');
  return (
    <div className="content fade-up">
      <div className="page-title">Operating Region Visualizer</div>
      <div className="page-sub">Set the terminal voltages; the region is detected, highlighted, and — most importantly — explained. This decision is the first line of every DC problem in the course.</div>
      <Tabs tabs={[{ id: 'mos' as const, label: 'MOSFET' }, { id: 'bjt' as const, label: 'BJT (npn)' }]} active={dev} onChange={setDev} />
      <div style={{ height: 14 }} />
      {dev === 'mos' ? <MosRegions /> : <BjtRegions />}
    </div>
  );
}

function MosRegions() {
  const [vg, setVg] = useState(1.5);
  const [vd, setVd] = useState(1.2);
  const [vs, setVs] = useState(0);
  const vt = 0.7;
  const vgs = vg - vs, vds = vd - vs, vov = vgs - vt;
  const region = vgs < vt ? 'cutoff' : vds < vov ? 'triode' : 'saturation';
  const k = 1; // mA/V²
  const id = region === 'cutoff' ? 0 : region === 'triode' ? k * (vov * vds - vds * vds / 2) : 0.5 * k * vov * vov;

  return (
    <div className="grid2">
      <div className="card">
        <Slider label={<M>{'V_G'}</M>} value={vg} min={0} max={3} step={0.05} onChange={setVg} fmt={(v) => `${v.toFixed(2)} V`} />
        <Slider label={<M>{'V_D'}</M>} value={vd} min={0} max={3} step={0.05} onChange={setVd} fmt={(v) => `${v.toFixed(2)} V`} />
        <Slider label={<M>{'V_S'}</M>} value={vs} min={0} max={2} step={0.05} onChange={setVs} fmt={(v) => `${v.toFixed(2)} V`} />
        <Readout items={[
          { label: <M>{'v_{GS}'}</M>, value: `${vgs.toFixed(2)} V` },
          { label: <M>{'v_{DS}'}</M>, value: `${vds.toFixed(2)} V` },
          { label: <M>{'v_{OV}'}</M>, value: vov > 0 ? `${vov.toFixed(2)} V` : '—' },
          { label: <M>{'I_D'}</M>, value: eng(Math.max(id, 0) * 1e-3, 'A') },
        ]} />
        <Callout kind={region === 'saturation' ? 'insight' : 'why'} title={`Verdict: ${region.toUpperCase()}`}>
          {region === 'cutoff' && <span>Test 1 fails: v<sub>GS</sub> = {vgs.toFixed(2)} V &lt; V<sub>t</sub> = {vt} V. No inversion channel exists. I<sub>D</sub> = 0 regardless of the drain.</span>}
          {region === 'triode' && <span>Test 1 passes (v<sub>GS</sub> ≥ V<sub>t</sub>: channel exists). Test 2 fails: v<sub>DS</sub> = {vds.toFixed(2)} V &lt; v<sub>OV</sub> = {vov.toFixed(2)} V, so the channel reaches the drain — a controlled resistor, NOT an amplifier. Equivalent check: v<sub>GD</sub> = {(vg - vd).toFixed(2)} V &gt; V<sub>t</sub>.</span>}
          {region === 'saturation' && <span>Both tests pass: channel exists (v<sub>GS</sub> ≥ V<sub>t</sub>) AND it pinches off before the drain (v<sub>DS</sub> ≥ v<sub>OV</sub>). Current is controlled by the gate alone — use the ½k(v<sub>OV</sub>)² equation. Amplify here.</span>}
        </Callout>
      </div>
      <div className="card">
        <RegionMap
          x={vds} y={vgs}
          xMax={3} yMax={3}
          xLabel="v_DS" yLabel="v_GS"
          zones={[
            { test: (_x, y) => y < vt, color: 'var(--text-3)', label: 'CUTOFF', lx: 1.5, ly: vt / 2 },
            { test: (x, y) => y >= vt && x < y - vt, color: 'var(--warn)', label: 'TRIODE', lx: 0.42, ly: 2.6 },
            { test: (x, y) => y >= vt && x >= y - vt, color: 'var(--ok)', label: 'SATURATION', lx: 2.0, ly: 2.0 },
          ]}
          boundary={(x) => x + vt}
          boundaryLabel="v_GS = v_DS + V_t"
          hLine={vt} hLabel="V_t"
        />
        <div className="small faint" style={{ textAlign: 'center', marginTop: 6 }}>The dot is your operating point. The diagonal is the pinch-off boundary v_DS = v_OV.</div>
      </div>
    </div>
  );
}

function BjtRegions() {
  const [vb, setVb] = useState(0.7);
  const [vc, setVc] = useState(2);
  const ve = 0;
  const vbe = vb - ve, vbc = vb - vc;
  const ebjF = vbe >= 0.5, cbjF = vbc >= 0.4;
  const mode = ebjF && !cbjF ? 'active' : ebjF && cbjF ? 'saturation' : !ebjF && !cbjF ? 'cutoff' : 'reverse active';

  return (
    <div className="grid2">
      <div className="card">
        <Slider label={<M>{'V_B'}</M>} value={vb} min={0} max={2} step={0.02} onChange={setVb} fmt={(v) => `${v.toFixed(2)} V`} />
        <Slider label={<M>{'V_C'}</M>} value={vc} min={0} max={4} step={0.05} onChange={setVc} fmt={(v) => `${v.toFixed(2)} V`} />
        <Readout items={[
          { label: 'EBJ', value: ebjF ? 'forward' : 'reverse', tone: ebjF ? 'ok' : 'bad' },
          { label: 'CBJ', value: cbjF ? 'forward' : 'reverse', tone: cbjF ? 'warn' : 'ok' },
          { label: <M>{'V_{CE}'}</M>, value: `${(vc - ve).toFixed(2)} V` },
          { label: 'Mode', value: mode, tone: mode === 'active' ? 'ok' : mode === 'saturation' ? 'warn' : 'bad' },
        ]} />
        <Callout kind={mode === 'active' ? 'insight' : 'why'} title={`Verdict: ${mode.toUpperCase()}`}>
          {mode === 'active' && <span>EBJ forward (V<sub>BE</sub> = {vbe.toFixed(2)} V injects carriers), CBJ reverse (collector above base, V<sub>BC</sub> = {vbc.toFixed(2)} V) collects them. I<sub>C</sub> = βI<sub>B</sub> holds. This is the amplifier mode.</span>}
          {mode === 'saturation' && <span>Both junctions forward: the collector (V<sub>C</sub> = {vc.toFixed(2)} V) has dropped to within ~0.4 V of the base, so it injects too. I<sub>C</sub>/I<sub>B</sub> &lt; β (β is *forced*), V<sub>CE</sub> ≈ 0.2 V. A closed switch, not an amplifier.</span>}
          {mode === 'cutoff' && <span>EBJ not forward-biased (V<sub>BE</sub> = {vbe.toFixed(2)} V &lt; 0.5 V): no injection, all currents ≈ 0. An open switch.</span>}
          {mode === 'reverse active' && <span>Junction roles swapped — works badly (β<sub>R</sub> ≪ β) and is almost never used deliberately.</span>}
        </Callout>
      </div>
      <div className="card">
        <RegionMap
          x={vc} y={vb}
          xMax={4} yMax={2}
          xLabel="V_C" yLabel="V_B"
          zones={[
            { test: (x, y) => y < 0.5 && y - x < 0.4, color: 'var(--text-3)', label: 'CUTOFF', lx: 2.4, ly: 0.24 },
            { test: (x, y) => y >= 0.5 && y - x < 0.4, color: 'var(--ok)', label: 'ACTIVE', lx: 2.6, ly: 1.5 },
            { test: (x, y) => y >= 0.5 && y - x >= 0.4, color: 'var(--warn)', label: 'SATURATION', lx: 0.6, ly: 1.75 },
          ]}
          boundary={(x) => x + 0.4}
          boundaryLabel="V_B = V_C + 0.4"
          hLine={0.5} hLabel="V_BE(on)"
        />
        <div className="small faint" style={{ textAlign: 'center', marginTop: 6 }}>Slide V_C down toward the base and watch the transistor saturate.</div>
      </div>
    </div>
  );
}

function RegionMap({ x, y, xMax, yMax, xLabel, yLabel, zones, boundary, boundaryLabel, hLine, hLabel }: {
  x: number; y: number; xMax: number; yMax: number; xLabel: string; yLabel: string;
  zones: { test: (x: number, y: number) => boolean; color: string; label: string; lx: number; ly: number }[];
  boundary: (x: number) => number;
  boundaryLabel: string;
  hLine: number; hLabel: string;
}) {
  const W = 460, H = 340, P = 44;
  const sx = (v: number) => P + (v / xMax) * (W - P - 10);
  const sy = (v: number) => H - P + (-(v / yMax)) * (H - P - 10);
  // rasterize zones coarsely
  const cells = [];
  const n = 36;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const cx = ((i + 0.5) / n) * xMax;
      const cy = ((j + 0.5) / n) * yMax;
      const z = zones.find((z0) => z0.test(cx, cy));
      if (z) cells.push({ x: sx((i / n) * xMax), y: sy(((j + 1) / n) * yMax), w: (W - P - 10) / n + 0.5, h: (H - P - 10) / n + 0.5, c: z.color });
    }
  }
  const active = zones.find((z) => z.test(x, y));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="svg-fig" role="img" aria-label="Operating region map">
      {cells.map((c, i) => <rect key={i} x={c.x} y={c.y} width={c.w} height={c.h} fill={c.c} opacity={0.14} />)}
      <line x1={P} y1={H - P} x2={W - 10} y2={H - P} stroke="var(--text-3)" strokeWidth={1.3} />
      <line x1={P} y1={H - P} x2={P} y2={10} stroke="var(--text-3)" strokeWidth={1.3} />
      <text x={(W + P) / 2} y={H - 12} textAnchor="middle" fontSize={12} fontWeight={650} fill="var(--text-2)">{xLabel} (V)</text>
      <text x={14} y={(H - P) / 2} textAnchor="middle" fontSize={12} fontWeight={650} fill="var(--text-2)" transform={`rotate(-90 14 ${(H - P) / 2})`}>{yLabel} (V)</text>
      {/* boundary line */}
      <path d={`M ${sx(0)} ${sy(Math.min(boundary(0), yMax))} ${Array.from({ length: 60 }).map((_, i) => {
        const bx = (i / 59) * xMax;
        const by = boundary(bx);
        return by <= yMax ? `L ${sx(bx)} ${sy(by)}` : '';
      }).join(' ')}`} fill="none" stroke="var(--text-2)" strokeWidth={1.5} strokeDasharray="6 4" />
      <text x={sx(Math.min(yMax - 0.45, xMax * 0.55))} y={sy(Math.min(boundary(Math.min(yMax - 0.45, xMax * 0.55)), yMax)) - 8} fontSize={10.5} fill="var(--text-2)">{boundaryLabel}</text>
      <line x1={P} y1={sy(hLine)} x2={W - 10} y2={sy(hLine)} stroke="var(--text-2)" strokeWidth={1.2} strokeDasharray="3 5" />
      <text x={W - 14} y={sy(hLine) - 6} textAnchor="end" fontSize={10.5} fill="var(--text-2)">{hLabel}</text>
      {zones.map((z) => (
        <text key={z.label} x={sx(z.lx)} y={sy(z.ly)} textAnchor="middle" fontSize={13} fontWeight={800} fill={z.color} opacity={0.9}>{z.label}</text>
      ))}
      {/* operating point */}
      <circle cx={sx(Math.min(x, xMax))} cy={sy(Math.min(y, yMax))} r={9} fill={active?.color ?? 'var(--warn)'} opacity={0.3}>
        <animate attributeName="r" values="9;13;9" dur="1.6s" repeatCount="indefinite" />
      </circle>
      <circle cx={sx(Math.min(x, xMax))} cy={sy(Math.min(y, yMax))} r={5.5} fill={active?.color ?? 'var(--warn)'} stroke="var(--bg)" strokeWidth={1.5} />
    </svg>
  );
}
