# ⚡ Circuit Mastery — EED311 Electronic Circuits Learning Platform

A complete interactive learning platform built from the **EED311 lecture PDFs** (Faculty of Engineering and Technology, Electrical Engineering Department). Not a set of notes — a full web application engineered around one goal: **deep understanding that survives a university final exam.**

## Quick start

```bash
cd app
npm install
npm run dev        # development server
npm run build      # production build → app/dist (static, host anywhere)
npm run preview    # serve the production build locally
```

The app is a fully static single-page application (hash routing) — the `dist/` folder can be hosted on GitHub Pages, Netlify, or opened from any static server. All progress is stored locally in your browser (localStorage), so your mastery data, mistakes and flashcard schedule persist between sessions with no account needed.

## The syllabus (organized exactly by the lectures)

| Chapter | Lecture | Content |
|---|---|---|
| 1 | Revision of MOS & BJT Basic Amplifiers | Regions/modes, DC analysis (assume & verify), small-signal models, CS/CE amplifiers — all 8 lecture examples |
| 2 | IC Building Blocks I | IC design philosophy, biasing, MOS & BJT current mirrors, current steering, β error |
| 3 | IC Building Blocks II | The gain cell, intrinsic gain, active loads, CG current buffer, cascode |
| 4 | Differential & Multistage Amplifiers | Diff/common-mode signals, BJT pair (large & small signal), CMRR, offset, multistage op-amp, level shifting, power |
| 5 | Frequency Response | dB, STC circuits, Bode plots, internal capacitances, f_T, Miller theorem, short/open-circuit time constants |
| 6 | Operational Amplifiers | Golden rules, virtual short, inverting/non-inverting/summer/difference/instrumentation, integrator, differentiator, comparator |
| 7 | Filters, Oscillators & Multivibrators | Active LPF/HPF/BPF, Barkhausen criterion, phase-shift & Wien oscillators, crystals, 555 astable & monostable |

## What's inside

- **📖 Interactive textbook** — every lecture rebuilt as a chapter with concepts explained at **4 depths** (Like I'm 10 → Professor), full derivations with "why each step is valid", the lecture's worked examples solved step-by-step, embedded live simulators, a quiz, summary, formula sheet, exam tips, and the classic mistakes with fixes.
- **✏️ Adaptive practice** — 15 topics × parametric question generators = **unlimited, never-repeating questions** with randomized values, wording and unknowns. Every question is solved **step by step with instant verification**: wrong answers are diagnosed (sign error? missing ½? unit prefix? rad/s vs Hz?) and known misconceptions get targeted feedback. Difficulty adapts to your mastery.
- **⏱ Exam Hall** — timed, balanced, auto-graded exams with per-topic reports. **Professor Mode** imitates the lecture's style and traps; **Challenge Mode** is maximum difficulty.
- **🦉 Socratic tutor** — guided dialogues that ask before they tell, probe your reasoning in your own words, and only reveal when you're stuck. Plus an **oral exam mode** with follow-up "why" questions and honest self-grading.
- **⚡ Circuit Lab** — 10 interactive simulators (every parameter on a slider, everything updates instantly): MOSFET I–V, BJT characteristics, CS amp + load line, current mirror compliance, gain-cell/cascode ladder, diff-pair steering, CS frequency response, op-amp workbench, filter lab, 555 timer.
- **🎞 Animated concepts** — MOSFET channel formation & pinch-off, BJT carrier flow, mirror copying, differential current steering, oscillator startup, the virtual short.
- **📈 Bode Plot Builder** — drag poles, zeros and gain; magnitude and phase update live.
- **🗺 Operating Region Visualizer** — set terminal voltages, see the region on a map, read *why*.
- **ƒ Formula Explorer** — every course formula with meaning, variables, assumptions, limitations, classic mistakes, connections, and a live calculator with intermediate steps.
- **🃏 Spaced repetition** — auto-generated deck (formulas + concepts + traps) on an SM-2 schedule.
- **🔬 Mistake Lab** — every error you make is stored forever, categorized (sign/units/factors/concepts), and converted into targeted practice.
- **📊 Dashboard** — mastery per topic, study streak, accuracy, time, exam history, and a predicted exam-readiness score.
- **🔍 Search everything** — concepts, formulas, examples, derivations, quiz questions, simulators, practice topics.
- **🌗 Dark & light mode**, responsive to mobile, keyboard accessible, no backend required.

## Tech

React 19 + TypeScript + Vite, KaTeX for math, hand-built SVG plotting/animation engine (no chart libraries), localStorage persistence, SM-2 spaced repetition, seeded PRNG for reproducible question generation.

## Source material

Content is derived from `EED311_Lecture_1.pdf` … `EED311_Lecture_7.pdf` (this repository), which follow Sedra/Smith *Microelectronic Circuits*, Rashid, Razavi, Boylestad/Nashelsky, Malvino/Bates and Neamen.
