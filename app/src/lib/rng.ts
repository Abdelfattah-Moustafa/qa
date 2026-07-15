// Mulberry32 seeded PRNG — reproducible questions from a seed.
export class RNG {
  private s: number;
  constructor(seed?: number) {
    this.s = (seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
    if (this.s === 0) this.s = 0x9e3779b9;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** integer in [a, b] inclusive */
  int(a: number, b: number): number {
    return a + Math.floor(this.next() * (b - a + 1));
  }
  /** uniform float in [a, b) */
  float(a: number, b: number): number {
    return a + this.next() * (b - a);
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
  shuffle<T>(arr: readonly T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  bool(p = 0.5): boolean {
    return this.next() < p;
  }
  /** pick a "nice" value from a set scaled by decade */
  nice(values: number[], decades: number[]): number {
    return this.pick(values) * Math.pow(10, this.pick(decades));
  }
}

export function newSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}
