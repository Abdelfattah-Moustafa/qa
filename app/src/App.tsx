import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { addStudySeconds, setTheme, useAppState } from './lib/store';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Learn = lazy(() => import('./pages/Learn'));
const ChapterPage = lazy(() => import('./pages/ChapterPage'));
const Practice = lazy(() => import('./pages/Practice'));
const Exam = lazy(() => import('./pages/Exam'));
const Lab = lazy(() => import('./pages/Lab'));
const BodeBuilder = lazy(() => import('./pages/BodeBuilder'));
const Regions = lazy(() => import('./pages/Regions'));
const Tutor = lazy(() => import('./pages/Tutor'));
const Flashcards = lazy(() => import('./pages/Flashcards'));
const Formulas = lazy(() => import('./pages/Formulas'));
const Mistakes = lazy(() => import('./pages/Mistakes'));
const Search = lazy(() => import('./pages/Search'));

const NAV = [
  { section: 'Study', items: [
    { to: '/', label: 'Dashboard', icon: '⌂' },
    { to: '/learn', label: 'Chapters', icon: '📖' },
    { to: '/flashcards', label: 'Flashcards', icon: '🃏' },
    { to: '/formulas', label: 'Formula Explorer', icon: 'ƒ' },
  ]},
  { section: 'Practice', items: [
    { to: '/practice', label: 'Practice', icon: '✏️' },
    { to: '/exam', label: 'Exam Hall', icon: '⏱' },
    { to: '/tutor', label: 'Socratic Tutor', icon: '🦉' },
    { to: '/mistakes', label: 'Mistake Lab', icon: '🔬' },
  ]},
  { section: 'Explore', items: [
    { to: '/lab', label: 'Circuit Lab', icon: '⚡' },
    { to: '/bode', label: 'Bode Builder', icon: '📈' },
    { to: '/regions', label: 'Region Visualizer', icon: '🗺' },
    { to: '/search', label: 'Search', icon: '🔍' },
  ]},
];

export default function App() {
  const s = useAppState();
  const [navOpen, setNavOpen] = useState(false);
  const loc = useLocation();

  useEffect(() => { setNavOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);

  // study time tracking (only while tab is visible)
  const lastTick = useRef(Date.now());
  useEffect(() => {
    const iv = setInterval(() => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        addStudySeconds(Math.min(30, (now - lastTick.current) / 1000));
        lastTick.current = now;
      } else {
        lastTick.current = Date.now();
      }
    }, 15000);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="shell">
      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} />}
      <aside className={`sidebar ${navOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-logo" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 64 64"><path d="M14 32h8l4-12 8 24 4-12h12" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
          <div>
            Circuit Mastery
            <small>EED311 · Electronic Circuits</small>
          </div>
        </div>
        {NAV.map((sec) => (
          <div key={sec.section}>
            <div className="nav-section">{sec.section}</div>
            {sec.items.map((it) => (
              <NavLink key={it.to} to={it.to} end={it.to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span style={{ width: 20, textAlign: 'center' }} aria-hidden>{it.icon}</span>
                {it.label}
              </NavLink>
            ))}
          </div>
        ))}
        <div style={{ marginTop: 'auto', paddingTop: 16 }}>
          <button
            className="btn ghost"
            style={{ width: '100%', justifyContent: 'flex-start' }}
            onClick={() => setTheme(s.settings.theme === 'dark' ? 'light' : 'dark')}
          >
            {s.settings.theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode'}
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="btn ghost small menu-btn" aria-label="Open menu" onClick={() => setNavOpen(true)}>☰</button>
          <TopbarTitle path={loc.pathname} />
          <div style={{ marginLeft: 'auto' }} className="row">
            <StreakBadge />
          </div>
        </header>
        <Suspense fallback={<div className="content"><div className="muted" style={{ padding: 40, textAlign: 'center' }}>Loading…</div></div>}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/learn/:id" element={<ChapterPage />} />
            <Route path="/practice" element={<Practice />} />
            <Route path="/exam" element={<Exam />} />
            <Route path="/lab" element={<Lab />} />
            <Route path="/lab/:simId" element={<Lab />} />
            <Route path="/bode" element={<BodeBuilder />} />
            <Route path="/regions" element={<Regions />} />
            <Route path="/tutor" element={<Tutor />} />
            <Route path="/flashcards" element={<Flashcards />} />
            <Route path="/formulas" element={<Formulas />} />
            <Route path="/mistakes" element={<Mistakes />} />
            <Route path="/search" element={<Search />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}

function TopbarTitle({ path }: { path: string }) {
  const label =
    path === '/' ? 'Dashboard'
    : path.startsWith('/learn') ? 'Interactive Textbook'
    : path.startsWith('/practice') ? 'Adaptive Practice'
    : path.startsWith('/exam') ? 'Exam Hall'
    : path.startsWith('/lab') ? 'Circuit Lab'
    : path.startsWith('/bode') ? 'Bode Plot Builder'
    : path.startsWith('/regions') ? 'Operating Region Visualizer'
    : path.startsWith('/tutor') ? 'Socratic Tutor'
    : path.startsWith('/flashcards') ? 'Spaced Repetition'
    : path.startsWith('/formulas') ? 'Formula Explorer'
    : path.startsWith('/mistakes') ? 'Mistake Lab'
    : path.startsWith('/search') ? 'Search Everything'
    : 'Circuit Mastery';
  return <div style={{ fontWeight: 700, fontSize: 15 }}>{label}</div>;
}

function StreakBadge() {
  const s = useAppState();
  const days = Object.values(s.days).filter((d) => d.seconds > 60 || d.questions > 0).length;
  return (
    <span className="chip accent" title="Days with study activity">
      🔥 {days} day{days === 1 ? '' : 's'} studied
    </span>
  );
}
