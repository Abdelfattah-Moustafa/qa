import { useNavigate } from 'react-router-dom';
import { CHAPTERS } from '../content/index';
import { ALL_TOPIC_IDS, TOPICS } from '../content/topics';
import { examReadiness, masteryOf, studyStreak, useAppState } from '../lib/store';
import { Stat } from '../components/ui';
import { fmtDuration, todayKey } from '../lib/format';
import { buildDeck } from '../content/flashcards';
import { isDue } from '../lib/srs';

export default function Dashboard() {
  const s = useAppState();
  const nav = useNavigate();
  const streak = studyStreak(s);
  const readiness = examReadiness(s, ALL_TOPIC_IDS);
  const totalSeconds = Object.values(s.days).reduce((a, d) => a + d.seconds, 0);
  const accuracy = s.totalQuestions ? s.totalCorrect / s.totalQuestions : 0;
  const today = s.days[todayKey()];

  const deck = buildDeck();
  const dueCards = deck.filter((c) => {
    const card = s.srs[c.id];
    return !card || isDue(card);
  }).length;

  const weakest = [...TOPICS]
    .filter((t) => (s.mastery[t.id]?.attempts ?? 0) > 0)
    .sort((a, b) => masteryOf(s, a.id) - masteryOf(s, b.id))
    .slice(0, 3);

  const nextChapter = CHAPTERS.find((c) => c.sections.some((sec) => !s.readSections[`${c.id}/${sec.id}`]));
  const unresolved = s.mistakes.filter((m) => !m.resolved).length;

  return (
    <div className="content fade-up">
      <div className="hero" style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 24 }}>EED311 · Electronic Circuits</h1>
        <p className="muted" style={{ maxWidth: 640 }}>
          Seven lectures. Fifteen practice topics. Unlimited questions. The goal is not to memorize — it is to reason from
          device physics to circuit behavior until unfamiliar problems feel familiar.
        </p>
        <div className="row">
          <button className="btn primary" onClick={() => nav(nextChapter ? `/learn/${nextChapter.id}` : '/learn')}>
            {nextChapter ? `📖 Continue: Lecture ${nextChapter.num}` : '📖 Review chapters'}
          </button>
          <button className="btn" onClick={() => nav('/practice')}>✏️ Practice</button>
          {dueCards > 0 && <button className="btn" onClick={() => nav('/flashcards')}>🃏 {dueCards} cards due</button>}
        </div>
      </div>

      <div className="grid3" style={{ marginBottom: 20 }}>
        <Stat label="Exam readiness" value={`${Math.round(readiness * 100)}%`} tone={readiness > 0.7 ? 'ok' : readiness > 0.4 ? 'warn' : 'bad'}
          sub={readiness > 0.85 ? 'A+ trajectory 🚀' : readiness > 0.7 ? 'A range — push the weak spots' : readiness > 0.4 ? 'Building… keep practicing' : 'Early days — work through the chapters'} />
        <Stat label="Study streak" value={`${streak} day${streak === 1 ? '' : 's'} 🔥`} sub={today ? `today: ${fmtDuration(today.seconds)} · ${today.questions} questions` : 'nothing yet today'} />
        <Stat label="Accuracy" value={s.totalQuestions ? `${Math.round(accuracy * 100)}%` : '—'} sub={`${s.totalCorrect}/${s.totalQuestions} first-try correct · ${fmtDuration(totalSeconds)} total`} tone={accuracy > 0.7 ? 'ok' : undefined} />
      </div>

      <div className="grid2">
        <div className="card">
          <div className="spread">
            <div className="card-title">Mastery by topic</div>
            <a className="small" href="#/practice">practice →</a>
          </div>
          {TOPICS.map((t) => {
            const m = masteryOf(s, t.id);
            const attempts = s.mastery[t.id]?.attempts ?? 0;
            return (
              <div key={t.id} style={{ marginBottom: 9 }}>
                <div className="spread small">
                  <span style={{ fontWeight: 600 }}>{t.name}</span>
                  <span className="faint mono">{attempts === 0 ? '·' : `${Math.round(m * 100)}%`}</span>
                </div>
                <div className="bar thin">
                  <div style={{ width: `${m * 100}%`, background: m > 0.7 ? 'var(--ok)' : m > 0.4 ? 'var(--grad)' : 'var(--warn)' }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="stack">
          {weakest.length > 0 && (
            <div className="card">
              <div className="card-title">🎯 Attack your weak spots</div>
              {weakest.map((t) => (
                <div key={t.id} className="spread" style={{ marginBottom: 8 }}>
                  <div>
                    <div className="small" style={{ fontWeight: 650 }}>{t.name}</div>
                    <div className="small faint">{Math.round(masteryOf(s, t.id) * 100)}% mastery</div>
                  </div>
                  <button className="btn small" onClick={() => nav(`/practice?topic=${t.id}`)}>Practice</button>
                </div>
              ))}
            </div>
          )}
          {unresolved > 0 && (
            <div className="card" style={{ borderColor: 'var(--warn)' }}>
              <div className="card-title">🔬 Mistake Lab</div>
              <p className="small muted">{unresolved} unresolved mistake{unresolved === 1 ? '' : 's'} logged. Mistakes you revisit are the highest-yield studying there is.</p>
              <button className="btn small" onClick={() => nav('/mistakes')}>Review mistakes →</button>
            </div>
          )}
          <div className="card">
            <div className="card-title">📅 A+ study loop</div>
            <ol className="small" style={{ paddingLeft: 20, margin: 0 }}>
              <li style={{ marginBottom: 6 }}><strong>Read</strong> a chapter section — play with every embedded simulator.</li>
              <li style={{ marginBottom: 6 }}><strong>Quiz</strong> it. Below 80%? Re-read only the failed concepts.</li>
              <li style={{ marginBottom: 6 }}><strong>Practice</strong> the topic until mastery clears 70%.</li>
              <li style={{ marginBottom: 6 }}><strong>Flashcards</strong> daily — 10 minutes protects everything.</li>
              <li><strong>Exam</strong> weekly in Professor Mode; feed every error back into the loop.</li>
            </ol>
          </div>
        </div>
      </div>

      {s.exams.length > 0 && (
        <div className="card" style={{ marginTop: 18 }}>
          <div className="card-title">Exam history</div>
          <div className="row" style={{ alignItems: 'flex-end', gap: 6, height: 90 }}>
            {s.exams.slice(0, 16).reverse().map((e) => {
              const p = e.score / e.totalMarks;
              return (
                <div key={e.id} title={`${Math.round(p * 100)}% · ${new Date(e.ts).toLocaleDateString()}`}
                  style={{ width: 26, height: `${Math.max(8, p * 100)}%`, borderRadius: 6, background: p >= 0.7 ? 'var(--ok)' : p >= 0.5 ? 'var(--warn)' : 'var(--bad)', opacity: 0.85 }} />
              );
            })}
          </div>
          <div className="small faint">Most recent on the right · green ≥ 70%</div>
        </div>
      )}
    </div>
  );
}
