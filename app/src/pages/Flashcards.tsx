import { useMemo, useState } from 'react';
import { buildDeck, type CardDef } from '../content/flashcards';
import { CHAPTER_MAP } from '../content/index';
import { isDue, newCard, review } from '../lib/srs';
import { saveSrsCard, useAppState } from '../lib/store';
import { Md } from '../components/Math';
import { Stat } from '../components/ui';

export default function Flashcards() {
  const s = useAppState();
  const deck = useMemo(buildDeck, []);
  const [session, setSession] = useState<CardDef[] | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [chapterFilter, setChapterFilter] = useState<string>('all');

  const withState = deck.map((c) => ({ def: c, card: s.srs[c.id] ?? null }));
  const due = withState.filter((c) => !c.card || isDue(c.card));
  const learned = withState.filter((c) => c.card && c.card.reps > 0).length;

  function start() {
    const pool = due.filter((c) => chapterFilter === 'all' || c.def.chapter === chapterFilter);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 20).map((c) => c.def);
    setSession(shuffled);
    setDone(0);
    setFlipped(false);
  }

  function rate(quality: 1 | 3 | 4 | 5) {
    if (!session) return;
    const def = session[0];
    const card = s.srs[def.id] ?? newCard(def.id);
    saveSrsCard(review(card, quality));
    const rest = session.slice(1);
    if (quality === 1) rest.push(def); // repeat failed card at end of session
    setSession(rest);
    setFlipped(false);
    setDone(done + (quality === 1 ? 0 : 1));
  }

  if (session && session.length > 0) {
    const def = session[0];
    return (
      <div className="content fade-up" style={{ maxWidth: 680 }}>
        <div className="spread" style={{ marginBottom: 14 }}>
          <span className="chip accent">Lecture {CHAPTER_MAP[def.chapter]?.num} · {def.kind}</span>
          <span className="chip">{session.length} left · {done} done</span>
        </div>
        <div className={`flashcard ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(!flipped)} role="button" tabIndex={0}
          onKeyDown={(e) => e.key === ' ' && (e.preventDefault(), setFlipped(!flipped))} aria-label="flashcard — click to flip">
          <div className="flashcard-inner">
            <div className="flashcard-face"><div style={{ fontSize: 16 }}><Md>{def.front}</Md></div></div>
            <div className="flashcard-face back"><div style={{ fontSize: 15 }}><Md>{def.back}</Md></div></div>
          </div>
        </div>
        <div className="small faint" style={{ textAlign: 'center', margin: '10px 0' }}>
          {flipped ? 'How well did you recall it — honestly?' : 'Recall the answer fully, then click to flip'}
        </div>
        {flipped && (
          <div className="row pop" style={{ justifyContent: 'center' }}>
            <button className="btn danger" onClick={() => rate(1)}>Again</button>
            <button className="btn" onClick={() => rate(3)}>Hard</button>
            <button className="btn" style={{ borderColor: 'var(--ok)', color: 'var(--ok)' }} onClick={() => rate(4)}>Good</button>
            <button className="btn primary" onClick={() => rate(5)}>Easy</button>
          </div>
        )}
        <div style={{ textAlign: 'center', marginTop: 18 }}>
          <button className="btn ghost small" onClick={() => setSession(null)}>End session</button>
        </div>
      </div>
    );
  }

  if (session && session.length === 0) {
    return (
      <div className="content fade-up" style={{ textAlign: 'center', paddingTop: 60 }}>
        <div style={{ fontSize: 48 }}>🎉</div>
        <h2>Session complete — {done} cards reviewed</h2>
        <p className="muted">Spaced repetition scheduled the next appearance of every card based on your honesty. Come back tomorrow.</p>
        <button className="btn primary" onClick={() => setSession(null)}>Back to deck</button>
      </div>
    );
  }

  const chapters = ['all', ...Object.keys(CHAPTER_MAP)];
  return (
    <div className="content fade-up">
      <div className="page-title">Spaced Repetition</div>
      <div className="page-sub">Auto-generated from every formula, key concept and common mistake in the course. SM-2 scheduling: cards you know retreat into the future; cards you fumble come back tomorrow.</div>
      <div className="grid3" style={{ marginBottom: 18 }}>
        <Stat label="Due now" value={due.length} tone={due.length > 0 ? 'warn' : 'ok'} />
        <Stat label="Learning" value={learned} sub={`of ${deck.length} total cards`} />
        <Stat label="Deck" value={deck.length} sub="formulas + concepts + traps" />
      </div>
      <div className="row" style={{ marginBottom: 16 }}>
        <span className="small muted">Filter:</span>
        {chapters.map((c) => (
          <button key={c} className={`btn small ${chapterFilter === c ? 'primary' : ''}`} onClick={() => setChapterFilter(c)}>
            {c === 'all' ? 'All' : `Lec ${CHAPTER_MAP[c].num}`}
          </button>
        ))}
      </div>
      <button className="btn primary" onClick={start} disabled={due.length === 0}>
        {due.length === 0 ? 'Nothing due — come back later 🎉' : `Start session (${Math.min(20, due.filter((c) => chapterFilter === 'all' || c.def.chapter === chapterFilter).length)} cards)`}
      </button>
    </div>
  );
}
