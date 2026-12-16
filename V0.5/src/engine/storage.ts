import { getTotalAscendancyPointsForLevel } from '../data/ascendancies';
import { getMaxUpgradeLevel } from '../data/items';
import { MONSTERS } from '../data/monsters';
import { getRootSkillId, normalizeEquippedLoadout } from '../data/skills';
import type {
  AffixStat,
  CombatUnit,
  EquipmentItem,
  ForgeShopOffer,
  GameState,
  Hero,
  ItemRarity,
} from '../types/game';
import { computeHeroStats } from './stats';
import { generateForgeShop, generateRecruitBoard, getForgeItemPrice } from './town';

export const SAVE_STORAGE_KEY = 'radiant_spire_v05_save';

export interface ValidationResult {
  ok: true;
  state: GameState;
}
export interface ValidationError {
  ok: false;
  error: string;
}

function migrateItemRarity(raw: string | undefined): ItemRarity {
  if (raw === 'common' || raw === 'rare' || raw === 'epic') return raw;
  if (raw === 'normal') return 'common';
  if (raw === 'magic') return 'rare';
  return 'common';
}

function migrateStatKey(key: string): AffixStat {
  if (key === 'atk' || key === 'dmg') return 'atkFlat';
  if (key === 'maxHp') return 'hpFlat';
  if (key === 'def') return 'prot';
  if (key === 'accMod') return 'acc';
  if (key === 'crit') return 'critRate';
  if (key === 'dodge') return 'speed';
  return key as AffixStat;
}

function migrateItem(item: EquipmentItem | null): EquipmentItem | null {
  if (!item) return null;
  const rarity = migrateItemRarity(item.rarity as unknown as string);
  const maxUpgrade = getMaxUpgradeLevel(rarity);
  const nextBase: Partial<Record<AffixStat, number>> = {};
  for (const [k, v] of Object.entries(item.baseStats ?? {})) {
    if (typeof v === 'number') {
      const mapped = migrateStatKey(k);
      nextBase[mapped] = (nextBase[mapped] ?? 0) + v;
    }
  }
  const nextAffixes = (item.affixes ?? []).map((a) => ({
    ...a,
    stat: migrateStatKey(a.stat as unknown as string),
  }));
  const clean: EquipmentItem = {
    id: item.id,
    name: item.name,
    slot: item.slot,
    rarity,
    itemLevel: item.itemLevel,
    upgradeLevel: Math.max(0, Math.min(maxUpgrade, item.upgradeLevel ?? 0)),
    baseStats: nextBase,
    affixes: nextAffixes,
    sellValue: item.sellValue,
  };
  return clean;
}

function safeFinite(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function migrateCombatUnit(unit: CombatUnit, roster: Hero[]): CombatUnit {
  const raw = unit as CombatUnit & {
    def?: number;
    accMod?: number;
    crit?: number;
  };
  if (unit.side === 'hero') {
    const hero = roster.find((h) => h.id === unit.sourceId);
    const stats = hero ? computeHeroStats(hero) : null;
    const maxHp = safeFinite(unit.maxHp, stats?.maxHp ?? 100);
    const hp = safeFinite(unit.hp, unit.isDead ? 0 : maxHp);
    return {
      ...unit,
      ascendancyId: unit.ascendancyId ?? hero?.ascendancyId ?? null,
      ascendancyNodes: Array.isArray(unit.ascendancyNodes)
        ? unit.ascendancyNodes
        : hero?.ascendancyNodes ?? [],
      equippedActiveIds: Array.isArray(unit.equippedActiveIds)
        ? unit.equippedActiveIds
        : hero?.equippedActiveIds ?? [],
      equippedUltimateId:
        unit.equippedUltimateId !== undefined
          ? unit.equippedUltimateId
          : hero?.equippedUltimateId ?? null,
      hp: Math.max(0, Math.min(maxHp, hp)),
      maxHp,
      shield: safeFinite(unit.shield, 0),
      atk: safeFinite(unit.atk, stats?.atk ?? 22),
      prot: safeFinite(unit.prot, stats?.prot ?? safeFinite(raw.def, 10)),
      speed: safeFinite(unit.speed, stats?.speed ?? 10),
      acc: safeFinite(unit.acc, stats?.acc ?? safeFinite(raw.accMod, 4)),
      critRate: safeFinite(unit.critRate, stats?.critRate ?? safeFinite(raw.crit, 5)),
      critDmg: safeFinite(unit.critDmg, stats?.critDmg ?? 150),
      fireDmgPct: safeFinite(unit.fireDmgPct, stats?.fireDmgPct ?? 0),
      waterDmgPct: safeFinite(unit.waterDmgPct, stats?.waterDmgPct ?? 0),
      iceDmgPct: safeFinite(unit.iceDmgPct, stats?.iceDmgPct ?? 0),
      lightningDmgPct: safeFinite(unit.lightningDmgPct, stats?.lightningDmgPct ?? 0),
      radiantDmgPct: safeFinite(unit.radiantDmgPct, stats?.radiantDmgPct ?? 0),
      reactionDmgPct: safeFinite(unit.reactionDmgPct, stats?.reactionDmgPct ?? 0),
      healBonusPct: safeFinite(unit.healBonusPct, stats?.healBonusPct ?? 0),
      fireRes: safeFinite(unit.fireRes, stats?.fireRes ?? 0),
      waterRes: safeFinite(unit.waterRes, stats?.waterRes ?? 0),
      iceRes: safeFinite(unit.iceRes, stats?.iceRes ?? 0),
      lightningRes: safeFinite(unit.lightningRes, stats?.lightningRes ?? 0),
      deathblowResPenalty: safeFinite(unit.deathblowResPenalty, 0),
      ultimateGauge: safeFinite(unit.ultimateGauge, 0),
      cooldowns: unit.cooldowns && typeof unit.cooldowns === 'object' ? { ...unit.cooldowns } : {},
      buffs: Array.isArray(unit.buffs)
        ? unit.buffs.map((b) => {
            const rb = b as typeof b & {
              defPct?: number;
              accModFlat?: number;
              critFlat?: number;
            };
            return {
              ...b,
              protFlat:
                b.protFlat !== undefined
                  ? b.protFlat
                  : rb.defPct !== undefined
                    ? Math.round(rb.defPct * 0.6)
                    : undefined,
              accFlat: b.accFlat ?? rb.accModFlat,
              critRateFlat: b.critRateFlat ?? rb.critFlat,
            };
          })
        : [],
    };
  }

  const mDef = unit.monsterId ? MONSTERS[unit.monsterId] : undefined;
  const maxHp = safeFinite(unit.maxHp, mDef?.stats.maxHp ?? 90);
  const hp = safeFinite(unit.hp, unit.isDead ? 0 : maxHp);
  return {
    ...unit,
    isBossOrMiniBoss: unit.isBossOrMiniBoss ?? Boolean(mDef?.isBoss || mDef?.isMiniBoss),
    hp: Math.max(0, Math.min(maxHp, hp)),
    maxHp,
    shield: safeFinite(unit.shield, 0),
    atk: safeFinite(unit.atk, mDef?.stats.atk ?? 22),
    prot: safeFinite(unit.prot, mDef?.stats.prot ?? Math.min(50, safeFinite(raw.def, 10))),
    speed: safeFinite(unit.speed, mDef?.stats.speed ?? 10),
    acc: safeFinite(unit.acc, mDef?.stats.acc ?? safeFinite(raw.accMod, 2)),
    critRate: safeFinite(unit.critRate, mDef?.stats.critRate ?? safeFinite(raw.crit, 5)),
    critDmg: safeFinite(unit.critDmg, mDef?.stats.critDmg ?? 150),
    fireDmgPct: safeFinite(unit.fireDmgPct, 0),
    waterDmgPct: safeFinite(unit.waterDmgPct, 0),
    iceDmgPct: safeFinite(unit.iceDmgPct, 0),
    lightningDmgPct: safeFinite(unit.lightningDmgPct, 0),
    radiantDmgPct: safeFinite(unit.radiantDmgPct, 0),
    reactionDmgPct: safeFinite(unit.reactionDmgPct, 0),
    healBonusPct: safeFinite(unit.healBonusPct, 0),
    fireRes: safeFinite(unit.fireRes, mDef?.stats.fireRes ?? 0),
    waterRes: safeFinite(unit.waterRes, mDef?.stats.waterRes ?? 0),
    iceRes: safeFinite(unit.iceRes, mDef?.stats.iceRes ?? 0),
    lightningRes: safeFinite(unit.lightningRes, mDef?.stats.lightningRes ?? 0),
    deathblowResPenalty: 0,
    ultimateGauge: 0,
    cooldowns: unit.cooldowns && typeof unit.cooldowns === 'object' ? { ...unit.cooldowns } : {},
    buffs: Array.isArray(unit.buffs) ? unit.buffs : [],
  };
}

function migrateHero(hero: Hero): Hero {
  const rootId = getRootSkillId(hero.primaryClassId);
  const nextLevels: Record<string, number> = { ...hero.skillLevels };

  // Migrate legacy V0.7 skill IDs smoothly
  if (nextLevels['hydro_surge'] && !nextLevels['ice_lance']) {
    nextLevels['ice_lance'] = nextLevels['hydro_surge'];
    delete nextLevels['hydro_surge'];
  }
  if (nextLevels['staff_strike']) {
    nextLevels['purifying_stream'] = Math.max(
      nextLevels['purifying_stream'] ?? 0,
      nextLevels['staff_strike']
    );
    delete nextLevels['staff_strike'];
  }

  if (!nextLevels[rootId] || nextLevels[rootId] < 1) {
    nextLevels[rootId] = 1;
  }

  const ascNodes = Array.isArray(hero.ascendancyNodes) ? hero.ascendancyNodes : [];
  const totalAscForLv = getTotalAscendancyPointsForLevel(hero.level ?? 1);
  const ascPoints =
    typeof hero.ascendancyPoints === 'number' && Number.isFinite(hero.ascendancyPoints)
      ? hero.ascendancyPoints
      : Math.max(0, totalAscForLv - ascNodes.length);

  const partial: Hero = {
    ...hero,
    ascendancyId: hero.ascendancyId ?? null,
    ascendancyPoints: ascPoints,
    ascendancyNodes: ascNodes,
    rarity: hero.rarity ?? 'common',
    traits: Array.isArray(hero.traits) ? hero.traits : [],
    skillLevels: nextLevels,
    equippedActiveIds: Array.isArray(hero.equippedActiveIds) ? hero.equippedActiveIds : [],
    equippedUltimateId: hero.equippedUltimateId ?? null,
    equipment: {
      weapon: migrateItem(hero.equipment?.weapon ?? null),
      armor: migrateItem(hero.equipment?.armor ?? null),
      accessory: migrateItem(hero.equipment?.accessory ?? null),
    },
  };

  const loadout = normalizeEquippedLoadout(partial);
  return {
    ...partial,
    ...loadout,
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
  const migratedForgeShop: ForgeShopOffer[] = Array.isArray(rawState.forgeShop)
    ? rawState.forgeShop
        .map((offer) => {
          const item = migrateItem(offer?.item ?? null);
          if (!item) return null;
          return {
            id: typeof offer.id === 'string' ? offer.id : `shop_${item.id}`,
            item,
            price:
              typeof offer.price === 'number' && Number.isFinite(offer.price)
                ? offer.price
                : getForgeItemPrice(item),
          };
        })
        .filter((o): o is ForgeShopOffer => Boolean(o))
    : generateForgeShop(Math.max(1, (rawState.highestFloorCleared ?? 0) + 1));

  const migratedRun = rawState.activeRun
    ? {
        ...rawState.activeRun,
        resistPotionsLeft: safeFinite(rawState.activeRun.resistPotionsLeft, 0),
        bag: {
          ...rawState.activeRun.bag,
          items: (rawState.activeRun.bag?.items ?? [])
            .map((i) => migrateItem(i))
            .filter((i): i is EquipmentItem => Boolean(i)),
        },
        combat: rawState.activeRun.combat
          ? {
              ...rawState.activeRun.combat,
              summons: Array.isArray(rawState.activeRun.combat.summons)
                ? rawState.activeRun.combat.summons
                : [],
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
      resistPotionsOwned: safeFinite(rawState.resistPotionsOwned, 0),
      roster: migratedRoster,
      stash: migratedStash,
      recruitBoard: migratedBoard,
      forgeShop: migratedForgeShop,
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
