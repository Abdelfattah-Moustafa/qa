import { FORMULAS } from './formulas';
import { CHAPTERS } from './index';

const r = String.raw;

export interface CardDef {
  id: string;
  chapter: string;
  front: string; // md
  back: string; // md
  kind: 'formula' | 'concept';
}

const CONCEPT_CARDS: CardDef[] = [
  { id: 'cc-regions', chapter: 'lec1', kind: 'concept', front: 'State the MOSFET saturation condition two ways.', back: r`$v_{DS} \ge v_{OV} = v_{GS}-V_t$, equivalently $v_{GD} \le V_t$. Cutoff: $v_{GS} < V_t$; otherwise triode.` },
  { id: 'cc-vt-vs-VT', chapter: 'lec1', kind: 'concept', front: 'Difference between $V_t$ and $V_T$?', back: r`$V_t$: MOSFET threshold voltage (~0.4–1 V). $V_T = kT/q$: thermal voltage ≈ **25 mV** at room temperature. Never interchange.` },
  { id: 'cc-assume', chapter: 'lec1', kind: 'concept', front: 'The DC-analysis algorithm for any transistor circuit?', back: '1) Assume a region/mode. 2) Write its equation + KVL/KCL. 3) Solve (reject unphysical roots). 4) **Verify** the region inequality; if violated, switch equations and redo.' },
  { id: 'cc-why-invert', chapter: 'lec1', kind: 'concept', front: 'Why do CS/CE amplifiers invert?', back: r`Input up → more drain/collector current → larger drop across the load resistor → output node falls. Hence $A_v = -g_m R$.` },
  { id: 'cc-bjt-modes', chapter: 'lec1', kind: 'concept', front: 'BJT modes by junction bias?', back: 'Active: EBJ fwd, CBJ rev (amplifier). Saturation: both fwd (switch ON, $V_{CE}\\approx0.2$ V, $I_C/I_B<\\beta$). Cutoff: both rev. Reverse active: rarely used.' },
  { id: 'cc-mirror-idea', chapter: 'lec2', kind: 'concept', front: 'Why do ICs bias with current mirrors instead of resistor dividers?', back: 'Divider bias drifts with supply voltage and temperature. Instead: stabilize ONE reference current, then copy it everywhere via matched transistors — ratios of matched devices are what fabrication controls best.' },
  { id: 'cc-diode-conn', chapter: 'lec2', kind: 'concept', front: 'Why is a diode-connected MOSFET always saturated?', back: r`Gate tied to drain → $v_{DG}=0 \le V_t$, so $v_{DS} \ge v_{OV}$ automatically. It converts a current into the exact $V_{GS}$ that supports it.` },
  { id: 'cc-sink-source', chapter: 'lec2', kind: 'concept', front: 'Current sink vs current source in steering networks?', back: 'NMOS mirror output pulls current toward ground → **sink**. PMOS mirror output pushes current from $V_{DD}$ → **source**.' },
  { id: 'cc-a0-const', chapter: 'lec3', kind: 'concept', front: 'Why is BJT intrinsic gain constant but MOSFET intrinsic gain designer-controlled?', back: r`BJT: $A_0 = g_mr_o = V_A/V_T$ — bias cancels, pure technology constant (200–5000). MOS: $A_0 = 2V_A'L/V_{OV}$ — depends on chosen $L$, $V_{OV}$, and falls as $1/\sqrt{I_D}$.` },
  { id: 'cc-cascode-idea', chapter: 'lec3', kind: 'concept', front: 'What does the cascode transistor actually do?', back: r`A common-gate current buffer on top of the CS device: passes the signal current through (gain ≈ 1) while multiplying the output resistance by its own $g_mr_o$. Cost: one $V_{OV}$ of headroom.` },
  { id: 'cc-reflection', chapter: 'lec3', kind: 'concept', front: 'The impedance-reflection rule?', back: r`Resistance $R_s$ at the source appears from the drain as $\approx (1+g_mr_o)R_s$. The transistor "fights" test current like local feedback. Generates cascode & degenerated-mirror results in one line.` },
  { id: 'cc-virtual-gnd-pair', chapter: 'lec4', kind: 'concept', front: 'When is the diff-pair tail node a virtual ground?', back: 'Only for **differential** drive (anti-symmetric inputs): the two sides cancel at the shared node. For common-mode inputs the node moves and the tail resistance sets $A_{cm}$.' },
  { id: 'cc-steer-100mv', chapter: 'lec4', kind: 'concept', front: 'How much $v_{id}$ fully switches a BJT pair? Linear range?', back: r`$\approx 4V_T \approx 100$ mV steers ~all the tail current. Linear small-signal operation needs $|v_{id}| \lesssim V_T/2$. Emitter resistors $R_e$ stretch the range by ≈$(1+g_mR_e)$.` },
  { id: 'cc-cmrr-diff-out', chapter: 'lec4', kind: 'concept', front: 'Why must the diff-amp output be taken differentially?', back: 'Common-mode rejection comes from the subtraction $v_{c2}-v_{c1}$. Single-ended output skips the subtraction → dramatic CMRR loss (lecture warning).' },
  { id: 'cc-level-shift', chapter: 'lec4', kind: 'concept', front: 'Why do multistage DC-coupled amps need level shifting?', back: 'No coupling caps on-chip → each stage\'s output DC feeds the next; bias walks toward a rail. A shifter (divider / current-source IR drop / Zener) re-centres the quiescent output near 0 V for symmetric swing.' },
  { id: 'cc-3db', chapter: 'lec5', kind: 'concept', front: 'What happens at the −3 dB frequency?', back: r`Output power is HALF; output voltage is $1/\sqrt2 = 70.7\%$; phase of a single pole is −45°. It defines the band edges $f_L$, $f_H$.` },
  { id: 'cc-miller-idea', chapter: 'lec5', kind: 'concept', front: 'Why does tiny $C_{gd}$ dominate the CS high-frequency response?', back: r`It bridges input and output which swing oppositely with gain K — charging it needs $(1+K)\times$ the charge: effective input cap $C_{gd}(1+K)$. Gain buys bandwidth problems.` },
  { id: 'cc-sc-oc', chapter: 'lec5', kind: 'concept', front: 'Short-circuit vs open-circuit time-constant methods?', back: r`$f_L$ (coupling/bypass caps): others SHORTED, $f_L \approx \frac{1}{2\pi}\sum 1/R_iC_i$. $f_H$ (transistor caps): others OPEN, $f_H \approx 1/(2\pi\sum R_jC_j)$.` },
  { id: 'cc-golden', chapter: 'lec6', kind: 'concept', front: 'The two golden rules of ideal op-amps (and their precondition)?', back: '1) Inputs draw no current. 2) With **negative feedback**, $v_+ = v_-$ (virtual short). Rule 2 dies without negative feedback (comparator!).' },
  { id: 'cc-inv-vs-noninv', chapter: 'lec6', kind: 'concept', front: 'Inverting vs non-inverting: gain and input resistance?', back: r`Inverting: $G = -R_2/R_1$, $R_{in} = R_1$. Non-inverting: $G = 1+R_2/R_1 \ge 1$, $R_{in} = \infty$. Follower: G = 1 buffer.` },
  { id: 'cc-integrator-shape', chapter: 'lec6', kind: 'concept', front: 'Square wave into an integrator → ? Triangle into a differentiator → ?', back: 'Square → triangle (integrating constants gives ramps). Triangle → square (differentiating ramps gives constants). Both inverted.' },
  { id: 'cc-barkhausen', chapter: 'lec7', kind: 'concept', front: 'State the Barkhausen criterion + the practical startup twist.', back: r`Sustained oscillation at $\omega_0$: $|A\beta| = 1$ AND $\angle A\beta = 0°$, at exactly one frequency. Practice: build $|A\beta|$ slightly >1 so noise grows; nonlinearity limits amplitude.` },
  { id: 'cc-wien-vs-ps', chapter: 'lec7', kind: 'concept', front: 'Wien bridge vs phase-shift oscillator: frequency + gain condition?', back: r`Wien: $\omega_0 = 1/RC$, amp gain ≥ **3**. Phase-shift: $\omega_0 = 1/RC\sqrt6$, amp gain > **29**. Anchor each number to its topology.` },
  { id: 'cc-555-constants', chapter: 'lec7', kind: 'concept', front: 'Where do 0.693 and 1.1 in 555 formulas come from?', back: r`Logs of threshold ratios: charge between ⅓→⅔ rail takes $RC\ln2 = 0.693RC$; charge 0→⅔ takes $RC\ln3 = 1.1RC$. Derivable, not magic.` },
  { id: 'cc-555-duty', chapter: 'lec7', kind: 'concept', front: 'Why can\'t a plain 555 astable go below 50% duty?', back: r`Charge path: $R_A+R_B$; discharge: $R_B$ only → $T_{high} > T_{low}$ always, $D = (R_A+R_B)/(R_A+2R_B) > \tfrac12$.` },
];

export function buildDeck(): CardDef[] {
  const formulaCards: CardDef[] = FORMULAS.map((f) => ({
    id: `fc-${f.id}`,
    chapter: f.chapter,
    kind: 'formula',
    front: `**${f.name}** — write the formula.\n*${f.meaning}*`,
    back: `$${f.tex}$`,
  }));
  const mistakeCards: CardDef[] = CHAPTERS.flatMap((c) =>
    c.commonMistakes.slice(0, 2).map((m, i) => ({
      id: `mc-${c.id}-${i}`,
      chapter: c.id,
      kind: 'concept' as const,
      front: `⚠️ Common mistake (Lecture ${c.num}): *${m.mistake}* — what's the fix?`,
      back: m.fix,
    })),
  );
  return [...CONCEPT_CARDS, ...formulaCards, ...mistakeCards];
}
