/**
 * Deterministic Mulberry32 PRNG for reproducible ecosystem simulations and automated testing.
 */
export class SeededRNG {
  private state: number;

  constructor(seed: number = 133742) {
    this.state = seed >>> 0;
    if (this.state === 0) this.state = 1;
  }

  public getState(): number {
    return this.state;
  }

  public setState(state: number): void {
    this.state = (Number.isFinite(state) ? state : 133742) >>> 0;
    if (this.state === 0) this.state = 1;
  }

  /** Returns a float in [0, 1) */
  public next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  public int(min: number, maxInclusive: number): number {
    return Math.floor(this.range(min, maxInclusive + 1));
  }

  public pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length) % arr.length];
  }
}
