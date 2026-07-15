import { memo, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export const M = memo(function M({ children, block = false }: { children: string; block?: boolean }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(children, { displayMode: block, throwOnError: false, strict: false });
    } catch {
      return children;
    }
  }, [children, block]);
  if (block) {
    return <div className="math-block" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
});

/** Markdown-lite: **bold**, *italic*, `code`, $inline math$, newlines. */
export const Md = memo(function Md({ children, className }: { children: string; className?: string }) {
  const parts = useMemo(() => tokenize(children), [children]);
  return (
    <span className={className}>
      {parts.map((p, i) => {
        if (p.t === 'math') return <M key={i}>{p.v}</M>;
        if (p.t === 'b') return <strong key={i}>{p.v}</strong>;
        if (p.t === 'i') return <em key={i}>{p.v}</em>;
        if (p.t === 'c') return <code key={i}>{p.v}</code>;
        if (p.t === 'br') return <br key={i} />;
        return <span key={i}>{p.v}</span>;
      })}
    </span>
  );
});

type Tok = { t: 'text' | 'math' | 'b' | 'i' | 'c' | 'br'; v: string };

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  let buf = '';
  const flush = () => { if (buf) { out.push({ t: 'text', v: buf }); buf = ''; } };
  while (i < src.length) {
    const ch = src[i];
    if (ch === '$') {
      const end = src.indexOf('$', i + 1);
      if (end > i) {
        flush();
        out.push({ t: 'math', v: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (ch === '*' && src[i + 1] === '*') {
      const end = src.indexOf('**', i + 2);
      if (end > i) {
        flush();
        out.push({ t: 'b', v: src.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }
    if (ch === '*' && src[i + 1] !== '*') {
      const end = src.indexOf('*', i + 1);
      if (end > i) {
        flush();
        out.push({ t: 'i', v: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (ch === '`') {
      const end = src.indexOf('`', i + 1);
      if (end > i) {
        flush();
        out.push({ t: 'c', v: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (ch === '\n') {
      flush();
      out.push({ t: 'br', v: '' });
      i += 1;
      continue;
    }
    buf += ch;
    i += 1;
  }
  flush();
  return out;
}
