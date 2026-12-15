export type RngFn = () => number;

export const defaultRng: RngFn = () => Math.random();

export function createSeededRng(seed: number): RngFn {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function randInt(min: number, max: number, rng: RngFn = defaultRng): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pickRandom<T>(arr: readonly T[], rng: RngFn = defaultRng): T {
  const idx = Math.floor(rng() * arr.length);
  return arr[Math.min(idx, arr.length - 1)];
}

let idCounter = 1;
const sessionSalt = Date.now().toString(36).slice(-4);
export function makeId(prefix: string, rng: RngFn = defaultRng): string {
  idCounter += 1;
  const suffix = Math.floor(rng() * 1_679_615)
    .toString(36)
    .padStart(4, '0');
  return `${prefix}_${sessionSalt}_${idCounter}_${suffix}`;
}
