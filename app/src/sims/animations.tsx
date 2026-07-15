import { useEffect, useRef, useState } from 'react';
import { Slider, Callout } from '../components/ui';
import { Plot } from '../components/Plot';
import { M } from '../components/Math';

/* ============ MOSFET channel formation ============ */
export function MosfetChannelAnim() {
  const [vgs, setVgs] = useState(0.4);
  const [vds, setVds] = useState(0.3);
  const vt = 1.0;
  const on = vgs > vt;
  const vov = Math.max(0, vgs - vt);
  const pinch = on && vds >= vov;
  const chargeDensity = Math.min(1, vov / 1.2);
  // channel thickness taper: full at source, reduced at drain
  const drainThick = on ? Math.max(0, 1 - (vov > 0 ? Math.min(vds / vov, 1) : 0)) : 0;

  const dots = [];
  if (on) {
    const nCols = 16;
    for (let i = 0; i < nCols; i++) {
      const x = 120 + (i / (nCols - 1)) * 240;
      const frac = i / (nCols - 1);
      const localThick = 1 - frac * (1 - drainThick);
      const nRows = Math.max(1, Math.round(3 * chargeDensity * localThick));
      for (let jr = 0; jr < nRows; jr++) {
        dots.push({ x, y: 148 + jr * 6, key: `${i}-${jr}` });
      }
    }
  }

  return (
    <div>
      <svg viewBox="0 0 480 260" className="svg-fig" role="img" aria-label="MOSFET cross-section with channel formation">
        {/* substrate */}
        <rect x={40} y={140} width={400} height={100} rx={8} fill="var(--surface-3)" />
        <text x={240} y={225} textAnchor="middle" fontSize={12} fill="var(--text-3)">p-type substrate (body)</text>
        {/* n+ wells */}
        <rect x={60} y={140} width={70} height={40} rx={6} fill="var(--info-soft)" stroke="var(--info)" />
        <rect x={350} y={140} width={70} height={40} rx={6} fill="var(--info-soft)" stroke="var(--info)" />
        <text x={95} y={164} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--info)">n⁺ source</text>
        <text x={385} y={164} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--info)">n⁺ drain</text>
        {/* oxide */}
        <rect x={130} y={130} width={220} height={10} fill="var(--warn-soft)" stroke="var(--warn)" strokeWidth={0.6} />
        <text x={462} y={139} textAnchor="end" fontSize={10} fill="var(--warn)">oxide</text>
        {/* gate */}
        <rect x={130} y={106} width={220} height={24} rx={4} fill={on ? 'var(--accent)' : 'var(--surface-2)'} stroke="var(--border-strong)" style={{ transition: 'fill 0.3s' }} />
        <text x={240} y={122} textAnchor="middle" fontSize={12} fontWeight={700} fill={on ? '#fff' : 'var(--text-2)'}>Gate ({vgs.toFixed(2)} V)</text>
        {/* channel dots */}
        {dots.map((d) => (
          <circle key={d.key} cx={d.x} cy={d.y} r={2.6} fill="var(--accent-2)" opacity={0.9}>
            {vds > 0.05 && <animate attributeName="cx" from={String(d.x)} to={String(d.x + 14)} dur={`${Math.max(0.2, 0.9 - vds * 0.2)}s`} repeatCount="indefinite" />}
          </circle>
        ))}
        {/* pinch-off marker */}
        {pinch && (
          <g>
            <circle cx={348} cy={146} r={9} fill="none" stroke="var(--bad)" strokeWidth={2} strokeDasharray="3 2" />
            <text x={348} y={100} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--bad)">pinch-off</text>
            <line x1={348} y1={105} x2={348} y2={136} stroke="var(--bad)" strokeWidth={1} strokeDasharray="3 2" />
          </g>
        )}
        {/* labels */}
        <text x={95} y={132} textAnchor="middle" fontSize={11} fill="var(--text-2)">S</text>
        <text x={385} y={132} textAnchor="middle" fontSize={11} fill="var(--text-2)">D (+{vds.toFixed(2)} V)</text>
        {!on && <text x={240} y={158} textAnchor="middle" fontSize={12} fontWeight={650} fill="var(--text-3)">no channel — cutoff</text>}
      </svg>
      <Slider label={<M>{'v_{GS}'}</M>} value={vgs} min={0} max={2.5} step={0.02} onChange={setVgs} fmt={(v) => `${v.toFixed(2)} V`} />
      <Slider label={<M>{'v_{DS}'}</M>} value={vds} min={0} max={2} step={0.02} onChange={setVds} fmt={(v) => `${v.toFixed(2)} V`} />
      <Callout kind="why" title={!on ? 'Below threshold' : pinch ? 'Pinched off = saturated' : 'Channel formed — triode'}>
        {!on && <span>The gate field (v<sub>GS</sub> = {vgs.toFixed(2)} V &lt; V<sub>t</sub> = 1 V) is too weak to invert the p-substrate surface. No electron layer, no current path.</span>}
        {on && !pinch && <span>Electrons pulled to the surface form an n-channel. Local charge ∝ (v<sub>GS</sub> − V<sub>t</sub> − V(x)): the drain end is thinner because the local gate-channel voltage is smaller there. Raise v<sub>DS</sub> to {vov.toFixed(2)} V to pinch it off.</span>}
        {pinch && <span>At the drain end the local overdrive hits zero — the channel pinches off. Extra v<sub>DS</sub> drops across the pinched gap without adding carriers: current saturates. This is where amplifiers live.</span>}
      </Callout>
    </div>
  );
}

/* ============ BJT carrier flow ============ */
export function BjtCarriersAnim() {
  const [vbe, setVbe] = useState(0.7);
  const on = vbe >= 0.5;
  const intensity = on ? Math.min(1, (vbe - 0.5) / 0.3) : 0;
  const nElectrons = Math.round(intensity * 10);
  return (
    <div>
      <svg viewBox="0 0 480 240" className="svg-fig" role="img" aria-label="BJT carrier flow in active mode">
        <rect x={40} y={60} width={150} height={120} rx={8} fill="var(--info-soft)" stroke="var(--info)" />
        <rect x={190} y={60} width={70} height={120} rx={0} fill="var(--warn-soft)" stroke="var(--warn)" />
        <rect x={260} y={60} width={180} height={120} rx={8} fill="var(--info-soft)" stroke="var(--info)" />
        <text x={115} y={200} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--info)">n⁺ emitter</text>
        <text x={225} y={200} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--warn)">p base (thin!)</text>
        <text x={350} y={200} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--info)">n collector</text>
        <text x={225} y={40} textAnchor="middle" fontSize={11} fill="var(--text-2)">EBJ forward ({vbe.toFixed(2)} V) · CBJ reverse</text>
        {/* electrons crossing */}
        {Array.from({ length: nElectrons }).map((_, i) => (
          <circle key={i} r={4} fill="var(--accent-2)">
            <animateMotion
              dur={`${1.1 + (i % 4) * 0.15}s`}
              begin={`${i * 0.13}s`}
              repeatCount="indefinite"
              path={`M 70 ${80 + (i % 5) * 18} L 430 ${80 + (i % 5) * 18}`}
            />
          </circle>
        ))}
        {/* recombination: one electron diverts to base */}
        {on && intensity > 0.3 && (
          <circle r={4} fill="var(--bad)">
            <animateMotion dur="1.6s" repeatCount="indefinite" path="M 70 168 L 218 168 L 218 60" />
          </circle>
        )}
        {on && intensity > 0.3 && <text x={218} y={52} textAnchor="middle" fontSize={10} fill="var(--bad)">tiny i_B (recombination)</text>}
        {!on && <text x={240} y={125} textAnchor="middle" fontSize={13} fontWeight={650} fill="var(--text-3)">EBJ not forward-biased — cutoff</text>}
      </svg>
      <Slider label={<M>{'v_{BE}'}</M>} value={vbe} min={0} max={0.8} step={0.01} onChange={setVbe} fmt={(v) => `${v.toFixed(2)} V`} />
      <Callout kind="why" title="Why iC ≈ iE and iB is tiny">
        The forward-biased EBJ injects electrons (∝ e^(v_BE/V_T) — try the slider) into the base. The base is so thin and lightly doped that almost all of them diffuse across and get swept into the collector by the reverse-biased CBJ field. Only the rare red electron recombines: that is the base current, β times smaller. Controlling a huge collector current with a tiny base current — or better, with v_BE — is the whole transistor.
      </Callout>
    </div>
  );
}

/* ============ Current mirror copy ============ */
export function MirrorCopyAnim() {
  const [ratio, setRatio] = useState(1);
  const rate = 1.0;
  return (
    <div>
      <svg viewBox="0 0 480 250" className="svg-fig" role="img" aria-label="Current mirror copying animation">
        <line x1={40} y1={30} x2={440} y2={30} stroke="var(--wire)" strokeWidth={2} />
        <text x={30} y={34} textAnchor="end" fontSize={11} fill="var(--text-2)">V_DD</text>
        {/* left branch: IREF */}
        <line x1={130} y1={30} x2={130} y2={90} stroke="var(--wire)" strokeWidth={2} />
        <rect x={118} y={52} width={24} height={30} fill="none" stroke="var(--text-2)" strokeWidth={1.6} />
        <text x={108} y={71} textAnchor="end" fontSize={11} fill="var(--text-2)">R</text>
        {/* Q1 diode connected */}
        <Transistor x={130} y={130} label="Q₁" />
        <line x1={130} y1={90} x2={130} y2={110} stroke="var(--wire)" strokeWidth={2} />
        <path d="M 130 100 L 96 100 L 96 130 L 106 130" fill="none" stroke="var(--wire)" strokeWidth={1.6} strokeDasharray="0" />
        {/* gate line to Q2 */}
        <line x1={106} y1={130} x2={106} y2={168} stroke="none" />
        <line x1={96} y1={130} x2={330 - 24} y2={130} stroke="var(--accent)" strokeWidth={2} />
        <text x={210} y={122} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--accent)">shared V_GS</text>
        {/* Q2 */}
        <Transistor x={330} y={130} label="Q₂" scale={0.8 + 0.2 * ratio} />
        <line x1={330} y1={30} x2={330} y2={110} stroke="var(--wire)" strokeWidth={2} />
        {/* grounds */}
        <Ground x={130} y={155} />
        <Ground x={330} y={155} />
        {/* animated current dots left */}
        {[0, 1, 2].map((i) => (
          <circle key={`l${i}`} r={4} fill="var(--info)">
            <animateMotion dur={`${rate}s`} begin={`${i / 3}s`} repeatCount="indefinite" path="M 130 34 L 130 150" />
          </circle>
        ))}
        {/* right dots — count scales with ratio */}
        {Array.from({ length: Math.max(1, Math.round(3 * ratio)) }).map((_, i) => (
          <circle key={`r${i}`} r={4} fill="var(--accent-2)">
            <animateMotion dur={`${rate}s`} begin={`${i / Math.max(1, 3 * ratio)}s`} repeatCount="indefinite" path="M 330 34 L 330 150" />
          </circle>
        ))}
        <text x={130} y={240} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--info)">I_REF (programs V_GS)</text>
        <text x={330} y={240} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--accent-2)">I_O = {ratio}× I_REF</text>
      </svg>
      <Slider label={<M>{'(W/L)_2/(W/L)_1'}</M>} value={ratio} min={0.5} max={4} step={0.5} onChange={setRatio} fmt={(v) => `× ${v}`} />
      <Callout kind="insight" title="A voltage is the messenger">
        The diode-connected Q₁ converts I_REF into precisely the V_GS that supports it. That voltage — not the current — travels along the wire to Q₂, which converts it back into a current, scaled by geometry. Matching guarantees the conversion factors agree.
      </Callout>
    </div>
  );
}

function Transistor({ x, y, label, scale = 1 }: { x: number; y: number; label: string; scale?: number }) {
  const s = 22 * scale;
  return (
    <g>
      <line x1={x - 24} y1={y} x2={x - 8} y2={y} stroke="var(--wire)" strokeWidth={2} />
      <line x1={x - 8} y1={y - s / 2 - 4} x2={x - 8} y2={y + s / 2 + 4} stroke="var(--text)" strokeWidth={2.4} />
      <line x1={x - 3} y1={y - s / 2} x2={x - 3} y2={y + s / 2} stroke="var(--text)" strokeWidth={2} />
      <line x1={x - 3} y1={y - s / 2 + 2} x2={x} y2={y - s / 2 + 2} stroke="var(--wire)" strokeWidth={2} />
      <line x1={x} y1={y - s / 2 + 2} x2={x} y2={y - 20} stroke="var(--wire)" strokeWidth={2} />
      <line x1={x - 3} y1={y + s / 2 - 2} x2={x} y2={y + s / 2 - 2} stroke="var(--wire)" strokeWidth={2} />
      <line x1={x} y1={y + s / 2 - 2} x2={x} y2={y + 25} stroke="var(--wire)" strokeWidth={2} />
      <text x={x + 8} y={y + 4} fontSize={11.5} fontWeight={700} fill="var(--text-2)">{label}</text>
    </g>
  );
}
function Ground({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="var(--text-2)" strokeWidth={1.8}>
      <line x1={x - 10} y1={y} x2={x + 10} y2={y} />
      <line x1={x - 6} y1={y + 4} x2={x + 6} y2={y + 4} />
      <line x1={x - 2} y1={y + 8} x2={x + 2} y2={y + 8} />
    </g>
  );
}

/* ============ Differential steering ============ */
export function DiffSteerAnim() {
  const [vid, setVid] = useState(0);
  const i1 = 1 / (1 + Math.exp(-vid / 25));
  const i2 = 1 - i1;
  const n = 8;
  const n1 = Math.round(i1 * n), n2 = n - n1;
  return (
    <div>
      <svg viewBox="0 0 480 260" className="svg-fig" role="img" aria-label="Differential pair current steering">
        <line x1={60} y1={24} x2={420} y2={24} stroke="var(--wire)" strokeWidth={2} />
        <text x={50} y={28} textAnchor="end" fontSize={11} fill="var(--text-2)">V_CC</text>
        {/* RC bars */}
        <rect x={148} y={34} width={14} height={40} fill="none" stroke="var(--text-2)" strokeWidth={1.6} />
        <rect x={318} y={34} width={14} height={40} fill="none" stroke="var(--text-2)" strokeWidth={1.6} />
        <line x1={155} y1={24} x2={155} y2={34} stroke="var(--wire)" strokeWidth={2} />
        <line x1={325} y1={24} x2={325} y2={34} stroke="var(--wire)" strokeWidth={2} />
        <line x1={155} y1={74} x2={155} y2={120} stroke="var(--wire)" strokeWidth={2} />
        <line x1={325} y1={74} x2={325} y2={120} stroke="var(--wire)" strokeWidth={2} />
        {/* transistors */}
        <text x={128} y={135} fontSize={12} fontWeight={700} fill="var(--text-2)">Q₁</text>
        <text x={338} y={135} fontSize={12} fontWeight={700} fill="var(--text-2)">Q₂</text>
        <line x1={155} y1={120} x2={155} y2={150} stroke="var(--text)" strokeWidth={2.4} />
        <line x1={325} y1={120} x2={325} y2={150} stroke="var(--text)" strokeWidth={2.4} />
        {/* emitters to shared node */}
        <line x1={155} y1={150} x2={240} y2={180} stroke="var(--wire)" strokeWidth={2} />
        <line x1={325} y1={150} x2={240} y2={180} stroke="var(--wire)" strokeWidth={2} />
        <line x1={240} y1={180} x2={240} y2={200} stroke="var(--wire)" strokeWidth={2} />
        {/* tail source */}
        <circle cx={240} cy={212} r={12} fill="none" stroke="var(--text-2)" strokeWidth={1.8} />
        <line x1={240} y1={204} x2={240} y2={220} stroke="var(--text-2)" strokeWidth={1.8} />
        <text x={258} y={216} fontSize={11.5} fontWeight={700} fill="var(--text-2)">I (tail)</text>
        <Ground x={240} y={232} />
        {/* bases */}
        <text x={98} y={140} textAnchor="end" fontSize={11} fill="var(--accent)">+v_id/2</text>
        <text x={382} y={140} textAnchor="start" fontSize={11} fill="var(--accent-2)">−v_id/2</text>
        {/* dots left */}
        {Array.from({ length: n1 }).map((_, i) => (
          <circle key={`a${i}`} r={4} fill="var(--accent)">
            <animateMotion dur="1.2s" begin={`${(i / Math.max(n1, 1)) * 1.2}s`} repeatCount="indefinite" path="M 240 205 L 240 180 L 155 150 L 155 34" />
          </circle>
        ))}
        {Array.from({ length: n2 }).map((_, i) => (
          <circle key={`b${i}`} r={4} fill="var(--accent-2)">
            <animateMotion dur="1.2s" begin={`${(i / Math.max(n2, 1)) * 1.2}s`} repeatCount="indefinite" path="M 240 205 L 240 180 L 325 150 L 325 34" />
          </circle>
        ))}
        {/* share bars */}
        <rect x={60} y={246} width={360 * i1} height={8} rx={4} fill="var(--accent)" />
        <rect x={60 + 360 * i1} y={246} width={360 * i2} height={8} rx={4} fill="var(--accent-2)" />
        <text x={60} y={243} fontSize={10.5} fill="var(--accent)">i_C1 = {(i1 * 100).toFixed(0)}%</text>
        <text x={420} y={243} textAnchor="end" fontSize={10.5} fill="var(--accent-2)">i_C2 = {(i2 * 100).toFixed(0)}%</text>
      </svg>
      <Slider label={<M>{'v_{id}'}</M>} value={vid} min={-120} max={120} step={2} onChange={setVid} fmt={(v) => `${v.toFixed(0)} mV`} />
      <Callout kind="why" title="The tail current is a fixed pie">
        The current source demands a constant total; the input difference only decides the split. At v_id = 0, perfect halves. At ±4V_T (±100 mV), winner-takes-all. And if BOTH bases move together (common mode)? The split doesn't change at all — that is the rejection.
      </Callout>
    </div>
  );
}

/* ============ Oscillator startup ============ */
export function OscStartupAnim() {
  const [loopGain, setLoopGain] = useState(1.05);
  const [t, setT] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    let last = performance.now();
    const tick = (now: number) => {
      setT((v) => v + (now - last) / 1000);
      last = now;
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, []);
  useEffect(() => { setT(0); }, [loopGain]);

  const limit = 1;
  const pts: [number, number][] = [];
  const span = 12; // seconds of signal shown
  const t0 = Math.max(0, t - span);
  for (let i = 0; i <= 500; i++) {
    const x = t0 + (i / 500) * span;
    const growth = Math.pow(loopGain, x * 2);
    const amp = 0.02 * growth;
    const clipped = Math.max(-limit, Math.min(limit, amp * Math.sin(2 * Math.PI * 1.2 * x)));
    pts.push([x - t0, clipped]);
  }
  const envelope = 0.02 * Math.pow(loopGain, t * 2);

  return (
    <div>
      <Plot
        xMin={0} xMax={span} yMin={-1.3} yMax={1.3}
        height={240}
        xLabel="time" yLabel="output"
        hLines={[
          { y: limit, color: 'var(--bad)', label: 'supply limit' },
          { y: -limit, color: 'var(--bad)' },
        ]}
        series={[{ points: pts, color: 'var(--accent)', width: 2 }]}
        xTicks={[]} yTicks={[-1, 0, 1]}
        ariaLabel="Oscillator startup animation"
      />
      <Slider label={<M>{'|A\\beta|'}</M>} value={loopGain} min={0.9} max={1.2} step={0.005} onChange={setLoopGain} fmt={(v) => v.toFixed(3)} />
      <div className="row" style={{ marginBottom: 8 }}>
        <button className="btn small" onClick={() => setT(0)}>↻ Restart from noise</button>
        <span className="chip" style={{ textTransform: 'none' }}>
          {loopGain < 0.999 ? 'Aβ < 1: oscillation dies' : loopGain <= 1.001 ? 'Aβ = 1: sustained (knife-edge)' : envelope < limit ? 'Aβ > 1: growing from noise…' : 'Aβ > 1: amplitude limited by clipping'}
        </span>
      </div>
      <Callout kind="why" title="Why real oscillators set Aβ slightly above 1">
        There is no input — the loop must amplify its own thermal noise. That requires |Aβ| &gt; 1 at startup. The signal then grows exponentially until the amplifier clips, which effectively reduces the gain until the loop settles at Aβ = 1 on average. The closer to 1, the purer the sinusoid — exactly the lecture's statement.
      </Callout>
    </div>
  );
}

/* ============ Virtual short ============ */
export function VirtualShortAnim() {
  const [t, setT] = useState(5);
  const raf = useRef(0);
  useEffect(() => {
    let last = performance.now();
    const tick = (now: number) => {
      setT((v) => Math.min(v + (now - last) / 1000, 6));
      last = now;
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, []);

  const vin = 1;
  const gain = 2; // non-inverting ×2
  const tau = 0.5;
  const vout = gain * vin * (1 - Math.exp(-t / tau));
  const vminus = vout / gain;
  const diff = vin - vminus;

  const pts: [number, number][] = [];
  for (let i = 0; i <= 300; i++) {
    const x = (i / 300) * 6;
    pts.push([x, gain * vin * (1 - Math.exp(-x / tau))]);
  }
  const diffPts: [number, number][] = [];
  for (let i = 0; i <= 300; i++) {
    const x = (i / 300) * 6;
    diffPts.push([x, vin * Math.exp(-x / tau)]);
  }

  return (
    <div>
      <Plot
        xMin={0} xMax={6} yMin={-0.2} yMax={2.3}
        height={240}
        xLabel="time (arbitrary)" yLabel="volts"
        vLines={[{ x: Math.min(t, 6), color: 'var(--warn)', dash: '3 3' }]}
        series={[
          { points: pts.filter(([x]) => x <= t), color: 'var(--accent)', width: 2.4, label: 'v_out → 2·v_in' },
          { points: diffPts.filter(([x]) => x <= t), color: 'var(--bad)', width: 2, label: 'v₊ − v₋ → 0' },
        ]}
        ariaLabel="Virtual short establishment"
      />
      <div className="row" style={{ margin: '8px 0' }}>
        <button className="btn small" onClick={() => setT(0)}>⚡ Apply a 1 V step and watch feedback act</button>
        <span className="chip mono">v₊−v₋ = {(diff * 1000).toFixed(0)} mV</span>
        <span className="chip mono">v_out = {vout.toFixed(2)} V</span>
      </div>
      <Callout kind="why" title="The op-amp hunts until its inputs match">
        The instant the input steps up, v₊ − v₋ is large, so the huge gain drives the output up hard. The feedback divider returns half of v_out to v₋, shrinking the difference — the drive weakens as the target nears. Equilibrium: v₋ = v₊, output = 2 V. The "virtual short" is not a wire; it is this equilibrium, and it exists only while negative feedback can act.
      </Callout>
    </div>
  );
}
