import { useMemo, useRef, useState } from 'react';
import type { GenQuestion } from '../lib/types';
import { parseNum, within, sig } from '../lib/format';
import { addMistake, recordAttempt } from '../lib/store';
import { Md } from './Math';
import { TOPIC_MAP } from '../content/topics';

interface StepState {
  status: 'pending' | 'correct' | 'wrong-open' | 'given-up';
  attempts: number;
  showHint: boolean;
  lastInput: string;
  feedback?: string;
}

export function QuestionRunner({ q, onDone, compact }: {
  q: GenQuestion;
  onDone?: (result: { correct: boolean; score: number; maxScore: number }) => void;
  compact?: boolean;
}) {
  const [steps, setSteps] = useState<StepState[]>(() => q.steps.map(() => ({ status: 'pending', attempts: 0, showHint: false, lastInput: '' })));
  const [active, setActive] = useState(0);
  const [input, setInput] = useState('');
  const reported = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const finished = active >= q.steps.length;
  const score = useMemo(() => steps.filter((s) => s.status === 'correct' && s.attempts <= 1).length
    + 0.5 * steps.filter((s) => s.status === 'correct' && s.attempts > 1).length, [steps]);

  function finishIfDone(nextActive: number, updated: StepState[]) {
    if (nextActive >= q.steps.length && !reported.current) {
      reported.current = true;
      const allFirstTry = updated.every((s) => s.status === 'correct' && s.attempts <= 1);
      recordAttempt(q.topic, allFirstTry, q.difficulty);
      onDone?.({ correct: allFirstTry, score, maxScore: q.steps.length });
    }
  }

  function check() {
    const st = q.steps[active];
    const v = parseNum(input);
    const cur = [...steps];
    const s = { ...cur[active] };
    s.attempts += 1;
    s.lastInput = input;
    if (v === null) {
      s.feedback = 'Could not parse that number. Try formats like `3.25`, `4.7k`, `10u`, `-0.5`.';
      cur[active] = s;
      setSteps(cur);
      return;
    }
    if (within(v, st.answer, st.tolerance)) {
      s.status = 'correct';
      s.feedback = undefined;
      cur[active] = s;
      setSteps(cur);
      setActive(active + 1);
      setInput('');
      finishIfDone(active + 1, cur);
      return;
    }
    // misconception match?
    const mis = st.misconceptions?.find((m) => within(v, m.value, m.tol));
    s.status = 'wrong-open';
    s.feedback = mis ? `🎯 ${mis.msg}` : diagnose(v, st.answer);
    if (s.attempts === 1) {
      addMistake({
        topic: q.topic,
        qTitle: q.title,
        stepPrompt: st.prompt,
        yourAnswer: input,
        correctAnswer: `${sig(st.answer, 4)} ${st.unit}`,
        note: mis ? mis.msg : 'numeric error',
      });
    }
    cur[active] = s;
    setSteps(cur);
  }

  function giveUp() {
    const cur = [...steps];
    cur[active] = { ...cur[active], status: 'given-up', attempts: cur[active].attempts + 1 };
    setSteps(cur);
    setActive(active + 1);
    setInput('');
    finishIfDone(active + 1, cur);
  }

  return (
    <div>
      {!compact && (
        <div className="row" style={{ marginBottom: 10 }}>
          <span className="chip accent">{TOPIC_MAP[q.topic].name}</span>
          <span className="chip">{'★'.repeat(q.difficulty)}{'☆'.repeat(3 - q.difficulty)}</span>
          <span className="chip">{q.marks} marks</span>
        </div>
      )}
      <h3 style={{ fontSize: 17 }}>{q.title}</h3>
      <p style={{ fontSize: 14.5 }}><Md>{q.prompt}</Md></p>

      <div style={{ marginTop: 14 }}>
        {q.steps.map((st, i) => {
          const ss = steps[i];
          const isActive = i === active;
          const revealed = ss.status === 'correct' || ss.status === 'given-up';
          if (i > active) return null;
          return (
            <div key={i} className={`step-item ${ss.status === 'correct' ? 'correct' : ss.status === 'given-up' ? 'wrong' : isActive ? 'active' : ''}`}>
              <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                <span className="step-num">{ss.status === 'correct' ? '✓' : ss.status === 'given-up' ? '✗' : i + 1}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}><Md>{st.prompt}</Md></div>

                  {isActive && !revealed && (
                    <div style={{ marginTop: 10 }}>
                      <div className="row" style={{ flexWrap: 'nowrap' }}>
                        <input
                          ref={inputRef}
                          className="input mono"
                          style={{ maxWidth: 220 }}
                          placeholder={st.unit ? `value in ${st.unit}` : 'value'}
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && check()}
                          aria-label="your answer"
                          autoFocus
                        />
                        <button className="btn primary small" onClick={check}>Check</button>
                      </div>
                      {ss.feedback && (
                        <div className="small pop" style={{ marginTop: 8, color: 'var(--bad)', fontWeight: 550 }}>
                          <Md>{ss.feedback}</Md>
                        </div>
                      )}
                      <div className="row" style={{ marginTop: 8 }}>
                        {!ss.showHint && (
                          <button className="btn ghost small" onClick={() => {
                            const cur = [...steps];
                            cur[i] = { ...cur[i], showHint: true };
                            setSteps(cur);
                          }}>💡 Hint</button>
                        )}
                        {ss.attempts >= 2 && (
                          <button className="btn ghost small" onClick={giveUp}>Show me this step</button>
                        )}
                      </div>
                      {ss.showHint && (
                        <div className="small pop" style={{ marginTop: 8, padding: '8px 12px', background: 'var(--accent-softer)', borderRadius: 8 }}>
                          <Md>{st.hint}</Md>
                        </div>
                      )}
                    </div>
                  )}

                  {revealed && (
                    <div className="small" style={{ marginTop: 6 }}>
                      {ss.status === 'given-up' && (
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>Answer: <span className="mono">{sig(st.answer, 4)} {st.unit}</span></div>
                      )}
                      <Md>{st.explanation}</Md>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {finished && (
        <div className="callout insight pop" style={{ marginTop: 14 }}>
          <span className="co-icon" aria-hidden>🧠</span>
          <div>
            <div className="callout-title">Takeaway</div>
            <Md>{q.takeaway}</Md>
          </div>
        </div>
      )}
    </div>
  );
}

function diagnose(v: number, ans: number): string {
  if (ans === 0) return 'Not quite. Think about what the ideal case forces this value to be.';
  const ratio = v / ans;
  if (within(v, -ans, 0.02)) return 'Magnitude is right — check the **sign**.';
  if (within(ratio, 1000, 0.02) || within(ratio, 1e6, 0.02)) return 'Off by a power of 1000 — check your unit prefixes (m/µ/k).';
  if (within(ratio, 0.001, 0.02) || within(ratio, 1e-6, 0.02)) return 'Off by a power of 1000 — check your unit prefixes (m/µ/k).';
  if (within(ratio, 2, 0.02)) return 'Exactly 2× too large — is there a factor of ½ (or an I/2) you dropped?';
  if (within(ratio, 0.5, 0.02)) return 'Exactly half the answer — look for a doubling you missed (factor 2, or both halves of a differential output).';
  if (within(ratio, 2 * Math.PI, 0.03)) return 'Off by 2π — rad/s vs Hz.';
  if (within(ratio, 1 / (2 * Math.PI), 0.03)) return 'Off by 2π — rad/s vs Hz.';
  if (Math.abs(ratio) > 0.5 && Math.abs(ratio) < 2) return 'Close but outside tolerance — recheck the arithmetic on the last line.';
  return 'Not the value expected at this step. Re-read the step prompt: which formula connects the given quantities?';
}
