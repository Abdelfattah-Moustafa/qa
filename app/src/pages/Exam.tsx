import { useEffect, useRef, useState } from 'react';
import { ALL_TOPIC_IDS, TOPIC_MAP } from '../content/topics';
import { generate } from '../engine/generators';
import { addExam, addMistake, recordAttempt, useAppState } from '../lib/store';
import { newSeed, RNG } from '../lib/rng';
import type { ExamRecord, GenQuestion, TopicId } from '../lib/types';
import { Md } from '../components/Math';
import { parseNum, sig, within, fmtDuration } from '../lib/format';
import { Stat } from '../components/ui';

type Mode = 'standard' | 'professor' | 'challenge';

interface ExamQ { q: GenQuestion; answers: string[] }

const MODES: { id: Mode; name: string; desc: string; icon: string }[] = [
  { id: 'standard', name: 'Standard Exam', desc: 'Balanced coverage of all lectures, mixed difficulty — like a normal final.', icon: '📝' },
  { id: 'professor', name: 'Professor Mode', desc: 'Imitates the lecture style: design-oriented, lecture-example patterns, the classic traps (V_OV vs V_GS, β errors, RA+2RB…).', icon: '🎓' },
  { id: 'challenge', name: 'Challenge Mode', desc: 'Maximum difficulty everywhere. Multi-step designs, finite-β and finite-A corrections, CMRR chains.', icon: '🔥' },
];

function buildExam(mode: Mode, nQuestions: number): ExamQ[] {
  const rng = new RNG(newSeed());
  const topics = rng.shuffle(ALL_TOPIC_IDS);
  const chosen: TopicId[] = [];
  for (let i = 0; i < nQuestions; i++) chosen.push(topics[i % topics.length]);
  return chosen.map((t) => {
    const d: 1 | 2 | 3 = mode === 'challenge' ? 3 : mode === 'professor' ? rng.pick([2, 3] as const) : rng.pick([1, 2, 3] as const);
    const q = generate(t, d, newSeed());
    return { q, answers: q.steps.map(() => '') };
  });
}

export default function Exam() {
  const s = useAppState();
  const [phase, setPhase] = useState<'setup' | 'running' | 'report'>('setup');
  const [mode, setMode] = useState<Mode>('standard');
  const [count, setCount] = useState(6);
  const [exam, setExam] = useState<ExamQ[]>([]);
  const [idx, setIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [report, setReport] = useState<ExamRecord | null>(null);
  const startTs = useRef(0);
  const totalTime = count * 5 * 60;

  useEffect(() => {
    if (phase !== 'running') return;
    const iv = setInterval(() => {
      setSecondsLeft((t) => {
        if (t <= 1) { clearInterval(iv); submit(); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function start() {
    setExam(buildExam(mode, count));
    setIdx(0);
    setSecondsLeft(totalTime);
    startTs.current = Date.now();
    setPhase('running');
  }

  function submit() {
    const perTopic: ExamRecord['perTopic'] = {};
    let got = 0, total = 0;
    for (const eq of exam) {
      const per = eq.q.marks / eq.q.steps.length;
      let qGot = 0;
      eq.q.steps.forEach((st, i) => {
        const v = parseNum(eq.answers[i] ?? '');
        const ok = v !== null && within(v, st.answer, st.tolerance);
        if (ok) qGot += per;
        else if ((eq.answers[i] ?? '').trim()) {
          addMistake({
            topic: eq.q.topic, qTitle: `[Exam] ${eq.q.title}`, stepPrompt: st.prompt,
            yourAnswer: eq.answers[i], correctAnswer: `${sig(st.answer, 4)} ${st.unit}`, note: 'exam error',
          });
        }
      });
      recordAttempt(eq.q.topic, qGot >= eq.q.marks * 0.99, eq.q.difficulty);
      got += qGot; total += eq.q.marks;
      const t = perTopic[eq.q.topic] ?? { got: 0, of: 0 };
      perTopic[eq.q.topic] = { got: t.got + qGot, of: t.of + eq.q.marks };
    }
    const rec: ExamRecord = {
      id: `ex${Date.now()}`, ts: Date.now(), mode,
      totalMarks: total, score: got,
      durationSec: Math.round((Date.now() - startTs.current) / 1000),
      perTopic,
    };
    addExam(rec);
    setReport(rec);
    setPhase('report');
  }

  if (phase === 'setup') {
    return (
      <div className="content fade-up">
        <div className="page-title">Exam Hall</div>
        <div className="page-sub">Timed, randomized, balanced across the syllabus, graded automatically with a per-topic report. {count} questions ≈ {count * 5} minutes.</div>
        <div className="grid3" style={{ marginBottom: 18 }}>
          {MODES.map((m) => (
            <button key={m.id} className="card tight" style={{ textAlign: 'left', cursor: 'pointer', borderColor: mode === m.id ? 'var(--accent)' : undefined, boxShadow: mode === m.id ? '0 0 0 3px var(--accent-soft)' : undefined }} onClick={() => setMode(m.id)}>
              <div style={{ fontSize: 22 }}>{m.icon}</div>
              <div style={{ fontWeight: 700 }}>{m.name}</div>
              <div className="small muted">{m.desc}</div>
            </button>
          ))}
        </div>
        <div className="row" style={{ marginBottom: 20 }}>
          <span className="small muted">Length:</span>
          {[4, 6, 8, 10].map((n) => (
            <button key={n} className={`btn small ${count === n ? 'primary' : ''}`} onClick={() => setCount(n)}>{n} questions</button>
          ))}
        </div>
        <button className="btn primary" onClick={start}>Start exam ⏱</button>
        {s.exams.length > 0 && (
          <div style={{ marginTop: 28 }}>
            <h3 style={{ fontSize: 15 }}>Previous sittings</h3>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>Date</th><th>Mode</th><th>Score</th><th>Time</th></tr></thead>
              <tbody>
                {s.exams.slice(0, 8).map((e) => (
                  <tr key={e.id}>
                    <td>{new Date(e.ts).toLocaleDateString()}</td>
                    <td style={{ textTransform: 'capitalize' }}>{e.mode}</td>
                    <td className="mono" style={{ color: e.score / e.totalMarks >= 0.7 ? 'var(--ok)' : e.score / e.totalMarks >= 0.5 ? 'var(--warn)' : 'var(--bad)' }}>
                      {Math.round(100 * e.score / e.totalMarks)}%
                    </td>
                    <td className="mono">{fmtDuration(e.durationSec)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </div>
        )}
      </div>
    );
  }

  if (phase === 'running') {
    const eq = exam[idx];
    const mins = Math.floor(secondsLeft / 60), secs = secondsLeft % 60;
    const answered = exam.map((e) => e.answers.every((a) => a.trim() !== ''));
    return (
      <div className="content fade-up">
        <div className="spread" style={{ marginBottom: 14 }}>
          <div className="row">
            {exam.map((_, i) => (
              <button key={i} className={`btn small ${i === idx ? 'primary' : answered[i] ? '' : 'ghost'}`} onClick={() => setIdx(i)} aria-label={`Question ${i + 1}`}>
                {i + 1}{answered[i] ? ' ✓' : ''}
              </button>
            ))}
          </div>
          <span className="chip" style={{ fontSize: 14, padding: '6px 14px', color: secondsLeft < 120 ? 'var(--bad)' : undefined }}>
            ⏱ {mins}:{String(secs).padStart(2, '0')}
          </span>
        </div>

        <div className="card">
          <div className="row" style={{ marginBottom: 8 }}>
            <span className="chip accent">Question {idx + 1} of {exam.length}</span>
            <span className="chip">{TOPIC_MAP[eq.q.topic].name}</span>
            <span className="chip">{eq.q.marks} marks</span>
          </div>
          <h3 style={{ fontSize: 17 }}>{eq.q.title}</h3>
          <p style={{ fontSize: 14.5 }}><Md>{eq.q.prompt}</Md></p>
          {eq.q.steps.map((st, i) => (
            <div key={i} className="step-item">
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>
                <span className="step-num" style={{ marginRight: 8 }}>{String.fromCharCode(97 + i)}</span>
                <Md>{st.prompt}</Md>
              </div>
              <input
                className="input mono"
                style={{ maxWidth: 220 }}
                placeholder={st.unit ? `value in ${st.unit}` : 'value'}
                value={eq.answers[i]}
                onChange={(e) => {
                  const copy = [...exam];
                  copy[idx] = { ...eq, answers: eq.answers.map((a, j) => (j === i ? e.target.value : a)) };
                  setExam(copy);
                }}
                aria-label={`answer part ${i + 1}`}
              />
            </div>
          ))}
          <div className="spread" style={{ marginTop: 14 }}>
            <div className="row">
              <button className="btn small" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>← Prev</button>
              <button className="btn small" disabled={idx === exam.length - 1} onClick={() => setIdx(idx + 1)}>Next →</button>
            </div>
            <button className="btn danger" onClick={submit}>Submit exam</button>
          </div>
        </div>
      </div>
    );
  }

  // report
  const r = report!;
  const pctScore = r.score / r.totalMarks;
  return (
    <div className="content fade-up">
      <div className="page-title">Exam Report</div>
      <div className="grid3" style={{ marginBottom: 18 }}>
        <Stat label="Score" value={`${Math.round(pctScore * 100)}%`} tone={pctScore >= 0.7 ? 'ok' : pctScore >= 0.5 ? 'warn' : 'bad'} sub={`${sig(r.score, 3)} / ${r.totalMarks} marks`} />
        <Stat label="Time used" value={fmtDuration(r.durationSec)} sub={`of ${fmtDuration(totalTime)}`} />
        <Stat label="Grade estimate" value={pctScore >= 0.85 ? 'A+' : pctScore >= 0.77 ? 'A' : pctScore >= 0.7 ? 'B+' : pctScore >= 0.6 ? 'B' : pctScore >= 0.5 ? 'C' : 'Keep working'} tone={pctScore >= 0.77 ? 'ok' : 'warn'} />
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">Per-topic breakdown</div>
        {Object.entries(r.perTopic).map(([t, v]) => (
          <div key={t} style={{ marginBottom: 10 }}>
            <div className="spread small">
              <span style={{ fontWeight: 650 }}>{TOPIC_MAP[t as TopicId].name}</span>
              <span className="mono">{Math.round(100 * v.got / v.of)}%</span>
            </div>
            <div className="bar thin"><div style={{ width: `${100 * v.got / v.of}%`, background: v.got / v.of >= 0.7 ? 'var(--ok)' : v.got / v.of >= 0.4 ? 'var(--warn)' : 'var(--bad)' }} /></div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">Solutions</div>
        {exam.map((eq, qi) => (
          <details key={qi} className="acc">
            <summary>Q{qi + 1} — {eq.q.title}</summary>
            <div className="acc-body">
              <p className="small"><Md>{eq.q.prompt}</Md></p>
              {eq.q.steps.map((st, i) => {
                const v = parseNum(eq.answers[i] ?? '');
                const ok = v !== null && within(v, st.answer, st.tolerance);
                return (
                  <div key={i} className={`step-item ${ok ? 'correct' : 'wrong'}`}>
                    <div className="small" style={{ fontWeight: 650 }}><Md>{st.prompt}</Md></div>
                    <div className="small mono" style={{ margin: '4px 0' }}>
                      Your answer: {eq.answers[i]?.trim() || '—'} · Correct: {sig(st.answer, 4)} {st.unit}
                    </div>
                    <div className="small muted"><Md>{st.explanation}</Md></div>
                  </div>
                );
              })}
            </div>
          </details>
        ))}
      </div>

      <div className="row">
        <button className="btn primary" onClick={() => setPhase('setup')}>New exam</button>
        <a className="btn" href="#/mistakes">Review mistakes →</a>
      </div>
    </div>
  );
}
