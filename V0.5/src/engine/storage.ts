import { MONSTERS } from '../data/monsters';
import { getRootSkillId } from '../data/skills';
import type { AffixStat, CombatUnit, EquipmentItem, GameState, Hero } from '../types/game';
import { computeHeroStats } from './stats';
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

function migrateStatKey(key: string): AffixStat {
  if (key === 'atk') return 'dmg';
  if (key === 'def') return 'prot';
  return key as AffixStat;
}

function migrateItem(item: EquipmentItem | null): EquipmentItem | null {
  if (!item) return null;
  const nextBase: Partial<Record<AffixStat, number>> = {};
  for (const [k, v] of Object.entries(item.baseStats ?? {})) {
    if (typeof v === 'number') {
      const mapped = migrateStatKey(k);
      nextBase[mapped] = (nextBase[mapped] ?? 0) + v;
    }
  }
  const nextAffixes = (item.affixes ?? []).map((a) => ({
    ...a,
    stat: migrateStatKey(a.stat as string),
  }));
  return {
    ...item,
    baseStats: nextBase,
    affixes: nextAffixes,
  };
}

function safeFinite(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function migrateCombatUnit(unit: CombatUnit, roster: Hero[]): CombatUnit {
  const raw = unit as CombatUnit & { def?: number };
  if (unit.side === 'hero') {
    const hero = roster.find((h) => h.id === unit.sourceId);
    const stats = hero ? computeHeroStats(hero) : null;
    const baseAtk = safeFinite(unit.atk, stats?.atk ?? 20);
    const maxHp = safeFinite(unit.maxHp, stats?.maxHp ?? 100);
    const hp = safeFinite(unit.hp, unit.isDead ? 0 : maxHp);
    return {
      ...unit,
      hp: Math.max(0, Math.min(maxHp, hp)),
      maxHp,
      shield: safeFinite(unit.shield, 0),
      dmgMin: safeFinite(unit.dmgMin, stats?.dmgMin ?? Math.max(1, Math.round(baseAtk * 0.85))),
      dmgMax: safeFinite(unit.dmgMax, stats?.dmgMax ?? Math.max(2, Math.round(baseAtk * 1.15))),
      atk: baseAtk,
      prot: safeFinite(unit.prot, stats?.prot ?? safeFinite(raw.def, 10)),
      dodge: safeFinite(unit.dodge, stats?.dodge ?? 8),
      speed: safeFinite(unit.speed, stats?.speed ?? 5),
      accMod: safeFinite(unit.accMod, stats?.accMod ?? 4),
      crit: safeFinite(unit.crit, stats?.crit ?? 6),
      fireRes: safeFinite(unit.fireRes, stats?.fireRes ?? 0),
      waterRes: safeFinite(unit.waterRes, stats?.waterRes ?? 0),
      moveRes: safeFinite(unit.moveRes, stats?.moveRes ?? 25),
      baseDeathblowRes: safeFinite(unit.baseDeathblowRes, stats?.deathblowRes ?? 65),
      deathblowResPenalty: safeFinite(unit.deathblowResPenalty, 0),
      ultimateGauge: safeFinite(unit.ultimateGauge, 0),
      cooldowns: unit.cooldowns && typeof unit.cooldowns === 'object' ? { ...unit.cooldowns } : {},
      buffs: Array.isArray(unit.buffs)
        ? unit.buffs.map((b) => {
            const rb = b as typeof b & { defPct?: number };
            return {
              ...b,
              protFlat:
                b.protFlat !== undefined
                  ? b.protFlat
                  : rb.defPct !== undefined
                    ? Math.round(rb.defPct * 0.6)
                    : undefined,
            };
          })
        : [],
    };
  }

  const mDef = unit.monsterId ? MONSTERS[unit.monsterId] : undefined;
  const baseAtk = safeFinite(unit.atk, mDef ? Math.round((mDef.stats.dmgMin + mDef.stats.dmgMax) / 2) : 22);
  const maxHp = safeFinite(unit.maxHp, mDef?.stats.maxHp ?? 90);
  const hp = safeFinite(unit.hp, unit.isDead ? 0 : maxHp);
  return {
    ...unit,
    hp: Math.max(0, Math.min(maxHp, hp)),
    maxHp,
    shield: safeFinite(unit.shield, 0),
    dmgMin: safeFinite(unit.dmgMin, mDef?.stats.dmgMin ?? Math.max(1, Math.round(baseAtk * 0.85))),
    dmgMax: safeFinite(unit.dmgMax, mDef?.stats.dmgMax ?? Math.max(2, Math.round(baseAtk * 1.15))),
    atk: baseAtk,
    prot: safeFinite(unit.prot, mDef?.stats.prot ?? Math.min(50, safeFinite(raw.def, 10))),
    dodge: safeFinite(unit.dodge, mDef?.stats.dodge ?? 8),
    speed: safeFinite(unit.speed, mDef?.stats.speed ?? 6),
    accMod: safeFinite(unit.accMod, mDef?.stats.accMod ?? 2),
    crit: safeFinite(unit.crit, mDef?.stats.crit ?? 6),
    fireRes: safeFinite(unit.fireRes, mDef?.stats.fireRes ?? 0),
    waterRes: safeFinite(unit.waterRes, mDef?.stats.waterRes ?? 0),
    moveRes: safeFinite(unit.moveRes, mDef?.stats.moveRes ?? 20),
    baseDeathblowRes: 0,
    deathblowResPenalty: 0,
    ultimateGauge: 0,
    cooldowns: unit.cooldowns && typeof unit.cooldowns === 'object' ? { ...unit.cooldowns } : {},
    buffs: Array.isArray(unit.buffs) ? unit.buffs : [],
  };
}

function migrateHero(hero: Hero): Hero {
  const rootId = getRootSkillId(hero.primaryClassId);
  const nextLevels = { ...hero.skillLevels };
  if (!nextLevels[rootId] || nextLevels[rootId] < 1) {
    nextLevels[rootId] = 1;
  }
  return {
    ...hero,
    rarity: hero.rarity ?? 'common',
    traits: Array.isArray(hero.traits) ? hero.traits : [],
    skillLevels: nextLevels,
    equipment: {
      weapon: migrateItem(hero.equipment?.weapon ?? null),
      armor: migrateItem(hero.equipment?.armor ?? null),
      accessory: migrateItem(hero.equipment?.accessory ?? null),
    },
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
  const migratedStash = rawState.stash
    .map((i) => migrateItem(i))
    .filter((i): i is EquipmentItem => Boolean(i));
  const migratedBoard = Array.isArray(rawState.recruitBoard)
    ? rawState.recruitBoard
    : generateRecruitBoard(migratedRoster.map((h) => h.name));

  const migratedRun = rawState.activeRun
    ? {
        ...rawState.activeRun,
        bag: {
          ...rawState.activeRun.bag,
          items: (rawState.activeRun.bag?.items ?? [])
            .map((i) => migrateItem(i))
            .filter((i): i is EquipmentItem => Boolean(i)),
        },
        combat: rawState.activeRun.combat
          ? {
              ...rawState.activeRun.combat,
              heroes: (rawState.activeRun.combat.heroes ?? []).map((u) =>
                migrateCombatUnit(u, migratedRoster)
              ),
              enemies: (rawState.activeRun.combat.enemies ?? []).map((u) =>
                migrateCombatUnit(u, migratedRoster)
              ),
            }
          : null,
        recentDrops: Array.isArray(rawState.activeRun.recentDrops)
          ? rawState.activeRun.recentDrops
              .map((i) => migrateItem(i))
              .filter((i): i is EquipmentItem => Boolean(i))
          : [],
      }
    : null;

  return {
    ok: true,
    state: {
      ...rawState,
      roster: migratedRoster,
      stash: migratedStash,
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
