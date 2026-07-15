import { useMemo, useState } from 'react';
import { CHAPTERS } from '../content/index';
import { FORMULAS } from '../content/formulas';
import { SIMS } from '../sims/registry';
import { TOPICS } from '../content/topics';
import { Md } from '../components/Math';

interface Hit {
  kind: 'chapter' | 'section' | 'concept' | 'example' | 'formula' | 'sim' | 'quiz' | 'topic';
  title: string;
  snippet: string;
  href: string;
  chapter?: number;
}

function buildIndex(): Hit[] {
  const hits: Hit[] = [];
  for (const c of CHAPTERS) {
    hits.push({ kind: 'chapter', title: `Lecture ${c.num}: ${c.title}`, snippet: c.subtitle, href: `#/learn/${c.id}`, chapter: c.num });
    c.sections.forEach((s, si) => {
      hits.push({ kind: 'section', title: s.title, snippet: firstText(s.blocks), href: `#/learn/${c.id}?t=sec${si}`, chapter: c.num });
      for (const b of s.blocks) {
        if (b.t === 'concept') hits.push({ kind: 'concept', title: b.title, snippet: b.depths.student.slice(0, 180), href: `#/learn/${c.id}?t=sec${si}`, chapter: c.num });
        if (b.t === 'example') hits.push({ kind: 'example', title: b.title, snippet: b.statement.slice(0, 180), href: `#/learn/${c.id}?t=sec${si}`, chapter: c.num });
        if (b.t === 'derivation') hits.push({ kind: 'concept', title: `Derivation: ${b.title}`, snippet: b.steps.map((st) => st.why).join(' ').slice(0, 160), href: `#/learn/${c.id}?t=sec${si}`, chapter: c.num });
      }
    });
    for (const q of c.quiz) {
      hits.push({ kind: 'quiz', title: `Quiz: ${q.prompt.slice(0, 90)}`, snippet: q.explanation.slice(0, 160), href: `#/learn/${c.id}?t=quiz`, chapter: c.num });
    }
  }
  for (const f of FORMULAS) {
    const ch = CHAPTERS.find((c) => c.id === f.chapter);
    hits.push({ kind: 'formula', title: f.name, snippet: f.meaning, href: `#/formulas?f=${f.id}`, chapter: ch?.num });
  }
  for (const s of SIMS) {
    const ch = CHAPTERS.find((c) => c.id === s.chapter);
    hits.push({ kind: 'sim', title: s.title, snippet: s.desc, href: `#/lab/${s.id}`, chapter: ch?.num });
  }
  for (const t of TOPICS) {
    const ch = CHAPTERS.find((c) => c.id === t.chapter);
    hits.push({ kind: 'topic', title: `Practice: ${t.name}`, snippet: t.short, href: `#/practice?topic=${t.id}`, chapter: ch?.num });
  }
  return hits;
}

function firstText(blocks: { t: string; md?: string }[]): string {
  const p = blocks.find((b) => b.t === 'p') as { md?: string } | undefined;
  return (p?.md ?? '').slice(0, 180);
}

const KIND_META: Record<Hit['kind'], { icon: string; label: string }> = {
  chapter: { icon: '📖', label: 'chapter' },
  section: { icon: '§', label: 'section' },
  concept: { icon: '💡', label: 'concept' },
  example: { icon: '📝', label: 'example' },
  formula: { icon: 'ƒ', label: 'formula' },
  sim: { icon: '⚡', label: 'simulator' },
  quiz: { icon: '✅', label: 'quiz' },
  topic: { icon: '✏️', label: 'practice' },
};

export default function Search() {
  const index = useMemo(buildIndex, []);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<'all' | Hit['kind']>('all');

  const results = useMemo(() => {
    if (q.trim().length < 2) return [];
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return index
      .map((h) => {
        const hay = `${h.title} ${h.snippet}`.toLowerCase();
        let score = 0;
        for (const t of terms) {
          if (h.title.toLowerCase().includes(t)) score += 3;
          else if (hay.includes(t)) score += 1;
        }
        return { h, score };
      })
      .filter((r) => r.score > 0 && (kind === 'all' || r.h.kind === kind))
      .sort((a, b) => b.score - a.score)
      .slice(0, 40)
      .map((r) => r.h);
  }, [q, kind, index]);

  return (
    <div className="content fade-up">
      <div className="page-title">Search Everything</div>
      <div className="page-sub">Concepts, formulas, examples, derivations, quiz questions, simulators, practice topics — one box.</div>
      <input
        className="input"
        style={{ fontSize: 16, padding: '13px 16px', marginBottom: 12 }}
        placeholder="Try: miller, pinch-off, CMRR, 555 duty cycle, cascode…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus
        aria-label="search"
      />
      <div className="row" style={{ marginBottom: 16 }}>
        {(['all', 'concept', 'formula', 'example', 'sim', 'quiz', 'topic'] as const).map((k) => (
          <button key={k} className={`btn small ${kind === k ? 'primary' : ''}`} onClick={() => setKind(k)}>
            {k === 'all' ? 'All' : `${KIND_META[k].icon} ${KIND_META[k].label}`}
          </button>
        ))}
      </div>
      {q.trim().length >= 2 && results.length === 0 && <p className="muted">Nothing found for “{q}”.</p>}
      {results.map((h, i) => (
        <a key={i} className="search-hit" href={h.href}>
          <div className="row" style={{ marginBottom: 3 }}>
            <span className="chip">{KIND_META[h.kind].icon} {KIND_META[h.kind].label}</span>
            {h.chapter && <span className="chip accent">Lecture {h.chapter}</span>}
            <strong style={{ fontSize: 14 }}><Md>{h.title}</Md></strong>
          </div>
          <div className="small muted"><Md>{h.snippet}</Md>…</div>
        </a>
      ))}
    </div>
  );
}
