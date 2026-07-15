// Socratic dialogue scripts. Each stage asks a question; the tutor accepts an
// answer when it matches enough keywords, offers escalating hints, and only
// reveals when the student is stuck. This is a rule-based tutor — it grades
// your *reasoning keywords*, so answer in your own words.

export interface Stage {
  ask: string; // md
  keywords: string[][]; // groups; at least `need` groups must be matched (a group matches if any word in it appears)
  need: number;
  hints: string[];
  reveal: string;
  praise: string;
}

export interface Dialogue {
  id: string;
  title: string;
  chapter: string;
  opener: string;
  stages: Stage[];
  closing: string;
}

export const DIALOGUES: Dialogue[] = [
  {
    id: 'why-saturation',
    title: 'Why do amplifiers live in saturation?',
    chapter: 'lec1',
    opener: 'Let\'s dig into a question most students memorize instead of understanding: why must a MOSFET amplifier operate in saturation? No formulas until we need them.',
    stages: [
      {
        ask: 'First, physically: what happens to the channel at the drain end when $v_{DS}$ reaches $v_{OV}$?',
        keywords: [['pinch', 'pinches', 'pinch-off', 'pinched'], ['channel'], ['drain']],
        need: 2,
        hints: ['Think about the local voltage between gate and channel at the drain end. What does it fall to?', 'The local overdrive at the drain end is $v_{GS} - v_{DS} - V_t$. What happens when that hits zero?'],
        reveal: 'The channel **pinches off** at the drain end: the local gate-to-channel voltage there drops to $V_t$, so the inversion layer vanishes at that point.',
        praise: 'Exactly — pinch-off at the drain end.',
      },
      {
        ask: 'Good. So after pinch-off, why does the current stop depending on $v_{DS}$? Where does the extra drain voltage go?',
        keywords: [['depletion', 'pinched', 'gap', 'short region'], ['drops', 'falls', 'across', 'absorbed'], ['constant', 'same', 'saturat', 'independent', 'unchanged']],
        need: 2,
        hints: ['The channel still delivers carriers to the pinch-off point. What is between that point and the drain?', 'The extra $v_{DS}$ appears across a very short depleted region — does that change how much charge the rest of the channel carries?'],
        reveal: 'The extra voltage drops across the short depleted gap near the drain. The rest of the channel still sees the same end-to-end conditions, so it delivers the **same current** — $i_D$ saturates.',
        praise: 'Right — the channel is "blind" to the drain once pinched off.',
      },
      {
        ask: 'Now the payoff. An amplifier converts a gate-voltage wiggle into an output. Why is a drain-independent current *exactly* what an amplifier wants?',
        keywords: [['current source', 'vccs', 'controlled source'], ['gate', 'input', 'vgs'], ['output', 'load', 'resistance', 'gain']],
        need: 2,
        hints: ['If $i_D$ depended strongly on $v_{DS}$, what would happen when the output node swings?', 'We want output = f(input) only. Saturation makes the transistor a voltage-controlled ______?'],
        reveal: 'In saturation the device is a **voltage-controlled current source**: the gate alone sets the current, the swinging output can\'t corrupt it. Push that current through a load resistance and you get gain $-g_m R$ — clean amplification. In triode the output would modulate its own current — distortion and low gain.',
        praise: 'That is the whole story: saturation = current source = clean gain.',
      },
    ],
    closing: 'You just derived the design rule everyone else memorizes: **bias in saturation, verify $v_{DS} \\ge v_{OV}$**. The same logic explains the BJT active mode: reverse-biased CBJ = collector-independent current.',
  },
  {
    id: 'why-mirror',
    title: 'Why current mirrors instead of resistors?',
    chapter: 'lec2',
    opener: 'Your phone works at −20 °C in Finland and +50 °C in Saudi Arabia. Let\'s figure out why that fact kills resistor biasing on chips.',
    stages: [
      {
        ask: 'A voltage divider fixes $V_{BE}$ of a CE stage. The temperature rises 40 °C. What happens to $I_C$ and why?',
        keywords: [['increase', 'rises', 'changes', 'drift', 'grows', 'exponential'], ['is', 'saturation current', 'vt', 'thermal', 'temperature']],
        need: 2,
        hints: ['Write $I_C = I_S e^{V_{BE}/V_T}$. Which parameters in there move with temperature?', 'Both $I_S$ and $V_T = kT/q$ are temperature-dependent. With $V_{BE}$ pinned, does $I_C$ stay put?'],
        reveal: '$I_C = I_S e^{V_{BE}/V_T}$ with **both** $I_S$ and $V_T$ strongly temperature-dependent. Pinning $V_{BE}$ pins neither — $I_C$ drifts wildly. (Supply sag adds a second failure: $V_{BE} \\propto V_{CC}$.)',
        praise: 'Yes — the exponential law makes fixed-voltage bias hopeless.',
      },
      {
        ask: 'So chips generate ONE good reference current and copy it. What physical property of IC fabrication makes the copy trustworthy?',
        keywords: [['match', 'matched', 'matching', 'identical'], ['ratio', 'geometry', 'w/l', 'dimensions'], ['same chip', 'adjacent', 'same die', 'process']],
        need: 2,
        hints: ['Two transistors drawn side by side on the same die — how similar are they compared to two discrete transistors from a bag?', 'The mirror ratio is $(W/L)_2/(W/L)_1$. Who controls that ratio?'],
        reveal: '**Matching.** Adjacent devices on one die share process and temperature almost perfectly, and the designer sets their $W/L$ *ratio* exactly. Absolute parameters cancel in the mirror equation — only the drawn ratio survives.',
        praise: 'Exactly: ratios of matched devices are the one thing silicon does perfectly.',
      },
      {
        ask: 'Last twist: the mirror still isn\'t perfect. If I raise the output node voltage by 1 V, the copied current creeps up. What causes that, and which design knob fixes it?',
        keywords: [['early', 'channel-length', 'lambda', 'modulation', 'ro', 'output resistance'], ['longer', 'length', 'channel', 'cascode', 'l ']],
        need: 2,
        hints: ['The output device\'s $V_{DS}$ changed while the diode side\'s didn\'t. Which second-order effect cares about $V_{DS}$?', '$r_o = V_A/I$ and $V_A = V_A\'L$. What do you do to $L$?'],
        reveal: '**Channel-length modulation** (Early effect): $\\Delta I_O = \\Delta V_O/r_{o2}$. Fix: raise $r_{o2}$ — give the mirror device a longer channel ($V_A = V_A\'L$), or cascode it to multiply $r_o$ by $g_m r_o$.',
        praise: 'Beautiful — you\'ve connected Lectures 2 and 3.',
      },
    ],
    closing: 'Summary you own now: **stabilize once, copy by geometry, stiffen with length or cascodes.** That is IC biasing in nine words.',
  },
  {
    id: 'why-diff',
    title: 'Why differential pairs rule analog ICs',
    chapter: 'lec4',
    opener: 'The differential pair is "the most widely used building block in analog IC design". Let\'s earn that sentence instead of quoting it.',
    stages: [
      {
        ask: 'Interference from a motor couples onto BOTH input wires of an amplifier. Why does a differential amplifier barely notice?',
        keywords: [['both', 'common', 'same'], ['subtract', 'difference', 'cancel', 'reject']],
        need: 2,
        hints: ['The noise appears equally on both wires. What input component does that correspond to — differential or common-mode?', 'The output responds to $v_2 - v_1$. What is the difference of two equal noise voltages?'],
        reveal: 'Equal pickup on both wires is a **common-mode** signal; the pair amplifies only the **difference**, so the noise subtracts out. (USB data lines use exactly this trick.)',
        praise: 'Right — noise is common-mode, signal is differential.',
      },
      {
        ask: 'Inside the pair: inputs move together (+10 mV on both bases). Why does the current split not change at all?',
        keywords: [['tail', 'current source', 'constant', 'fixed'], ['split', 'divide', 'equal', 'symmetry', 'both']],
        need: 2,
        hints: ['The emitters share one node fed by what kind of element?', 'The tail source demands a fixed total. If both $v_{BE}$ try to increase identically, what gives?'],
        reveal: 'The **tail current source fixes the total**: the shared emitter node simply rises by 10 mV, restoring both $v_{BE}$, and the symmetric split $I/2$–$I/2$ is untouched. Common-mode in, nothing out.',
        praise: 'Exactly — the tail node absorbs common-mode moves.',
      },
      {
        ask: 'Then why does taking the output single-ended (one collector only) wreck the CMRR that the topology promised?',
        keywords: [['subtract', 'difference', 'cancel'], ['single', 'one collector', 'not taken', 'skip', 'lost', 'no longer']],
        need: 2,
        hints: ['Where exactly does the cancellation of common-mode leftovers happen — inside the transistors, or at the output?', 'With finite tail resistance both collectors wiggle a little with common-mode input. Differential output subtracts those wiggles. Single-ended…?'],
        reveal: 'The rejection lives in the **subtraction** $v_{c2}-v_{c1}$. With a real (finite $R_{EE}$) tail, both collectors carry a small common-mode wiggle; differentially they cancel, single-ended they appear at full strength. The lecture calls this a "dramatic loss of CMRR".',
        praise: 'You\'ve got it — the subtraction IS the rejection.',
      },
    ],
    closing: 'So: differential signaling defeats interference, the tail source enforces it, and keeping the output differential preserves it. That chain of reasoning is worth three exam questions.',
  },
  {
    id: 'why-miller',
    title: 'Why a 5 fF capacitor kills your bandwidth',
    chapter: 'lec5',
    opener: '$C_{gs}$ is 50 fF, $C_{gd}$ is 5 fF — ten times smaller. Yet $C_{gd}$ usually sets the bandwidth. Let\'s see why.',
    stages: [
      {
        ask: 'The two plates of $C_{gd}$ sit on the gate and the drain of a CS stage with gain −100. Input rises 1 mV. How much does the voltage ACROSS $C_{gd}$ change?',
        keywords: [['101', '100', 'gain plus', '1+k', 'k+1'], ['opposite', 'falls', 'inverted', 'down', 'both']],
        need: 1,
        hints: ['The gate went up 1 mV. What did the drain do?', 'Across-the-cap change = gate move MINUS drain move = 1 mV − (−100 mV) = ?'],
        reveal: 'The drain falls 100 mV while the gate rises 1 mV — the voltage across $C_{gd}$ changes by **101 mV**, i.e. $(1+K)$ times the input move.',
        praise: 'Yes — 101 mV across the cap for 1 mV of input.',
      },
      {
        ask: 'So from the source\'s point of view, how big does $C_{gd}$ *appear* to be, and why does that hurt?',
        keywords: [['101', '1+k', 'multiplied', 'bigger', 'magnified', '505'], ['charge', 'current', 'input', 'pole', 'bandwidth', 'rc']],
        need: 2,
        hints: ['Charging current $= C \\times d(\\Delta v)/dt$. If $\\Delta v$ is 101× bigger, the current demand is…?', 'That current comes through $R_{sig}$ — a bigger effective C means a lower-frequency input pole.'],
        reveal: 'It draws $(1+K)\\times$ the charge, so it behaves like $C_{gd}(1+K) = 505$ fF at the input — ten times $C_{gs}$. With $R_{sig}$, the pole $1/2\\pi R_{sig}C_{in}$ lands low: **Miller effect**.',
        praise: 'Exactly — Miller multiplication, derived from charge, not memorized.',
      },
      {
        ask: 'Final connection: what does this tell you about the *trade* between gain and bandwidth in one stage?',
        keywords: [['trade', 'inverse', 'conflict', 'more gain less bandwidth', 'lower', 'product', 'gb'], ['gain'], ['bandwidth', 'fh', 'pole']],
        need: 2,
        hints: ['The multiplier on $C_{gd}$ is $(1+K)$. Raise the gain — what happens to the input pole?', 'Their product is roughly constant — which figure of merit is that?'],
        reveal: 'More gain ⇒ bigger Miller capacitance ⇒ lower $f_H$. The **gain–bandwidth product** stays roughly fixed — the conflict is structural. The escape routes (CG stage, cascode) work precisely by removing the bridging-cap-across-gain situation.',
        praise: 'That is the deepest sentence in Lecture 5. Well done.',
      },
    ],
    closing: 'Now you can explain — from charge conservation — why high-gain stages are slow, and why the cascode/CG topologies exist. Examiners love this chain.',
  },
  {
    id: 'why-virtual-short',
    title: 'Interrogating the virtual short',
    chapter: 'lec6',
    opener: 'Everyone uses $v_+ = v_-$. Few can defend it. Today you will be able to.',
    stages: [
      {
        ask: 'An ideal op-amp has $v_O = A(v_+-v_-)$ with $A \\to \\infty$. In a working inverting amplifier the output sits at, say, −5 V (finite). What does that force $v_+ - v_-$ to be?',
        keywords: [['zero', '0', 'vanish', 'nothing', 'tiny', 'vo/a']],
        need: 1,
        hints: ['Rearrange: $v_+ - v_- = v_O/A$. Finite number divided by infinity?'],
        reveal: '$v_+ - v_- = v_O/A = -5/\\infty = 0$. A finite output with infinite gain **requires** zero differential input.',
        praise: 'Clean. Finite output ÷ infinite gain = zero input.',
      },
      {
        ask: 'But that argument silently assumed something about the circuit around the op-amp. What must be true for the output to settle at a finite value at all?',
        keywords: [['negative feedback', 'feedback'], ['negative', 'inverting input', 'stabiliz', 'settle', 'closed loop']],
        need: 1,
        hints: ['If the output had no path back to the inverting input, what would $v_O$ do for any tiny input difference?', 'Compare: comparator (no feedback) vs amplifier (R₂ back to the − pin).'],
        reveal: '**Negative feedback must close the loop.** Without it (comparator) or with feedback to the + pin, nothing pulls the difference back to zero — the output slams into a rail and the "virtual short" is a lie.',
        praise: 'That caveat is where most exam mistakes are born. You have it.',
      },
      {
        ask: 'Use it: inverting amp, $R_1$ from source, $R_2$ feedback. Walk me through why $v_O = -(R_2/R_1)v_I$ — in terms of a current\'s journey.',
        keywords: [['virtual ground', 'virtual short', 'v- = 0', 'zero'], ['current', 'i1', 'through r2', 'same current', 'no current into'], ['drop', 'ir2', 'output', 'negative']],
        need: 2,
        hints: ['Start at the source: what current flows into the summing node?', 'The op-amp input takes none of it. Where must it all go, and what voltage does that create at the output?'],
        reveal: '$v_-$ is a virtual ground, so $i = v_I/R_1$. No current enters the op-amp, so all of $i$ continues through $R_2$; the output must sit at $0 - iR_2 = -(R_2/R_1)v_I$ to make that happen. The op-amp *arranges* its output so KCL works.',
        praise: 'Perfect narrative — that is how to present it in an oral exam.',
      },
    ],
    closing: 'Golden rules, now earned: (1) no input current, (2) $v_+=v_-$ **iff negative feedback acts**. Every op-amp circuit in Lecture 6 is these two rules plus KCL.',
  },
  {
    id: 'why-oscillator',
    title: 'How a circuit sings with no input',
    chapter: 'lec7',
    opener: 'An oscillator produces a sine wave from nothing. Let\'s make "Aβ = 1" feel inevitable instead of magical.',
    stages: [
      {
        ask: 'Imagine a signal going around the loop: amplifier ($A$) then feedback network ($\\beta$) and back to the start. For the signal to sustain itself unchanged forever, what two things must be true of the round trip?',
        keywords: [['unity', 'magnitude 1', 'same size', 'equal', '|ab|=1', 'one'], ['phase', 'in phase', '0', '360', 'zero phase']],
        need: 2,
        hints: ['If it comes back 10% smaller each lap, what happens after many laps?', 'If it comes back shifted by 90°, can it reinforce itself?'],
        reveal: 'The round trip must return the signal **exactly as large** ($|A\\beta| = 1$) and **exactly in phase** ($\\angle A\\beta = 0°$). That is the Barkhausen criterion.',
        praise: 'You just stated Barkhausen from first principles.',
      },
      {
        ask: 'Real circuits set $|A\\beta|$ slightly ABOVE 1. Why — and what stops the amplitude from growing forever?',
        keywords: [['noise', 'startup', 'start', 'grow'], ['clip', 'nonlinear', 'saturat', 'limit', 'rails']],
        need: 2,
        hints: ['There is no input signal. What seed does the loop amplify at power-on?', 'The amplifier has supply rails. What happens to effective gain when the signal hits them?'],
        reveal: 'Startup amplifies **thermal noise** — that needs loop gain > 1 to grow. As the swing approaches the rails, **clipping reduces the effective gain** until the loop self-adjusts to $A\\beta = 1$ on average. Closer to 1 ⇒ purer sine.',
        praise: 'Exactly — the nonlinearity is the amplitude control.',
      },
      {
        ask: 'Why does the phase-shift oscillator need THREE RC sections, and gain of at least 29?',
        keywords: [['90', 'less than 90', 'each section', 'three', '3'], ['180'], ['29', 'attenuat', '1/29']],
        need: 2,
        hints: ['The inverting amplifier already provides 180°. How much more phase is needed, and how much can one real RC section give?', 'At the frequency where the ladder gives 180°, it also attenuates. By how much?'],
        reveal: 'The amp gives 180°; the network must give the other 180°, and a real RC section provides <90°, so ≥3 sections. At that frequency the ladder attenuates to $\\beta = 1/29$ — the amp must supply $|A| > 29$ to satisfy $|A\\beta| \\ge 1$.',
        praise: 'Both halves of the answer — frequency AND gain condition. Exam-complete.',
      },
    ],
    closing: 'You can now *derive* every oscillator fact this course tests: criterion, startup, and both classic topologies\' conditions.',
  },
];

// ---------- Oral exam question bank ----------
export interface OralQ {
  q: string;
  followUp: string;
  modelAnswer: string;
  chapter: string;
}

export const ORAL_QUESTIONS: OralQ[] = [
  { chapter: 'lec1', q: 'Why is the small-signal model only valid for small signals? What breaks physically when the signal grows?', followUp: 'And how would you *quantify* "small" for a MOSFET?', modelAnswer: 'Linearization keeps only the first-order term of the Taylor expansion; the dropped $v_{gs}^2$ term is distortion. It is negligible only while $v_{gs} \\ll 2V_{OV}$. Grow the signal and the quadratic law bends the output — harmonic distortion, gain compression.' },
  { chapter: 'lec1', q: 'Your DC analysis of a BJT circuit yields $V_C < V_B$. What does that tell you, and what exactly do you do next?', followUp: 'Which quantity do you check at the very end, and why?', modelAnswer: 'The active-mode assumption failed — the CBJ would be forward-biased, i.e. saturation. Redo the analysis with $V_{CE} = 0.2$ V fixed and $I_B, I_C$ independent, then verify $I_C/I_B < \\beta$ (β_forced check).' },
  { chapter: 'lec1', q: 'Why does a MOSFET have essentially infinite input resistance at DC while a BJT does not?', followUp: 'What replaces this advantage as the limiting factor at high frequency?', modelAnswer: 'The MOS gate sits behind an insulating oxide — zero DC gate current; the BJT input junction is forward-biased and draws $i_B = i_C/\\beta$, giving finite $r_\\pi$. At high frequency the gate capacitances $C_{gs}, C_{gd}$ take over and the input impedance falls.' },
  { chapter: 'lec2', q: 'Explain why the current mirror ratio depends only on geometry.', followUp: 'When does that stop being true?', modelAnswer: 'Both devices share $V_{GS}$, so in the square-law ratio $I_O/I_{REF} = (W/L)_2/(W/L)_1$ everything process-related cancels. It fails when $V_{DS}$ differs (channel-length modulation), when devices mismatch, or when the output device leaves saturation.' },
  { chapter: 'lec2', q: 'Why does the BJT mirror copy slightly LOW, and by how much with β = 100 and one output?', followUp: 'How does the error scale with N outputs?', modelAnswer: 'The reference must supply the collector current plus BOTH base currents: $I_{REF} = I_C(1+2/\\beta)$, so $I_O$ is low by ≈2% at β = 100. With N outputs, (N+1) bases load the node: error ≈ (N+1)/β.' },
  { chapter: 'lec3', q: 'Why is the BJT intrinsic gain a technology constant while the MOSFET\'s is not?', followUp: 'What are the MOS designer\'s knobs?', modelAnswer: '$A_0^{BJT} = g_mr_o = (I_C/V_T)(V_A/I_C) = V_A/V_T$ — bias cancels. For the MOS, $A_0 = 2V_A/V_{OV} = 2V_A\'L/V_{OV}$: the designer chooses $L$ and $V_{OV}$ (and effectively $I_D$, since $A_0 \\propto 1/\\sqrt{I_D}$ at fixed geometry).' },
  { chapter: 'lec3', q: 'Walk me through why a resistance in the source appears $g_m r_o$ times larger from the drain.', followUp: 'Which two circuits in this course exist because of that fact?', modelAnswer: 'Test current into the drain must exit through $R_s$, raising the source, which reduces $v_{GS}$ and makes the transistor oppose the test current — local negative feedback. More voltage per unit current = magnified resistance: $R_{out} \\approx (1+g_mr_o)R_s$. It powers the cascode and the degenerated/cascoded current mirror.' },
  { chapter: 'lec4', q: 'Why does the differential pair reject common-mode inputs even though each transistor sees the input directly?', followUp: 'What limits the rejection in practice?', modelAnswer: 'The tail source fixes the total current; a common-mode move just shifts the shared emitter node, leaving the split untouched. Limits: finite tail resistance $R_{EE}$ (gives $A_{cm} \\approx -R_C/2R_{EE}$) and mismatch ($\\Delta R_C$, $\\Delta I_S$), plus single-ended output which skips the cancelling subtraction.' },
  { chapter: 'lec4', q: 'What is input offset voltage, physically? Why does an ideal pair have none?', followUp: 'Name two mismatches that create it.', modelAnswer: 'With inputs grounded, mismatches unbalance the output; $V_{OS} = V_O/A_d$ is the input voltage that would re-zero it. Perfect symmetry ⇒ zero output ⇒ zero offset. Sources: $\\Delta R_C$, $\\Delta I_S$ (area mismatch), β mismatch.' },
  { chapter: 'lec5', q: 'Explain the −3 dB point three different ways.', followUp: 'Why do we define bandwidth there and not at −1 dB?', modelAnswer: '(1) Power is halved. (2) Voltage is $1/\\sqrt2 = 70.7\\%$. (3) For a single pole, it is $\\omega = 1/RC$ where the phase is −45°. Half-power is the natural energy-based boundary of "useful gain" — and it falls out of the math of a single pole cleanly.' },
  { chapter: 'lec5', q: 'Why does the common-gate amplifier have roughly twice the bandwidth of the common-source?', followUp: 'What do you pay for it?', modelAnswer: 'No Miller effect: in CG the gate is grounded, so $C_{gd}$ connects drain to ground instead of bridging an inverting gain, and the input capacitance is not multiplied by $(1+K)$. Price: input resistance ≈ $1/g_m$ — the stage loads its source heavily, costing overall gain.' },
  { chapter: 'lec5', q: 'In the open-circuit time-constant method, why are the OTHER capacitors treated as open?', followUp: 'And why shorted in the f_L method?', modelAnswer: 'Near $f_H$ the other small (fF–pF) caps have high impedance — effectively open — so each cap\'s RC is evaluated in the state the circuit actually occupies there. Near $f_L$ the other big (µF) caps are already low-impedance — effectively short. Each method freezes the others in their in-band state.' },
  { chapter: 'lec6', q: 'State the two golden rules and the precondition of the second.', followUp: 'Give a circuit where applying rule 2 blindly gives nonsense.', modelAnswer: '(1) The inputs draw no current. (2) $v_+ = v_-$ — valid only under negative feedback, because it is the *result* of the loop nulling the error. Blind application to a comparator (open loop) predicts a finite output; reality is a rail.' },
  { chapter: 'lec6', q: 'Why is the inverting amplifier\'s input resistance only $R_1$, while the non-inverting\'s is infinite?', followUp: 'When does that difference actually matter?', modelAnswer: 'Inverting: the source drives current into a virtual ground through $R_1$ — it sees exactly $R_1$. Non-inverting: the source connects to the + pin, which draws nothing. It matters with high-impedance sources (sensors): the inverting form would load them and lose signal.' },
  { chapter: 'lec7', q: 'Why can\'t a plain 555 astable produce a 40% duty cycle?', followUp: 'Derive the limit, don\'t just state it.', modelAnswer: 'Charge flows through $R_A + R_B$ but discharge only through $R_B$: $T_{high} = 0.693(R_A+R_B)C > T_{low} = 0.693R_BC$ always. $D = (R_A+R_B)/(R_A+2R_B) \\to 1/2$ only as $R_A \\to 0$ — so D > 50% strictly.' },
  { chapter: 'lec7', q: 'Where do the constants 0.693 and 1.1 in the 555 formulas come from?', followUp: 'What changes if the thresholds move to ¼ and ¾ of V_CC?', modelAnswer: 'Exponential charging: time between fractions $a$ and $b$ of the target is $RC\\ln\\frac{1-a}{1-b}$. From ⅓ to ⅔: $RC\\ln 2 = 0.693RC$. From 0 to ⅔: $RC\\ln 3 = 1.1RC$. With ¼→¾ thresholds: $RC\\ln 3$ per half-cycle instead.' },
  { chapter: 'lec7', q: 'Why does a crystal oscillator hold its frequency so much better than a Wien bridge?', followUp: 'What physical property is behind it?', modelAnswer: 'Quartz is an electromechanical resonator with an extremely high Q and excellent stability over time and temperature; its resonance is set by mechanical dimensions, not by drifting Rs and Cs. High Q means the phase condition is satisfied only in a razor-thin frequency band — the loop cannot wander.' },
];
