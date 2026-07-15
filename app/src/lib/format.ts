// Engineering-notation formatting for circuit quantities.
const PREFIXES: [number, string][] = [
  [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''],
  [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f'],
];

export function eng(value: number, unit = '', digits = 3): string {
  if (!isFinite(value)) return value > 0 ? '∞' : value < 0 ? '−∞' : 'NaN';
  if (value === 0) return `0 ${unit}`.trim();
  const sign = value < 0 ? '−' : '';
  const abs = Math.abs(value);
  for (const [scale, prefix] of PREFIXES) {
    if (abs >= scale * 0.9999995) {
      const v = abs / scale;
      const str = v >= 100 ? v.toFixed(Math.max(0, digits - 3)) : v >= 10 ? v.toFixed(Math.max(0, digits - 2)) : v.toFixed(Math.max(0, digits - 1));
      return `${sign}${trimZeros(str)} ${prefix}${unit}`.trim();
    }
  }
  return `${sign}${abs.toExponential(digits - 1)} ${unit}`.trim();
}

function trimZeros(s: string): string {
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}

/** round to n significant figures */
export function sig(v: number, n = 3): number {
  if (v === 0 || !isFinite(v)) return v;
  const mag = Math.floor(Math.log10(Math.abs(v)));
  const f = Math.pow(10, n - 1 - mag);
  return Math.round(v * f) / f;
}

/** parse user numeric input, supporting engineering suffixes (2.2k, 10u, 5m, 1meg…) */
export function parseNum(input: string): number | null {
  const s = input.trim().replace(/,/g, '').replace('µ', 'u').replace('−', '-');
  if (!s) return null;
  const m = s.match(/^(-?\d*\.?\d+(?:[eE][+-]?\d+)?)\s*(meg|[GgMkKmunpf])?/);
  if (!m) return null;
  let v = parseFloat(m[1]);
  if (isNaN(v)) return null;
  const suf = m[2];
  if (suf) {
    const map: Record<string, number> = {
      G: 1e9, g: 1e9, M: 1e6, meg: 1e6, k: 1e3, K: 1e3,
      m: 1e-3, u: 1e-6, n: 1e-9, p: 1e-12, f: 1e-15,
    };
    v *= map[suf] ?? 1;
  }
  return v;
}

/** grade with relative tolerance (and absolute floor for near-zero answers) */
export function within(user: number, answer: number, relTol: number): boolean {
  if (answer === 0) return Math.abs(user) < 1e-12 + relTol;
  return Math.abs(user - answer) / Math.abs(answer) <= relTol + 1e-9;
}

export function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

export function fmtDuration(sec: number): string {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${Math.floor(sec)}s`;
}

export function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
