import type { Formula } from '../lib/types';
import { eng } from '../lib/format';

const r = String.raw;

export const FORMULAS: Formula[] = [
  // ================= Lecture 1 =================
  {
    id: 'mos-sat', chapter: 'lec1', name: 'MOSFET saturation current',
    tex: r`i_D = \tfrac{1}{2} k_n' \tfrac{W}{L} (v_{GS}-V_t)^2 (1+\lambda v_{DS})`,
    meaning: 'Drain current of a MOSFET in saturation — the amplifying region.',
    vars: [
      { sym: r`k_n' = \mu_n C_{ox}`, name: 'process transconductance parameter', unit: 'A/V²' },
      { sym: 'W/L', name: 'aspect ratio (designer-chosen)', unit: '—' },
      { sym: r`V_t`, name: 'threshold voltage', unit: 'V' },
      { sym: r`v_{GS}-V_t = v_{OV}`, name: 'overdrive voltage', unit: 'V' },
      { sym: r`\lambda`, name: 'channel-length modulation parameter', unit: '1/V' },
    ],
    assumptions: ['Saturation: $v_{DS} \\ge v_{OV}$ and $v_{GS} \\ge V_t$', 'Square-law (long-channel) device'],
    interpretation: 'Current is set by the *square* of how far the gate exceeds threshold; the drain barely matters (slope λ). This decoupling from the drain is what makes the device a current source, hence an amplifier.',
    limitations: ['Fails in triode ($v_{DS}<v_{OV}$)', 'Short-channel devices deviate from the square law', 'λ term often neglected in DC bias problems'],
    mistakes: ['Forgetting the ½', 'Using it in triode', 'Mixing µA/V² with mA/V² mid-problem'],
    related: ['mos-triode', 'mos-gm', 'mos-ro'],
    calc: {
      inputs: [
        { key: 'kn', label: "k'n (µA/V²)", unit: 'µA/V²', def: 200 },
        { key: 'wl', label: 'W/L', unit: '', def: 10 },
        { key: 'vov', label: 'V_OV (V)', unit: 'V', def: 0.3 },
        { key: 'lam', label: 'λ (1/V)', unit: '1/V', def: 0 },
        { key: 'vds', label: 'V_DS (V)', unit: 'V', def: 1 },
      ],
      compute: (v) => {
        const idsat = 0.5 * v.kn * 1e-6 * v.wl * v.vov * v.vov;
        const id = idsat * (1 + v.lam * v.vds);
        return {
          steps: [
            { label: 'Base saturation current', tex: r`\tfrac12 k_n' \tfrac{W}{L} V_{OV}^2`, value: eng(idsat, 'A') },
            { label: 'Channel-length modulation factor', tex: r`1+\lambda V_{DS}`, value: (1 + v.lam * v.vds).toFixed(3) },
          ],
          result: `i_D = ${eng(id, 'A')}`,
        };
      },
    },
  },
  {
    id: 'mos-triode', chapter: 'lec1', name: 'MOSFET triode current',
    tex: r`i_D = k_n' \tfrac{W}{L}\left[(v_{GS}-V_t)v_{DS} - \tfrac12 v_{DS}^2\right]`,
    meaning: 'Drain current when the channel exists end-to-end (voltage-controlled resistor region).',
    vars: [{ sym: r`v_{DS}`, name: 'drain-source voltage', unit: 'V' }],
    assumptions: ['$v_{GS} \\ge V_t$ and $v_{DS} < v_{OV}$'],
    interpretation: r`For tiny $v_{DS}$ the $v_{DS}^2$ term vanishes and the device is a resistor $r_{DS} = 1/(k_n'\frac{W}{L}V_{OV})$ — tunable by the gate. At $v_{DS} = v_{OV}$ it smoothly meets the saturation curve.`,
    limitations: ['Not valid past pinch-off'],
    mistakes: ['Dropping the ½ on the quadratic term', 'Using triode for amplifier gain calculations'],
    related: ['mos-sat'],
  },
  {
    id: 'mos-gm', chapter: 'lec1', name: 'MOSFET transconductance',
    tex: r`g_m = k_n'\tfrac{W}{L}V_{OV} = \frac{2I_D}{V_{OV}} = \sqrt{2k_n'\tfrac{W}{L}I_D}`,
    meaning: 'How much drain-current change one volt of gate wiggle produces at the Q-point.',
    vars: [{ sym: r`I_D`, name: 'DC bias current', unit: 'A' }, { sym: r`V_{OV}`, name: 'overdrive at Q', unit: 'V' }],
    assumptions: ['Saturation', 'Small signal: $v_{gs} \\ll 2V_{OV}$'],
    interpretation: 'Three algebraically identical forms — use whichever matches the given data. Note $g_m \\propto \\sqrt{I_D}$: doubling current gives only 41% more transconductance.',
    limitations: ['Square-law only', 'Degrades with velocity saturation in short channels'],
    mistakes: ['Using $I_D/V_{OV}$ (missing the 2)', 'Using the tail current instead of the per-device current in diff pairs'],
    related: ['mos-sat', 'bjt-gm', 'a0-mos'],
    calc: {
      inputs: [
        { key: 'id', label: 'I_D (µA)', unit: 'µA', def: 100 },
        { key: 'vov', label: 'V_OV (V)', unit: 'V', def: 0.25 },
      ],
      compute: (v) => {
        const gm = 2 * v.id * 1e-6 / v.vov;
        return { steps: [{ label: 'gm = 2·I_D / V_OV', value: `2 × ${eng(v.id * 1e-6, 'A')} / ${v.vov} V` }], result: `g_m = ${eng(gm, 'A/V')}` };
      },
    },
  },
  {
    id: 'mos-ro', chapter: 'lec1', name: 'MOSFET output resistance',
    tex: r`r_o = \frac{V_A}{I_D} = \frac{1}{\lambda I_D}, \qquad V_A = V_A' L`,
    meaning: 'Incremental resistance looking into the drain — how "flat" the saturation curve is.',
    vars: [{ sym: r`V_A`, name: 'Early voltage', unit: 'V' }, { sym: r`V_A'`, name: 'Early voltage per µm of channel', unit: 'V/µm' }],
    assumptions: ['Saturation'],
    interpretation: 'Longer channels → higher $V_A$ → stiffer current source. More bias current → LOWER $r_o$. This resistance is the ceiling on single-stage gain.',
    limitations: ['First-order model; real $r_o$ varies with $V_{DS}$'],
    mistakes: ['Forgetting $V_A \\propto L$', 'Assuming $r_o$ is constant when $I_D$ changes'],
    related: ['a0-mos', 'mirror-ro'],
  },
  {
    id: 'bjt-exp', chapter: 'lec1', name: 'BJT exponential law',
    tex: r`i_C = I_S\, e^{\,v_{BE}/V_T}`,
    meaning: 'Collector current set exponentially by the base-emitter voltage (active mode).',
    vars: [{ sym: r`I_S`, name: 'saturation (scale) current', unit: 'A' }, { sym: r`V_T = kT/q`, name: 'thermal voltage ≈ 25 mV @ 300 K', unit: 'V' }],
    assumptions: ['Active mode: EBJ forward, CBJ reverse'],
    interpretation: '60 mV more $v_{BE}$ → 10× more current. This ferocious sensitivity is why $V_{BE}$ is treated as ≈0.7 V for hand analysis, and why current — not voltage — is the natural bias variable.',
    limitations: ['Both $I_S$ and $V_T$ are strongly temperature dependent — fixed-$V_{BE}$ biasing drifts badly (Lecture 2 motivation)'],
    mistakes: ['Confusing $V_T$ (25 mV thermal) with $V_t$ (MOS threshold)', 'Using it in saturation mode'],
    related: ['bjt-gm', 'pair-steering'],
    calc: {
      inputs: [
        { key: 'ic1', label: 'known I_C1 (mA)', unit: 'mA', def: 1 },
        { key: 'vbe1', label: 'known V_BE1 (V)', unit: 'V', def: 0.7 },
        { key: 'ic2', label: 'target I_C2 (mA)', unit: 'mA', def: 2 },
      ],
      compute: (v) => {
        const dv = 0.025 * Math.log(v.ic2 / v.ic1);
        return {
          steps: [{ label: 'ΔV_BE = V_T · ln(I2/I1)', tex: r`V_T\ln(I_{C2}/I_{C1})`, value: `${(dv * 1000).toFixed(1)} mV` }],
          result: `V_BE2 = ${(v.vbe1 + dv).toFixed(3)} V`,
        };
      },
    },
  },
  {
    id: 'bjt-beta', chapter: 'lec1', name: 'BJT current relations',
    tex: r`i_B = \frac{i_C}{\beta}, \quad i_E = i_C + i_B = \frac{i_C}{\alpha}, \quad \alpha = \frac{\beta}{\beta+1}`,
    meaning: 'How the three terminal currents relate through the current gain β.',
    vars: [{ sym: r`\beta`, name: 'common-emitter current gain (50–200)', unit: '—' }, { sym: r`\alpha`, name: 'common-base current gain (≈1)', unit: '—' }],
    assumptions: ['Active mode'],
    interpretation: 'The emitter carries everything; the base steals a fraction 1/(β+1). Because β is large, $i_C \\approx i_E$ for quick estimates.',
    limitations: ['β varies wildly with process/temperature — never let an answer depend on its exact value', 'In saturation $i_C/i_B < \\beta$ (β_forced)'],
    mistakes: ['Using β in saturation mode', 'Confusing α and β'],
    related: ['bjt-exp', 'bjt-mirror-beta'],
  },
  {
    id: 'bjt-gm', chapter: 'lec1', name: 'BJT small-signal parameters',
    tex: r`g_m = \frac{I_C}{V_T}, \qquad r_\pi = \frac{\beta}{g_m}, \qquad r_e = \frac{\alpha}{g_m}, \qquad r_o = \frac{V_A}{I_C}`,
    meaning: 'The complete hybrid-π parameter set from one bias current.',
    vars: [{ sym: r`I_C`, name: 'collector bias current', unit: 'A' }],
    assumptions: ['Active mode', 'Small signal: $v_{be} \\ll V_T$'],
    interpretation: '$g_m$ is *linear* in bias current and geometry-free — 1 mA gives 40 mA/V in any silicon BJT ever made. $r_\\pi$ shrinks as current grows: gain vs input loading.',
    limitations: ['Room temperature assumed ($V_T = 25$ mV)'],
    mistakes: ['$r_\\pi = \\beta/g_m$, NOT $\\beta \\cdot g_m$', 'Forgetting $r_\\pi$ entirely in input-resistance calculations'],
    related: ['bjt-exp', 'a0-bjt'],
    calc: {
      inputs: [
        { key: 'ic', label: 'I_C (mA)', unit: 'mA', def: 1 },
        { key: 'beta', label: 'β', unit: '', def: 100 },
        { key: 'va', label: 'V_A (V)', unit: 'V', def: 100 },
      ],
      compute: (v) => {
        const gm = v.ic * 1e-3 / 0.025;
        return {
          steps: [
            { label: 'gm = I_C/V_T', value: eng(gm, 'A/V') },
            { label: 'rπ = β/gm', value: eng(v.beta / gm, 'Ω') },
            { label: 'ro = V_A/I_C', value: eng(v.va / (v.ic * 1e-3), 'Ω') },
          ],
          result: `gm = ${eng(gm, 'A/V')}, rπ = ${eng(v.beta / gm, 'Ω')}, ro = ${eng(v.va / (v.ic * 1e-3), 'Ω')}`,
        };
      },
    },
  },
  {
    id: 'bjt-rpi', chapter: 'lec1', name: 'CE/CS input & output resistance',
    tex: r`R_{in}^{CE} = R_B \parallel r_\pi \qquad R_{in}^{CS} = R_G \qquad R_{out} = r_o \parallel R_C\ (\text{or } R_D)`,
    meaning: 'Port resistances of the basic single-stage amplifiers.',
    vars: [{ sym: r`R_B, R_G`, name: 'bias resistors at the input node', unit: 'Ω' }],
    assumptions: ['Small-signal, bias network as in the lecture examples'],
    interpretation: 'The MOS gate is an insulator → the bias network alone sets $R_{in}$. The BJT junction conducts → $r_\\pi$ loads the input.',
    limitations: ['Emitter/source degeneration changes both dramatically'],
    mistakes: ['Quoting $R_{in} = \\infty$ for a BJT', 'Forgetting $r_o$ in $R_{out}$'],
    related: ['cs-gain', 'bjt-gm'],
  },
  {
    id: 'cs-gain', chapter: 'lec1', name: 'CS / CE voltage gain',
    tex: r`A_v = -g_m\,(r_o \parallel R_D \parallel R_L)`,
    meaning: 'Midband voltage gain of the common-source (or common-emitter with $R_C$) stage.',
    vars: [{ sym: r`R_L`, name: 'external load', unit: 'Ω' }],
    assumptions: ['Coupling/bypass caps are shorts at signal frequency', 'Device in saturation/active'],
    interpretation: 'Gain = transconductance × total resistance at the output node. Everything in analog is "gm times what the node sees".',
    limitations: ['Midband only — high-frequency caps (Lecture 5) and low-frequency caps modify it'],
    mistakes: ['Losing the minus sign', 'Forgetting one of the three parallel resistances'],
    related: ['mos-gm', 'a0-mos', 'miller-cap'],
    calc: {
      inputs: [
        { key: 'gm', label: 'gm (mA/V)', unit: 'mA/V', def: 2 },
        { key: 'ro', label: 'ro (kΩ)', unit: 'kΩ', def: 100 },
        { key: 'rd', label: 'R_D (kΩ)', unit: 'kΩ', def: 10 },
        { key: 'rl', label: 'R_L (kΩ)', unit: 'kΩ', def: 10 },
      ],
      compute: (v) => {
        const rpar = 1 / (1 / v.ro + 1 / v.rd + 1 / v.rl);
        const av = -v.gm * 1e-3 * rpar * 1e3;
        return {
          steps: [{ label: 'Parallel resistance', tex: r`r_o \parallel R_D \parallel R_L`, value: eng(rpar * 1e3, 'Ω') }],
          result: `A_v = ${av.toFixed(1)} V/V (${(20 * Math.log10(Math.abs(av))).toFixed(1)} dB)`,
        };
      },
    },
  },

  // ================= Lecture 2 =================
  {
    id: 'mirror-ratio', chapter: 'lec2', name: 'MOS mirror transfer ratio',
    tex: r`\frac{I_O}{I_{REF}} = \frac{(W/L)_2}{(W/L)_1}`,
    meaning: 'The output of a MOS current mirror is a geometry-scaled copy of the reference.',
    vars: [{ sym: r`(W/L)_i`, name: 'aspect ratios of diode and output devices', unit: '—' }],
    assumptions: ['Both saturated', 'Matched $V_t$, $k\'$', 'λ neglected (exact only at $V_{DS2} = V_{GS}$)'],
    interpretation: 'Absolute device parameters cancel completely — only the ratio survives, and ratios are what fabrication controls best. The essence of IC design.',
    limitations: ['Channel-length modulation adds error $\\Delta V_O/r_{o2}$', 'Mismatch adds random error'],
    mistakes: ['Inverting the ratio', 'Ignoring the compliance requirement on $V_O$'],
    related: ['mirror-ro', 'mirror-compliance', 'iref-r'],
  },
  {
    id: 'mirror-ro', chapter: 'lec2', name: 'Mirror output resistance',
    tex: r`R_O = r_{o2} = \frac{V_{A2}}{I_O}, \qquad \Delta I_O = \frac{\Delta V_O}{r_{o2}}`,
    meaning: 'How much the copied current changes when the output voltage moves.',
    vars: [{ sym: r`V_{A2}`, name: 'Early voltage of the output device', unit: 'V' }],
    assumptions: ['Output device saturated'],
    interpretation: 'A mirror is a current source only as good as $r_{o2}$. Long-channel output devices (bigger $V_A$) make stiffer sources.',
    limitations: ['Basic mirror only — cascoding multiplies $R_O$ by $g_m r_o$'],
    mistakes: ['Using $V_{A}$ of the diode device', 'Forgetting that raising $I_O$ lowers $R_O$'],
    related: ['mirror-ratio', 'cascode-rout'],
    calc: {
      inputs: [
        { key: 'va', label: "V_A' (V/µm)", unit: 'V/µm', def: 20 },
        { key: 'l', label: 'L (µm)', unit: 'µm', def: 1 },
        { key: 'io', label: 'I_O (µA)', unit: 'µA', def: 100 },
        { key: 'dvo', label: 'ΔV_O (V)', unit: 'V', def: 1 },
      ],
      compute: (v) => {
        const ro = v.va * v.l / (v.io * 1e-6);
        return {
          steps: [
            { label: 'V_A = V_A′·L', value: `${v.va * v.l} V` },
            { label: 'R_O = V_A/I_O', value: eng(ro, 'Ω') },
          ],
          result: `ΔI_O = ${eng(v.dvo / ro, 'A')} per ${v.dvo} V`,
        };
      },
    },
  },
  {
    id: 'mirror-compliance', chapter: 'lec2', name: 'Mirror compliance voltage',
    tex: r`V_{O,\min} = V_{OV} = V_{GS} - V_t`,
    meaning: 'Minimum output voltage that keeps the mirror device saturated (working).',
    vars: [],
    assumptions: ['Basic (non-cascode) mirror'],
    interpretation: 'The mirror costs one overdrive of headroom — typically 0.2–0.3 V. Cascode mirrors cost two.',
    limitations: [],
    mistakes: ['Quoting $V_{GS}$ (≈1 V) instead of $V_{OV}$ (≈0.3 V)'],
    related: ['mirror-ratio'],
  },
  {
    id: 'bjt-mirror-beta', chapter: 'lec2', name: 'BJT mirror β error',
    tex: r`\frac{I_O}{I_{REF}} = \frac{1}{1+2/\beta} \quad\xrightarrow{N\ \text{outputs}}\quad \frac{1}{1+(N+1)/\beta}`,
    meaning: 'Finite β makes the BJT mirror copy slightly low — the bases steal from the reference.',
    vars: [{ sym: 'N', name: 'number of output transistors', unit: '—' }],
    assumptions: ['Matched devices', 'Early effect ignored'],
    interpretation: 'KCL at the diode node: $I_{REF}$ feeds one collector plus (N+1) bases. β = 100, one output → 2% low.',
    limitations: ['Add the Early-effect error for $V_{CE2} \\ne V_{BE}$'],
    mistakes: ['Using $N/\\beta$ instead of $(N+1)/\\beta$', 'Applying it to MOS mirrors (no gate current!)'],
    related: ['mirror-ratio', 'bjt-beta'],
    calc: {
      inputs: [
        { key: 'iref', label: 'I_REF (mA)', unit: 'mA', def: 1 },
        { key: 'beta', label: 'β', unit: '', def: 100 },
        { key: 'n', label: 'N outputs', unit: '', def: 1 },
      ],
      compute: (v) => {
        const io = v.iref / (1 + (v.n + 1) / v.beta);
        return {
          steps: [{ label: 'Error factor', tex: r`1/(1+(N+1)/\beta)`, value: (1 / (1 + (v.n + 1) / v.beta)).toFixed(4) }],
          result: `I_O = ${io.toFixed(4)} mA (${((io / v.iref - 1) * 100).toFixed(2)}% error)`,
        };
      },
    },
  },
  {
    id: 'iref-r', chapter: 'lec2', name: 'Reference current from a resistor',
    tex: r`I_{REF} = \frac{V_{DD} - V_{GS}}{R} \quad\text{(MOS)}\qquad I_{REF} = \frac{V_{CC} - V_{BE}}{R} \quad\text{(BJT)}`,
    meaning: 'The golden current generated by dropping the supply across R and the diode device.',
    vars: [],
    assumptions: ['Single supply to ground; with dual supplies use $V_{DD}+V_{SS}$ in the numerator'],
    interpretation: 'The reference itself is still supply-dependent — real chips replace R with a bandgap-derived current. In this course, R is where the golden current comes from.',
    limitations: ['Supply sensitivity remains'],
    mistakes: ['Forgetting the $V_{GS}$/$V_{BE}$ drop', 'Wrong numerator with dual supplies'],
    related: ['mirror-ratio'],
  },

  // ================= Lecture 3 =================
  {
    id: 'a0-bjt', chapter: 'lec3', name: 'BJT intrinsic gain',
    tex: r`A_0 = g_m r_o = \frac{V_A}{V_T} \approx 200\text{–}5000`,
    meaning: 'Maximum gain from one BJT with an ideal current-source load.',
    vars: [],
    assumptions: ['Ideal active load', 'Active mode'],
    interpretation: 'Bias current cancels — BJT intrinsic gain is a *technology constant*. No design knob raises it except a better process.',
    limitations: ['A real mirror load halves it: $g_m(r_{o1} \\parallel r_{o2})$'],
    mistakes: ['Multiplying by β', 'Using $2V_A/V_{OV}$ (that is the MOS formula)'],
    related: ['a0-mos', 'cascode-rout'],
  },
  {
    id: 'a0-mos', chapter: 'lec3', name: 'MOSFET intrinsic gain',
    tex: r`A_0 = g_m r_o = \frac{2V_A}{V_{OV}} = \frac{2V_A'L}{V_{OV}} \;\propto\; \frac{1}{\sqrt{I_D}}\ \text{(fixed geometry)}`,
    meaning: 'Maximum gain from one MOSFET with an ideal current-source load.',
    vars: [],
    assumptions: ['Saturation', 'Square law'],
    interpretation: 'Designer-controlled: longer L and smaller overdrive → more gain. Only 10–40 in short-channel processes — an order below BJTs — which forces cascodes and multistage designs.',
    limitations: ['Low $V_{OV}$ costs speed and headroom accuracy'],
    mistakes: ['Dropping the factor 2', 'Claiming it is bias-independent like the BJT'],
    related: ['a0-bjt', 'mos-gm', 'mos-ro'],
    calc: {
      inputs: [
        { key: 'va', label: "V_A' (V/µm)", unit: 'V/µm', def: 10 },
        { key: 'l', label: 'L (µm)', unit: 'µm', def: 0.4 },
        { key: 'vov', label: 'V_OV (V)', unit: 'V', def: 0.25 },
      ],
      compute: (v) => ({
        steps: [{ label: 'V_A = V_A′·L', value: `${(v.va * v.l).toFixed(2)} V` }],
        result: `A₀ = 2·${(v.va * v.l).toFixed(2)}/${v.vov} = ${(2 * v.va * v.l / v.vov).toFixed(1)} V/V`,
      }),
    },
  },
  {
    id: 'cg-rin', chapter: 'lec3', name: 'Common-gate input resistance',
    tex: r`R_{in} \approx \frac{1}{g_m} + \frac{R_L}{g_m r_o}`,
    meaning: 'What a signal source sees looking into the source terminal of a CG stage.',
    vars: [{ sym: r`R_L`, name: 'load at the drain', unit: 'Ω' }],
    assumptions: ['Gate at AC ground'],
    interpretation: 'Low (~1/gm) — but the load leaks through, divided by the intrinsic gain. A huge $R_L$ can dominate.',
    limitations: [],
    mistakes: ['Quoting exactly 1/gm regardless of load'],
    related: ['cascode-rout', 'reflection-rule'],
  },
  {
    id: 'reflection-rule', chapter: 'lec3', name: 'Impedance reflection rule',
    tex: r`R_{drain} = r_o + R_s + g_m r_o R_s \approx (1+g_m r_o)R_s`,
    meaning: 'Resistance in the source, viewed from the drain, is magnified by the intrinsic gain.',
    vars: [{ sym: r`R_s`, name: 'resistance at the source terminal', unit: 'Ω' }],
    assumptions: ['Device saturated', 'Gate at AC ground'],
    interpretation: 'The transistor "fights" test current through source degeneration — like local feedback. This one rule generates the cascode, the degenerated mirror, and half of all Rout answers.',
    limitations: [],
    mistakes: ['Applying it to gate-side resistance (no effect there)'],
    related: ['cascode-rout', 'cg-rin'],
  },
  {
    id: 'cascode-rout', chapter: 'lec3', name: 'Cascode output resistance & gain',
    tex: r`R_{out} \approx g_{m2}r_{o2}r_{o1}, \qquad |A_v| = g_{m1}(R_{out}\parallel R_{load}) \xrightarrow{\text{ideal load}} \approx A_0^2`,
    meaning: 'Stacking a CG device on a CS device multiplies output resistance by the CG device\'s intrinsic gain.',
    vars: [],
    assumptions: ['Both devices saturated', 'CG gate solidly biased'],
    interpretation: 'Two transistors ≈ the square of one transistor\'s gain — at the cost of one $V_{OV}$ of headroom.',
    limitations: ['A plain mirror load throws the advantage away — cascode the load too'],
    mistakes: ['Writing $2A_0$', 'Forgetting the load in parallel'],
    related: ['a0-mos', 'reflection-rule'],
    calc: {
      inputs: [
        { key: 'gm', label: 'gm (mA/V)', unit: 'mA/V', def: 1 },
        { key: 'ro', label: 'ro (kΩ)', unit: 'kΩ', def: 40 },
      ],
      compute: (v) => {
        const rout = v.gm * 1e-3 * v.ro * 1e3 * v.ro * 1e3;
        return {
          steps: [
            { label: 'gm·ro (per device)', value: (v.gm * v.ro).toFixed(0) },
            { label: 'R_out ≈ gm·ro·ro', value: eng(rout, 'Ω') },
          ],
          result: `R_out ≈ ${eng(rout, 'Ω')}; ideal-load gain ≈ ${eng(v.gm * 1e-3 * rout, '')} V/V`,
        };
      },
    },
  },

  // ================= Lecture 4 =================
  {
    id: 'diff-decompose', chapter: 'lec4', name: 'Differential / common-mode decomposition',
    tex: r`v_{Id} = v_2 - v_1, \qquad v_{Icm} = \frac{v_1+v_2}{2}, \qquad v_o = A_d v_{Id} + A_{cm} v_{Icm}`,
    meaning: 'Any two inputs re-expressed as a difference (signal) and an average (pedestal/interference).',
    vars: [],
    assumptions: ['Linear amplifier'],
    interpretation: 'Interference couples equally to both wires → it lives in $v_{Icm}$; the wanted signal lives in $v_{Id}$. Amplify one, reject the other.',
    limitations: ['Convention differs between books — state yours'],
    mistakes: ['Sign errors from mixed conventions'],
    related: ['ad-gain', 'cmrr'],
  },
  {
    id: 'pair-steering', chapter: 'lec4', name: 'BJT pair current steering',
    tex: r`\frac{i_{E1}}{i_{E2}} = e^{\,v_{id}/V_T}, \qquad i_{E1} = \frac{I}{1+e^{-v_{id}/V_T}}`,
    meaning: 'How the tail current divides between the two transistors for any input difference.',
    vars: [{ sym: 'I', name: 'tail bias current', unit: 'A' }],
    assumptions: ['Matched pair', 'Both active', 'Ideal tail source'],
    interpretation: '±100 mV (≈4$V_T$) fully switches the pair; linear amplification needs $|v_{id}| \\lesssim V_T/2$. Emitter resistors stretch the linear range.',
    limitations: ['Ignores $r_o$, base resistance'],
    mistakes: ['Forgetting current conservation $i_{E1}+i_{E2} = I$'],
    related: ['ad-gain', 'bjt-exp'],
  },
  {
    id: 'ad-gain', chapter: 'lec4', name: 'Differential gain',
    tex: r`A_d = -g_m R_C, \qquad g_m = \frac{I/2}{V_T}, \qquad R_{id} = 2r_\pi`,
    meaning: 'Small-signal differential gain of the resistively loaded BJT pair (differential output).',
    vars: [],
    assumptions: ['$|v_{id}| \\ll V_T$', 'Matched halves; virtual ground at the tail'],
    interpretation: 'Each half is a CE stage biased at I/2 seeing $v_{id}/2$; the two output swings add. With active loads, $R_C \\to r_o \\parallel r_{load}$.',
    limitations: ['Single-ended output halves the gain'],
    mistakes: ['Using the full tail current in $g_m$'],
    related: ['pair-steering', 'cmrr'],
    calc: {
      inputs: [
        { key: 'i', label: 'tail I (mA)', unit: 'mA', def: 1 },
        { key: 'rc', label: 'R_C (kΩ)', unit: 'kΩ', def: 10 },
      ],
      compute: (v) => {
        const gm = (v.i / 2) * 1e-3 / 0.025;
        return {
          steps: [{ label: 'gm = (I/2)/V_T', value: eng(gm, 'A/V') }],
          result: `|A_d| = ${(gm * v.rc * 1e3).toFixed(0)} V/V`,
        };
      },
    },
  },
  {
    id: 'cmrr', chapter: 'lec4', name: 'Common-mode gain & CMRR',
    tex: r`A_{cm} \approx -\frac{R_C}{2R_{EE}}\ (\text{single-ended}), \qquad \text{CMRR} = \left|\frac{A_d}{A_{cm}}\right|`,
    meaning: 'How much common-mode signal leaks through, and the rejection figure of merit.',
    vars: [{ sym: r`R_{EE}`, name: 'tail current source output resistance', unit: 'Ω' }],
    assumptions: ['Small mismatch'],
    interpretation: 'Perfect matching + ideal tail → CMRR = ∞. Reality: finite $R_{EE}$ and $\\Delta R_C$ mismatch leak. Differential output preserves rejection; single-ended destroys it.',
    limitations: [],
    mistakes: ['Expecting rejection with single-ended output'],
    related: ['ad-gain', 'vos'],
  },
  {
    id: 'icmr', chapter: 'lec4', name: 'Input common-mode range',
    tex: r`-V_{EE} + V_{CS} + V_{BE} \;\le\; V_{CM} \;\le\; V_{CC} - \tfrac{I}{2}R_C + 0.4\ \text{V}`,
    meaning: 'The window of input DC levels over which the pair works properly.',
    vars: [{ sym: r`V_{CS}`, name: 'tail-source compliance voltage', unit: 'V' }],
    assumptions: ['BJT pair with collector resistors'],
    interpretation: 'Upper limit: input transistors must not saturate. Lower limit: the tail source needs its compliance to stay a current source.',
    limitations: [],
    mistakes: ['Only giving one of the two limits'],
    related: ['ad-gain'],
  },
  {
    id: 'vos', chapter: 'lec4', name: 'Input offset voltage',
    tex: r`V_{OS} = \frac{V_O\big|_{\text{inputs grounded}}}{A_d}`,
    meaning: 'The input-referred voltage that would null the output offset caused by mismatch.',
    vars: [],
    assumptions: ['Small mismatches ($\\Delta R_C$, $\\Delta I_S$)'],
    interpretation: 'A perfectly matched pair has zero offset; real pairs need $-V_{OS}$ applied to zero the output.',
    limitations: [],
    mistakes: ['Reporting output offset instead of input-referred'],
    related: ['cmrr'],
  },

  // ================= Lecture 5 =================
  {
    id: 'db-power', chapter: 'lec5', name: 'Power gain in dB',
    tex: r`A_p\big|_{dB} = 10\log_{10}\frac{P_o}{P_i}`,
    meaning: 'Logarithmic measure of power ratio.',
    vars: [],
    assumptions: [],
    interpretation: '+3 dB = double power; −3 dB = half power (the bandwidth edge).',
    limitations: ['A ratio — meaningless without knowing what is being compared'],
    mistakes: ['Using 20log for power'],
    related: ['db-voltage'],
    calc: {
      inputs: [
        { key: 'po', label: 'P_out (W)', unit: 'W', def: 2 },
        { key: 'pi', label: 'P_in (W)', unit: 'W', def: 1 },
      ],
      compute: (v) => ({ steps: [], result: `${(10 * Math.log10(v.po / v.pi)).toFixed(2)} dB` }),
    },
  },
  {
    id: 'db-voltage', chapter: 'lec5', name: 'Voltage gain in dB',
    tex: r`A_v\big|_{dB} = 20\log_{10}\left|\frac{v_o}{v_i}\right|`,
    meaning: 'Logarithmic measure of voltage ratio; cascaded stages add their dB.',
    vars: [],
    assumptions: [],
    interpretation: '20 (not 10) because power goes as voltage squared. −3 dB ⇒ $v_o/v_i = 0.707$; ×10 = +20 dB.',
    limitations: [],
    mistakes: ['−3 dB ≠ half voltage (it is 70.7%)'],
    related: ['db-power', 'corner-freq'],
    calc: {
      inputs: [{ key: 'av', label: '|A_v| (V/V)', unit: '', def: 100 }],
      compute: (v) => ({ steps: [], result: `${(20 * Math.log10(v.av)).toFixed(2)} dB` }),
    },
  },
  {
    id: 'stc-lp', chapter: 'lec5', name: 'STC low-pass transfer function',
    tex: r`T(s) = \frac{1}{1+sCR}, \qquad |T| = \frac{1}{\sqrt{1+(\omega/\omega_c)^2}}, \qquad \angle T = -\tan^{-1}\frac{\omega}{\omega_c}`,
    meaning: 'The universal single-pole response — every STC low-pass reduces to this.',
    vars: [],
    assumptions: ['One reactive element'],
    interpretation: 'Flat to $\\omega_c$, then −20 dB/dec. Phase: 0° → −45° (at $\\omega_c$) → −90°.',
    limitations: [],
    mistakes: ['Sketching the phase as a step instead of a two-decade ramp'],
    related: ['corner-freq', 'filter-cutoff'],
  },
  {
    id: 'corner-freq', chapter: 'lec5', name: 'Corner (3-dB) frequency',
    tex: r`\omega_c = \frac{1}{RC}, \qquad f_c = \frac{1}{2\pi RC}`,
    meaning: 'The frequency where the output falls 3 dB — half power.',
    vars: [],
    assumptions: ['STC circuit; R is the resistance SEEN BY the capacitor'],
    interpretation: 'Everything about a first-order response is located by this one number.',
    limitations: [],
    mistakes: ['Using the schematic R instead of the Thévenin resistance the cap actually sees', 'rad/s vs Hz'],
    related: ['stc-lp', 'fl-sc', 'fh-oc'],
    calc: {
      inputs: [
        { key: 'rk', label: 'R (kΩ)', unit: 'kΩ', def: 10 },
        { key: 'cn', label: 'C (nF)', unit: 'nF', def: 100 },
      ],
      compute: (v) => {
        const f = 1 / (2 * Math.PI * v.rk * 1e3 * v.cn * 1e-9);
        return { steps: [{ label: 'τ = RC', value: eng(v.rk * 1e3 * v.cn * 1e-9, 's') }], result: `f_c = ${eng(f, 'Hz')}` };
      },
    },
  },
  {
    id: 'miller-cap', chapter: 'lec5', name: 'Miller effect',
    tex: r`Z_{in,eq} = \frac{Z}{1+K} \;\Rightarrow\; C_{in} = C_{gs} + C_{gd}(1+g_mR_L')`,
    meaning: 'A bridging impedance across an inverting gain −K appears at the input divided by (1+K) — capacitance multiplied by (1+K).',
    vars: [{ sym: 'K', name: 'magnitude of the inverting gain', unit: '—' }],
    assumptions: ['Gain known and ~constant over the band', 'Feedforward through Z negligible'],
    interpretation: 'Tiny $C_{gd}$ × big gain = the dominant input capacitance. High gain structurally costs bandwidth.',
    limitations: ['Fails near/above the pole where the gain itself rolls off'],
    mistakes: ['Multiplying $C_{gs}$ too', 'Using K instead of 1+K'],
    related: ['ft-mos', 'fh-oc', 'cs-gain'],
    calc: {
      inputs: [
        { key: 'cgs', label: 'C_gs (fF)', unit: 'fF', def: 50 },
        { key: 'cgd', label: 'C_gd (fF)', unit: 'fF', def: 5 },
        { key: 'k', label: 'gain magnitude K', unit: '', def: 50 },
      ],
      compute: (v) => {
        const cin = v.cgs + v.cgd * (1 + v.k);
        return { steps: [{ label: 'Miller term', tex: r`C_{gd}(1+K)`, value: `${(v.cgd * (1 + v.k)).toFixed(0)} fF` }], result: `C_in = ${cin.toFixed(0)} fF` };
      },
    },
  },
  {
    id: 'ft-mos', chapter: 'lec5', name: 'Unity-gain frequency fT',
    tex: r`f_T = \frac{g_m}{2\pi(C_{gs}+C_{gd})}\ \text{(MOS)} \qquad f_T = \frac{g_m}{2\pi(C_\pi+C_\mu)}\ \text{(BJT)}`,
    meaning: 'Frequency where the short-circuit current gain drops to 1 — the device speed limit.',
    vars: [],
    assumptions: ['Output shorted', '$C_{gd}$ current into the output neglected'],
    interpretation: 'A figure of merit for the technology and bias point; amplifiers live far below it.',
    limitations: ['Device metric, not a circuit bandwidth'],
    mistakes: ['Treating $f_T$ as the amplifier bandwidth'],
    related: ['miller-cap', 'gb-product'],
    calc: {
      inputs: [
        { key: 'gm', label: 'gm (mA/V)', unit: 'mA/V', def: 1.2 },
        { key: 'c', label: 'C_gs+C_gd (fF)', unit: 'fF', def: 60 },
      ],
      compute: (v) => ({ steps: [], result: `f_T = ${eng(v.gm * 1e-3 / (2 * Math.PI * v.c * 1e-15), 'Hz')}` }),
    },
  },
  {
    id: 'fl-sc', chapter: 'lec5', name: 'f_L by short-circuit time constants',
    tex: r`f_L \approx \frac{1}{2\pi}\sum_i \frac{1}{R_{Ci}C_i}`,
    meaning: 'Estimate of the lower 3-dB frequency from the coupling/bypass capacitors.',
    vars: [{ sym: r`R_{Ci}`, name: 'resistance seen by capacitor i with the OTHER caps shorted, source killed', unit: 'Ω' }],
    assumptions: ['Low-band caps only', 'Best when one pole dominates'],
    interpretation: 'Each cap contributes a pole; the sum of pole frequencies approximates the band edge. The biggest term (smallest RC) dominates.',
    limitations: ['An estimate — exact only for one pole'],
    mistakes: ['Opening instead of shorting the other caps', 'Including transistor caps here'],
    related: ['fh-oc', 'corner-freq'],
  },
  {
    id: 'fh-oc', chapter: 'lec5', name: 'f_H by open-circuit time constants',
    tex: r`f_H \approx \frac{1}{2\pi\sum_j R_{Cj}C_j}`,
    meaning: 'Estimate of the upper 3-dB frequency from the transistor/parasitic capacitances.',
    vars: [{ sym: r`R_{Cj}`, name: 'resistance seen by capacitor j with the OTHER caps opened, source killed', unit: 'Ω' }],
    assumptions: ['High-band caps only'],
    interpretation: 'Time constants (delays) add; the largest RC (often the Miller-multiplied one) dominates.',
    limitations: ['Estimate; conservative'],
    mistakes: ['Shorting instead of opening', 'Forgetting the Miller multiplication when finding the resistance'],
    related: ['fl-sc', 'miller-cap'],
  },
  {
    id: 'gb-product', chapter: 'lec5', name: 'Bandwidth & gain-bandwidth',
    tex: r`BW = f_H - f_L\ (\approx f_H\ \text{for IC amps}), \qquad GB = |A_M|\cdot BW`,
    meaning: 'The useful band and the gain-bandwidth figure of merit.',
    vars: [{ sym: r`A_M`, name: 'midband gain', unit: 'V/V' }],
    assumptions: [],
    interpretation: 'GB is roughly conserved when you trade gain for bandwidth — the deep reason high-gain stages are slow.',
    limitations: [],
    mistakes: ['Using dB gain inside GB (use V/V)'],
    related: ['ft-mos'],
  },

  // ================= Lecture 6 =================
  {
    id: 'inv-gain', chapter: 'lec6', name: 'Inverting amplifier',
    tex: r`G = -\frac{R_2}{R_1}, \qquad R_{in} = R_1`,
    meaning: 'Closed-loop gain of the inverting op-amp configuration.',
    vars: [],
    assumptions: ['Ideal op-amp', 'Negative feedback closed'],
    interpretation: 'The − input is a virtual ground; input current $v_I/R_1$ is forced through $R_2$. Gain is a resistor ratio — precise and temperature-stable.',
    limitations: ['Finite A: $G = -\\frac{R_2/R_1}{1+(1+R_2/R_1)/A}$', 'Input resistance is only $R_1$'],
    mistakes: ['Dropping the sign', 'Claiming infinite input resistance'],
    related: ['noninv-gain', 'summer', 'integrator'],
    calc: {
      inputs: [
        { key: 'r1', label: 'R1 (kΩ)', unit: 'kΩ', def: 1 },
        { key: 'r2', label: 'R2 (kΩ)', unit: 'kΩ', def: 10 },
        { key: 'a', label: 'open-loop A', unit: '', def: 1e5 },
      ],
      compute: (v) => {
        const ideal = -v.r2 / v.r1;
        const real = -(v.r2 / v.r1) / (1 + (1 + v.r2 / v.r1) / v.a);
        return {
          steps: [
            { label: 'Ideal', value: `${ideal.toFixed(3)} V/V` },
            { label: 'With finite A', value: `${real.toFixed(4)} V/V` },
          ],
          result: `G ≈ ${real.toFixed(3)} V/V (error ${((real / ideal - 1) * 100).toFixed(3)}%)`,
        };
      },
    },
  },
  {
    id: 'noninv-gain', chapter: 'lec6', name: 'Non-inverting amplifier & follower',
    tex: r`G = 1 + \frac{R_2}{R_1}, \qquad R_{in} = \infty, \qquad \text{follower: } G = 1`,
    meaning: 'Closed-loop gain when the signal drives the + terminal.',
    vars: [],
    assumptions: ['Ideal op-amp, negative feedback'],
    interpretation: 'The feedback divider must reproduce $v_I$ at the − pin; output must be larger by the divider ratio. Gain ≥ 1 always.',
    limitations: ['Cannot attenuate'],
    mistakes: ['Writing $R_2/R_1$ without the +1'],
    related: ['inv-gain'],
  },
  {
    id: 'summer', chapter: 'lec6', name: 'Weighted summer',
    tex: r`v_O = -\left(\frac{R_f}{R_1}v_1 + \frac{R_f}{R_2}v_2 + \cdots\right)`,
    meaning: 'Sums several inputs with independent weights set by input resistors.',
    vars: [],
    assumptions: ['Ideal op-amp; all inputs into the virtual ground'],
    interpretation: 'The virtual ground isolates the sources — currents superpose without interacting.',
    limitations: ['All coefficients negative (cascade another inverter or use the non-inverting side for + signs)'],
    mistakes: ['Computing coefficients as $R_i/R_f$ (inverted)'],
    related: ['inv-gain', 'diff-amp-out'],
  },
  {
    id: 'diff-amp-out', chapter: 'lec6', name: 'Difference amplifier',
    tex: r`v_O = \frac{R_2}{R_1}(v_2 - v_1) \quad\text{iff}\quad \frac{R_4}{R_3} = \frac{R_2}{R_1}`,
    meaning: 'Amplifies the difference of two signals, rejecting their common component.',
    vars: [],
    assumptions: ['Ratio matching condition satisfied'],
    interpretation: 'Superposition of an inverting path (−R₂/R₁) and a divided non-inverting path; matching makes the magnitudes equal so common-mode cancels.',
    limitations: ['Input resistance modest; gain change requires changing matched pairs → instrumentation amp fixes both'],
    mistakes: ['Assuming rejection without checking the ratio condition'],
    related: ['inamp-gain', 'diff-decompose'],
  },
  {
    id: 'inamp-gain', chapter: 'lec6', name: 'Instrumentation amplifier',
    tex: r`v_O = \left(1+\frac{2R_2'}{R_1}\right)\frac{R_4}{R_3}(v_2-v_1)`,
    meaning: 'Two-stage differential amplifier: buffered inputs + difference stage.',
    vars: [{ sym: r`R_1`, name: 'single gain-setting resistor (shared)', unit: 'Ω' }],
    assumptions: ['Matched resistor pairs in both stages'],
    interpretation: 'Stage 1 gives huge $R_{in}$ and gain from ONE resistor; stage 2 subtracts. The standard front-end for sensors.',
    limitations: [],
    mistakes: ['Forgetting stage-1 gain applies to the differential signal only'],
    related: ['diff-amp-out'],
  },
  {
    id: 'integrator', chapter: 'lec6', name: 'Inverting (Miller) integrator',
    tex: r`\frac{V_o}{V_i} = -\frac{1}{sRC} \qquad v_O(t) = -\frac{1}{RC}\int_0^t v_I\,dt`,
    meaning: 'Output is the running integral of the input, scaled by −1/RC.',
    vars: [],
    assumptions: ['Ideal op-amp', 'Zero initial capacitor voltage'],
    interpretation: 'Magnitude falls −20 dB/dec through unity at $\\omega = 1/RC$; phase +90°(from the inversion −90°). Square wave in → triangle out.',
    limitations: ['Infinite DC gain → offset drift; practical designs shunt C with a large R'],
    mistakes: ['Dropping the minus sign', 'Forgetting initial conditions'],
    related: ['differentiator', 'inv-gain', 'miller-cap'],
  },
  {
    id: 'differentiator', chapter: 'lec6', name: 'Inverting differentiator',
    tex: r`\frac{V_o}{V_i} = -sRC \qquad v_O(t) = -RC\frac{dv_I}{dt}`,
    meaning: 'Output proportional to the rate of change of the input.',
    vars: [],
    assumptions: ['Ideal op-amp'],
    interpretation: 'Gain grows +20 dB/dec — it amplifies high-frequency noise, so raw differentiators are avoided.',
    limitations: ['Noise magnifier; stability issues'],
    mistakes: ['Swapping R and C roles vs the integrator'],
    related: ['integrator'],
  },

  // ================= Lecture 7 =================
  {
    id: 'filter-cutoff', chapter: 'lec7', name: 'Filter cutoff frequency',
    tex: r`f_{OH}\ \text{or}\ f_{OL} = \frac{1}{2\pi R_1 C_1}`,
    meaning: 'Corner of first-order LPF/HPF sections (and each section of higher orders).',
    vars: [],
    assumptions: ['First-order RC section'],
    interpretation: 'Same formula both ways: the RC position (series vs shunt) decides whether it is a low or high cutoff.',
    limitations: ['Cascaded identical sections shift the composite −3 dB point'],
    mistakes: ['Unit slips: kΩ·µF = ms, so f in kHz needs care'],
    related: ['corner-freq', 'active-gain'],
    calc: {
      inputs: [
        { key: 'r', label: 'R (kΩ)', unit: 'kΩ', def: 10 },
        { key: 'c', label: 'C (nF)', unit: 'nF', def: 100 },
      ],
      compute: (v) => ({ steps: [], result: `f = ${eng(1 / (2 * Math.PI * v.r * 1e3 * v.c * 1e-9), 'Hz')}` }),
    },
  },
  {
    id: 'active-gain', chapter: 'lec7', name: 'Active filter passband gain',
    tex: r`A_v = 1 + \frac{R_F}{R_G}`,
    meaning: 'The op-amp (non-inverting) gain applied within the passband.',
    vars: [],
    assumptions: ['Op-amp ideal in the band'],
    interpretation: 'The active part adds gain and buffering — sections can cascade without loading each other.',
    limitations: [],
    mistakes: ['Applying the gain outside the passband when sketching'],
    related: ['filter-cutoff', 'noninv-gain'],
  },
  {
    id: 'barkhausen', chapter: 'lec7', name: 'Barkhausen criterion',
    tex: r`|A\beta| = 1 \quad\text{and}\quad \angle A\beta = 0°\ \text{at exactly one } \omega_0`,
    meaning: 'The condition for sustained sinusoidal oscillation of a positive-feedback loop.',
    vars: [{ sym: r`A\beta`, name: 'loop gain', unit: '—' }],
    assumptions: ['Linear analysis of the loop'],
    interpretation: 'The returning signal must reinforce itself exactly. Startup uses $|A\\beta| \\gtrsim 1$; nonlinearity trims it to 1.',
    limitations: ['Says nothing about amplitude — that is set by the nonlinearity'],
    mistakes: ['"Loop gain must be large" — no, unity!', 'Allowing the condition at multiple frequencies'],
    related: ['wien-osc', 'phase-shift-osc'],
  },
  {
    id: 'phase-shift-osc', chapter: 'lec7', name: 'Phase-shift oscillator',
    tex: r`\omega_0 = \frac{1}{RC\sqrt6}, \qquad \left|\frac{R_f}{R}\right| > 29`,
    meaning: 'Inverting amp + 3-section RC ladder oscillator: frequency and startup condition.',
    vars: [],
    assumptions: ['Three identical RC sections', 'Ideal op-amp'],
    interpretation: 'Amp gives 180°, ladder gives 180° at $\\omega_0$ where its attenuation is 1/29 — the amp must make that back.',
    limitations: [],
    mistakes: ['Swapping the 29 with Wien\'s 3', 'Forgetting √6'],
    related: ['barkhausen', 'wien-osc'],
    calc: {
      inputs: [
        { key: 'r', label: 'R (kΩ)', unit: 'kΩ', def: 10 },
        { key: 'c', label: 'C (nF)', unit: 'nF', def: 0.433 },
      ],
      compute: (v) => ({
        steps: [{ label: 'ω₀ = 1/RC√6', value: eng(1 / (v.r * 1e3 * v.c * 1e-9 * Math.sqrt(6)), 'rad/s') }],
        result: `f₀ = ${eng(1 / (2 * Math.PI * v.r * 1e3 * v.c * 1e-9 * Math.sqrt(6)), 'Hz')}, need |R_f/R| > 29`,
      }),
    },
  },
  {
    id: 'wien-osc', chapter: 'lec7', name: 'Wien-bridge oscillator',
    tex: r`\omega_0 = \frac{1}{RC}, \qquad 1+\frac{R_2}{R_1} \ge 3 \iff R_2 \ge 2R_1`,
    meaning: 'Non-inverting amp + series/parallel RC network: frequency and startup condition.',
    vars: [],
    assumptions: ['Equal R and C in both arms'],
    interpretation: 'The network\'s β peaks at 1/3 with zero phase at $\\omega_0$ — so the amp needs exactly gain 3.',
    limitations: [],
    mistakes: ['Using 29 (that is the phase-shift number)'],
    related: ['barkhausen', 'phase-shift-osc'],
    calc: {
      inputs: [
        { key: 'r', label: 'R (kΩ)', unit: 'kΩ', def: 10 },
        { key: 'c', label: 'C (nF)', unit: 'nF', def: 16 },
      ],
      compute: (v) => ({ steps: [], result: `f₀ = ${eng(1 / (2 * Math.PI * v.r * 1e3 * v.c * 1e-9), 'Hz')}, need gain ≥ 3` }),
    },
  },
  {
    id: '555-astable-f', chapter: 'lec7', name: '555 astable timing',
    tex: r`T_{high} = 0.693(R_A+R_B)C, \quad T_{low} = 0.693R_BC, \quad f = \frac{1.44}{(R_A+2R_B)C}`,
    meaning: 'Free-running square-wave frequency of the 555 astable circuit.',
    vars: [],
    assumptions: ['Standard astable wiring (C charges via R_A+R_B, discharges via R_B)'],
    interpretation: '0.693 = ln 2: the time to charge between ⅓ and ⅔ of the rail is always RC·ln2. Derive, don\'t memorize.',
    limitations: ['Duty cycle locked above 50% without diode tricks'],
    mistakes: ['Forgetting the 2 in $R_A + 2R_B$'],
    related: ['555-duty', '555-mono'],
    calc: {
      inputs: [
        { key: 'ra', label: 'R_A (kΩ)', unit: 'kΩ', def: 20 },
        { key: 'rb', label: 'R_B (kΩ)', unit: 'kΩ', def: 80 },
        { key: 'c', label: 'C (nF)', unit: 'nF', def: 10 },
      ],
      compute: (v) => {
        const th = 0.693 * (v.ra + v.rb) * 1e3 * v.c * 1e-9;
        const tl = 0.693 * v.rb * 1e3 * v.c * 1e-9;
        return {
          steps: [
            { label: 'T_high', value: eng(th, 's') },
            { label: 'T_low', value: eng(tl, 's') },
          ],
          result: `f = ${eng(1 / (th + tl), 'Hz')}, duty = ${(100 * th / (th + tl)).toFixed(1)}%`,
        };
      },
    },
  },
  {
    id: '555-duty', chapter: 'lec7', name: '555 duty cycle',
    tex: r`D = \frac{T_{high}}{T} = \frac{R_A+R_B}{R_A+2R_B} > 50\%`,
    meaning: 'Fraction of the period spent HIGH.',
    vars: [],
    assumptions: ['Standard astable'],
    interpretation: 'Charging goes through both resistors, discharge through one → HIGH always lasts longer.',
    limitations: ['<50% needs a bypass diode across R_B'],
    mistakes: ['Designing for 25% with the plain circuit (impossible)'],
    related: ['555-astable-f'],
  },
  {
    id: '555-mono', chapter: 'lec7', name: '555 monostable pulse width',
    tex: r`T = RC\ln 3 \approx 1.1\,RC`,
    meaning: 'Width of the one-shot output pulse after a trigger.',
    vars: [],
    assumptions: ['C starts discharged; trigger shorter than T'],
    interpretation: 'C charges from 0 toward $V_{CC}$; the pulse ends at ⅔$V_{CC}$: $\\ln\\frac{1}{1-2/3} = \\ln 3$.',
    limitations: [],
    mistakes: ['Using 0.693 instead of 1.1'],
    related: ['555-astable-f'],
    calc: {
      inputs: [
        { key: 'r', label: 'R (kΩ)', unit: 'kΩ', def: 20 },
        { key: 'c', label: 'C (nF)', unit: 'nF', def: 12 },
      ],
      compute: (v) => ({ steps: [], result: `T = ${eng(1.1 * v.r * 1e3 * v.c * 1e-9, 's')}` }),
    },
  },
];

export const FORMULA_MAP: Record<string, Formula> = Object.fromEntries(FORMULAS.map((f) => [f.id, f]));
