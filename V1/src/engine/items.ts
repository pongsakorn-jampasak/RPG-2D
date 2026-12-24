import {
  BASE_ITEM_TEMPLATES,
  EPIC_TITLES,
  getItemTierForFloor,
  getMaxUpgradeLevel,
  getTierAdjustedRange,
  getUpgradeCost,
  ITEM_TIER_SCALE,
  MAIN_EQUIPMENT_SLOTS,
  MAIN_STAT_RANGES,
  RARE_PREFIXES,
  RARITY_STAT_SCALE,
  SLOT_MAIN_STAT_RULES,
  SUBSTAT_POOL,
} from '../data/items';
import type {
  Affix,
  AffixStat,
  ClassId,
  EquipmentItem,
  ItemRarity,
  MainEquipmentSlot,
} from '../types/game';
import { defaultRng, makeId, pickRandom, randInt, type RngFn } from './rng';

export function canEquipItem(_classId: ClassId, _item: EquipmentItem): boolean {
  return true;
}

export function rollRarityForFloor(floor: number, rng: RngFn = defaultRng): ItemRarity {
  const r = rng();
  if (floor >= 40) {
    if (r < 0.25) return 'common';
    if (r < 0.68) return 'rare';
    return 'epic';
  }
  if (floor >= 20) {
    if (r < 0.35) return 'common';
    if (r < 0.78) return 'rare';
    return 'epic';
  }
  if (floor >= 10) {
    if (r < 0.45) return 'common';
    if (r < 0.85) return 'rare';
    return 'epic';
  }
  if (r < 0.6) return 'common';
  if (r < 0.9) return 'rare';
  return 'epic';
}

function rollMainStatValue(
  stat: AffixStat,
  floor: number,
  rarity: ItemRarity,
  rng: RngFn
): number {
  const cfg = MAIN_STAT_RANGES[stat];
  const tier = getItemTierForFloor(floor);
  const [min, max] = getTierAdjustedRange(cfg, tier);
  const raw = randInt(min, max, rng);
  return Math.max(1, Math.round(raw * (RARITY_STAT_SCALE[rarity] ?? 1)));
}

export function rollSubstat(floor: number, rng: RngFn = defaultRng): Affix {
  const entry = pickRandom(SUBSTAT_POOL, rng);
  const tier = getItemTierForFloor(floor);
  const [lo, hi] = entry.baseRange;
  let min = lo;
  let max = hi;
  if (entry.tierScaleMode === 'full') {
    const mult = ITEM_TIER_SCALE[tier];
    min = Math.round(lo * mult);
    max = Math.round(hi * mult);
  } else if (entry.tierScaleMode === 'gentle') {
    const gentle = 1 + (tier - 1) * 0.28;
    min = Math.round(lo * gentle);
    max = Math.round(hi * gentle);
  } else {
    min = lo + Math.floor((tier - 1) / 2);
    max = hi + Math.floor((tier - 1) / 2);
  }
  return {
    stat: entry.stat,
    value: randInt(Math.max(1, min), Math.max(1, max), rng),
    tier,
  };
}

export function generateEquipment(
  floor: number,
  options: {
    forcedSlot?: MainEquipmentSlot;
    forcedRarity?: Exclude<ItemRarity, 'artifact'>;
    classHint?: ClassId;
    rng?: RngFn;
  } = {}
): EquipmentItem {
  const rng = options.rng ?? defaultRng;
  const clampedFloor = Math.max(1, Math.min(100, floor));
  const slot = options.forcedSlot ?? pickRandom(MAIN_EQUIPMENT_SLOTS, rng);
  const rarity = options.forcedRarity ?? rollRarityForFloor(clampedFloor, rng);
  const tier = getItemTierForFloor(clampedFloor);

  const candidates = BASE_ITEM_TEMPLATES.filter((t) => t.slot === slot);
  const template = pickRandom(candidates, rng);

  const rules = SLOT_MAIN_STAT_RULES[slot];
  const main1Stat = pickRandom(rules.main1, rng);
  const main2Pool = rules.main2.filter((s) => s !== main1Stat);
  const main2Stat = pickRandom(main2Pool.length > 0 ? main2Pool : rules.main2, rng);

  const baseStats: Partial<Record<AffixStat, number>> = {
    [main1Stat]: rollMainStatValue(main1Stat, clampedFloor, rarity, rng),
    [main2Stat]: rollMainStatValue(main2Stat, clampedFloor, rarity, rng),
  };

  let name = template.name;
  if (rarity === 'rare') {
    name = `${template.name}${pickRandom(RARE_PREFIXES, rng)}`;
  } else if (rarity === 'epic') {
    name = `${template.name} ${pickRandom(EPIC_TITLES, rng)}`;
  }
  if (tier >= 2) {
    name = `${name} [T${tier}]`;
  }

  const rarityMult = rarity === 'epic' ? 2.4 : rarity === 'rare' ? 1.6 : 1;
  const sellValue = Math.round((18 + clampedFloor * 5) * rarityMult);

  return {
    id: makeId('item', rng),
    name,
    slot,
    rarity,
    itemLevel: clampedFloor,
    upgradeLevel: 0,
    baseStats,
    affixes: [],
    sellValue,
  };
}

export function createStarterItem(
  classId: ClassId,
  slot: MainEquipmentSlot,
  rng: RngFn = defaultRng
): EquipmentItem {
  const preferredSecondary: Record<ClassId, AffixStat> = {
    tank: 'hpPct',
    swordsman: 'critRate',
    mage: 'atkPct',
    healer: 'acc',
    archer: 'critRate',
    rogue: 'critDmg',
  };
  const weaponNames: Record<ClassId, string> = {
    tank: 'ดาบโล่ฝึกหัดเรเดียนต์',
    swordsman: 'ดาบยาวนักรบเรเดียนต์',
    mage: 'คทาเวทฝึกหัดเรเดียนต์',
    healer: 'คทานักบวชแห่งแสง',
    archer: 'ธนูไม้พรานเรเดียนต์',
    rogue: 'มีดคู่เงาเรเดียนต์',
  };

  const baseStats: Partial<Record<AffixStat, number>> =
    slot === 'weapon'
      ? { atkFlat: 10, [preferredSecondary[classId]]: 8 }
      : slot === 'armor'
        ? { hpFlat: 28, prot: 6 }
        : { speed: 2, fireRes: 10 };

  return {
    id: makeId('starter', rng),
    name:
      slot === 'weapon'
        ? weaponNames[classId]
        : slot === 'armor'
          ? 'เกราะหนังนักผจญภัย'
          : 'แหวนสายลมเรเดียนต์',
    slot,
    rarity: 'common',
    itemLevel: 1,
    upgradeLevel: 0,
    baseStats,
    affixes: [],
    sellValue: 16,
  };
}

export function upgradeEquipmentItem(
  item: EquipmentItem,
  gold: number,
  shards: number,
  rng: RngFn = defaultRng
):
  | { ok: true; item: EquipmentItem; gold: number; shards: number; unlockedSubstat: Affix }
  | { ok: false; reason: string } {
  if (item.slot === 'artifact' || item.rarity === 'artifact') {
    return { ok: false, reason: 'Boss Artifact เป็นวัตถุโบราณที่มีพลังคงที่ ไม่สามารถตีบวกได้' };
  }
  const maxUpgrade = getMaxUpgradeLevel(item.rarity);
  if (item.upgradeLevel >= maxUpgrade) {
    return {
      ok: false,
      reason: `อุปกรณ์ระดับ ${item.rarity.toUpperCase()} ตีบวกถึงขีดสุด +${maxUpgrade} แล้ว`,
    };
  }
  const cost = getUpgradeCost(item.upgradeLevel, item.itemLevel);
  if (gold < cost.gold) {
    return { ok: false, reason: `ทองไม่พอ (ต้องการ ${cost.gold} ทอง)` };
  }
  if (shards < cost.shards) {
    return { ok: false, reason: `หินตีบวกไม่พอ (ต้องการ ${cost.shards} ชิ้น)` };
  }

  const unlockedSubstat = rollSubstat(item.itemLevel, rng);
  return {
    ok: true,
    item: {
      ...item,
      upgradeLevel: item.upgradeLevel + 1,
      affixes: [...item.affixes, unlockedSubstat],
      sellValue: item.sellValue + Math.round(cost.gold * 0.4),
    },
    gold: gold - cost.gold,
    shards: shards - cost.shards,
    unlockedSubstat,
  };
}

export function salvageEquipmentItem(item: EquipmentItem): { shards: number; gold: number } {
  if (item.slot === 'artifact' || item.rarity === 'artifact') {
    return { shards: 0, gold: 0 };
  }
  const tier = getItemTierForFloor(item.itemLevel);
  const baseShards = item.rarity === 'epic' ? 4 : item.rarity === 'rare' ? 2 : 1;
  return {
    shards: baseShards + Math.floor(tier / 2) + Math.floor(item.upgradeLevel / 2),
    gold: Math.round(item.sellValue * 0.35),
  };
}
