import type { Chapter } from '../lib/types';

const r = String.raw;

export const lec3: Chapter = {
  id: 'lec3',
  num: 3,
  title: 'Building Blocks of IC Amplifiers II — Gain Cell & Cascode',
  subtitle: 'How much gain can one transistor give? And how the cascode multiplies it',
  minutes: 70,
  color: '#a78bfa',
  icon: '📶',
  topics: ['gain-cell', 'cascode'],
  objectives: [
    'Explain why the current-source (active) load replaces $R_D$/$R_C$ in ICs',
    'Derive and compute the intrinsic gain $A_0 = g_m r_o$ for MOSFET and BJT',
    'Explain why BJT intrinsic gain is a technology constant while MOSFET gain depends on bias',
    'Describe the common-gate stage as a current buffer and compute its $R_{in}$, $R_{out}$',
    'Analyze the cascode amplifier and quantify its gain/output-resistance boost',
  ],
  sections: [
    {
      id: 'gain-cell',
      title: 'The Basic Gain Cell: CS/CE with an Active Load',
      blocks: [
        { t: 'p', md: 'The basic gain cell of IC amplifiers is a **common-source (or common-emitter) transistor loaded by a constant-current source** — an *active load* — instead of a resistor. Two reasons straight from the IC philosophy: precise resistors are hard to make on-chip, and a current source presents a *very high incremental resistance*, unlocking much higher gain from the same stage.' },
        { t: 'concept', id: 'c-active-load', title: 'Why an active load multiplies gain', depths: {
          eli10: 'Gain is like the height of a see-saw jump: current change × how hard the landing spot resists. A resistor is a soft landing pad — to make it firmer (bigger R) you would need a huge supply voltage to keep the current flowing. A current source is a magic pad: super firm for wiggles, yet it lets the steady current pass at low voltage.',
          student: 'CS gain is $|A_v| = g_m R_{load,total}$. With a resistor, raising $R_D$ forces a bigger DC drop $I_D R_D$ — the supply runs out. A current source carries $I_D$ with only ~$V_{OV}$ of drop but has incremental resistance $r_{o,source} \\gg R_D$. Now the gain limit becomes the transistor\'s own $r_o$: $A_v = -g_m(r_{o1} \\parallel r_{o2})$.',
          engineer: 'With an ideal load, the maximum gain of one device is the **intrinsic gain** $A_0 = g_m r_{o}$. A real current-source load (a mirror output) contributes its own $r_{o2}$, halving the achievable gain when $r_{o1}=r_{o2}$. The battle for gain is a battle to raise output resistance — which is exactly what the cascode does.',
          professor: 'Decoupling bias (DC) from load impedance (AC) is the core move: DC constraints set current and headroom, while incremental impedance is engineered separately via topology (cascoding, gain boosting). This viewpoint — treat every node by its DC operating point and its incremental impedance independently — carries through diff pairs, op-amps, and frequency response.',
        } },
        { t: 'h', text: 'Intrinsic gain — the two devices compared' },
        { t: 'derivation', id: 'd-a0', title: 'Intrinsic gain formulas', intro: 'Ideal current-source load; the only load left is the transistor’s own output resistance:',
          assumptions: ['Load current source ideal (infinite incremental resistance)', 'Device in saturation/active at Q'],
          steps: [
            { tex: r`A_0^{BJT} = g_m r_o = \frac{I_C}{V_T}\cdot\frac{V_A}{I_C} = \frac{V_A}{V_T}`, why: 'The bias current cancels — BJT intrinsic gain is a pure technology constant. With V_A = 5–35 V and V_T = 25 mV: A₀ ≈ 200–5000 V/V, lecture range.' },
            { tex: r`A_0^{MOS} = g_m r_o = \frac{2I_D}{V_{OV}}\cdot\frac{V_A}{I_D} = \frac{2V_A}{V_{OV}} = \frac{2V_A'L}{V_{OV}}`, why: 'Bias current cancels here too, but the designer-chosen overdrive remains. Lower V_OV or longer L → more gain.' },
            { tex: r`A_0^{MOS} = \frac{2V_A'L}{V_{OV}} = \frac{V_A'\sqrt{2\mu C_{ox} W L^{3}}}{\sqrt{I_D}} \;\propto\; \frac{1}{\sqrt{I_D}}`, why: 'Alternative form from the lecture: for fixed geometry, intrinsic gain FALLS as the square root of bias current — fast circuits (high I_D) are low-gain circuits.' },
          ] },
        { t: 'p', md: 'Modern short-channel MOSFETs manage only $A_0 \\approx 10\\text{–}40$ V/V — **an order of magnitude below the BJT**. This single number explains most of op-amp architecture: MOS designs need cascodes and multiple stages to reach the gain a BJT gets almost for free.' },
        { t: 'example', id: 'ex-a0-compare', title: 'Lecture example — CS vs CE at 100 µA', source: 'Lecture 3',
          statement: r`Compare $g_m$, $R_{in}$, $R_o$, $A_0$: (a) NMOS, $L=0.4\ \mu$m, $W=4\ \mu$m, $\mu_nC_{ox}=267\ \mu$A/V², $V_A' = 10$ V/µm; (b) BJT, β = 100, $V_A = 10$ V. Both at $I = 100\ \mu$A.`,
          steps: [
            { text: 'MOSFET: $g_m = \\sqrt{2 k_n\' (W/L) I_D} = \\sqrt{2(267)(10)(100)}\\ \\mu$A/V $= 0.73$ mA/V; $R_{in} = \\infty$; $r_o = V_A/I_D = 4/0.1 = 40$ kΩ; $A_0 = g_m r_o \\approx 29$ V/V.' },
            { text: 'BJT: $g_m = I_C/V_T = 4$ mA/V; $r_\\pi = \\beta/g_m = 25$ kΩ; $r_o = V_A/I_C = 100$ kΩ; $A_0 = V_A/V_T = 400$ V/V.' },
            { text: 'Same current: the BJT has ~5× the transconductance and ~14× the intrinsic gain; the MOSFET has infinite DC input resistance. These trade-offs define which device wins where.' },
          ],
          answer: 'BJT: gm = 4 mA/V, A₀ = 400. MOS: gm = 0.73 mA/V, A₀ ≈ 29. MOS wins only on input resistance.' },
        { t: 'callout', kind: 'warning', title: 'Real loads halve the dream', md: 'With a mirror as load, the gain is $-g_{m1}(r_{o1}\\parallel r_{o2})$, i.e. $A_0/2$ when the two Early voltages are equal. Exam questions that say "current-source load with output resistance $r_{o2}$" expect the parallel combination, not $A_0$.' },
        { t: 'sim', id: 'gain-cell', caption: 'Gain-cell lab: toggle resistor vs active load vs cascode load and watch the gain climb.' },
      ],
    },
    {
      id: 'current-buffer',
      title: 'The Common-Gate Stage as a Current Buffer',
      blocks: [
        { t: 'p', md: 'To raise gain beyond $A_0/2$ we must raise output resistance. Enter a "gray box" that **passes current straight through but multiplies the resistance level by a factor K**. Since it buffers current, it is a *current buffer* — and the only single-transistor circuit that does this is the **common-gate** (common-base) stage.' },
        { t: 'h', text: 'CG stage properties (bias stripped away)' },
        { t: 'math', tex: r`R_{in} \approx \frac{1}{g_m} + \frac{R_L}{g_m r_o} \qquad\qquad R_{out} = r_o + R_s + (g_m r_o) R_s \approx g_m r_o R_s` },
        { t: 'list', items: [
          '**Current gain ≈ 1**: what flows into the source flows out of the drain.',
          r`**Low input resistance**: roughly $1/g_m$, but note the lecture’s subtle point — $R_{in}$ *depends on the load*: a big $R_L$ reflected down by $g_m r_o$ appears at the input.`,
          r`**High output resistance**: a resistance $R_s$ in the source is multiplied up by $(1+g_m r_o)$ when seen from the drain.`,
        ] },
        { t: 'callout', kind: 'why', title: 'Why does a source resistance get multiplied by gm·ro?', md: 'Push a test current into the drain. It must exit through $R_s$, lifting the source voltage, which *reduces* $v_{GS}$, which makes the transistor fight the test current — like negative feedback. The fight means far more test voltage is needed per unit current: resistance is boosted by the loop strength $g_m r_o$. This impedance-reflection rule ("resistance in the source looks $g_m r_o$ times bigger from the drain") is the single most reused fact in Lectures 3–4.' },
      ],
    },
    {
      id: 'cascode',
      title: 'The Cascode Amplifier',
      blocks: [
        { t: 'p', md: '**Cascoding** = stacking a common-gate transistor $Q_2$ on top of a common-source amplifying transistor $Q_1$. $Q_2$\'s gate sits at a DC bias $V_{G2}$; it passes $Q_1$\'s signal current up to the output while multiplying the resistance level by $\\approx g_{m2}r_{o2}$.' },
        { t: 'derivation', id: 'd-cascode', title: 'Cascode output resistance and gain', intro: 'Q1 is the source resistance seen by the CG device Q2:',
          assumptions: ['Both devices saturated', 'Ideal current-source load on top (its own resistance handled separately)'],
          steps: [
            { tex: r`R_{out} = r_{o2} + r_{o1} + g_{m2}r_{o2}r_{o1} \approx (g_{m2}r_{o2})\,r_{o1}`, why: 'Apply the CG impedance-reflection rule with R_s = r_o1: the cascode transistor boosts Q1’s output resistance by its own intrinsic gain.' },
            { tex: r`G_m \approx g_{m1}`, why: 'Q2 passes Q1’s drain current through with current gain ≈ 1 — the transconductance of the stack is still Q1’s.' },
            { tex: r`|A_v| = G_m \,(R_{out}\parallel R_{load}) \;\xrightarrow{\text{ideal load}}\; g_{m1}\,(g_{m2}r_{o2})r_{o1} \approx A_0^2`, why: 'With an ideal load, the cascode reaches the SQUARE of the intrinsic gain — two transistors, gain of A₀², at the price of headroom (one extra V_OV of stacked voltage).' },
          ] },
        { t: 'callout', kind: 'whatif', title: 'What if the load is a plain mirror?', md: 'Then $R_{load} = r_{op}$ of the PMOS mirror and the gain collapses back to $\\approx g_{m1} r_{op}$ — the weakest side dominates a parallel combination. Real designs therefore cascode the load too ("cascode mirror"), making both sides $\\sim g_m r_o^2$. Watch for exam wording: "cascode amplifier with cascode current-source load" → gain $\\approx \\tfrac12 g_m (g_m r_o) r_o$.' },
        { t: 'callout', kind: 'insight', title: 'The price tag: voltage headroom', md: 'Each stacked cascode device eats one more $V_{OV}$ of supply. With 1 V supplies this is the central tension of modern analog design — gain via stacking vs. swing via low headroom. If an exam asks "why not cascode everything?", headroom is the answer.' },
        { t: 'sim', id: 'gain-cell', caption: 'Switch the load type in the gain-cell lab to see the cascode’s resistance multiplication in action.' },
      ],
    },
  ],
  quiz: [
    { id: 'q1', conceptTag: 'active-load', prompt: 'In IC amplifiers, the drain resistor $R_D$ is replaced by a current source because:', options: ['Current sources are cheaper than resistors in any technology', 'A current source gives very high incremental resistance without a huge DC voltage drop', 'Resistors are noisy', 'It makes the amplifier non-inverting'], correct: 1, explanation: 'High incremental (AC) resistance → high gain; small DC drop → fits the low supply. Precise resistors are also hard to fabricate — but the gain argument is the key one.' },
    { id: 'q2', conceptTag: 'intrinsic-gain', prompt: 'The intrinsic gain of a BJT equals:', options: [r`$g_m/r_\pi$`, r`$V_A/V_T$`, r`$\beta$`, r`$2V_A/V_{OV}$`], correct: 1, explanation: r`$A_0 = g_m r_o = (I_C/V_T)(V_A/I_C) = V_A/V_T$ — bias-independent, a pure technology constant (200–5000).` },
    { id: 'q3', conceptTag: 'mos-a0-bias', prompt: 'For a fixed MOSFET geometry, raising the bias current $I_D$ makes the intrinsic gain:', options: ['Rise ∝ I_D', 'Rise ∝ √I_D', 'Fall ∝ 1/√I_D', 'Stay constant'], correct: 2, explanation: r`$A_0 = \sqrt{2k_n'WL\,}V_A'/\sqrt{I_D}$ (lecture form): gain falls as $1/\sqrt{I_D}$. Speed and gain fight each other.` },
    { id: 'q4', conceptTag: 'cg-buffer', prompt: 'The common-gate stage is the right "black box" for boosting gain because it is:', options: ['A voltage buffer: high Rin, low Rout', 'A current buffer: unity current gain, low Rin, high Rout', 'An integrator', 'A level shifter'], correct: 1, explanation: 'It passes the amplifying device\'s current through unchanged while multiplying the resistance level — precisely what raising the output resistance requires.' },
    { id: 'q5', conceptTag: 'cascode-rout', prompt: 'A cascode of two identical devices ($g_m r_o = 40$ each, $r_o = 100$ kΩ) has output resistance ≈', options: ['200 kΩ', '4 MΩ', '100 kΩ', '40 kΩ'], correct: 1, explanation: r`$R_{out} \approx g_{m2}r_{o2}\cdot r_{o1} = 40 \times 100\,\text{k} = 4\ \text{M}\Omega$.` },
    { id: 'q6', conceptTag: 'cascode-price', prompt: 'The main cost of cascoding is:', options: ['Extra power dissipation', 'Reduced voltage headroom / output swing', 'Lower input resistance', 'Higher noise'], correct: 1, explanation: 'Each stacked device needs its $V_{OV}$; with ~1 V supplies, swing shrinks fast. Power is unchanged (same current, same supply).' },
    { id: 'q7', conceptTag: 'reflection-rule', prompt: 'A resistance $R_s$ in the source of a MOSFET appears from the drain as approximately:', options: [r`$R_s$`, r`$R_s/g_m r_o$`, r`$(1+g_m r_o)R_s$`, r`$1/g_m$`], correct: 2, explanation: 'The impedance-reflection rule: source-side resistance is magnified by the intrinsic gain when viewed from the drain — the engine behind the cascode.' },
    { id: 'q8', conceptTag: 'gain-cell-real', prompt: 'A CS gain cell with active load ($r_{o1} = r_{o2} = r_o$) has gain magnitude:', options: [r`$g_m r_o$`, r`$g_m r_o / 2$`, r`$2 g_m r_o$`, r`$(g_m r_o)^2$`], correct: 1, explanation: r`$|A_v| = g_m (r_{o1}\parallel r_{o2}) = g_m r_o/2$. The load's finite resistance halves the intrinsic gain.` },
  ],
  formulaIds: ['a0-bjt', 'a0-mos', 'cascode-rout', 'cg-rin', 'reflection-rule'],
  summary: [
    'IC gain cell = CS/CE + current-source (active) load. Gain limit set by output resistances, not the supply.',
    'Intrinsic gain: BJT $A_0 = V_A/V_T$ (constant, 200–5000); MOSFET $A_0 = 2V_A/V_{OV} \\propto 1/\\sqrt{I_D}$ (10–40 in short channel).',
    'Real active load: $|A_v| = g_m(r_{o1}\\parallel r_{o2})$.',
    'CG stage = current buffer: $A_i \\approx 1$, $R_{in} \\approx 1/g_m$ (load-dependent), boosts source-side resistance by $g_m r_o$.',
    'Cascode: $R_{out} \\approx g_{m2}r_{o2}r_{o1}$, $G_m \\approx g_{m1}$; with ideal load the gain approaches $A_0^2$; cost = headroom.',
  ],
  examTips: [
    'If a question gives $V_A$ and $V_T$ only, it wants $A_0 = V_A/V_T$ — do not hunt for missing data.',
    'State whether the load is ideal, a plain mirror, or cascoded before writing the gain — the answer changes by orders of magnitude.',
    'The impedance-reflection rule ($R_s \\to (1+g_m r_o)R_s$) solves most "find $R_{out}$" questions in one line.',
    'Comparison-table questions (MOS vs BJT gain cell) come straight from the lecture example — be ready to reproduce all four rows: $g_m$, $R_{in}$, $R_o$, $A_0$.',
  ],
  commonMistakes: [
    { mistake: 'Writing cascode gain as $2A_0$ instead of $A_0^2$ (with ideal load).', fix: 'The cascode MULTIPLIES resistances, it does not add gains: $g_{m1}\\cdot(g_{m2}r_{o2}r_{o1})$.' },
    { mistake: 'Forgetting the load $r_o$ in parallel — quoting $A_0$ when the answer is $A_0/2$.', fix: 'Draw the output node and list every resistance touching it before computing gain.' },
    { mistake: 'Claiming MOSFET intrinsic gain is constant like the BJT\'s.', fix: 'Only the BJT\'s $A_0$ is bias-independent. MOS: $A_0 = 2V_A/V_{OV}$ — designer-controlled via $V_{OV}$, $L$, and $I_D$.' },
    { mistake: 'Treating the CG input resistance as exactly $1/g_m$ regardless of load.', fix: 'The lecture stresses $R_{in} \\approx 1/g_m + R_L/(g_m r_o)$: a large load resistance leaks through.' },
  ],
};
