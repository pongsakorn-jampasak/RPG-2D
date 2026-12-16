import {
  BASE_ITEM_TEMPLATES,
  EPIC_TITLES,
  EQUIPMENT_SLOTS,
  getMaxUpgradeLevel,
  getUpgradeCost,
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
  EquipmentSlot,
  ItemRarity,
} from '../types/game';
import { defaultRng, makeId, pickRandom, randInt, type RngFn } from './rng';

export interface GenerateItemOptions {
  forcedRarity?: ItemRarity;
  forcedSlot?: EquipmentSlot;
  classHint?: ClassId;
  rng?: RngFn;
}

export function rollRarity(floor: number, rng: RngFn = defaultRng): ItemRarity {
  const roll = rng();
  if (floor <= 5) {
    if (roll < 0.55) return 'common';
    if (roll < 0.9) return 'rare';
    return 'epic';
  }
  if (roll < 0.25) return 'common';
  if (roll < 0.7) return 'rare';
  return 'epic';
}

export function rollMainStatsForSlot(
  slot: EquipmentSlot,
  tier: 1 | 2,
  rarity: ItemRarity,
  rng: RngFn = defaultRng
): Partial<Record<AffixStat, number>> {
  const rules = SLOT_MAIN_STAT_RULES[slot];
  const scale = RARITY_STAT_SCALE[rarity];

  const stat1 = pickRandom(rules.main1, rng);
  const pool2 = rules.main2.filter((s) => s !== stat1);
  const stat2 = pickRandom(pool2, rng);

  const rollVal = (stat: AffixStat): number => {
    const cfg = MAIN_STAT_RANGES[stat];
    const [minVal, maxVal] = tier === 1 ? cfg.tier1 : cfg.tier2;
    const raw = randInt(minVal, maxVal, rng);
    return Math.max(1, Math.round(raw * scale));
  };

  return {
    [stat1]: rollVal(stat1),
    [stat2]: rollVal(stat2),
  };
}

export function rollSingleSubstat(
  itemLevel: number,
  rarity: ItemRarity,
  rng: RngFn = defaultRng
): Affix {
  const tier: 1 | 2 = itemLevel >= 6 ? 1 : 2;
  const chosen = pickRandom(SUBSTAT_POOL, rng);
  const [minVal, maxVal] = tier === 1 ? chosen.tier1 : chosen.tier2;
  const rarityBoost = rarity === 'epic' ? 1.18 : rarity === 'rare' ? 1.08 : 1.0;
  return {
    stat: chosen.stat,
    value: Math.max(1, Math.round(randInt(minVal, maxVal, rng) * rarityBoost)),
    tier,
  };
}

export function generateEquipment(floor: number, options: GenerateItemOptions = {}): EquipmentItem {
  const rng = options.rng ?? defaultRng;
  const rarity = options.forcedRarity ?? rollRarity(floor, rng);
  const slot = options.forcedSlot ?? pickRandom(EQUIPMENT_SLOTS, rng);
  const tier: 1 | 2 = floor >= 6 ? 1 : 2;

  const candidates = BASE_ITEM_TEMPLATES.filter((t) => t.slot === slot);
  const template =
    candidates.length >= 2 && floor >= 6
      ? candidates[candidates.length - 1]
      : pickRandom(candidates, rng);

  // V0.7 Equipment Rules:
  // - Class-agnostic (no class restriction!)
  // - 2 Main Stats per slot rule (Weapon locks ATK Flat, Armor locks HP Flat, Accessory rolls both)
  // - +0 starts with 0 Substats; upgrading unlocks 1 Substat per level (duplicates allowed)
  //   up to Common (+1), Rare (+3), Epic (+5)
  const baseStats = rollMainStatsForSlot(slot, tier, rarity, rng);

  let name = template.name;
  if (rarity === 'rare') {
    name = `${template.name} ${pickRandom(RARE_PREFIXES, rng)}`;
  } else if (rarity === 'epic') {
    name = `${template.name} ${pickRandom(EPIC_TITLES, rng)}`;
  }

  const rarityMultiplier = rarity === 'common' ? 1 : rarity === 'rare' ? 2 : 3.5;
  const sellValue = Math.round((15 + floor * 4) * rarityMultiplier);

  return {
    id: makeId('item', rng),
    name,
    slot,
    rarity,
    itemLevel: floor,
    upgradeLevel: 0,
    baseStats,
    affixes: [],
    sellValue,
  };
}

export function createStarterItem(
  _classId: ClassId,
  slot: EquipmentSlot,
  rng: RngFn = defaultRng
): EquipmentItem {
  return generateEquipment(1, {
    forcedRarity: 'common',
    forcedSlot: slot,
    rng,
  });
}

/** Class restrictions removed: ANY hero class can equip ANY equipment item! */
export function canEquipItem(_classId: ClassId, _item: EquipmentItem): boolean {
  return true;
}

export function upgradeEquipmentItem(
  item: EquipmentItem,
  gold: number,
  shards: number,
  rng: RngFn = defaultRng
):
  | { ok: true; item: EquipmentItem; unlockedSubstat: Affix; gold: number; shards: number }
  | { ok: false; reason: string } {
  const maxUpgrade = getMaxUpgradeLevel(item.rarity);
  if (item.upgradeLevel >= maxUpgrade) {
    return {
      ok: false,
      reason: `อุปกรณ์ระดับ ${item.rarity.toUpperCase()} ตีบวกสูงสุดได้ +${maxUpgrade}`,
    };
  }
  const cost = getUpgradeCost(item.upgradeLevel);
  if (gold < cost.gold || shards < cost.shards) {
    return {
      ok: false,
      reason: `ทรัพยากรไม่พอ (ต้องการ ${cost.gold} ทอง และ ${cost.shards} หินตีบวก)`,
    };
  }

  const unlockedSubstat = rollSingleSubstat(item.itemLevel, item.rarity, rng);
  return {
    ok: true,
    item: {
      ...item,
      upgradeLevel: item.upgradeLevel + 1,
      affixes: [...item.affixes, unlockedSubstat],
      sellValue: Math.round(item.sellValue * 1.25),
    },
    unlockedSubstat,
    gold: gold - cost.gold,
    shards: shards - cost.shards,
  };
}

export function salvageEquipmentItem(item: EquipmentItem): { shards: number; gold: number } {
  const baseShards = item.rarity === 'common' ? 1 : item.rarity === 'rare' ? 2 : 4;
  return {
    shards: baseShards + item.upgradeLevel,
    gold: Math.round(item.sellValue * 0.4),
  };
}
