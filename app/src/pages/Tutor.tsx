import { useEffect, useRef, useState } from 'react';
import { DIALOGUES, ORAL_QUESTIONS, type Dialogue } from '../engine/tutorData';
import { CHAPTER_MAP } from '../content/index';
import { Md } from '../components/Math';
import { Tabs } from '../components/ui';
import { RNG, newSeed } from '../lib/rng';

interface Msg { who: 'bot' | 'me'; md: string }

export default function Tutor() {
  const [mode, setMode] = useState<'socratic' | 'oral'>('socratic');
  return (
    <div className="content fade-up">
      <div className="page-title">Socratic Tutor</div>
      <div className="page-sub">The tutor never starts with the answer. It asks, probes your reasoning for the right *ideas* (answer in your own words), and only reveals when you are genuinely stuck.</div>
      <Tabs tabs={[{ id: 'socratic' as const, label: '🦉 Guided dialogues' }, { id: 'oral' as const, label: '🎤 Oral exam mode' }]} active={mode} onChange={setMode} />
      <div style={{ height: 16 }} />
      {mode === 'socratic' ? <Socratic /> : <Oral />}
    </div>
  );
}

/* ---------------- Socratic dialogues ---------------- */
function Socratic() {
  const [dialogue, setDialogue] = useState<Dialogue | null>(null);
  if (!dialogue) {
    return (
      <div className="grid3">
        {DIALOGUES.map((d) => (
          <button key={d.id} className="card tight" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => setDialogue(d)}>
            <span className="chip accent" style={{ marginBottom: 8 }}>Lecture {CHAPTER_MAP[d.chapter]?.num}</span>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>{d.title}</div>
            <div className="small muted" style={{ marginTop: 4 }}>{d.stages.length} probing questions</div>
          </button>
        ))}
      </div>
    );
  }
  return <DialogueRunner d={dialogue} onExit={() => setDialogue(null)} />;
}

function DialogueRunner({ d, onExit }: { d: Dialogue; onExit: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([
    { who: 'bot', md: d.opener },
    { who: 'bot', md: d.stages[0].ask },
  ]);
  const [stage, setStage] = useState(0);
  const [hintIdx, setHintIdx] = useState(0);
  const [input, setInput] = useState('');
  const [finished, setFinished] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [msgs]);

  function advance(after: Msg[]) {
    const next = stage + 1;
    if (next < d.stages.length) {
      setStage(next);
      setHintIdx(0);
      setMsgs([...after, { who: 'bot', md: d.stages[next].ask }]);
    } else {
      setFinished(true);
      setMsgs([...after, { who: 'bot', md: `🏁 **Wrapping up.** ${d.closing}` }]);
    }
  }

  function send() {
    if (!input.trim() || finished) return;
    const st = d.stages[stage];
    const text = input.toLowerCase();
    const matched = st.keywords.filter((group) => group.some((w) => text.includes(w))).length;
    const me: Msg = { who: 'me', md: input };
    setInput('');
    if (matched >= st.need) {
      const after = [...msgs, me, { who: 'bot' as const, md: `✅ **${st.praise}** ${st.reveal}` }];
      advance(after);
    } else if (matched > 0) {
      setMsgs([...msgs, me, { who: 'bot', md: `You're circling it — part of that is right. ${st.hints[Math.min(hintIdx, st.hints.length - 1)]}` }]);
      setHintIdx(hintIdx + 1);
    } else {
      setMsgs([...msgs, me, { who: 'bot', md: `Not the mechanism I'm after. ${st.hints[Math.min(hintIdx, st.hints.length - 1)]}` }]);
      setHintIdx(hintIdx + 1);
    }
  }

  function reveal() {
    const st = d.stages[stage];
    const after = [...msgs, { who: 'bot' as const, md: `Here it is, then — make sure you can reproduce it: ${st.reveal}` }];
    advance(after);
  }

  return (
    <div className="card" style={{ maxWidth: 780 }}>
      <div className="spread" style={{ marginBottom: 12 }}>
        <div className="card-title" style={{ margin: 0 }}>🦉 {d.title}</div>
        <div className="row">
          <span className="chip">{Math.min(stage + 1, d.stages.length)}/{d.stages.length}</span>
          <button className="btn ghost small" onClick={onExit}>✕ Exit</button>
        </div>
      </div>
      <div className="chat" style={{ maxHeight: 460, overflowY: 'auto', paddingRight: 6 }}>
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.who}`}><Md>{m.md}</Md></div>
        ))}
        <div ref={endRef} />
      </div>
      {!finished ? (
        <div style={{ marginTop: 14 }}>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <input
              className="input"
              placeholder="Explain in your own words…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              aria-label="your explanation"
            />
            <button className="btn primary" onClick={send}>Send</button>
          </div>
          {hintIdx >= 2 && (
            <button className="btn ghost small" style={{ marginTop: 8 }} onClick={reveal}>I'm stuck — show me and move on</button>
          )}
        </div>
      ) : (
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn primary" onClick={onExit}>Another dialogue</button>
          <a className="btn" href={`#/learn/${d.chapter}`}>Re-read Lecture {CHAPTER_MAP[d.chapter]?.num}</a>
        </div>
      )}
    </div>
  );
}

/* ---------------- Oral exam mode ---------------- */
function Oral() {
  const [order, setOrder] = useState<number[]>(() => new RNG(newSeed()).shuffle(ORAL_QUESTIONS.map((_, i) => i)));
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<'think' | 'follow' | 'model'>('think');
  const [scores, setScores] = useState<number[]>([]);

  const q = ORAL_QUESTIONS[order[idx % order.length]];
  const answered = scores.length;
  const avg = answered ? scores.reduce((a, b) => a + b, 0) / answered : 0;

  function grade(self: number) {
    setScores([...scores, self]);
    setPhase('think');
    setIdx(idx + 1);
    if ((idx + 1) % order.length === 0) setOrder(new RNG(newSeed()).shuffle(ORAL_QUESTIONS.map((_, i) => i)));
  }

  return (
    <div className="card" style={{ maxWidth: 780 }}>
      <div className="spread" style={{ marginBottom: 12 }}>
        <div className="card-title" style={{ margin: 0 }}>🎤 Oral examination</div>
        <div className="row">
          <span className="chip accent">Lecture {CHAPTER_MAP[q.chapter]?.num}</span>
          {answered > 0 && <span className="chip">{answered} answered · self-rated {(avg * 100).toFixed(0)}%</span>}
        </div>
      </div>

      <div className="msg bot" style={{ maxWidth: '100%', fontSize: 15 }}>
        <Md>{q.q}</Md>
      </div>

      {phase === 'think' && (
        <div style={{ marginTop: 14 }}>
          <p className="small muted">Answer <strong>out loud</strong> — really. Speaking exposes gaps that silent nodding hides. When you have said your answer, continue.</p>
          <button className="btn primary" onClick={() => setPhase('follow')}>I've answered out loud →</button>
        </div>
      )}

      {phase === 'follow' && (
        <div className="fade-up" style={{ marginTop: 14 }}>
          <div className="msg bot" style={{ maxWidth: '100%' }}>
            <strong>Follow-up (the real test):</strong> <Md>{q.followUp}</Md>
          </div>
          <button className="btn primary" style={{ marginTop: 12 }} onClick={() => setPhase('model')}>Answered — show the model answer</button>
        </div>
      )}

      {phase === 'model' && (
        <div className="fade-up" style={{ marginTop: 14 }}>
          <div className="callout insight">
            <span className="co-icon" aria-hidden>📖</span>
            <div>
              <div className="callout-title">Model answer</div>
              <Md>{q.modelAnswer}</Md>
            </div>
          </div>
          <p className="small muted">Compare honestly with what you actually said — not what you *would* have said.</p>
          <div className="row">
            <button className="btn small danger" onClick={() => grade(0)}>Missed it</button>
            <button className="btn small" onClick={() => grade(0.5)}>Partial</button>
            <button className="btn small" style={{ borderColor: 'var(--ok)', color: 'var(--ok)' }} onClick={() => grade(1)}>Nailed it</button>
          </div>
        </div>
      )}
    </div>
  );
}
