import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearMistakes, resolveMistake, useAppState } from '../lib/store';
import { TOPIC_MAP } from '../content/topics';
import type { TopicId } from '../lib/types';
import { Md } from '../components/Math';
import { Stat } from '../components/ui';

export default function Mistakes() {
  const s = useAppState();
  const nav = useNavigate();
  const [filter, setFilter] = useState<'open' | 'all'>('open');

  const shown = s.mistakes.filter((m) => filter === 'all' || !m.resolved);
  const byTopic = useMemo(() => {
    const map = new Map<TopicId, number>();
    for (const m of s.mistakes.filter((x) => !x.resolved)) map.set(m.topic, (map.get(m.topic) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [s.mistakes]);

  const byCategory = useMemo(() => {
    const cats: Record<string, number> = {};
    for (const m of s.mistakes) {
      const key = m.note.includes('sign') ? 'Sign errors'
        : m.note.includes('prefix') || m.note.includes('unit') || m.note.includes('rad/s') ? 'Units & prefixes'
        : m.note.includes('factor') || m.note.includes('½') || m.note.includes('half') || m.note.includes('2×') ? 'Missing factors'
        : m.note === 'exam error' ? 'Exam errors'
        : m.note === 'numeric error' ? 'Arithmetic'
        : 'Concept confusions';
      cats[key] = (cats[key] ?? 0) + 1;
    }
    return Object.entries(cats).sort((a, b) => b[1] - a[1]);
  }, [s.mistakes]);

  const open = s.mistakes.filter((m) => !m.resolved).length;

  return (
    <div className="content fade-up">
      <div className="page-title">Mistake Lab</div>
      <div className="page-sub">Every wrong step you have ever entered, kept forever, categorized — because the errors you almost made in practice are the exact ones waiting for you in the exam hall.</div>

      <div className="grid3" style={{ marginBottom: 18 }}>
        <Stat label="Open mistakes" value={open} tone={open > 0 ? 'warn' : 'ok'} />
        <Stat label="All-time logged" value={s.mistakes.length} />
        <Stat label="Top category" value={byCategory[0]?.[0] ?? '—'} sub={byCategory[0] ? `${byCategory[0][1]} occurrences` : ''} />
      </div>

      {byTopic.length > 0 && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-title">🎯 Generate practice targeting your weak spots</div>
          <div className="row">
            {byTopic.slice(0, 5).map(([t, n]) => (
              <button key={t} className="btn small" onClick={() => nav(`/practice?topic=${t}`)}>
                {TOPIC_MAP[t].name} <span className="chip warn" style={{ marginLeft: 4 }}>{n}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {byCategory.length > 0 && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-title">Error taxonomy</div>
          {byCategory.map(([cat, n]) => (
            <div key={cat} style={{ marginBottom: 8 }}>
              <div className="spread small"><span style={{ fontWeight: 600 }}>{cat}</span><span className="mono faint">{n}</span></div>
              <div className="bar thin"><div style={{ width: `${(n / s.mistakes.length) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      )}

      <div className="spread" style={{ marginBottom: 10 }}>
        <div className="row">
          <button className={`btn small ${filter === 'open' ? 'primary' : ''}`} onClick={() => setFilter('open')}>Open ({open})</button>
          <button className={`btn small ${filter === 'all' ? 'primary' : ''}`} onClick={() => setFilter('all')}>All ({s.mistakes.length})</button>
        </div>
        {s.mistakes.length > 0 && <button className="btn ghost small" onClick={() => confirm('Clear the entire mistake history?') && clearMistakes()}>Clear history</button>}
      </div>

      {shown.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 40 }}>🧼</div>
          <p className="muted">{s.mistakes.length === 0 ? 'No mistakes logged yet. Go practice — mistakes made here are marks saved there.' : 'All mistakes resolved. Excellent.'}</p>
        </div>
      ) : (
        <div className="stack">
          {shown.map((m) => (
            <div key={m.id} className="card tight" style={{ opacity: m.resolved ? 0.55 : 1 }}>
              <div className="spread">
                <div className="row">
                  <span className="chip accent">{TOPIC_MAP[m.topic]?.name}</span>
                  <span className="small faint">{new Date(m.ts).toLocaleString()}</span>
                </div>
                {!m.resolved && (
                  <div className="row">
                    <button className="btn small" onClick={() => nav(`/practice?topic=${m.topic}`)}>Retry topic</button>
                    <button className="btn ghost small" onClick={() => resolveMistake(m.id)}>✓ Resolved</button>
                  </div>
                )}
              </div>
              <div className="small" style={{ fontWeight: 650, margin: '6px 0 2px' }}>{m.qTitle}</div>
              <div className="small muted"><Md>{m.stepPrompt}</Md></div>
              <div className="small mono" style={{ marginTop: 6 }}>
                <span style={{ color: 'var(--bad)' }}>you: {m.yourAnswer}</span>
                {'  →  '}
                <span style={{ color: 'var(--ok)' }}>correct: {m.correctAnswer}</span>
              </div>
              {m.note !== 'numeric error' && m.note !== 'exam error' && (
                <div className="small" style={{ marginTop: 4, color: 'var(--warn)' }}>🎯 <Md>{m.note}</Md></div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
