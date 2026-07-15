import { RNG } from '../lib/rng';
import { eng, sig } from '../lib/format';
import type { GenQuestion, QStep, TopicId } from '../lib/types';

const r = String.raw;
const VT = 0.025;

let qCounter = 0;
function qid(): string {
  return `q${Date.now().toString(36)}${(qCounter++).toString(36)}`;
}

function step(prompt: string, answer: number, unit: string, hint: string, explanation: string, tolerance = 0.03, misconceptions?: QStep['misconceptions']): QStep {
  return { prompt, answer, unit, tolerance, hint, explanation, misconceptions };
}

// ---------------------------------------------------------------- MOSFET DC
function genMosfetDC(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  const kn = rng.pick([100, 200, 250, 400]); // µA/V²
  const wl = rng.pick([5, 8, 10, 16, 20, 32]);
  const vt = rng.pick([0.4, 0.5, 0.6, 0.7, 1.0]);

  if (d === 1) {
    // analysis: given VGS, VDS → VOV, region boundary, ID
    const vov = rng.pick([0.2, 0.25, 0.3, 0.4, 0.5]);
    const vgs = sig(vt + vov, 3);
    const sat = rng.bool(0.7);
    const vds = sat ? sig(vov + rng.pick([0.2, 0.5, 1.0]), 2) : sig(vov * rng.pick([0.4, 0.6]), 2);
    const idSat = 0.5 * kn * wl * vov * vov * 1e-6; // A (kn in µA/V² → result in µA → ×1e-6)
    const idTri = kn * wl * (vov * vds - vds * vds / 2) * 1e-6;
    const id = sat ? idSat : idTri;
    const intro = rng.pick([
      'An NMOS transistor operates with',
      'Consider an NMOS device with',
      'A MOSFET in a bias circuit has',
    ]);
    return {
      qid: qid(), topic: 'mosfet-dc', difficulty: d, marks: 6,
      title: 'MOSFET operating point',
      prompt: `${intro} $k_n'(W/L) = ${kn * wl / 1000}\\ \\text{mA/V}^2$, $V_t = ${vt}$ V, $V_{GS} = ${vgs}$ V and $V_{DS} = ${vds}$ V. Determine the region of operation and the drain current (neglect $\\lambda$).`,
      steps: [
        step('Compute the overdrive voltage $V_{OV}$ (V):', vov, 'V',
          r`$V_{OV} = V_{GS} - V_t$.`,
          r`$V_{OV} = ${vgs} - ${vt} = ${sig(vov, 3)}$ V. Since $V_{OV} > 0$ the transistor is ON.`),
        step('What is the *minimum* $V_{DS}$ for saturation (V)?', vov, 'V',
          'Saturation requires $v_{DS} \\ge v_{OV}$.',
          `The boundary is $V_{DS} = V_{OV} = ${sig(vov, 3)}$ V. Here $V_{DS} = ${vds}$ V → the device is in **${sat ? 'saturation' : 'triode'}**.`,
          0.02,
          [{ value: vt, tol: 0.02, msg: 'That is $V_t$ — the saturation boundary is the *overdrive* $V_{OV}$, not the threshold.' }]),
        step(`Compute $I_D$ in mA (use the ${sat ? 'saturation' : 'triode'} equation):`, id * 1000, 'mA',
          sat ? r`$I_D = \tfrac12 k_n'\tfrac{W}{L}V_{OV}^2$.` : r`$I_D = k_n'\tfrac{W}{L}\left(V_{OV}V_{DS} - \tfrac12 V_{DS}^2\right)$.`,
          sat
            ? r`$I_D = \tfrac12(${kn * wl / 1000})(${sig(vov, 3)})^2 = ${sig(id * 1000, 3)}$ mA.`
            : r`$I_D = (${kn * wl / 1000})\left[(${sig(vov, 3)})(${vds}) - \tfrac12(${vds})^2\right] = ${sig(id * 1000, 3)}$ mA. Using the saturation equation here would give ${sig(idSat * 1000, 3)} mA — wrong region, wrong answer.`,
          0.03,
          sat ? [{ value: idSat * 2000, tol: 0.03, msg: 'Looks like the ½ was dropped from the saturation equation.' }]
              : [{ value: idSat * 1000, tol: 0.03, msg: 'That is the *saturation* value — but $v_{DS} < v_{OV}$ puts the device in triode.' }]),
      ],
      takeaway: 'Region first, equation second. The verification inequality is not optional.',
    };
  }

  if (d === 2) {
    // design: choose RD for target ID, VD
    const vdd = rng.pick([1.8, 2.5, 3, 5]);
    const idMa = rng.pick([0.2, 0.4, 0.5, 0.8, 1]);
    const vov = Math.sqrt((2 * idMa * 1000) / (kn * wl));
    const vovR = sig(vov, 3);
    const vd = sig(vdd - rng.pick([1, 1.5, 2]) * 0.8, 2);
    const rd = (vdd - vd) / idMa; // kΩ
    return {
      qid: qid(), topic: 'mosfet-dc', difficulty: d, marks: 8,
      title: 'Bias design for a target Q-point',
      prompt: r`Design task (like Lecture 1, Ex. 1): an NMOS with $k_n'(W/L) = ${kn * wl / 1000}\ \text{mA/V}^2$, $V_t = ${vt}$ V, source grounded, drain resistor $R_D$ to $V_{DD} = ${vdd}$ V. Choose the gate voltage and $R_D$ so that $I_D = ${idMa}$ mA and $V_D = ${vd}$ V ($\lambda = 0$).`,
      steps: [
        step('Required overdrive $V_{OV}$ (V):', vovR, 'V',
          r`Invert the saturation equation: $V_{OV} = \sqrt{2I_D / (k_n' W/L)}$.`,
          r`$V_{OV} = \sqrt{\dfrac{2(${idMa})}{${kn * wl / 1000}}} = ${vovR}$ V.`),
        step('Required $V_{GS}$ (V):', sig(vt + vov, 3), 'V',
          r`$V_{GS} = V_t + V_{OV}$.`,
          r`$V_{GS} = ${vt} + ${vovR} = ${sig(vt + vov, 3)}$ V.`),
        step('$R_D$ in kΩ:', sig(rd, 3), 'kΩ',
          r`KVL: $R_D = (V_{DD}-V_D)/I_D$.`,
          r`$R_D = \dfrac{${vdd}-${vd}}{${idMa}\ \text{mA}} = ${sig(rd, 3)}$ kΩ. Check saturation: $V_{DS} = ${vd} \ge V_{OV} = ${vovR}$ ✓`),
      ],
      takeaway: 'Design runs the analysis equations backwards: current → overdrive → gate voltage → resistors.',
    };
  }

  // d === 3: dual-supply design with RS (lecture example 1 structure)
  const vddS = rng.pick([2.5, 3]);
  const idMa = rng.pick([0.2, 0.4, 0.5]);
  const vov = Math.sqrt((2 * idMa * 1000) / (kn * wl));
  const vovR = sig(vov, 3);
  const vgs = sig(vt + vov, 3);
  const vd = rng.pick([0.5, 1.0]);
  const rs = (-vgs + vddS) / idMa;
  const rd = (vddS - vd) / idMa;
  return {
    qid: qid(), topic: 'mosfet-dc', difficulty: d, marks: 10,
    title: 'Dual-supply bias design',
    prompt: r`(Lecture 1, Ex. 1 pattern) NMOS with gate grounded, $R_S$ from source to $-V_{SS} = -${vddS}$ V, $R_D$ from drain to $V_{DD} = +${vddS}$ V. Given $k_n'(W/L) = ${kn * wl / 1000}\ \text{mA/V}^2$, $V_t = ${vt}$ V, $\lambda=0$: choose $R_S$ and $R_D$ for $I_D = ${idMa}$ mA and $V_D = +${vd}$ V.`,
    steps: [
      step('Why is the device saturated? Enter $v_{GD}$ (V):', -vd, 'V',
        'Gate at 0, drain at $V_D$.',
        r`$v_{GD} = 0 - ${vd} = -${vd}$ V $< V_t$ → saturation guaranteed. One comparison, no arithmetic.`, 0.02),
      step('Required $V_{OV}$ (V):', vovR, 'V',
        r`$V_{OV} = \sqrt{2I_D/(k_n'W/L)}$.`,
        r`$V_{OV} = \sqrt{2(${idMa})/(${kn * wl / 1000})} = ${vovR}$ V.`),
      step('Source node voltage $V_S$ (V):', sig(-vgs, 3), 'V',
        r`$V_S = V_G - V_{GS} = 0 - (V_t + V_{OV})$.`,
        r`$V_{GS} = ${vgs}$ V, so $V_S = -${vgs}$ V.`,
        0.03,
        [{ value: vgs, tol: 0.02, msg: 'Sign: the source sits BELOW the grounded gate by $V_{GS}$.' }]),
      step('$R_S$ in kΩ:', sig(rs, 3), 'kΩ',
        r`$R_S = (V_S - (-V_{SS}))/I_D$.`,
        r`$R_S = \dfrac{-${vgs}+${vddS}}{${idMa}} = ${sig(rs, 3)}$ kΩ.`),
      step('$R_D$ in kΩ:', sig(rd, 3), 'kΩ',
        r`$R_D = (V_{DD}-V_D)/I_D$.`,
        r`$R_D = \dfrac{${vddS}-${vd}}{${idMa}} = ${sig(rd, 3)}$ kΩ.`),
    ],
    takeaway: 'The $v_{GD} \\le V_t$ check settles the region instantly when the gate is grounded.',
  };
}

// ---------------------------------------------------------------- BJT DC
function genBjtDC(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  const beta = rng.pick([50, 100, 150, 200]);
  const alpha = beta / (beta + 1);

  if (d <= 2) {
    const vcc = rng.pick([10, 12, 15]);
    const vb = rng.pick([3, 4, 5, 6]);
    const re = rng.pick([2, 3, 4.7]);
    const rc = rng.pick([3.3, 4.7, 5, 6.8]);
    const ve = sig(vb - 0.7, 3);
    const ie = ve / re;
    const ic = alpha * ie;
    const vc = vcc - ic * rc;
    const active = vc > vb - 0.4;
    return {
      qid: qid(), topic: 'bjt-dc', difficulty: d, marks: 8,
      title: 'BJT bias-point analysis',
      prompt: r`(Lecture 1, Ex. 5 pattern) An npn BJT has its base held at $V_B = ${vb}$ V by a stiff divider. $V_{CC} = ${vcc}$ V, $R_E = ${re}$ kΩ (emitter to ground), $R_C = ${rc}$ kΩ, $\beta = ${beta}$, $V_{BE} = 0.7$ V. Assume active mode and find the bias point${d === 2 ? ', then verify the assumption' : ''}.`,
      steps: [
        step('Emitter voltage $V_E$ (V):', ve, 'V',
          r`Active mode: $V_E = V_B - V_{BE}$.`,
          r`$V_E = ${vb} - 0.7 = ${ve}$ V.`),
        step('Emitter current $I_E$ (mA):', sig(ie, 3), 'mA',
          r`Ohm across $R_E$: $I_E = V_E/R_E$.`,
          r`$I_E = ${ve}/${re} = ${sig(ie, 3)}$ mA.`),
        step('Collector current $I_C$ (mA):', sig(ic, 3), 'mA',
          r`$I_C = \alpha I_E$ with $\alpha = \beta/(\beta+1) = ${sig(alpha, 4)}$.`,
          r`$I_C = ${sig(alpha, 4)} \times ${sig(ie, 3)} = ${sig(ic, 3)}$ mA.`,
          0.03,
          [{ value: ie, tol: 0.005, msg: 'You returned $I_E$. Close for large β, but the marker wants $I_C = \\alpha I_E$.' }]),
        step('Collector voltage $V_C$ (V):', sig(vc, 3), 'V',
          r`$V_C = V_{CC} - I_C R_C$.`,
          r`$V_C = ${vcc} - (${sig(ic, 3)})(${rc}) = ${sig(vc, 3)}$ V. Verification: $V_C ${active ? '>' : '<'} V_B - 0.4 = ${sig(vb - 0.4, 2)}$ V → ${active ? '**active confirmed** ✓' : '**assumption fails — the transistor is saturated!** Redo with $V_{CE} = 0.2$ V and check $I_C/I_B < \\beta$.'}`),
      ],
      takeaway: active
        ? 'The emitter side sets the current; the collector side only *positions* $V_C$. Verify at the end.'
        : 'When the active-mode answer puts $V_C$ below the base, the assumption broke — that IS the lesson.',
    };
  }

  // d === 3: design like Ex 4 with VBE shift
  const vcc = 15, vee = 15;
  const icT = rng.pick([2, 4, 5]);
  const vc = rng.pick([5, 6]);
  const rcK = (vcc - vc) / icT;
  const vbe = 0.7 + VT * Math.log(icT / 1);
  const ie = icT * (beta + 1) / beta;
  const reK = (-sig(vbe, 3) + vee) / ie;
  return {
    qid: qid(), topic: 'bjt-dc', difficulty: 3, marks: 10,
    title: 'BJT bias design with VBE correction',
    prompt: r`(Lecture 1, Ex. 4 pattern) β = ${beta}; the transistor shows $v_{BE} = 0.7$ V at $i_C = 1$ mA. Supplies ±15 V, base grounded, $R_C$ from +15 V to collector, $R_E$ from emitter to −15 V. Design for $I_C = ${icT}$ mA and $V_C = +${vc}$ V.`,
    steps: [
      step('$R_C$ in kΩ:', sig(rcK, 3), 'kΩ',
        r`$R_C = (V_{CC}-V_C)/I_C$.`,
        r`$R_C = (15-${vc})/${icT} = ${sig(rcK, 3)}$ kΩ.`),
      step(r`Actual $V_{BE}$ at $I_C = ${icT}$ mA (V):`, sig(vbe, 3), 'V',
        r`The exponential law: $V_{BE} = 0.7 + V_T\ln(I_C/1\,\text{mA})$.`,
        r`$V_{BE} = 0.7 + 0.025\ln(${icT}) = ${sig(vbe, 3)}$ V. A ${Math.round((vbe - 0.7) * 1000)} mV shift — small but this is exactly what the lecture example tests.`,
        0.01,
        [{ value: 0.7, tol: 0.004, msg: 'At higher current the junction needs more than 0.7 V: add $V_T\\ln(I_C/1\\,\\text{mA})$.' }]),
      step('Emitter current $I_E$ (mA):', sig(ie, 4), 'mA',
        r`$I_E = I_C(\beta+1)/\beta$.`,
        r`$I_E = ${icT}\times${beta + 1}/${beta} = ${sig(ie, 4)}$ mA.`),
      step('$R_E$ in kΩ:', sig(reK, 3), 'kΩ',
        r`$V_E = -V_{BE}$ (base grounded); $R_E = (V_E+15)/I_E$.`,
        r`$R_E = \dfrac{-${sig(vbe, 3)}+15}{${sig(ie, 4)}} = ${sig(reK, 3)}$ kΩ.`),
    ],
    takeaway: 'Design questions at this level expect the $V_T\\ln(I_2/I_1)$ correction — free marks if you remember it.',
  };
}

// ---------------------------------------------------------------- Small signal
function genSmallSignal(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  if (rng.bool()) {
    // MOS CS
    const idMa = rng.pick([0.25, 0.5, 1]);
    const vov = rng.pick([0.2, 0.25, 0.4]);
    const va = rng.pick([20, 40, 50]);
    const rd = rng.pick([5, 10, 15]);
    const rl = d >= 2 ? rng.pick([10, 15, 20]) : Infinity;
    const gm = 2 * idMa / vov; // mA/V
    const ro = va / idMa; // kΩ
    const rpar = 1 / (1 / ro + 1 / rd + (isFinite(rl) ? 1 / rl : 0));
    const av = -gm * rpar;
    return {
      qid: qid(), topic: 'small-signal', difficulty: d, marks: 8,
      title: 'CS amplifier small-signal analysis',
      prompt: r`(Lecture 1, Ex. 3 pattern) A common-source amplifier is biased at $I_D = ${idMa}$ mA with $V_{OV} = ${vov}$ V and $V_A = ${va}$ V. The drain resistor is $R_D = ${rd}$ kΩ${isFinite(rl) ? ` and the load is $R_L = ${rl}$ kΩ (coupling caps are shorts)` : ''}. Find the small-signal parameters and the voltage gain.`,
      steps: [
        step('$g_m$ (mA/V):', sig(gm, 3), 'mA/V',
          r`$g_m = 2I_D/V_{OV}$.`,
          r`$g_m = 2(${idMa})/${vov} = ${sig(gm, 3)}$ mA/V.`,
          0.03,
          [{ value: gm / 2, tol: 0.02, msg: 'Missing the factor 2: $g_m = 2I_D/V_{OV}$ for the square-law MOSFET.' }]),
        step('$r_o$ (kΩ):', sig(ro, 3), 'kΩ',
          r`$r_o = V_A/I_D$.`,
          r`$r_o = ${va}/${idMa} = ${sig(ro, 3)}$ kΩ.`),
        step('Total resistance at the drain node (kΩ):', sig(rpar, 3), 'kΩ',
          isFinite(rl) ? r`$r_o \parallel R_D \parallel R_L$.` : r`$r_o \parallel R_D$.`,
          r`Parallel combination $= ${sig(rpar, 3)}$ kΩ. Every resistance touching the output node counts.`),
        step('Voltage gain $A_v$ (V/V, include sign):', sig(av, 3), 'V/V',
          r`$A_v = -g_m R_{node}$.`,
          r`$A_v = -(${sig(gm, 3)})(${sig(rpar, 3)}) = ${sig(av, 3)}$ V/V. Negative: the CS stage inverts.`,
          0.03,
          [{ value: -av, tol: 0.02, msg: 'Magnitude right, sign wrong — the CS stage inverts. Physical chain: $v_{GS}\\uparrow → i_D\\uparrow → v_D\\downarrow$.' }]),
      ],
      takeaway: 'Gain = −gm × (everything at the drain node in parallel). Rin here is the gate bias network.',
    };
  }
  // BJT CE
  const icMa = rng.pick([0.5, 1, 2]);
  const beta = rng.pick([100, 150, 200]);
  const va = rng.pick([50, 100]);
  const rc = rng.pick([4.7, 5, 8]);
  const rsig = d === 3 ? rng.pick([5, 10]) : 0;
  const gm = icMa / VT / 1000; // A/V → we'll use mA/V = icMa/0.025
  const gmMa = icMa / 0.025;
  const rpi = beta / gmMa; // kΩ
  const ro = va / icMa;
  const rpar = 1 / (1 / ro + 1 / rc);
  const avCore = -gmMa * rpar;
  const divider = rsig > 0 ? rpi / (rpi + rsig) : 1;
  const av = avCore * divider;
  void gm;
  return {
    qid: qid(), topic: 'small-signal', difficulty: d, marks: 8,
    title: 'CE amplifier small-signal analysis',
    prompt: r`(Lecture 1, Ex. 8 pattern) A common-emitter stage is biased at $I_C = ${icMa}$ mA, $\beta = ${beta}$, $V_A = ${va}$ V, collector resistor $R_C = ${rc}$ kΩ${rsig ? `, driven from a source with $R_{sig} = ${rsig}$ kΩ` : ''}. Find $g_m$, $r_\pi$, and the voltage gain${rsig ? ' from the source' : ''}.`,
    steps: [
      step('$g_m$ (mA/V):', sig(gmMa, 3), 'mA/V',
        r`$g_m = I_C/V_T$, $V_T = 25$ mV.`,
        r`$g_m = ${icMa}/0.025 = ${sig(gmMa, 3)}$ mA/V.`),
      step('$r_\\pi$ (kΩ):', sig(rpi, 3), 'kΩ',
        r`$r_\pi = \beta/g_m$.`,
        r`$r_\pi = ${beta}/${sig(gmMa, 3)} = ${sig(rpi, 3)}$ kΩ.`,
        0.03,
        [{ value: beta * gmMa, tol: 0.03, msg: '$r_\\pi = \\beta/g_m$ (divide, don\'t multiply).' }]),
      ...(rsig ? [step('Input divider factor $r_\\pi/(r_\\pi+R_{sig})$:', sig(divider, 3), '',
        'The source resistance and $r_\\pi$ form a voltage divider before the junction.',
        r`Factor $= ${sig(rpi, 3)}/(${sig(rpi, 3)}+${rsig}) = ${sig(divider, 3)}$. The BJT's finite input resistance costs real gain.`)] : []),
      step('Overall voltage gain $A_v$ (V/V, include sign):', sig(av, 3), 'V/V',
        r`$A_v = ${rsig ? r`\frac{r_\pi}{r_\pi+R_{sig}}\cdot` : ''}(-g_m (r_o\parallel R_C))$.`,
        r`$A_v = ${rsig ? `${sig(divider, 3)}\\times` : ''}(-${sig(gmMa, 3)})(${sig(rpar, 3)}) = ${sig(av, 3)}$ V/V.`),
    ],
    takeaway: rsig ? 'With a source resistance, the input divider is where BJT stages lose gain.' : 'BJT small-signal: one bias current generates all four parameters.',
  };
}

// ---------------------------------------------------------------- Current mirrors
function genMirror(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  if (d === 1 && rng.bool()) {
    const wl1 = rng.pick([5, 10]);
    const mult = rng.pick([2, 3, 4, 0.5]);
    const wl2 = wl1 * mult;
    const iref = rng.pick([20, 50, 100]);
    return {
      qid: qid(), topic: 'current-mirrors', difficulty: 1, marks: 4,
      title: 'Mirror ratio',
      prompt: r`A MOS current mirror has $(W/L)_1 = ${wl1}$ (diode side) and $(W/L)_2 = ${wl2}$ (output side), with $I_{REF} = ${iref}\ \mu$A. Both devices saturated, matched, $\lambda = 0$.`,
      steps: [
        step('Nominal output current $I_O$ (µA):', iref * mult, 'µA',
          r`$I_O = I_{REF}\times (W/L)_2/(W/L)_1$.`,
          r`$I_O = ${iref}\times ${wl2}/${wl1} = ${iref * mult}\ \mu$A. Geometry sets the copy ratio.`,
          0.02,
          [{ value: iref / mult, tol: 0.02, msg: 'Ratio inverted — the OUTPUT device dimensions go on top.' }]),
      ],
      takeaway: 'The mirror multiplies by the ratio of aspect ratios — absolute parameters cancel.',
    };
  }
  if (d <= 2) {
    // MOS mirror design (lecture example)
    const vdd = rng.pick([3, 3.3, 5]);
    const iref = rng.pick([50, 100, 200]); // µA
    const kn = rng.pick([200, 250, 400]);
    const wl = rng.pick([10, 16, 20]);
    const vt = rng.pick([0.5, 0.7]);
    const vov = Math.sqrt(2 * iref / (kn * wl));
    const vgs = vt + vov;
    const rk = (vdd - vgs) / (iref / 1000); // kΩ
    const vaP = rng.pick([10, 20]);
    const L = 1;
    const ro = vaP * L / (iref * 1e-6) / 1e3; // kΩ
    const dio = 1 / ro * 1000; // µA per V
    return {
      qid: qid(), topic: 'current-mirrors', difficulty: d, marks: 10,
      title: 'MOS current-source design',
      prompt: r`(Lecture 2 example pattern) Design a basic MOS current source: $V_{DD} = ${vdd}$ V, target $I_O = I_{REF} = ${iref}\ \mu$A. Matched devices: $L = 1\ \mu$m, $W = ${wl}\ \mu$m, $V_t = ${vt}$ V, $k_n' = ${kn}\ \mu$A/V²${d === 2 ? `, $V_A' = ${vaP}$ V/µm` : ''}.`,
      steps: [
        step('$V_{OV}$ (V):', sig(vov, 3), 'V',
          r`$I_{REF} = \tfrac12 k_n'\tfrac{W}{L} V_{OV}^2$ → solve for $V_{OV}$.`,
          r`$V_{OV} = \sqrt{2(${iref})/(${kn}\cdot${wl})} = ${sig(vov, 3)}$ V.`),
        step('$V_{GS}$ (V):', sig(vgs, 3), 'V',
          r`$V_{GS} = V_t + V_{OV}$.`,
          r`$V_{GS} = ${vt} + ${sig(vov, 3)} = ${sig(vgs, 3)}$ V.`),
        step('Reference resistor $R$ (kΩ):', sig(rk, 3), 'kΩ',
          r`$R = (V_{DD}-V_{GS})/I_{REF}$.`,
          r`$R = (${vdd}-${sig(vgs, 3)})/${iref}\ \mu\text{A} = ${sig(rk, 3)}$ kΩ.`,
          0.03,
          [{ value: vdd / (iref / 1000), tol: 0.03, msg: 'The diode device drops $V_{GS}$ — subtract it from $V_{DD}$ first.' }]),
        step('Lowest usable output voltage $V_{O,min}$ (V):', sig(vov, 3), 'V',
          'Saturation of the output device.',
          r`$V_{O,min} = V_{OV} = ${sig(vov, 3)}$ V — the overdrive, NOT the full $V_{GS}$.`,
          0.02,
          [{ value: vgs, tol: 0.02, msg: 'Compliance is $V_{OV}$, not $V_{GS}$ — the most common mirror mistake.' }]),
        ...(d === 2 ? [
          step('Output resistance $R_O$ (kΩ):', sig(ro, 3), 'kΩ',
            r`$R_O = V_A/I_O$ with $V_A = V_A' L$.`,
            r`$V_A = ${vaP}\times1 = ${vaP}$ V → $R_O = ${vaP}/${iref}\ \mu\text{A} = ${sig(ro, 3)}$ kΩ.`),
          step('Change in $I_O$ for $\\Delta V_O = 1$ V (µA):', sig(dio, 3), 'µA',
            r`$\Delta I_O = \Delta V_O / R_O$.`,
            r`$\Delta I_O = 1/${sig(ro, 3)}\text{k} = ${sig(dio, 3)}\ \mu$A — the price of finite Early voltage.`),
        ] : []),
      ],
      takeaway: 'Design order: current → overdrive → V_GS → R. Compliance = V_OV. Stiffness = V_A/I_O.',
    };
  }
  // d3: BJT mirror with β error
  const beta = rng.pick([50, 100, 150]);
  const iref = rng.pick([0.5, 1, 2]);
  const n = rng.pick([1, 2, 3]);
  const io = iref / (1 + (n + 1) / beta);
  const va = rng.pick([50, 100]);
  const ro = va / io;
  const vcc = 5;
  const rk = (vcc - 0.7) / iref;
  return {
    qid: qid(), topic: 'current-mirrors', difficulty: 3, marks: 8,
    title: 'BJT mirror with finite β',
    prompt: r`(Lecture 2 pattern) A BJT current mirror uses matched transistors with $\beta = ${beta}$, $V_A = ${va}$ V, $V_{CC} = 5$ V and $I_{REF} = ${iref}$ mA.${n > 1 ? ` The diode device drives **${n} output transistors** (N-output mirror).` : ''} Find the output current, output resistance, and the reference resistor.`,
    steps: [
      step(`Output current of ${n > 1 ? 'each output' : 'the mirror'} $I_O$ (mA):`, sig(io, 4), 'mA',
        r`KCL at the diode node: $I_{REF} = I_C + ${n + 1}I_B$ → $I_O = I_{REF}/(1+${n + 1}/\beta)$.`,
        r`$I_O = ${iref}/(1+${n + 1}/${beta}) = ${sig(io, 4)}$ mA — ${sig((1 - io / iref) * 100, 2)}% low because ${n + 1} base currents are stolen from the reference.`,
        0.01,
        [{ value: iref, tol: 0.002, msg: 'Finite β matters here: the reference must also supply the base currents.' }]),
      step('Output resistance $R_O$ (kΩ):', sig(ro, 3), 'kΩ',
        r`$R_O = r_o = V_A/I_O$.`,
        r`$R_O = ${va}/${sig(io, 4)} = ${sig(ro, 3)}$ kΩ.`),
      step('Reference resistor $R$ (kΩ):', sig(rk, 3), 'kΩ',
        r`$R = (V_{CC}-V_{BE})/I_{REF}$.`,
        r`$R = (5-0.7)/${iref} = ${sig(rk, 3)}$ kΩ.`),
    ],
    takeaway: 'BJT mirror error = (N+1)/β. MOS mirrors have no such error — gates draw nothing.',
  };
}

// ---------------------------------------------------------------- Gain cell
function genGainCell(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  if (rng.bool()) {
    const va = rng.pick([10, 15, 20, 35]);
    const withLoad = d >= 2;
    const a0 = va / VT;
    return {
      qid: qid(), topic: 'gain-cell', difficulty: d, marks: withLoad ? 6 : 4,
      title: 'BJT gain cell',
      prompt: r`A CE gain cell uses a BJT with $V_A = ${va}$ V at room temperature ($V_T = 25$ mV)${withLoad ? ', loaded by a current source whose output resistance equals the transistor\'s own $r_o$' : ' with an **ideal** current-source load'}.`,
      steps: [
        step('Intrinsic gain $A_0$ (V/V):', sig(a0, 3), 'V/V',
          r`$A_0 = V_A/V_T$.`,
          r`$A_0 = ${va}/0.025 = ${sig(a0, 3)}$ V/V — independent of bias current, a technology constant.`),
        ...(withLoad ? [step('Actual gain magnitude with the mirror load (V/V):', sig(a0 / 2, 3), 'V/V',
          r`$|A_v| = g_m(r_{o1}\parallel r_{o2})$ with $r_{o1}=r_{o2}$.`,
          r`The parallel combination halves the resistance: $|A_v| = A_0/2 = ${sig(a0 / 2, 3)}$ V/V. A real load always eats gain.`,
          0.03,
          [{ value: a0, tol: 0.02, msg: 'The load\'s own $r_o$ is in parallel — the gain halves.' }])] : []),
      ],
      takeaway: 'BJT: $A_0 = V_A/V_T$, bias-free. Real active load → divide by 2 (equal Early voltages).',
    };
  }
  const vaP = rng.pick([5, 10, 20]);
  const L = rng.pick([0.4, 0.5, 1]);
  const vov = rng.pick([0.2, 0.25, 0.3]);
  const idU = rng.pick([50, 100, 200]);
  const gm = 2 * idU / vov / 1000; // mA/V
  const ro = vaP * L / (idU / 1000); // kΩ
  const a0 = gm * ro;
  return {
    qid: qid(), topic: 'gain-cell', difficulty: d, marks: 8,
    title: 'MOSFET gain cell',
    prompt: r`(Lecture 3 example pattern) A CS gain cell uses an NMOS with $L = ${L}\ \mu$m, $V_A' = ${vaP}$ V/µm, biased at $I_D = ${idU}\ \mu$A with $V_{OV} = ${vov}$ V. Ideal current-source load.`,
    steps: [
      step('$g_m$ (mA/V):', sig(gm, 3), 'mA/V',
        r`$g_m = 2I_D/V_{OV}$.`,
        r`$g_m = 2(${idU}\,\mu\text{A})/${vov} = ${sig(gm, 3)}$ mA/V.`),
      step('$r_o$ (kΩ):', sig(ro, 3), 'kΩ',
        r`$r_o = V_A/I_D$, $V_A = V_A'L = ${sig(vaP * L, 3)}$ V.`,
        r`$r_o = ${sig(vaP * L, 3)}/${idU}\,\mu\text{A} = ${sig(ro, 3)}$ kΩ.`),
      step('Intrinsic gain $A_0$ (V/V):', sig(a0, 3), 'V/V',
        r`$A_0 = g_m r_o$ (equivalently $2V_A/V_{OV}$).`,
        r`$A_0 = ${sig(gm, 3)} \times ${sig(ro, 3)} = ${sig(a0, 3)}$ V/V. Check: $2V_A/V_{OV} = 2(${sig(vaP * L, 3)})/${vov} = ${sig(2 * vaP * L / vov, 3)}$ ✓ — an order of magnitude below a BJT.`),
    ],
    takeaway: 'MOSFET $A_0 = 2V_A/V_{OV}$: raise it with longer L or lower overdrive — not with more current.',
  };
}

// ---------------------------------------------------------------- Cascode
function genCascode(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  const gm = rng.pick([0.5, 1, 2]); // mA/V
  const ro = rng.pick([20, 40, 50, 100]); // kΩ
  const gmro = gm * ro;
  const rout = gmro * ro; // kΩ
  const loadIdeal = d < 3;
  const rload = ro; // plain mirror load for d3
  const gain = loadIdeal ? gm * rout : gm * (1 / (1 / rout + 1 / rload));
  return {
    qid: qid(), topic: 'cascode', difficulty: d, marks: 8,
    title: 'Cascode amplifier',
    prompt: r`A MOS cascode uses two identical transistors with $g_m = ${gm}$ mA/V and $r_o = ${ro}$ kΩ. ${loadIdeal ? 'The load is an ideal current source.' : `The load is a **plain** (non-cascoded) mirror with output resistance $${ro}$ kΩ.`}`,
    steps: [
      step('Per-device intrinsic gain $g_m r_o$:', sig(gmro, 3), '',
        'Multiply (watch units: mA/V × kΩ = V/V).',
        r`$g_m r_o = ${gm}\times${ro} = ${sig(gmro, 3)}$.`),
      step('Cascode output resistance $R_{out}$ (kΩ):', sig(rout, 3), 'kΩ',
        r`$R_{out} \approx g_{m2}r_{o2}\cdot r_{o1}$ (impedance reflection).`,
        r`$R_{out} = ${sig(gmro, 3)}\times${ro} = ${sig(rout, 3)}$ kΩ — the CG device multiplies $r_{o1}$ by its intrinsic gain.`,
        0.03,
        [{ value: 2 * ro, tol: 0.05, msg: 'Resistances don\'t just add here — the cascode MULTIPLIES: $g_m r_o \\times r_o$.' }]),
      step(`Voltage gain magnitude (V/V):`, sig(gain, 3), 'V/V',
        loadIdeal ? r`$|A_v| = g_{m1}R_{out}$.` : r`$|A_v| = g_{m1}(R_{out} \parallel R_{load})$ — the weak side dominates.`,
        loadIdeal
          ? r`$|A_v| = ${gm}\times${sig(rout, 3)} = ${sig(gain, 3)}$ V/V $\approx A_0^2$.`
          : r`$R_{out}\parallel R_{load} = ${sig(1 / (1 / rout + 1 / rload), 3)}$ kΩ → $|A_v| = ${sig(gain, 3)}$ V/V. The plain mirror load throws the cascode advantage away — cascode the load too!`),
    ],
    takeaway: loadIdeal ? 'Cascode: two devices, gain ≈ A₀². Cost: one V_OV of headroom.' : 'A parallel combination is dominated by its smaller member — balance both sides.',
  };
}

// ---------------------------------------------------------------- Diff pair
function genDiffPair(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  if (d === 1 || (d === 2 && rng.bool())) {
    const iMa = rng.pick([0.4, 0.5, 0.8, 1]);
    const rc = rng.pick([5, 8, 10, 12]);
    const beta = rng.pick([100, 150]);
    const gm = (iMa / 2) / 0.025;
    const ad = gm * rc;
    const rid = 2 * beta / gm;
    return {
      qid: qid(), topic: 'diff-pair', difficulty: d, marks: 8,
      title: 'Differential pair small-signal',
      prompt: r`A BJT differential pair has tail current $I = ${iMa}$ mA, collector resistors $R_C = ${rc}$ kΩ, $\beta = ${beta}$. Output taken differentially. Find $g_m$ per device, $|A_d|$ and the differential input resistance.`,
      steps: [
        step('$g_m$ of each transistor (mA/V):', sig(gm, 3), 'mA/V',
          r`Each device carries $I/2$ at balance: $g_m = (I/2)/V_T$.`,
          r`$g_m = (${iMa}/2)/0.025 = ${sig(gm, 3)}$ mA/V.`,
          0.03,
          [{ value: 2 * gm, tol: 0.03, msg: 'You used the full tail current — each device carries only I/2.' }]),
        step('$|A_d|$ (V/V):', sig(ad, 3), 'V/V',
          r`$|A_d| = g_m R_C$ (differential output).`,
          r`$|A_d| = ${sig(gm, 3)}\times${rc} = ${sig(ad, 3)}$ V/V.`),
        step('Differential input resistance $R_{id}$ (kΩ):', sig(rid, 3), 'kΩ',
          r`$R_{id} = 2r_\pi$, $r_\pi = \beta/g_m$.`,
          r`$r_\pi = ${beta}/${sig(gm, 3)} = ${sig(beta / gm, 3)}$ kΩ → $R_{id} = ${sig(rid, 3)}$ kΩ (two junctions in series).`),
      ],
      takeaway: 'Everything follows from I/2: halve the tail current first, always.',
    };
  }
  if (d === 2) {
    // steering
    const vid = rng.pick([25, 50, 75, 100]); // mV
    const iMa = rng.pick([1, 2]);
    const ratio = Math.exp(vid / 25);
    const ie1 = iMa / (1 + Math.exp(-vid / 25));
    return {
      qid: qid(), topic: 'diff-pair', difficulty: 2, marks: 6,
      title: 'Current steering in the pair',
      prompt: r`A BJT differential pair with tail current $I = ${iMa}$ mA receives $v_{id} = ${vid}$ mV (at room temperature, $V_T = 25$ mV). How does the current divide?`,
      steps: [
        step('Current ratio $i_{E1}/i_{E2}$:', sig(ratio, 3), '',
          r`$i_{E1}/i_{E2} = e^{v_{id}/V_T}$.`,
          r`$e^{${vid}/25} = e^{${sig(vid / 25, 3)}} = ${sig(ratio, 3)}$.`),
        step('$i_{E1}$ (mA):', sig(ie1, 3), 'mA',
          r`$i_{E1} = I/(1+e^{-v_{id}/V_T})$.`,
          r`$i_{E1} = ${iMa}/(1+e^{-${sig(vid / 25, 3)}}) = ${sig(ie1, 3)}$ mA (${sig(100 * ie1 / iMa, 3)}% of the tail). At $v_{id} = 4V_T = 100$ mV the steering is essentially complete.`),
      ],
      takeaway: 'The exponential ratio makes the pair a mV-scale current switch — the heart of ECL.',
    };
  }
  // d3: CMRR
  const iMa = rng.pick([0.5, 1]);
  const rc = rng.pick([10, 12]);
  const ree = rng.pick([100, 200, 500]);
  const gm = (iMa / 2) / 0.025;
  const ad = gm * rc;
  const acm = rc / (2 * ree);
  const cmrr = ad / acm;
  const cmrrDb = 20 * Math.log10(cmrr);
  return {
    qid: qid(), topic: 'diff-pair', difficulty: 3, marks: 8,
    title: 'CMRR with a real tail source',
    prompt: r`A BJT pair has $I = ${iMa}$ mA, $R_C = ${rc}$ kΩ, and the tail current source has output resistance $R_{EE} = ${ree}$ kΩ. The output is taken **single-ended** (one collector).`,
    steps: [
      step('$|A_d|$ single-ended (V/V):', sig(ad / 2, 3), 'V/V',
        r`Single-ended output halves the differential gain: $|A_d| = \tfrac12 g_m R_C$.`,
        r`$g_m = ${sig(gm, 3)}$ mA/V → $|A_d| = \tfrac12(${sig(gm, 3)})(${rc}) = ${sig(ad / 2, 3)}$ V/V.`),
      step('$|A_{cm}|$ (V/V):', sig(acm, 4), 'V/V',
        r`$|A_{cm}| \approx R_C/(2R_{EE})$.`,
        r`$|A_{cm}| = ${rc}/(2\times${ree}) = ${sig(acm, 4)}$ — the common-mode signal wiggles the tail node through $R_{EE}$.`),
      step('CMRR in dB:', sig(cmrrDb, 3), 'dB',
        r`CMRR $= 20\log_{10}|A_d/A_{cm}|$.`,
        r`CMRR $= 20\log(${sig(ad / 2, 3)}/${sig(acm, 4)}) = ${sig(cmrrDb, 3)}$ dB. A stiffer tail source (cascode!) raises it directly.`),
    ],
    takeaway: 'CMRR is bought with tail-source output resistance — mirrors and cascodes again.',
  };
}

// ---------------------------------------------------------------- Multistage
function genMultistage(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  const vcc = rng.pick([10, 12, 15]);
  const vee = vcc;
  const rk = rng.pick([10, 14.3, 20]);
  const iref = (vcc + vee - 0.7) / rk;
  if (d === 1) {
    return {
      qid: qid(), topic: 'multistage', difficulty: 1, marks: 4,
      title: 'Bias chain reference current',
      prompt: r`In a multistage BJT op-amp with supplies ±${vcc} V, the bias chain is a resistor $R = ${rk}$ kΩ in series with a diode-connected transistor ($V_{BE} = 0.7$ V) across the two supplies.`,
      steps: [
        step('$I_{REF}$ (mA):', sig(iref, 3), 'mA',
          r`$I_{REF} = (V_{CC}+V_{EE}-V_{BE})/R$.`,
          r`$I_{REF} = (${vcc}+${vee}-0.7)/${rk} = ${sig(iref, 3)}$ mA. Every stage's bias current is a mirror-scaled copy of this number.`,
          0.03,
          [{ value: (vcc + vee) / rk, tol: 0.02, msg: 'The diode-connected transistor drops 0.7 V — subtract it.' }]),
      ],
      takeaway: 'Multistage DC analysis always starts here: find the golden current.',
    };
  }
  const gains = [rng.pick([20, 30, 40]), rng.pick([50, 80, 100]), 1];
  const total = gains[0] * gains[1] * gains[2];
  const db = 20 * Math.log10(total);
  if (d === 2) {
    return {
      qid: qid(), topic: 'multistage', difficulty: 2, marks: 6,
      title: 'Cascaded gain budget',
      prompt: r`A three-stage amplifier has stage gains $|A_1| = ${gains[0]}$ (diff input stage), $|A_2| = ${gains[1]}$ (gain stage), $|A_3| = ${gains[2]}$ (output follower).`,
      steps: [
        step('Overall gain (V/V):', total, 'V/V',
          'Cascaded gains multiply.',
          r`$|A| = ${gains[0]}\times${gains[1]}\times${gains[2]} = ${total}$ V/V.`),
        step('Overall gain (dB):', sig(db, 3), 'dB',
          r`$20\log_{10}$ of the product — or sum the stage dBs.`,
          r`$20\log(${total}) = ${sig(db, 3)}$ dB $= ${sig(20 * Math.log10(gains[0]), 3)} + ${sig(20 * Math.log10(gains[1]), 3)} + 0$ dB. Gains multiply; decibels add.`),
      ],
      takeaway: 'The follower contributes ≈0 dB but makes the gain *deliverable* into a load.',
    };
  }
  const currents = [iref, 2 * iref, iref, 4 * iref];
  const itot = currents.reduce((a, b) => a + b, 0);
  const p = (vcc + vee) * itot;
  return {
    qid: qid(), topic: 'multistage', difficulty: 3, marks: 8,
    title: 'Power dissipation of a multistage amplifier',
    prompt: r`(Lecture 4 example pattern) A multistage op-amp runs from ±${vcc} V. The bias chain carries $I_{REF} = ${sig(iref, 3)}$ mA; mirror-derived branches carry $2I_{REF}$, $I_{REF}$ and $4I_{REF}$ (all flowing supply-to-supply, no load current).`,
    steps: [
      step('Total supply current (mA):', sig(itot, 3), 'mA',
        'Sum ALL branches, including the reference chain itself.',
        r`$I_{tot} = (1+2+1+4)I_{REF} = 8\times${sig(iref, 3)} = ${sig(itot, 3)}$ mA.`),
      step('Power dissipated (mW):', sig(p, 3), 'mW',
        r`Each branch spans both supplies: $P = (V_{CC}+V_{EE})\,I_{tot}$.`,
        r`$P = ${vcc + vee}\times${sig(itot, 3)} = ${sig(p, 3)}$ mW. With zero signal and no load, all supplied power is dissipated in the circuit ($P_{dc} = P_{dissipated}$).`,
        0.03,
        [{ value: vcc * itot, tol: 0.03, msg: 'Branches span from $+V_{CC}$ to $-V_{EE}$: the voltage across them is the SUM of the supplies.' }]),
    ],
    takeaway: 'Power questions are bookkeeping: every branch × the full supply span it crosses.',
  };
}

// ---------------------------------------------------------------- dB & STC
function genDbStc(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  if (d === 1) {
    const kind = rng.pick(['p2', 'phalf', 'v10', 'vratio'] as const);
    if (kind === 'p2' || kind === 'phalf') {
      const po = kind === 'p2' ? rng.pick([2, 4, 8]) : 1;
      const pi = kind === 'p2' ? 1 : rng.pick([2, 4, 10]);
      const db = 10 * Math.log10(po / pi);
      return {
        qid: qid(), topic: 'db-stc', difficulty: 1, marks: 3,
        title: 'Power gain in dB',
        prompt: r`(Lecture 5 example pattern) An amplifier receives ${pi} W and delivers ${po} W.`,
        steps: [step('Power gain (dB):', sig(db, 3), 'dB',
          r`$10\log_{10}(P_o/P_i)$ — TEN log for power.`,
          r`$10\log(${po}/${pi}) = ${sig(db, 3)}$ dB.${po < pi ? ' Negative dB = attenuation.' : ''}`,
          0.03,
          [{ value: 2 * db, tol: 0.03, msg: 'That used 20log — power ratios take 10log.' }])],
        takeaway: 'Power → 10log. Voltage → 20log. −3 dB = half power.',
      };
    }
    const av = rng.pick([10, 100, 0.707, 2, 0.5]);
    const db = 20 * Math.log10(av);
    return {
      qid: qid(), topic: 'db-stc', difficulty: 1, marks: 3,
      title: 'Voltage gain in dB',
      prompt: r`An amplifier has $|v_o/v_i| = ${av}$.`,
      steps: [step('Voltage gain (dB):', sig(db, 3), 'dB',
        r`$20\log_{10}|A_v|$.`,
        r`$20\log(${av}) = ${sig(db, 3)}$ dB.`,
        0.03,
        [{ value: db / 2, tol: 0.03, msg: 'Voltage ratios take 20log (power goes as V²).' }])],
      takeaway: 'Know the landmarks: ×10 = 20 dB, ×2 ≈ 6 dB, 0.707 = −3 dB.',
    };
  }
  if (d === 2) {
    const rk = rng.pick([1, 2.2, 4.7, 10]);
    const cn = rng.pick([10, 22, 47, 100]);
    const fc = 1 / (2 * Math.PI * rk * 1e3 * cn * 1e-9);
    const mult = rng.pick([1, 2, 10]);
    void 0;
    const mag = 1 / Math.sqrt(1 + mult * mult);
    const magDb = 20 * Math.log10(mag);
    const ph = -Math.atan(mult) * 180 / Math.PI;
    return {
      qid: qid(), topic: 'db-stc', difficulty: 2, marks: 8,
      title: 'STC low-pass response',
      prompt: r`An RC low-pass has $R = ${rk}$ kΩ and $C = ${cn}$ nF. Evaluate the response at $\omega = ${mult}\,\omega_c$.`,
      steps: [
        step('Corner frequency $f_c$ (Hz):', sig(fc, 3), 'Hz',
          r`$f_c = 1/2\pi RC$.`,
          r`$f_c = 1/(2\pi\cdot${rk}\text{k}\cdot${cn}\text{n}) = ${eng(fc, 'Hz')}$.`),
        step(`Gain at $${mult}\\,\\omega_c$ (dB):`, sig(magDb, 3), 'dB',
          r`$|T| = 1/\sqrt{1+(\omega/\omega_c)^2}$, then 20log.`,
          r`$|T| = 1/\sqrt{1+${mult * mult}} = ${sig(mag, 3)}$ → $${sig(magDb, 3)}$ dB.${mult === 1 ? ' The famous −3 dB point.' : ''}`),
        step(`Phase at $${mult}\\,\\omega_c$ (degrees, include sign):`, sig(ph, 3), '°',
          r`$\angle T = -\tan^{-1}(\omega/\omega_c)$.`,
          r`$\angle T = -\tan^{-1}(${mult}) = ${sig(ph, 3)}°$. Landmarks: −45° at the corner, −90° a decade above.`),
      ],
      takeaway: 'One number (ω_c) fixes the entire first-order response.',
    };
  }
  const a1 = rng.pick([20, 26, 40]);
  const a2 = rng.pick([14, 20, 34]);
  const a3 = rng.pick([-3, -6, 0]);
  const tot = a1 + a2 + a3;
  const vv = Math.pow(10, tot / 20);
  return {
    qid: qid(), topic: 'db-stc', difficulty: 3, marks: 6,
    title: 'Cascade in decibels',
    prompt: r`Three cascaded stages measure $${a1}$ dB, $${a2}$ dB and $${a3}$ dB.`,
    steps: [
      step('Overall gain (dB):', tot, 'dB',
        'dB values of cascaded stages add.',
        r`$${a1}+${a2}+(${a3}) = ${tot}$ dB. This additivity is the reason dB exists.`),
      step('Overall gain (V/V):', sig(vv, 3), 'V/V',
        r`Invert: $|A| = 10^{dB/20}$.`,
        r`$|A| = 10^{${tot}/20} = ${sig(vv, 3)}$ V/V.`,
        0.03,
        [{ value: Math.pow(10, tot / 10), tol: 0.03, msg: 'Divide by 20 for voltage (10 is for power).' }]),
    ],
    takeaway: 'Multiply gains OR add dB — never mix the two mid-calculation.',
  };
}

// ---------------------------------------------------------------- Frequency response
function genFreqResponse(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  if (d === 1) {
    const gm = rng.pick([1, 1.2, 2, 4]);
    const cgs = rng.pick([30, 50, 80]);
    const cgd = rng.pick([5, 10]);
    const ft = gm * 1e-3 / (2 * Math.PI * (cgs + cgd) * 1e-15);
    return {
      qid: qid(), topic: 'freq-response', difficulty: 1, marks: 5,
      title: 'Unity-gain frequency',
      prompt: r`(Lecture 5 example pattern) A MOSFET has $g_m = ${gm}$ mA/V, $C_{gs} = ${cgs}$ fF, $C_{gd} = ${cgd}$ fF.`,
      steps: [
        step('$f_T$ (GHz):', sig(ft / 1e9, 3), 'GHz',
          r`$f_T = g_m / 2\pi(C_{gs}+C_{gd})$.`,
          r`$f_T = \dfrac{${gm}\times10^{-3}}{2\pi(${cgs + cgd}\times10^{-15})} = ${sig(ft / 1e9, 3)}$ GHz — the frequency where the device's short-circuit current gain hits 1.`,
          0.03,
          [{ value: ft / 1e9 * (cgs + cgd) / cgs, tol: 0.02, msg: 'Include BOTH capacitances: $C_{gs}+C_{gd}$.' }]),
      ],
      takeaway: 'fT is a device speed metric, not a circuit bandwidth.',
    };
  }
  if (d === 2) {
    const gm = rng.pick([1, 2]);
    const rl = rng.pick([10, 20]);
    const cgs = rng.pick([30, 50]);
    const cgd = rng.pick([2, 5]);
    const rsig = rng.pick([10, 20, 50]);
    const k = gm * rl;
    const cin = cgs + cgd * (1 + k);
    const fh = 1 / (2 * Math.PI * rsig * 1e3 * cin * 1e-15);
    return {
      qid: qid(), topic: 'freq-response', difficulty: 2, marks: 8,
      title: 'Miller effect & the CS bandwidth',
      prompt: r`A CS stage has $g_m = ${gm}$ mA/V, total drain-node resistance $R_L' = ${rl}$ kΩ, $C_{gs} = ${cgs}$ fF, $C_{gd} = ${cgd}$ fF, and is driven from $R_{sig} = ${rsig}$ kΩ (gate bias resistance ≫ $R_{sig}$).`,
      steps: [
        step('Midband gain magnitude $g_mR_L\'$:', sig(k, 3), '',
          'This is the K for Miller.',
          r`$K = ${gm}\times${rl} = ${sig(k, 3)}$.`),
        step('Total input capacitance $C_{in}$ (fF):', sig(cin, 3), 'fF',
          r`$C_{in} = C_{gs} + C_{gd}(1+K)$.`,
          r`$C_{in} = ${cgs} + ${cgd}(1+${sig(k, 3)}) = ${sig(cin, 3)}$ fF. The tiny $C_{gd}$ dominates once multiplied.`,
          0.03,
          [{ value: cgs + cgd, tol: 0.03, msg: 'The bridging $C_{gd}$ is Miller-multiplied by $(1+K)$ — that\'s the whole point.' }]),
        step('Upper 3-dB frequency $f_H$ (MHz):', sig(fh / 1e6, 3), 'MHz',
          r`Input pole: $f_H = 1/2\pi R_{sig}C_{in}$.`,
          r`$f_H = \dfrac{1}{2\pi(${rsig}\text{k})(${sig(cin, 3)}\text{f})} = ${sig(fh / 1e6, 3)}$ MHz.`),
      ],
      takeaway: 'High gain × bridging cap = low bandwidth. The gain-bandwidth conflict is structural.',
    };
  }
  // d3: fL by short-circuit time constants
  const c1 = rng.pick([1, 2.2]); // µF
  const c2 = rng.pick([0.47, 1]);
  const cs = rng.pick([4.7, 10]);
  const r1 = rng.pick([100, 200]); // kΩ
  const r2 = rng.pick([20, 30]);
  const rs = rng.pick([0.5, 1]);
  const w1 = 1 / (r1 * 1e3 * c1 * 1e-6);
  const w2 = 1 / (r2 * 1e3 * c2 * 1e-6);
  const w3 = 1 / (rs * 1e3 * cs * 1e-6);
  const fl = (w1 + w2 + w3) / (2 * Math.PI);
  return {
    qid: qid(), topic: 'freq-response', difficulty: 3, marks: 8,
    title: 'f_L by short-circuit time constants',
    prompt: r`A CS amplifier's low-band caps see these resistances (source killed, other caps shorted): $C_{C1} = ${c1}\ \mu$F sees $${r1}$ kΩ; $C_{C2} = ${c2}\ \mu$F sees $${r2}$ kΩ; $C_S = ${cs}\ \mu$F sees $${rs}$ kΩ. Estimate $f_L$.`,
    steps: [
      step('Pole frequency of $C_S$ alone (rad/s):', sig(w3, 3), 'rad/s',
        r`$\omega = 1/R C$.`,
        r`$\omega_{CS} = 1/(${rs}\text{k}\times${cs}\mu) = ${sig(w3, 3)}$ rad/s — the bypass cap, seeing the smallest resistance, dominates.`),
      step('$f_L$ estimate (Hz):', sig(fl, 3), 'Hz',
        r`$f_L \approx \frac{1}{2\pi}\sum 1/R_iC_i$.`,
        r`$f_L = \frac{${sig(w1, 3)}+${sig(w2, 3)}+${sig(w3, 3)}}{2\pi} = ${sig(fl, 3)}$ Hz. The sum is dominated by the highest pole.`,
        0.03,
        [{ value: sig((w1 + w2 + w3), 3), tol: 0.02, msg: 'That is ω in rad/s — divide by 2π for Hz.' }]),
    ],
    takeaway: 'For f_L: sum the pole frequencies (1/RC). For f_H: sum the time constants (RC). Never mix.',
  };
}

// ---------------------------------------------------------------- Op-amp basic
function genOpampBasic(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  const inverting = rng.bool();
  const r1 = rng.pick([1, 2, 5, 10]);
  const mult = rng.pick([2, 5, 10, 20]);
  const r2 = r1 * mult;
  if (inverting) {
    const vi = rng.pick([0.2, 0.5, 1]);
    const g = -r2 / r1;
    const vo = g * vi;
    const i1 = vi / r1;
    return {
      qid: qid(), topic: 'opamp-basic', difficulty: d, marks: d === 3 ? 10 : 7,
      title: 'Inverting amplifier',
      prompt: r`An inverting amplifier has $R_1 = ${r1}$ kΩ (input) and $R_2 = ${r2}$ kΩ (feedback); $v_I = ${vi}$ V. Ideal op-amp.`,
      steps: [
        step('Voltage at the − input (V):', 0, 'V',
          'What does negative feedback force?',
          'Virtual ground: feedback drives $v_- \\to v_+ = 0$. This is the key that unlocks the whole circuit.', 0.01),
        step('Current through $R_1$ (mA):', sig(i1, 3), 'mA',
          r`$i_1 = (v_I - 0)/R_1$.`,
          r`$i_1 = ${vi}/${r1} = ${sig(i1, 3)}$ mA — and ALL of it continues through $R_2$ (no current into the op-amp).`),
        step('Output voltage $v_O$ (V, include sign):', sig(vo, 3), 'V',
          r`$v_O = 0 - i_1R_2$.`,
          r`$v_O = -(${sig(i1, 3)})(${r2}) = ${sig(vo, 3)}$ V. Gain $= -R_2/R_1 = ${g}$.`,
          0.03,
          [{ value: -vo, tol: 0.02, msg: 'Sign! The inverting configuration inverts — current flows from input THROUGH the virtual ground to a falling output.' }]),
        ...(d === 3 ? [step('With finite open-loop gain $A = 10^4$, the real closed-loop gain magnitude is:', sig((r2 / r1) / (1 + (1 + r2 / r1) / 1e4), 4), 'V/V',
          r`$|G| = \dfrac{R_2/R_1}{1+(1+R_2/R_1)/A}$.`,
          r`$|G| = \dfrac{${mult}}{1+${1 + mult}/10^4} = ${sig((r2 / r1) / (1 + (1 + mult) / 1e4), 4)}$ — a ${sig(100 * (1 + mult) / 1e4, 2)}% error. Ideal analysis is excellent when $A \gg 1+|G|$.`)] : []),
      ],
      takeaway: 'Two golden rules + KCL at the virtual ground solve every op-amp circuit.',
    };
  }
  const vi = rng.pick([0.2, 0.5, 1]);
  const g = 1 + r2 / r1;
  return {
    qid: qid(), topic: 'opamp-basic', difficulty: d, marks: 6,
    title: 'Non-inverting amplifier',
    prompt: r`A non-inverting amplifier has $R_1 = ${r1}$ kΩ (to ground) and $R_2 = ${r2}$ kΩ (feedback); $v_I = ${vi}$ V at the + input. Ideal op-amp.`,
    steps: [
      step('Voltage at the − input (V):', vi, 'V',
        'Virtual short with the + input.',
        r`$v_- = v_+ = ${vi}$ V.`),
      step('Closed-loop gain:', sig(g, 3), 'V/V',
        r`$G = 1 + R_2/R_1$.`,
        r`$G = 1 + ${r2}/${r1} = ${sig(g, 3)}$ — positive, and never below 1.`,
        0.02,
        [{ value: r2 / r1, tol: 0.02, msg: 'Missing the "+1": the divider must REPRODUCE $v_I$, so $v_O$ exceeds it by $1+R_2/R_1$.' }]),
      step('Output voltage (V):', sig(g * vi, 3), 'V',
        r`$v_O = G\,v_I$.`,
        r`$v_O = ${sig(g, 3)}\times${vi} = ${sig(g * vi, 3)}$ V. Input resistance: infinite (signal enters the + pin directly).`),
    ],
    takeaway: 'Non-inverting: G = 1 + R₂/R₁, R_in = ∞. The follower is the R₂ = 0 special case.',
  };
}

// ---------------------------------------------------------------- Op-amp apps
function genOpampApps(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  const kind = d === 1 ? 'summer' : d === 2 ? rng.pick(['diff', 'summer'] as const) : rng.pick(['integrator', 'diff'] as const);
  if (kind === 'summer') {
    const a = rng.pick([1, 2, 4]);
    const b = rng.pick([0.5, 5, 10]);
    const rf = rng.pick([10, 20, 40]);
    return {
      qid: qid(), topic: 'opamp-apps', difficulty: d, marks: 6,
      title: 'Weighted summer design',
      prompt: r`(Lecture 6 example pattern) Design $v_O = -(${a}v_1 + ${b}v_2)$ using an inverting summer with $R_f = ${rf}$ kΩ.`,
      steps: [
        step('$R_1$ (kΩ):', sig(rf / a, 3), 'kΩ',
          r`Coefficient of $v_1$ is $R_f/R_1$.`,
          r`$R_1 = R_f/${a} = ${sig(rf / a, 3)}$ kΩ.`,
          0.02,
          [{ value: rf * a, tol: 0.02, msg: 'Coefficient $= R_f/R_i$ → $R_i = R_f/\\text{coeff}$ (divide, don\'t multiply).' }]),
        step('$R_2$ (kΩ):', sig(rf / b, 3), 'kΩ',
          r`Same rule for $v_2$.`,
          r`$R_2 = ${rf}/${b} = ${sig(rf / b, 3)}$ kΩ. Bigger coefficient ⇒ smaller input resistor (more current into the virtual ground).`),
      ],
      takeaway: 'The virtual ground makes each input independent: currents superpose.',
    };
  }
  if (kind === 'diff') {
    const ratio = rng.pick([5, 10, 20]);
    const v1 = rng.pick([1.0, 2.0]);
    const dv = rng.pick([0.05, 0.1, 0.2]);
    const v2 = sig(v1 + dv, 4);
    return {
      qid: qid(), topic: 'opamp-apps', difficulty: d, marks: 6,
      title: 'Difference amplifier',
      prompt: r`A difference amplifier has $R_2/R_1 = R_4/R_3 = ${ratio}$. Inputs: $v_1 = ${v1}$ V, $v_2 = ${v2}$ V (a small difference on a large pedestal).`,
      steps: [
        step('Differential input (V):', sig(dv, 3), 'V',
          r`$v_{id} = v_2 - v_1$.`,
          r`$v_{id} = ${v2}-${v1} = ${sig(dv, 3)}$ V.`),
        step('Output voltage (V):', sig(ratio * dv, 3), 'V',
          r`With matched ratios: $v_O = \frac{R_2}{R_1}(v_2-v_1)$ — the pedestal cancels.`,
          r`$v_O = ${ratio}\times${sig(dv, 3)} = ${sig(ratio * dv, 3)}$ V. The ${v1} V common-mode pedestal contributes nothing — *that* is the design's purpose.`,
          0.03,
          [{ value: ratio * v2, tol: 0.03, msg: 'The difference amp amplifies the DIFFERENCE, not $v_2$ alone — common mode cancels when the ratios match.' }]),
      ],
      takeaway: 'Matched ratios ⇒ pure difference amplification. Mismatch leaks common mode.',
    };
  }
  // integrator
  const rk = rng.pick([10, 20, 100]);
  const cn = rng.pick([10, 100]);
  const vin = rng.pick([0.5, 1, 2]);
  const tMs = rng.pick([1, 2, 5]);
  const rc = rk * 1e3 * cn * 1e-9; // s
  const vo = -(vin / rc) * (tMs / 1000);
  return {
    qid: qid(), topic: 'opamp-apps', difficulty: 3, marks: 7,
    title: 'Inverting integrator',
    prompt: r`A Miller integrator has $R = ${rk}$ kΩ, $C = ${cn}$ nF, zero initial charge. A constant $v_I = ${vin}$ V is applied for ${tMs} ms.`,
    steps: [
      step('Time constant $RC$ (ms):', sig(rc * 1000, 3), 'ms',
        'kΩ × nF = µs; scale up.',
        r`$RC = ${rk}\text{k}\times${cn}\text{n} = ${sig(rc * 1000, 3)}$ ms.`),
      step('Output after the pulse (V, include sign):', sig(vo, 3), 'V',
        r`$v_O = -\frac{1}{RC}\int v_I\,dt = -\frac{v_I\,t}{RC}$ for constant input.`,
        r`$v_O = -\dfrac{${vin}\times${tMs}\text{ms}}{${sig(rc * 1000, 3)}\text{ms}} = ${sig(vo, 3)}$ V. A constant in → a falling ramp out (inverted integral). Square wave in → triangle out.`,
        0.03,
        [{ value: -vo, tol: 0.02, msg: 'The Miller integrator inverts: positive input drives the output NEGATIVE.' }]),
    ],
    takeaway: 'Integrator output slope = −v_I/RC. Check the sign and the initial condition.',
  };
}

// ---------------------------------------------------------------- Filters
function genFilters(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  if (d === 1) {
    const lp = rng.bool();
    const rk = rng.pick([1.2, 2.1, 4.7, 10]);
    const cu = rng.pick([0.02, 0.05, 0.1]);
    const f = 1 / (2 * Math.PI * rk * 1e3 * cu * 1e-6);
    return {
      qid: qid(), topic: 'filters', difficulty: 1, marks: 4,
      title: `First-order ${lp ? 'low' : 'high'}-pass filter`,
      prompt: r`(Lecture 7 example pattern) A first-order ${lp ? 'low-pass' : 'high-pass'} filter uses $R_1 = ${rk}$ kΩ and $C_1 = ${cu}\ \mu$F.`,
      steps: [
        step(`Cutoff frequency $f_{${lp ? 'OH' : 'OL'}}$ (Hz):`, sig(f, 3), 'Hz',
          r`$f = 1/2\pi R_1C_1$.`,
          r`$f = \dfrac{1}{2\pi(${rk}\text{k})(${cu}\mu)} = ${eng(f, 'Hz')}$. ${lp ? 'Passes below, −20 dB/dec above.' : 'Passes above, −20 dB/dec below.'}`,
          0.03,
          [{ value: f * 2 * Math.PI, tol: 0.02, msg: 'That is ω (rad/s) — divide by 2π for Hz.' }]),
      ],
      takeaway: 'One formula, two filters — the RC position picks the passband side.',
    };
  }
  if (d === 2) {
    const rk = rng.pick([2.1, 4.7]);
    const cu = rng.pick([0.05, 0.1]);
    const rf = rng.pick([30, 50]);
    const rg = rng.pick([10]);
    const f = 1 / (2 * Math.PI * rk * 1e3 * cu * 1e-6);
    const g = 1 + rf / rg;
    return {
      qid: qid(), topic: 'filters', difficulty: 2, marks: 6,
      title: 'Active high-pass filter',
      prompt: r`(Lecture 7 example pattern) An active HPF: $R_1 = R_2 = ${rk}$ kΩ, $C_1 = C_2 = ${cu}\ \mu$F (two sections), op-amp gain set by $R_F = ${rf}$ kΩ, $R_G = ${rg}$ kΩ.`,
      steps: [
        step('Cutoff $f_{OL}$ (Hz):', sig(f, 3), 'Hz',
          r`Per section: $1/2\pi RC$.`,
          r`$f_{OL} = ${eng(f, 'Hz')}$. Second-order → −40 dB/dec below the cutoff.`),
        step('Passband gain (V/V):', g, 'V/V',
          r`$A_v = 1 + R_F/R_G$.`,
          r`$A_v = 1 + ${rf}/${rg} = ${g}$ (${sig(20 * Math.log10(g), 3)} dB).`),
      ],
      takeaway: 'Active filters = RC corner + non-inverting gain + buffering between sections.',
    };
  }
  const r1 = 10, c1 = rng.pick([0.1, 0.05]);
  const c2 = rng.pick([0.002, 0.001]);
  const fol = 1 / (2 * Math.PI * r1 * 1e3 * c1 * 1e-6);
  const foh = 1 / (2 * Math.PI * r1 * 1e3 * c2 * 1e-6);
  return {
    qid: qid(), topic: 'filters', difficulty: 3, marks: 8,
    title: 'Band-pass filter design',
    prompt: r`(Lecture 7 example pattern) A BPF cascades a HPF ($R_1 = ${r1}$ kΩ, $C_1 = ${c1}\ \mu$F) into a LPF ($R_2 = ${r1}$ kΩ, $C_2 = ${c2}\ \mu$F).`,
    steps: [
      step('Lower cutoff $f_{OL}$ (Hz):', sig(fol, 3), 'Hz',
        'Set by the HPF section.',
        r`$f_{OL} = 1/2\pi(${r1}\text{k})(${c1}\mu) = ${eng(fol, 'Hz')}$.`),
      step('Upper cutoff $f_{OH}$ (Hz):', sig(foh, 3), 'Hz',
        'Set by the LPF section.',
        r`$f_{OH} = 1/2\pi(${r1}\text{k})(${c2}\mu) = ${eng(foh, 'Hz')}$.`,
        0.03,
        [{ value: fol, tol: 0.02, msg: 'That is the HPF corner — the UPPER edge comes from the LPF section (smaller C → higher f).' }]),
      step('Bandwidth (Hz):', sig(foh - fol, 3), 'Hz',
        r`$BW = f_{OH} - f_{OL}$.`,
        r`$BW = ${eng(foh - fol, 'Hz')}$. Note the smaller capacitor gives the higher corner.`),
    ],
    takeaway: 'BPF = HPF (low edge) + LPF (high edge). Keep the corners well apart or they interact.',
  };
}

// ---------------------------------------------------------------- Oscillators
function genOsc(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  if (d === 1) {
    const a = rng.pick([1e4, 1e5]);
    const r1 = rng.pick([1.8, 9]);
    const r2 = 0.2;
    const beta = r2 / (r1 + r2);
    const af = a / (1 + a * beta);
    return {
      qid: qid(), topic: 'oscillators', difficulty: 1, marks: 5,
      title: 'Negative feedback gain',
      prompt: r`(Lecture 7 example pattern) An op-amp with open-loop gain $A = 10^{${Math.log10(a)}}$ uses a feedback divider $R_1 = ${r1}$ kΩ, $R_2 = ${r2}$ kΩ (β taken from the divider $R_2/(R_1+R_2)$), in negative feedback.`,
      steps: [
        step('Feedback factor β:', sig(beta, 4), '',
          r`$\beta = R_2/(R_1+R_2)$.`,
          r`$\beta = ${r2}/(${r1}+${r2}) = ${sig(beta, 4)}$.`),
        step('Closed-loop gain $A_f$:', sig(af, 4), 'V/V',
          r`$A_f = A/(1+A\beta)$.`,
          r`$A_f = ${a}/(1+${a}\times${sig(beta, 4)}) = ${sig(af, 4)} \approx 1/\beta = ${sig(1 / beta, 4)}$. Huge loop gain ⇒ the closed-loop gain depends only on the resistors.`),
      ],
      takeaway: 'Negative feedback trades raw gain for precision: A_f → 1/β.',
    };
  }
  if (rng.bool()) {
    const rk = rng.pick([4.7, 10, 22]);
    const target = rng.pick([1, 10, 15]); // kHz
    const c = 1 / (2 * Math.PI * Math.sqrt(6) * rk * 1e3 * target * 1e3);
    return {
      qid: qid(), topic: 'oscillators', difficulty: d, marks: 8,
      title: 'Phase-shift oscillator design',
      prompt: r`(Lecture 7 example pattern) Design a phase-shift oscillator (inverting amp + 3-section RC ladder) with $R = ${rk}$ kΩ for oscillation at ${target} kHz.`,
      steps: [
        step('Required C (nF):', sig(c * 1e9, 3), 'nF',
          r`$f_0 = \dfrac{1}{2\pi RC\sqrt6}$ → solve for C.`,
          r`$C = \dfrac{1}{2\pi\sqrt6\,(${rk}\text{k})(${target}\text{kHz})} = ${eng(c, 'F')}$.`,
          0.03,
          [{ value: c * 1e9 * Math.sqrt(6), tol: 0.03, msg: 'Don\'t drop the √6 — it comes from the third-order ladder\'s 180° point.' }]),
        step('Minimum $|R_f/R|$ for startup:', 29, '',
          'The ladder attenuates by 1/29 at $f_0$.',
          r`$\beta(f_0) = -1/29$, so the inverting amp must supply $|A| > 29$ — Barkhausen magnitude condition (with margin for startup).`, 0.01),
      ],
      takeaway: 'Every oscillator answer has two halves: the frequency AND the startup gain condition.',
    };
  }
  const rk = rng.pick([10, 16]);
  const cn = rng.pick([10, 16]);
  const f0 = 1 / (2 * Math.PI * rk * 1e3 * cn * 1e-9);
  return {
    qid: qid(), topic: 'oscillators', difficulty: d, marks: 7,
    title: 'Wien-bridge oscillator',
    prompt: r`A Wien-bridge oscillator uses $R = ${rk}$ kΩ and $C = ${cn}$ nF in both arms; the amplifier is non-inverting with gain $1 + R_2/R_1$.`,
    steps: [
      step('Oscillation frequency $f_0$ (Hz):', sig(f0, 3), 'Hz',
        r`$\omega_0 = 1/RC$.`,
        r`$f_0 = \dfrac{1}{2\pi(${rk}\text{k})(${cn}\text{n})} = ${eng(f0, 'Hz')}$.`),
      step('Minimum amplifier gain for oscillation:', 3, '',
        r`The Wien network's β peaks at 1/3 with zero phase.`,
        r`Gain $\ge 3$, i.e. $R_2 \ge 2R_1$. (29 belongs to the phase-shift oscillator — don't swap them!)`, 0.01,
        [{ value: 29, tol: 0.01, msg: '29 is the phase-shift ladder number. Wien needs only 3.' }]),
    ],
    takeaway: 'Wien: "gain 3 at 1/RC". Phase-shift: "gain 29 at 1/RC√6".',
  };
}

// ---------------------------------------------------------------- 555 timer
function gen555(rng: RNG, d: 1 | 2 | 3): GenQuestion {
  if (d === 1) {
    const ra = rng.pick([10, 20, 47]);
    const rb = rng.pick([47, 80, 100]);
    const cn = rng.pick([10, 22, 100]);
    const th = 0.693 * (ra + rb) * 1e3 * cn * 1e-9;
    const tl = 0.693 * rb * 1e3 * cn * 1e-9;
    const f = 1 / (th + tl);
    const duty = th / (th + tl) * 100;
    return {
      qid: qid(), topic: 'timer-555', difficulty: 1, marks: 8,
      title: '555 astable analysis',
      prompt: r`(Lecture 7 example pattern) A 555 astable has $R_A = ${ra}$ kΩ, $R_B = ${rb}$ kΩ, $C = ${cn}$ nF.`,
      steps: [
        step('$T_{high}$ (µs):', sig(th * 1e6, 3), 'µs',
          r`$T_{high} = 0.693(R_A+R_B)C$ — charging path through both resistors.`,
          r`$T_{high} = 0.693(${ra + rb}\text{k})(${cn}\text{n}) = ${eng(th, 's')}$.`),
        step('$T_{low}$ (µs):', sig(tl * 1e6, 3), 'µs',
          r`$T_{low} = 0.693R_BC$ — discharge through $R_B$ only.`,
          r`$T_{low} = 0.693(${rb}\text{k})(${cn}\text{n}) = ${eng(tl, 's')}$.`),
        step('Frequency (Hz):', sig(f, 3), 'Hz',
          r`$f = 1/(T_{high}+T_{low}) = 1.44/((R_A+2R_B)C)$.`,
          r`$f = ${eng(f, 'Hz')}$.`,
          0.03,
          [{ value: 1.44 / ((ra + rb) * 1e3 * cn * 1e-9), tol: 0.03, msg: 'The denominator is $R_A + 2R_B$ (discharge counts $R_B$ again).' }]),
        step('Duty cycle (%):', sig(duty, 3), '%',
          r`$D = T_{high}/T$.`,
          r`$D = ${sig(duty, 3)}\%$ — always above 50% for the plain astable.`),
      ],
      takeaway: 'Charge through R_A+R_B, discharge through R_B: that asymmetry generates every 555 formula.',
    };
  }
  if (d === 2) {
    const rk = rng.pick([10, 20, 47]);
    const cn = rng.pick([10, 12, 22]);
    const t = 1.1 * rk * 1e3 * cn * 1e-9;
    return {
      qid: qid(), topic: 'timer-555', difficulty: 2, marks: 5,
      title: '555 monostable',
      prompt: r`(Lecture 7 example pattern) A 555 monostable uses $R = ${rk}$ kΩ and $C = ${cn}$ nF. A short trigger pulse arrives at pin 2.`,
      steps: [
        step('Output pulse width $T$ (µs):', sig(t * 1e6, 3), 'µs',
          r`$T = 1.1RC$ ($= RC\ln3$: charging 0 → ⅔$V_{CC}$).`,
          r`$T = 1.1(${rk}\text{k})(${cn}\text{n}) = ${eng(t, 's')}$.`,
          0.03,
          [{ value: 0.693 * rk * 1e3 * cn * 1e-9 * 1e6, tol: 0.03, msg: '0.693 is the astable constant (⅓→⅔). The monostable charges 0→⅔: ln 3 ≈ 1.1.' }]),
      ],
      takeaway: 'ln 3 ≈ 1.1 because the capacitor starts EMPTY in the monostable.',
    };
  }
  // design
  const fk = rng.pick([10, 50, 100]); // kHz
  const duty = rng.pick([60, 75]) / 100;
  const cn = 1; // nF
  const T = 1 / (fk * 1e3);
  const th = duty * T, tl = (1 - duty) * T;
  const rb = tl / (0.693 * cn * 1e-9) / 1e3; // kΩ
  const rab = th / (0.693 * cn * 1e-9) / 1e3;
  const ra = rab - rb;
  return {
    qid: qid(), topic: 'timer-555', difficulty: 3, marks: 10,
    title: '555 astable design',
    prompt: r`(Lecture 7 design example pattern) Design a 555 astable for $f = ${fk}$ kHz with duty cycle ${duty * 100}%. Use $C = 1$ nF. Find $R_A$ and $R_B$.`,
    steps: [
      step('$T_{high}$ (µs):', sig(th * 1e6, 3), 'µs',
        r`$T = 1/f$; $T_{high} = D\cdot T$.`,
        r`$T = ${sig(T * 1e6, 3)}\ \mu$s → $T_{high} = ${sig(th * 1e6, 3)}\ \mu$s.`),
      step('$T_{low}$ (µs):', sig(tl * 1e6, 3), 'µs',
        r`$T_{low} = (1-D)T$.`,
        r`$T_{low} = ${sig(tl * 1e6, 3)}\ \mu$s.`),
      step('$R_B$ (kΩ):', sig(rb, 3), 'kΩ',
        r`From $T_{low} = 0.693R_BC$ (Eq. 2).`,
        r`$R_B = \dfrac{${sig(tl * 1e6, 3)}\mu}{0.693\times1\text{n}} = ${sig(rb, 3)}$ kΩ.`),
      step('$R_A$ (kΩ):', sig(ra, 3), 'kΩ',
        r`From $T_{high} = 0.693(R_A+R_B)C$ (Eq. 1), subtract $R_B$.`,
        r`$R_A + R_B = ${sig(rab, 3)}$ kΩ → $R_A = ${sig(ra, 3)}$ kΩ. Sanity: duty $= (R_A+R_B)/(R_A+2R_B) = ${sig((ra + rb) / (ra + 2 * rb), 3)}$ ✓`,
        0.03,
        [{ value: rab, tol: 0.03, msg: 'That is $R_A + R_B$ — subtract $R_B$ to isolate $R_A$.' }]),
    ],
    takeaway: 'Write the two timing equations first (the lecture labels them Eq 1, Eq 2), then solve.',
  };
}

// ---------------------------------------------------------------- registry
export const GENERATORS: Record<TopicId, (rng: RNG, d: 1 | 2 | 3) => GenQuestion> = {
  'mosfet-dc': genMosfetDC,
  'bjt-dc': genBjtDC,
  'small-signal': genSmallSignal,
  'current-mirrors': genMirror,
  'gain-cell': genGainCell,
  'cascode': genCascode,
  'diff-pair': genDiffPair,
  'multistage': genMultistage,
  'db-stc': genDbStc,
  'freq-response': genFreqResponse,
  'opamp-basic': genOpampBasic,
  'opamp-apps': genOpampApps,
  'filters': genFilters,
  'oscillators': genOsc,
  'timer-555': gen555,
};

export function generate(topic: TopicId, difficulty: 1 | 2 | 3, seed?: number): GenQuestion {
  const rng = new RNG(seed);
  return GENERATORS[topic](rng, difficulty);
}
