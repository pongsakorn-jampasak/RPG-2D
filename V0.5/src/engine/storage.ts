import type { GameState, Hero } from '../types/game';
import { generateRecruitBoard } from './town';

export const SAVE_STORAGE_KEY = 'radiant_spire_v05_save';

export interface ValidationResult {
  ok: true;
  state: GameState;
}
export interface ValidationError {
  ok: false;
  error: string;
}

function migrateHero(hero: Hero): Hero {
  return {
    ...hero,
    rarity: hero.rarity ?? 'common',
    traits: Array.isArray(hero.traits) ? hero.traits : [],
  };
}

export function validateGameState(input: unknown): ValidationResult | ValidationError {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'รูปแบบข้อมูลเซฟไม่ถูกต้อง (ต้องเป็น JSON Object)' };
  }
  const obj = input as Record<string, unknown>;
  if (obj.version !== 1) {
    return { ok: false, error: 'เวอร์ชันไฟล์เซฟไม่รองรับ (รองรับเฉพาะ version: 1)' };
  }
  if (
    typeof obj.gold !== 'number' ||
    typeof obj.shards !== 'number' ||
    typeof obj.phoenixTears !== 'number'
  ) {
    return { ok: false, error: 'ข้อมูลทรัพยากร (gold / shards / phoenixTears) ไม่สมบูรณ์' };
  }
  if (obj.unlockedCheckpoint !== 1 && obj.unlockedCheckpoint !== 5) {
    return { ok: false, error: 'ค่า unlockedCheckpoint ไม่ถูกต้อง' };
  }
  if (!Array.isArray(obj.roster) || !Array.isArray(obj.partyIds) || !Array.isArray(obj.stash)) {
    return { ok: false, error: 'ข้อมูลปาร์ตี้หรือคลังไอเทมไม่สมบูรณ์' };
  }

  const rawState = input as GameState;
  const migratedRoster = rawState.roster.map((h) => migrateHero(h));
  const migratedBoard = Array.isArray(rawState.recruitBoard)
    ? rawState.recruitBoard
    : generateRecruitBoard(migratedRoster.map((h) => h.name));

  const migratedRun = rawState.activeRun
    ? {
        ...rawState.activeRun,
        recentDrops: Array.isArray(rawState.activeRun.recentDrops)
          ? rawState.activeRun.recentDrops
          : [],
      }
    : null;

  return {
    ok: true,
    state: {
      ...rawState,
      roster: migratedRoster,
      recruitBoard: migratedBoard,
      activeRun: migratedRun,
    },
  };
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importSaveJson(rawText: string): ValidationResult | ValidationError {
  try {
    const parsed = JSON.parse(rawText);
    return validateGameState(parsed);
  } catch {
    return { ok: false, error: 'ไม่สามารถอ่านไฟล์ JSON ได้ กรุณาตรวจสอบรูปแบบไฟล์เซฟ' };
  }
}

export function saveStateToLocalStorage(
  state: GameState,
  storage: Pick<Storage, 'setItem'> | undefined = typeof window !== 'undefined'
    ? window.localStorage
    : undefined
): void {
  if (!storage) return;
  try {
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadStateFromLocalStorage(
  storage: Pick<Storage, 'getItem'> | undefined = typeof window !== 'undefined'
    ? window.localStorage
    : undefined
): GameState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const result = importSaveJson(raw);
    return result.ok ? result.state : null;
  } catch {
    return null;
  }
}
