import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TOPICS, TOPIC_MAP } from '../content/topics';
import { generate } from '../engine/generators';
import { QuestionRunner } from '../components/QuestionRunner';
import { masteryOf, suggestDifficulty, useAppState } from '../lib/store';
import { newSeed } from '../lib/rng';
import type { GenQuestion, TopicId } from '../lib/types';
import { Bar } from '../components/ui';

export default function Practice() {
  const s = useAppState();
  const [params, setParams] = useSearchParams();
  const topicParam = params.get('topic') as TopicId | null;
  const [current, setCurrent] = useState<{ q: GenQuestion; key: number } | null>(null);
  const [diffOverride, setDiffOverride] = useState<0 | 1 | 2 | 3>(0);
  const [done, setDone] = useState(false);

  const topic = topicParam && TOPIC_MAP[topicParam] ? topicParam : null;

  const weakest = useMemo(() => {
    const ranked = [...TOPICS].sort((a, b) => masteryOf(s, a.id) - masteryOf(s, b.id));
    return ranked.slice(0, 3);
  }, [s]);

  function start(t: TopicId) {
    const d = diffOverride || suggestDifficulty(s, t);
    setCurrent({ q: generate(t, d as 1 | 2 | 3, newSeed()), key: newSeed() });
    setDone(false);
    setParams({ topic: t });
  }

  function next() {
    if (topic) start(topic);
  }

  if (!topic || !current) {
    return (
      <div className="content fade-up">
        <div className="page-title">Adaptive Practice</div>
        <div className="page-sub">Unlimited generated questions with step-by-step checking. Difficulty adapts to your mastery — every question has fresh values and wording.</div>

        {weakest.some((w) => masteryOf(s, w.id) < 0.5 && (s.mastery[w.id]?.attempts ?? 0) > 0) && (
          <div className="card" style={{ marginBottom: 18, borderColor: 'var(--warn)' }}>
            <div className="card-title">🎯 Recommended for you</div>
            <div className="row">
              {weakest.map((w) => (
                <button key={w.id} className="btn small" onClick={() => { start(w.id); }}>
                  {w.name} · {Math.round(masteryOf(s, w.id) * 100)}%
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="row" style={{ marginBottom: 14 }}>
          <span className="small muted">Difficulty:</span>
          {([0, 1, 2, 3] as const).map((d) => (
            <button key={d} className={`btn small ${diffOverride === d ? 'primary' : ''}`} onClick={() => setDiffOverride(d)}>
              {d === 0 ? 'Auto (adaptive)' : '★'.repeat(d)}
            </button>
          ))}
        </div>

        <div className="grid3">
          {TOPICS.map((t) => {
            const m = masteryOf(s, t.id);
            const attempts = s.mastery[t.id]?.attempts ?? 0;
            return (
              <button key={t.id} className="card tight" style={{ textAlign: 'left', cursor: 'pointer', border: '1px solid var(--border)' }} onClick={() => start(t.id)}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{t.name}</div>
                <div className="small muted" style={{ marginBottom: 8 }}>{t.short}</div>
                <Bar value={m} thin />
                <div className="small faint" style={{ marginTop: 4 }}>
                  {attempts === 0 ? 'Not attempted yet' : `Mastery ${Math.round(m * 100)}% · ${attempts} attempts`}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const meta = TOPIC_MAP[topic];
  return (
    <div className="content fade-up">
      <div className="spread" style={{ marginBottom: 14 }}>
        <div>
          <div className="page-title" style={{ fontSize: 20 }}>{meta.name}</div>
          <div className="small muted">Mastery {Math.round(masteryOf(s, topic) * 100)}% · difficulty adapts as you improve</div>
        </div>
        <div className="row">
          <button className="btn small ghost" onClick={() => { setParams({}); setCurrent(null); }}>← All topics</button>
          <button className="btn small" onClick={next}>↻ New question</button>
        </div>
      </div>

      <div className="card">
        <QuestionRunner
          key={current.key}
          q={current.q}
          onDone={() => setDone(true)}
        />
        {done && (
          <div className="row" style={{ marginTop: 16 }}>
            <button className="btn primary" onClick={next}>Next question →</button>
            <button className="btn ghost" onClick={() => { setParams({}); setCurrent(null); }}>Change topic</button>
          </div>
        )}
      </div>
    </div>
  );
}
