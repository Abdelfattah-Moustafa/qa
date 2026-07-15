import { useNavigate, useParams } from 'react-router-dom';
import { SIMS, SIM_MAP } from '../sims/registry';
import { CHAPTER_MAP } from '../content/index';

export default function Lab() {
  const { simId } = useParams();
  const nav = useNavigate();
  const sim = simId ? SIM_MAP[simId] : null;

  if (sim) {
    const chapter = CHAPTER_MAP[sim.chapter];
    return (
      <div className="content wide fade-up">
        <div className="spread" style={{ marginBottom: 14 }}>
          <div>
            <div className="page-title" style={{ fontSize: 20 }}>{sim.icon} {sim.title}</div>
            <div className="small muted">{sim.desc}</div>
          </div>
          <div className="row">
            <a className="btn small ghost" href={`#/learn/${sim.chapter}`}>📖 Lecture {chapter?.num}</a>
            <button className="btn small" onClick={() => nav('/lab')}>← All labs</button>
          </div>
        </div>
        <div className="card">
          <sim.Component />
        </div>
      </div>
    );
  }

  const sims = SIMS.filter((s) => s.kind === 'sim');
  const anims = SIMS.filter((s) => s.kind === 'anim');
  return (
    <div className="content fade-up">
      <div className="page-title">Circuit Lab</div>
      <div className="page-sub">Every simulator has sliders for every parameter — currents, voltages, gain, regions and waveforms update instantly. Break things on purpose; that is what the lab is for.</div>

      <h3 style={{ fontSize: 15, margin: '10px 0' }}>Interactive simulators</h3>
      <div className="grid3">
        {sims.map((s) => (
          <button key={s.id} className="card tight" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => nav(`/lab/${s.id}`)}>
            <div style={{ fontSize: 22 }}>{s.icon}</div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{s.title}</div>
            <div className="small muted">{s.desc}</div>
            <span className="chip accent" style={{ marginTop: 8 }}>Lecture {CHAPTER_MAP[s.chapter]?.num}</span>
          </button>
        ))}
      </div>

      <h3 style={{ fontSize: 15, margin: '22px 0 10px' }}>Animated concepts</h3>
      <div className="grid3">
        {anims.map((s) => (
          <button key={s.id} className="card tight" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => nav(`/lab/${s.id}`)}>
            <div style={{ fontSize: 22 }}>{s.icon}</div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{s.title}</div>
            <div className="small muted">{s.desc}</div>
            <span className="chip accent" style={{ marginTop: 8 }}>Lecture {CHAPTER_MAP[s.chapter]?.num}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
