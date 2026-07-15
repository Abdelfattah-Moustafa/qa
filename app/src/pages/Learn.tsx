import { useNavigate } from 'react-router-dom';
import { CHAPTERS } from '../content/index';
import { useAppState } from '../lib/store';
import { Bar } from '../components/ui';

export default function Learn() {
  const s = useAppState();
  const nav = useNavigate();
  return (
    <div className="content fade-up">
      <div className="page-title">Interactive Textbook</div>
      <div className="page-sub">The seven EED311 lectures, rebuilt as interactive chapters — concepts at four depths, live simulations, full derivations, lecture examples solved step by step, quizzes, exam tips and the classic traps.</div>
      <div className="stack">
        {CHAPTERS.map((c) => {
          const read = c.sections.filter((sec) => s.readSections[`${c.id}/${sec.id}`]).length;
          const progress = read / c.sections.length;
          const quiz = s.quizBest[c.id];
          return (
            <button key={c.id} className="card" style={{ textAlign: 'left', cursor: 'pointer', display: 'block' }} onClick={() => nav(`/learn/${c.id}`)}>
              <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <div style={{ fontSize: 30, width: 52, height: 52, borderRadius: 14, background: `color-mix(in srgb, ${c.color} 16%, transparent)`, display: 'grid', placeItems: 'center', flexShrink: 0 }} aria-hidden>{c.icon}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="spread">
                    <div style={{ fontWeight: 750, fontSize: 16 }}>Lecture {c.num} · {c.title}</div>
                    <div className="row">
                      {quiz !== undefined && <span className={`chip ${quiz >= 80 ? 'ok' : 'warn'}`}>quiz {quiz}%</span>}
                      <span className="chip">{c.minutes} min</span>
                    </div>
                  </div>
                  <div className="small muted" style={{ margin: '2px 0 10px' }}>{c.subtitle}</div>
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <div style={{ flex: 1 }}><Bar value={progress} thin /></div>
                    <span className="small faint" style={{ whiteSpace: 'nowrap' }}>{read}/{c.sections.length} sections</span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
