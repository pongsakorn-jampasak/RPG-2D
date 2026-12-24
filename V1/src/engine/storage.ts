import { getTotalAscendancyPointsForLevel } from '../data/ascendancies';
import { getMaxUpgradeLevel } from '../data/items';
import { CHECKPOINT_FLOORS, getBiomeForFloor, MONSTERS } from '../data/monsters';
import { getRootSkillId, normalizeEquippedLoadout } from '../data/skills';
import { ALL_BACKGROUND_IDS } from '../data/traits';
import type {
  AffixStat,
  CombatUnit,
  EquipmentItem,
  ForgeShopOffer,
  GameState,
  Hero,
  HeroBackgroundId,
  ItemRarity,
  RecruitCandidate,
} from '../types/game';
import { computeHeroStats } from './stats';
import { generateForgeShop, generateRecruitBoard, getForgeItemPrice, RECRUIT_BASE_COST } from './town';

export const SAVE_STORAGE_KEY = 'radiant_spire_v1_save';

export interface ValidationResult {
  ok: true;
  state: GameState;
}
export interface ValidationError {
  ok: false;
  error: string;
}

function migrateItemRarity(raw: string | undefined): ItemRarity {
  if (raw === 'common' || raw === 'rare' || raw === 'epic' || raw === 'artifact') return raw;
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
  return {
    id: item.id,
    name: item.name,
    slot: item.slot,
    rarity,
    itemLevel: item.itemLevel ?? 1,
    upgradeLevel: Math.max(0, Math.min(maxUpgrade, item.upgradeLevel ?? 0)),
    baseStats: nextBase,
    affixes: nextAffixes,
    sellValue: item.sellValue ?? 0,
    artifactId: item.artifactId,
    uniqueEffectSummary: item.uniqueEffectSummary,
    bossFloor: item.bossFloor,
  };
}

function safeFinite(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function migrateCombatUnit(unit: CombatUnit, roster: Hero[]): CombatUnit {
  if (unit.side === 'hero') {
    const hero = roster.find((h) => h.id === unit.sourceId);
    const stats = hero ? computeHeroStats(hero) : null;
    const maxHp = safeFinite(unit.maxHp, stats?.maxHp ?? 100);
    const hp = safeFinite(unit.hp, unit.isDead ? 0 : maxHp);
    return {
      ...unit,
      backgroundId: unit.backgroundId ?? hero?.backgroundId ?? 'wall_guard',
      traits: Array.isArray(unit.traits) ? unit.traits : hero?.traits ?? [],
      artifactId: unit.artifactId !== undefined ? unit.artifactId : hero?.equipment?.artifact?.artifactId ?? null,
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
      prot: safeFinite(unit.prot, stats?.prot ?? 10),
      speed: safeFinite(unit.speed, stats?.speed ?? 10),
      acc: safeFinite(unit.acc, stats?.acc ?? 4),
      critRate: safeFinite(unit.critRate, stats?.critRate ?? 5),
      critDmg: safeFinite(unit.critDmg, stats?.critDmg ?? 150),
      fireDmgPct: safeFinite(unit.fireDmgPct, stats?.fireDmgPct ?? 0),
      waterDmgPct: safeFinite(unit.waterDmgPct, stats?.waterDmgPct ?? 0),
      iceDmgPct: safeFinite(unit.iceDmgPct, stats?.iceDmgPct ?? 0),
      lightningDmgPct: safeFinite(unit.lightningDmgPct, stats?.lightningDmgPct ?? 0),
      radiantDmgPct: safeFinite(unit.radiantDmgPct, stats?.radiantDmgPct ?? 0),
      poisonDmgPct: safeFinite(unit.poisonDmgPct, stats?.poisonDmgPct ?? 0),
      reactionDmgPct: safeFinite(unit.reactionDmgPct, stats?.reactionDmgPct ?? 0),
      healBonusPct: safeFinite(unit.healBonusPct, stats?.healBonusPct ?? 0),
      healReceivedPct: safeFinite(unit.healReceivedPct, stats?.healReceivedPct ?? 0),
      deathblowResBonus: safeFinite(unit.deathblowResBonus, stats?.deathblowResBonus ?? 0),
      fireRes: safeFinite(unit.fireRes, stats?.fireRes ?? 0),
      waterRes: safeFinite(unit.waterRes, stats?.waterRes ?? 0),
      iceRes: safeFinite(unit.iceRes, stats?.iceRes ?? 0),
      lightningRes: safeFinite(unit.lightningRes, stats?.lightningRes ?? 0),
      deathblowResPenalty: safeFinite(unit.deathblowResPenalty, 0),
      ultimateGauge: safeFinite(unit.ultimateGauge, 0),
      poisonStacks: Array.isArray(unit.poisonStacks) ? unit.poisonStacks : [],
      cooldowns: unit.cooldowns && typeof unit.cooldowns === 'object' ? { ...unit.cooldowns } : {},
      buffs: Array.isArray(unit.buffs) ? unit.buffs : [],
    };
  }

  const mDef = unit.monsterId ? MONSTERS[unit.monsterId] : undefined;
  const maxHp = safeFinite(unit.maxHp, mDef?.stats.maxHp ?? 90);
  const hp = safeFinite(unit.hp, unit.isDead ? 0 : maxHp);
  return {
    ...unit,
    isBossOrMiniBoss: unit.isBossOrMiniBoss ?? Boolean(mDef?.isBoss || mDef?.isMiniBoss),
    sinBossId: unit.sinBossId ?? mDef?.sinBossId,
    hp: Math.max(0, Math.min(maxHp, hp)),
    maxHp,
    shield: safeFinite(unit.shield, 0),
    atk: safeFinite(unit.atk, mDef?.stats.atk ?? 22),
    prot: safeFinite(unit.prot, mDef?.stats.prot ?? 10),
    speed: safeFinite(unit.speed, mDef?.stats.speed ?? 10),
    acc: safeFinite(unit.acc, mDef?.stats.acc ?? 2),
    critRate: safeFinite(unit.critRate, mDef?.stats.critRate ?? 5),
    critDmg: safeFinite(unit.critDmg, mDef?.stats.critDmg ?? 150),
    fireDmgPct: safeFinite(unit.fireDmgPct, 0),
    waterDmgPct: safeFinite(unit.waterDmgPct, 0),
    iceDmgPct: safeFinite(unit.iceDmgPct, 0),
    lightningDmgPct: safeFinite(unit.lightningDmgPct, 0),
    radiantDmgPct: safeFinite(unit.radiantDmgPct, 0),
    poisonDmgPct: safeFinite(unit.poisonDmgPct, 0),
    reactionDmgPct: safeFinite(unit.reactionDmgPct, 0),
    healBonusPct: safeFinite(unit.healBonusPct, 0),
    healReceivedPct: safeFinite(unit.healReceivedPct, 0),
    deathblowResBonus: 0,
    fireRes: safeFinite(unit.fireRes, mDef?.stats.fireRes ?? 0),
    waterRes: safeFinite(unit.waterRes, mDef?.stats.waterRes ?? 0),
    iceRes: safeFinite(unit.iceRes, mDef?.stats.iceRes ?? 0),
    lightningRes: safeFinite(unit.lightningRes, mDef?.stats.lightningRes ?? 0),
    deathblowResPenalty: 0,
    ultimateGauge: 0,
    poisonStacks: Array.isArray(unit.poisonStacks) ? unit.poisonStacks : [],
    cooldowns: unit.cooldowns && typeof unit.cooldowns === 'object' ? { ...unit.cooldowns } : {},
    buffs: Array.isArray(unit.buffs) ? unit.buffs : [],
  };
}

function migrateHero(hero: Hero, idx: number): Hero {
  const rootId = getRootSkillId(hero.primaryClassId);
  const nextLevels: Record<string, number> = { ...hero.skillLevels };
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

  const validBg: HeroBackgroundId =
    hero.backgroundId && ALL_BACKGROUND_IDS.includes(hero.backgroundId)
      ? hero.backgroundId
      : ALL_BACKGROUND_IDS[idx % ALL_BACKGROUND_IDS.length];

  const partial: Hero = {
    ...hero,
    backgroundId: validBg,
    ascendancyId: hero.ascendancyId ?? null,
    ascendancyPoints: ascPoints,
    ascendancyNodes: ascNodes,
    traits: Array.isArray(hero.traits) ? hero.traits : [],
    skillLevels: nextLevels,
    equippedActiveIds: Array.isArray(hero.equippedActiveIds) ? hero.equippedActiveIds : [],
    equippedUltimateId: hero.equippedUltimateId ?? null,
    equipment: {
      weapon: migrateItem(hero.equipment?.weapon ?? null),
      armor: migrateItem(hero.equipment?.armor ?? null),
      accessory: migrateItem(hero.equipment?.accessory ?? null),
      artifact: migrateItem(hero.equipment?.artifact ?? null),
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
  if (obj.version !== 1 && obj.version !== 2) {
    return { ok: false, error: 'เวอร์ชันไฟล์เซฟไม่รองรับ (รองรับ version 1 หรือ 2)' };
  }
  if (
    typeof obj.gold !== 'number' ||
    typeof obj.shards !== 'number' ||
    typeof obj.phoenixTears !== 'number'
  ) {
    return { ok: false, error: 'ข้อมูลทรัพยากร (gold / shards / phoenixTears) ไม่สมบูรณ์' };
  }
  if (
    typeof obj.unlockedCheckpoint !== 'number' ||
    !CHECKPOINT_FLOORS.includes(obj.unlockedCheckpoint as (typeof CHECKPOINT_FLOORS)[number])
  ) {
    return { ok: false, error: 'ค่า unlockedCheckpoint ไม่ถูกต้อง' };
  }
  if (!Array.isArray(obj.roster) || !Array.isArray(obj.partyIds) || !Array.isArray(obj.stash)) {
    return { ok: false, error: 'ข้อมูลปาร์ตี้หรือคลังไอเทมไม่สมบูรณ์' };
  }

  const rawState = input as GameState & { demoCleared?: boolean };
  const migratedRoster = rawState.roster.map((h, i) => migrateHero(h, i));
  const migratedStash = rawState.stash
    .map((i) => migrateItem(i))
    .filter((i): i is EquipmentItem => Boolean(i));

  const migratedBoard: RecruitCandidate[] = Array.isArray(rawState.recruitBoard)
    ? rawState.recruitBoard.map((c, idx) => ({
        id: c.id ?? `cand_mig_${idx}`,
        name: c.name,
        classId: c.classId,
        backgroundId:
          c.backgroundId && ALL_BACKGROUND_IDS.includes(c.backgroundId)
            ? c.backgroundId
            : ALL_BACKGROUND_IDS[idx % ALL_BACKGROUND_IDS.length],
        traits: Array.isArray(c.traits) ? c.traits : [],
        cost: RECRUIT_BASE_COST,
      }))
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
        phase:
          (rawState.activeRun.phase as string) === 'victory_demo'
            ? ('victory_v1' as const)
            : rawState.activeRun.phase,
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
              biome: rawState.activeRun.combat.biome ?? getBiomeForFloor(rawState.activeRun.combat.floor ?? 1),
              summons: Array.isArray(rawState.activeRun.combat.summons)
                ? rawState.activeRun.combat.summons
                : [],
              traps: Array.isArray(rawState.activeRun.combat.traps)
                ? rawState.activeRun.combat.traps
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
      version: 2,
      v1Cleared: Boolean(rawState.v1Cleared),
      v2Cleared: Boolean(rawState.v2Cleared),
      claimedBossArtifacts:
        rawState.claimedBossArtifacts && typeof rawState.claimedBossArtifacts === 'object'
          ? { ...rawState.claimedBossArtifacts }
          : {},
      relicVault: Array.isArray(rawState.relicVault) ? [...rawState.relicVault] : [],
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

export interface SaveWriteResult {
  ok: boolean;
  error?: string;
}

export function saveStateToLocalStorage(
  state: GameState,
  storage: Pick<Storage, 'setItem'> | undefined = typeof window !== 'undefined'
    ? window.localStorage
    : undefined
): SaveWriteResult {
  if (!storage) return { ok: true };
  try {
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof Error &&
      (err.name === 'QuotaExceededError' || /quota/i.test(err.message));
    return {
      ok: false,
      error: isQuota
        ? 'พื้นที่จัดเก็บเซฟของเบราว์เซอร์เต็ม (QuotaExceeded) กรุณากด Export เซฟสำรองไว้!'
        : 'ไม่สามารถบันทึกเซฟอัตโนมัติลงเบราว์เซอร์ได้ กรุณากด Export เซฟสำรองไว้!',
    };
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
