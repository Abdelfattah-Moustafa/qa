import { useMemo, useRef, type ReactNode, type PointerEvent as RPointerEvent } from 'react';

export interface Series {
  points: [number, number][];
  color?: string;
  width?: number;
  dash?: string;
  label?: string;
  fill?: boolean;
}
export interface Marker { x: number; y: number; color?: string; label?: string; r?: number }
export interface Region { x0: number; x1: number; color: string; label?: string }

export interface PlotProps {
  series: Series[];
  xLabel?: string;
  yLabel?: string;
  xMin: number; xMax: number; yMin: number; yMax: number;
  logX?: boolean;
  height?: number;
  markers?: Marker[];
  regions?: Region[];
  vLines?: { x: number; color?: string; label?: string; dash?: string }[];
  hLines?: { y: number; color?: string; label?: string; dash?: string }[];
  xTicks?: number[];
  yTicks?: number[];
  xFmt?: (v: number) => string;
  yFmt?: (v: number) => string;
  onDrag?: (x: number, y: number) => void;
  children?: ReactNode; // extra overlay in plot coordinates via usePlotScale render prop alternative
  ariaLabel?: string;
}

const W = 560, PAD_L = 52, PAD_R = 14, PAD_T = 12, PAD_B = 38;

export function Plot(p: PlotProps) {
  const H = p.height ?? 320;
  const iw = W - PAD_L - PAD_R;
  const ih = H - PAD_T - PAD_B;

  const sx = useMemo(() => {
    if (p.logX) {
      const l0 = Math.log10(p.xMin), l1 = Math.log10(p.xMax);
      return (x: number) => PAD_L + ((Math.log10(Math.max(x, 1e-30)) - l0) / (l1 - l0)) * iw;
    }
    return (x: number) => PAD_L + ((x - p.xMin) / (p.xMax - p.xMin)) * iw;
  }, [p.xMin, p.xMax, p.logX, iw]);
  const sy = useMemo(() => (y: number) => PAD_T + (1 - (y - p.yMin) / (p.yMax - p.yMin)) * ih, [p.yMin, p.yMax, ih]);

  const xTicks = p.xTicks ?? (p.logX ? logTicks(p.xMin, p.xMax) : linTicks(p.xMin, p.xMax, 6));
  const yTicks = p.yTicks ?? linTicks(p.yMin, p.yMax, 5);
  const xFmt = p.xFmt ?? defaultFmt;
  const yFmt = p.yFmt ?? defaultFmt;

  const svgRef = useRef<SVGSVGElement>(null);

  const toData = (e: RPointerEvent<SVGSVGElement>): [number, number] => {
    const rect = svgRef.current!.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    let x: number;
    if (p.logX) {
      const l0 = Math.log10(p.xMin), l1 = Math.log10(p.xMax);
      x = Math.pow(10, l0 + ((px - PAD_L) / iw) * (l1 - l0));
    } else {
      x = p.xMin + ((px - PAD_L) / iw) * (p.xMax - p.xMin);
    }
    const y = p.yMin + (1 - (py - PAD_T) / ih) * (p.yMax - p.yMin);
    return [clamp(x, p.xMin, p.xMax), clamp(y, p.yMin, p.yMax)];
  };

  const dragging = useRef(false);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className="svg-fig"
      role="img"
      aria-label={p.ariaLabel ?? 'plot'}
      style={{ touchAction: p.onDrag ? 'none' : undefined, cursor: p.onDrag ? 'crosshair' : undefined }}
      onPointerDown={p.onDrag ? (e) => { dragging.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); const [x, y] = toData(e); p.onDrag!(x, y); } : undefined}
      onPointerMove={p.onDrag ? (e) => { if (dragging.current) { const [x, y] = toData(e); p.onDrag!(x, y); } } : undefined}
      onPointerUp={p.onDrag ? () => { dragging.current = false; } : undefined}
    >
      {/* regions */}
      {p.regions?.map((r, i) => {
        const x0 = clamp(sx(r.x0), PAD_L, W - PAD_R), x1 = clamp(sx(r.x1), PAD_L, W - PAD_R);
        return (
          <g key={`rg${i}`}>
            <rect x={x0} y={PAD_T} width={Math.max(0, x1 - x0)} height={ih} fill={r.color} opacity={0.13} />
            {r.label && <text x={(x0 + x1) / 2} y={PAD_T + 14} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={r.color}>{r.label}</text>}
          </g>
        );
      })}
      {/* grid */}
      {xTicks.map((t, i) => (
        <line key={`gx${i}`} x1={sx(t)} y1={PAD_T} x2={sx(t)} y2={H - PAD_B} stroke="var(--plot-grid)" strokeWidth={1} />
      ))}
      {yTicks.map((t, i) => (
        <line key={`gy${i}`} x1={PAD_L} y1={sy(t)} x2={W - PAD_R} y2={sy(t)} stroke="var(--plot-grid)" strokeWidth={1} />
      ))}
      {/* axes */}
      <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="var(--text-3)" strokeWidth={1.2} />
      <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="var(--text-3)" strokeWidth={1.2} />
      {/* tick labels */}
      {xTicks.map((t, i) => (
        <text key={`tx${i}`} x={sx(t)} y={H - PAD_B + 16} textAnchor="middle" fontSize={10.5} fill="var(--text-3)" fontFamily="var(--font-mono)">{xFmt(t)}</text>
      ))}
      {yTicks.map((t, i) => (
        <text key={`ty${i}`} x={PAD_L - 7} y={sy(t) + 3.5} textAnchor="end" fontSize={10.5} fill="var(--text-3)" fontFamily="var(--font-mono)">{yFmt(t)}</text>
      ))}
      {/* axis labels */}
      {p.xLabel && <text x={PAD_L + iw / 2} y={H - 5} textAnchor="middle" fontSize={11.5} fontWeight={650} fill="var(--text-2)">{p.xLabel}</text>}
      {p.yLabel && <text x={12} y={PAD_T + ih / 2} textAnchor="middle" fontSize={11.5} fontWeight={650} fill="var(--text-2)" transform={`rotate(-90 12 ${PAD_T + ih / 2})`}>{p.yLabel}</text>}
      {/* v/h lines */}
      {p.vLines?.map((l, i) => (
        <g key={`vl${i}`}>
          <line x1={sx(l.x)} y1={PAD_T} x2={sx(l.x)} y2={H - PAD_B} stroke={l.color ?? 'var(--warn)'} strokeWidth={1.4} strokeDasharray={l.dash ?? '5 4'} />
          {l.label && <text x={sx(l.x) + 4} y={PAD_T + 12} fontSize={10.5} fontWeight={700} fill={l.color ?? 'var(--warn)'}>{l.label}</text>}
        </g>
      ))}
      {p.hLines?.map((l, i) => (
        <g key={`hl${i}`}>
          <line x1={PAD_L} y1={sy(l.y)} x2={W - PAD_R} y2={sy(l.y)} stroke={l.color ?? 'var(--warn)'} strokeWidth={1.4} strokeDasharray={l.dash ?? '5 4'} />
          {l.label && <text x={W - PAD_R - 4} y={sy(l.y) - 5} textAnchor="end" fontSize={10.5} fontWeight={700} fill={l.color ?? 'var(--warn)'}>{l.label}</text>}
        </g>
      ))}
      {/* series */}
      {p.series.map((s, i) => {
        const path = toPath(s.points, sx, sy, p.yMin, p.yMax);
        return (
          <g key={`s${i}`}>
            {s.fill && (
              <path
                d={`${path} L ${sx(s.points[s.points.length - 1][0])} ${sy(p.yMin)} L ${sx(s.points[0][0])} ${sy(p.yMin)} Z`}
                fill={s.color ?? 'var(--accent)'}
                opacity={0.12}
                stroke="none"
              />
            )}
            <path d={path} fill="none" stroke={s.color ?? 'var(--accent)'} strokeWidth={s.width ?? 2.2} strokeDasharray={s.dash} strokeLinejoin="round" strokeLinecap="round" />
          </g>
        );
      })}
      {/* markers */}
      {p.markers?.map((m, i) => (
        <g key={`m${i}`}>
          <circle cx={sx(m.x)} cy={sy(m.y)} r={(m.r ?? 5) + 3} fill={m.color ?? 'var(--warn)'} opacity={0.25} />
          <circle cx={sx(m.x)} cy={sy(m.y)} r={m.r ?? 5} fill={m.color ?? 'var(--warn)'} stroke="var(--bg)" strokeWidth={1.5} />
          {m.label && <text x={sx(m.x) + 9} y={sy(m.y) - 8} fontSize={11} fontWeight={700} fill={m.color ?? 'var(--warn)'}>{m.label}</text>}
        </g>
      ))}
      {/* legend */}
      {p.series.some((s) => s.label) && (
        <g>
          {p.series.filter((s) => s.label).map((s, i) => (
            <g key={`lg${i}`} transform={`translate(${PAD_L + 10}, ${PAD_T + 8 + i * 16})`}>
              <line x1={0} y1={4} x2={18} y2={4} stroke={s.color ?? 'var(--accent)'} strokeWidth={2.5} strokeDasharray={s.dash} />
              <text x={23} y={8} fontSize={10.5} fontWeight={600} fill="var(--text-2)">{s.label}</text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }

function toPath(pts: [number, number][], sx: (x: number) => number, sy: (y: number) => number, yMin: number, yMax: number): string {
  let d = '';
  let pen = false;
  for (const [x, y] of pts) {
    if (!isFinite(y) || y < yMin - (yMax - yMin) || y > yMax + (yMax - yMin)) { pen = false; continue; }
    const yc = clamp(y, yMin, yMax);
    d += `${pen ? 'L' : 'M'} ${sx(x).toFixed(2)} ${sy(yc).toFixed(2)} `;
    pen = true;
  }
  return d || 'M 0 0';
}

export function linTicks(min: number, max: number, n: number): number[] {
  const span = max - min;
  const step = niceStep(span / n);
  const start = Math.ceil(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + step * 0.001; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v);
  return out;
}
function niceStep(raw: number): number {
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const r = raw / mag;
  return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * mag;
}
export function logTicks(min: number, max: number): number[] {
  const out: number[] = [];
  const l0 = Math.ceil(Math.log10(min) - 1e-9), l1 = Math.floor(Math.log10(max) + 1e-9);
  for (let e = l0; e <= l1; e++) out.push(Math.pow(10, e));
  return out;
}
function defaultFmt(v: number): string {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e9) return `${v / 1e9}G`;
  if (a >= 1e6) return `${v / 1e6}M`;
  if (a >= 1e3) return `${v / 1e3}k`;
  if (a >= 1) return `${Math.round(v * 100) / 100}`;
  if (a >= 1e-3) return `${Math.round(v * 1e5) / 100}m`;
  if (a >= 1e-6) return `${Math.round(v * 1e8) / 100}µ`;
  if (a >= 1e-9) return `${Math.round(v * 1e11) / 100}n`;
  return v.toExponential(1);
}
