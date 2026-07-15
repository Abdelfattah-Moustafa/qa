import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CHAPTER_MAP } from '../content/index';
import { FORMULA_MAP } from '../content/formulas';
import type { Block, Chapter, Depth, QuizQuestion, Section } from '../lib/types';
import { M, Md } from '../components/Math';
import { Callout, Collapsible, Tabs } from '../components/ui';
import { SIM_MAP } from '../sims/registry';
import { markSectionRead, recordQuizScore, setDepth, useAppState } from '../lib/store';

const DEPTHS: { id: Depth; label: string }[] = [
  { id: 'eli10', label: '👶 Like I\'m 10' },
  { id: 'student', label: '🎓 Student' },
  { id: 'engineer', label: '⚙️ Engineer' },
  { id: 'professor', label: '🧠 Professor' },
];

export default function ChapterPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const chapter = id ? CHAPTER_MAP[id] : undefined;
  const [params, setParams] = useSearchParams();
  const tab = params.get('t') ?? 'sec0';

  if (!chapter) return <div className="content">Chapter not found. <a href="#/learn">Back to chapters</a></div>;

  const tabs = [
    ...chapter.sections.map((s, i) => ({ id: `sec${i}`, label: `${i + 1}. ${s.title.split(':')[0]}` })),
    { id: 'quiz', label: '✅ Quiz' },
    { id: 'wrap', label: '📋 Summary & Tips' },
  ];

  return (
    <div className="content fade-up">
      <div className="row" style={{ marginBottom: 6 }}>
        <button className="btn ghost small" onClick={() => nav('/learn')}>← Chapters</button>
        <span className="chip accent">Lecture {chapter.num}</span>
        <span className="chip">{chapter.minutes} min</span>
      </div>
      <div className="page-title" style={{ fontSize: 23 }}>{chapter.icon} {chapter.title}</div>
      <div className="page-sub">{chapter.subtitle}</div>

      <div style={{ overflowX: 'auto', marginBottom: 18 }}>
        <Tabs tabs={tabs} active={tab} onChange={(t) => setParams({ t })} />
      </div>

      {tab.startsWith('sec') && (
        <SectionView
          key={tab}
          chapter={chapter}
          index={parseInt(tab.slice(3), 10)}
          onNext={() => {
            const i = parseInt(tab.slice(3), 10);
            setParams({ t: i + 1 < chapter.sections.length ? `sec${i + 1}` : 'quiz' });
          }}
        />
      )}
      {tab === 'quiz' && <QuizView chapter={chapter} onDone={() => setParams({ t: 'wrap' })} />}
      {tab === 'wrap' && <WrapView chapter={chapter} />}
    </div>
  );
}

function SectionView({ chapter, index, onNext }: { chapter: Chapter; index: number; onNext: () => void }) {
  const section: Section | undefined = chapter.sections[index];
  useEffect(() => {
    if (!section) return;
    const t = setTimeout(() => markSectionRead(chapter.id, section.id), 8000);
    return () => clearTimeout(t);
  }, [chapter.id, section]);
  if (!section) return null;
  return (
    <div className="fade-up">
      <h2 style={{ fontSize: 19 }}>{section.title}</h2>
      {section.blocks.map((b, i) => <BlockView key={i} b={b} />)}
      <div className="row" style={{ marginTop: 20 }}>
        <button className="btn primary" onClick={onNext}>
          {index + 1 < chapter.sections.length ? `Next: ${chapter.sections[index + 1].title} →` : 'Take the quiz →'}
        </button>
      </div>
    </div>
  );
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'p': return <p style={{ fontSize: 15 }}><Md>{b.md}</Md></p>;
    case 'h': return <h3 style={{ fontSize: 16.5, marginTop: 22 }}>{b.text}</h3>;
    case 'math': return <M block>{b.tex}</M>;
    case 'list':
      return b.ordered
        ? <ol style={{ fontSize: 14.5, paddingLeft: 22 }}>{b.items.map((it, i) => <li key={i} style={{ marginBottom: 5 }}><Md>{it}</Md></li>)}</ol>
        : <ul style={{ fontSize: 14.5, paddingLeft: 22 }}>{b.items.map((it, i) => <li key={i} style={{ marginBottom: 5 }}><Md>{it}</Md></li>)}</ul>;
    case 'callout':
      return <Callout kind={b.kind} title={b.title}><Md>{b.md}</Md></Callout>;
    case 'table':
      return (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>{b.head.map((h, i) => <th key={i}><Md>{h}</Md></th>)}</tr></thead>
            <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Md>{c}</Md></td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    case 'concept': return <ConceptView id={b.id} title={b.title} depths={b.depths} />;
    case 'derivation':
      return (
        <div className="card flat" style={{ margin: '16px 0', background: 'var(--surface-2)' }}>
          <div className="card-title">🧮 Derivation: {b.title}</div>
          {b.intro && <p className="small muted"><Md>{b.intro}</Md></p>}
          {b.assumptions && (
            <div className="small" style={{ marginBottom: 10 }}>
              <strong>Assumptions:</strong>
              <ul style={{ margin: '4px 0', paddingLeft: 20 }}>{b.assumptions.map((a, i) => <li key={i}><Md>{a}</Md></li>)}</ul>
            </div>
          )}
          {b.steps.map((s, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '24px 1fr', gap: 10, marginBottom: 12, alignItems: 'start' }}>
              <span className="step-num">{i + 1}</span>
              <div style={{ minWidth: 0 }}>
                <M block>{s.tex}</M>
                <div className="small muted" style={{ marginTop: -4 }}><strong style={{ color: 'var(--accent-strong)' }}>why valid: </strong><Md>{s.why}</Md></div>
              </div>
            </div>
          ))}
        </div>
      );
    case 'example':
      return (
        <Collapsible title={<span>📝 {b.title}{b.source ? <span className="chip" style={{ marginLeft: 8 }}>{b.source}</span> : null}</span>}>
          <p className="small" style={{ fontWeight: 600 }}><Md>{b.statement}</Md></p>
          {b.steps.map((s, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '24px 1fr', gap: 10, marginBottom: 10, alignItems: 'start' }}>
              <span className="step-num">{i + 1}</span>
              <div style={{ minWidth: 0 }} className="small">
                <Md>{s.text}</Md>
                {s.tex && <M block>{s.tex}</M>}
              </div>
            </div>
          ))}
          <div className="callout whatif" style={{ marginTop: 8 }}>
            <span className="co-icon" aria-hidden>✅</span>
            <div><div className="callout-title">Answer</div><Md>{b.answer}</Md></div>
          </div>
        </Collapsible>
      );
    case 'sim': {
      const sim = SIM_MAP[b.id];
      if (!sim) return null;
      return (
        <div className="card" style={{ margin: '18px 0', borderColor: 'var(--accent-soft)' }}>
          <div className="spread" style={{ marginBottom: 10 }}>
            <div className="card-title" style={{ margin: 0 }}>⚡ {sim.title}</div>
            <a className="btn ghost small" href={`#/lab/${sim.id}`}>Open in Lab ↗</a>
          </div>
          {b.caption && <p className="small muted" style={{ marginTop: 0 }}>{b.caption}</p>}
          <sim.Component />
        </div>
      );
    }
    case 'anim': {
      const sim = SIM_MAP[b.id];
      if (!sim) return null;
      return (
        <div className="card" style={{ margin: '18px 0', borderColor: 'var(--accent-soft)' }}>
          <div className="card-title">🎞 {sim.title}</div>
          {b.caption && <p className="small muted" style={{ marginTop: 0 }}>{b.caption}</p>}
          <sim.Component />
        </div>
      );
    }
  }
}

function ConceptView({ title, depths }: { id: string; title: string; depths: Record<Depth, string> }) {
  const s = useAppState();
  const depth = s.settings.depth;
  return (
    <div className="card flat" style={{ margin: '16px 0', borderLeft: '3px solid var(--accent)' }}>
      <div className="spread" style={{ marginBottom: 8 }}>
        <div className="card-title" style={{ margin: 0 }}>💡 {title}</div>
      </div>
      <Tabs tabs={DEPTHS} active={depth} onChange={setDepth} />
      <p className="small" style={{ marginTop: 12, fontSize: 14 }}><Md>{depths[depth]}</Md></p>
    </div>
  );
}

function QuizView({ chapter, onDone }: { chapter: Chapter; onDone: () => void }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const questions = chapter.quiz;
  const score = useMemo(() => questions.filter((q) => answers[q.id] === q.correct).length, [answers, questions]);

  function submit() {
    setSubmitted(true);
    recordQuizScore(chapter.id, Math.round(100 * score / questions.length));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="fade-up">
      <h2 style={{ fontSize: 19 }}>Chapter quiz — {questions.length} questions</h2>
      {submitted && (
        <div className={`callout ${score / questions.length >= 0.8 ? 'whatif' : 'warning'}`}>
          <span className="co-icon" aria-hidden>{score / questions.length >= 0.8 ? '🏆' : '📚'}</span>
          <div>
            <div className="callout-title">{score}/{questions.length} correct ({Math.round(100 * score / questions.length)}%)</div>
            {score / questions.length >= 0.8 ? 'Strong. Move on — and let spaced repetition keep it fresh.' : 'Review the explanations below, revisit the flagged sections, then retake.'}
          </div>
        </div>
      )}
      {questions.map((q, qi) => (
        <QuizQ key={q.id} q={q} num={qi + 1} chosen={answers[q.id]} submitted={submitted} onPick={(i) => !submitted && setAnswers({ ...answers, [q.id]: i })} />
      ))}
      <div className="row" style={{ marginTop: 16 }}>
        {!submitted
          ? <button className="btn primary" disabled={Object.keys(answers).length < questions.length} onClick={submit}>Submit ({Object.keys(answers).length}/{questions.length} answered)</button>
          : <>
              <button className="btn" onClick={() => { setAnswers({}); setSubmitted(false); }}>Retake</button>
              <button className="btn primary" onClick={onDone}>Summary & exam tips →</button>
            </>}
      </div>
    </div>
  );
}

function QuizQ({ q, num, chosen, submitted, onPick }: { q: QuizQuestion; num: number; chosen?: number; submitted: boolean; onPick: (i: number) => void }) {
  return (
    <div className="card tight" style={{ marginBottom: 14 }}>
      <div style={{ fontWeight: 650, fontSize: 14.5, marginBottom: 10 }}>
        <span className="chip" style={{ marginRight: 8 }}>Q{num}</span>
        <Md>{q.prompt}</Md>
      </div>
      {q.options.map((opt, i) => {
        let cls = 'opt';
        if (submitted) {
          if (i === q.correct) cls += ' correct';
          else if (i === chosen) cls += ' wrong';
        } else if (i === chosen) cls += ' sel';
        return (
          <button key={i} className={cls} disabled={submitted} onClick={() => onPick(i)}>
            <span className="opt-key">{String.fromCharCode(65 + i)}</span>
            <span><Md>{opt}</Md></span>
          </button>
        );
      })}
      {submitted && (
        <div className="small pop" style={{ marginTop: 8, padding: '10px 12px', background: 'var(--surface-2)', borderRadius: 10 }}>
          <Md>{q.explanation}</Md>
        </div>
      )}
    </div>
  );
}

function WrapView({ chapter }: { chapter: Chapter }) {
  return (
    <div className="fade-up stack">
      <div className="card">
        <div className="card-title">📋 Summary — what must survive in your head</div>
        <ul style={{ fontSize: 14.5, paddingLeft: 22 }}>
          {chapter.summary.map((s, i) => <li key={i} style={{ marginBottom: 7 }}><Md>{s}</Md></li>)}
        </ul>
      </div>
      <div className="card">
        <div className="card-title">ƒ Formula sheet</div>
        {chapter.formulaIds.map((fid) => {
          const f = FORMULA_MAP[fid];
          if (!f) return null;
          return (
            <div key={fid} className="spread" style={{ borderBottom: '1px solid var(--border)', padding: '10px 0', gap: 16 }}>
              <div style={{ minWidth: 0 }}>
                <div className="small" style={{ fontWeight: 700 }}>{f.name}</div>
                <M block>{f.tex}</M>
              </div>
              <a className="btn ghost small" href={`#/formulas?f=${fid}`} style={{ flexShrink: 0 }}>Explore ↗</a>
            </div>
          );
        })}
      </div>
      <div className="card">
        <div className="card-title">🎯 Exam tips (from the lecture patterns)</div>
        <ul style={{ fontSize: 14.5, paddingLeft: 22 }}>
          {chapter.examTips.map((s, i) => <li key={i} style={{ marginBottom: 7 }}><Md>{s}</Md></li>)}
        </ul>
      </div>
      <div className="card">
        <div className="card-title">⚠️ Common mistakes — and their fixes</div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>The mistake</th><th>The fix</th></tr></thead>
            <tbody>
              {chapter.commonMistakes.map((m, i) => (
                <tr key={i}>
                  <td style={{ color: 'var(--bad)' }}><Md>{m.mistake}</Md></td>
                  <td style={{ color: 'var(--ok)' }}><Md>{m.fix}</Md></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="row">
        <a className="btn primary" href={`#/practice?topic=${chapter.topics[0]}`}>Practice this chapter →</a>
        <a className="btn" href="#/flashcards">Review flashcards</a>
      </div>
    </div>
  );
}
