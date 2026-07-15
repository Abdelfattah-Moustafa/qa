import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FORMULAS } from '../content/formulas';
import { CHAPTER_MAP } from '../content/index';
import type { Formula } from '../lib/types';
import { M, Md } from '../components/Math';
import { Collapsible } from '../components/ui';

export default function Formulas() {
  const [params, setParams] = useSearchParams();
  const openId = params.get('f');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const shown = useMemo(() => FORMULAS.filter((f) =>
    (filter === 'all' || f.chapter === filter) &&
    (query === '' || `${f.name} ${f.meaning}`.toLowerCase().includes(query.toLowerCase())),
  ), [filter, query]);

  return (
    <div className="content fade-up">
      <div className="page-title">Formula Explorer</div>
      <div className="page-sub">Every formula in the course with its meaning, variables, assumptions, limitations, classic mistakes — and a live calculator where it makes sense. A formula you can interrogate is a formula you understand.</div>
      <div className="row" style={{ marginBottom: 16 }}>
        <input className="input" style={{ maxWidth: 300 }} placeholder="Search formulas…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="search formulas" />
        <button className={`btn small ${filter === 'all' ? 'primary' : ''}`} onClick={() => setFilter('all')}>All</button>
        {Object.values(CHAPTER_MAP).map((c) => (
          <button key={c.id} className={`btn small ${filter === c.id ? 'primary' : ''}`} onClick={() => setFilter(c.id)}>Lec {c.num}</button>
        ))}
      </div>
      <div className="stack">
        {shown.map((f) => (
          <FormulaCard key={f.id} f={f} defaultOpen={f.id === openId} onLink={(id) => { setParams({ f: id }); document.getElementById(`formula-${id}`)?.scrollIntoView({ behavior: 'smooth' }); }} />
        ))}
        {shown.length === 0 && <p className="muted">No formulas match.</p>}
      </div>
    </div>
  );
}

function FormulaCard({ f, defaultOpen, onLink }: { f: Formula; defaultOpen?: boolean; onLink: (id: string) => void }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="card" id={`formula-${f.id}`} style={{ scrollMarginTop: 80 }}>
      <button style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }} onClick={() => setOpen(!open)} aria-expanded={open}>
        <div className="spread">
          <div>
            <div className="row">
              <span className="chip accent">Lec {CHAPTER_MAP[f.chapter]?.num}</span>
              <strong style={{ fontSize: 15 }}>{f.name}</strong>
            </div>
            <M block>{f.tex}</M>
            <div className="small muted">{f.meaning}</div>
          </div>
          <span style={{ color: 'var(--text-3)' }}>{open ? '▴' : '▾'}</span>
        </div>
      </button>

      {open && (
        <div className="fade-up" style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          {f.vars.length > 0 && (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Symbol</th><th>Meaning</th><th>Unit</th></tr></thead>
                <tbody>
                  {f.vars.map((v, i) => (
                    <tr key={i}><td><M>{v.sym}</M></td><td>{v.name}</td><td className="mono">{v.unit}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="grid2" style={{ marginTop: 10 }}>
            <div>
              <div className="small" style={{ fontWeight: 700, marginBottom: 4 }}>🧭 Physical interpretation</div>
              <p className="small muted" style={{ marginTop: 0 }}><Md>{f.interpretation}</Md></p>
              {f.assumptions.length > 0 && <>
                <div className="small" style={{ fontWeight: 700, marginBottom: 4 }}>📐 Valid only when</div>
                <ul className="small muted" style={{ marginTop: 0, paddingLeft: 18 }}>
                  {f.assumptions.map((a, i) => <li key={i}><Md>{a}</Md></li>)}
                </ul>
              </>}
              {f.limitations.length > 0 && <>
                <div className="small" style={{ fontWeight: 700, marginBottom: 4 }}>🚧 Limitations</div>
                <ul className="small muted" style={{ marginTop: 0, paddingLeft: 18 }}>
                  {f.limitations.map((a, i) => <li key={i}><Md>{a}</Md></li>)}
                </ul>
              </>}
            </div>
            <div>
              {f.mistakes.length > 0 && <>
                <div className="small" style={{ fontWeight: 700, marginBottom: 4 }}>⚠️ Classic mistakes</div>
                <ul className="small" style={{ marginTop: 0, paddingLeft: 18, color: 'var(--bad)' }}>
                  {f.mistakes.map((a, i) => <li key={i}><Md>{a}</Md></li>)}
                </ul>
              </>}
              {f.related.length > 0 && (
                <>
                  <div className="small" style={{ fontWeight: 700, marginBottom: 4 }}>🔗 Connected formulas</div>
                  <div className="row">
                    {f.related.map((rid) => {
                      const rf = FORMULAS.find((x) => x.id === rid);
                      return rf ? <button key={rid} className="btn ghost small" onClick={() => onLink(rid)}>{rf.name}</button> : null;
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
          {f.calc && (
            <Collapsible title="🧮 Calculator — plug in numbers, see intermediate steps">
              <Calculator f={f} />
            </Collapsible>
          )}
        </div>
      )}
    </div>
  );
}

function Calculator({ f }: { f: Formula }) {
  const calc = f.calc!;
  const [vals, setVals] = useState<Record<string, number>>(() => Object.fromEntries(calc.inputs.map((i) => [i.key, i.def])));
  const result = useMemo(() => {
    try { return calc.compute(vals); } catch { return null; }
  }, [calc, vals]);
  return (
    <div>
      <div className="row" style={{ marginBottom: 10 }}>
        {calc.inputs.map((inp) => (
          <label key={inp.key} className="small" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span className="faint">{inp.label}</span>
            <input
              className="input mono" style={{ width: 120 }}
              type="number" step="any"
              value={vals[inp.key]}
              onChange={(e) => setVals({ ...vals, [inp.key]: parseFloat(e.target.value) || 0 })}
            />
          </label>
        ))}
      </div>
      {result && (
        <div>
          {result.steps.map((s, i) => (
            <div key={i} className="small" style={{ display: 'flex', gap: 10, alignItems: 'baseline', marginBottom: 4 }}>
              <span className="faint">{s.label}:</span>
              {s.tex && <M>{s.tex}</M>}
              <span className="mono" style={{ fontWeight: 650 }}>{s.value}</span>
            </div>
          ))}
          <div className="callout whatif" style={{ marginTop: 8 }}>
            <span className="co-icon" aria-hidden>=</span>
            <div className="mono" style={{ fontWeight: 700 }}>{result.result}</div>
          </div>
        </div>
      )}
    </div>
  );
}
