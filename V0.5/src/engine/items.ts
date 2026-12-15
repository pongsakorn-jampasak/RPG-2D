import {
  AFFIX_POOL,
  BASE_ITEM_TEMPLATES,
  EQUIPMENT_SLOTS,
  MAGIC_PREFIXES,
  MAX_UPGRADE_LEVEL,
  RARE_TITLES,
  getUpgradeCost,
} from '../data/items';
import type {
  Affix,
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
    if (roll < 0.55) return 'normal';
    if (roll < 0.9) return 'magic';
    return 'rare';
  }
  if (roll < 0.25) return 'normal';
  if (roll < 0.7) return 'magic';
  return 'rare';
}

export function generateEquipment(floor: number, options: GenerateItemOptions = {}): EquipmentItem {
  const rng = options.rng ?? defaultRng;
  const rarity = options.forcedRarity ?? rollRarity(floor, rng);
  const slot = options.forcedSlot ?? pickRandom(EQUIPMENT_SLOTS, rng);
  const tier: 1 | 2 = floor >= 6 ? 1 : 2;

  let candidates = BASE_ITEM_TEMPLATES.filter((t) => t.slot === slot);
  if (slot === 'weapon' && options.classHint) {
    const classMatches = candidates.filter((t) => t.classRestriction === options.classHint);
    if (classMatches.length > 0) candidates = classMatches;
  }

  // Prefer higher-tier base template on floors 6-10
  const template =
    candidates.length >= 2 && floor >= 6
      ? candidates[1]
      : candidates.length >= 2 && floor <= 5
        ? candidates[0]
        : pickRandom(candidates, rng);

  const affixCount =
    rarity === 'normal' ? 0 : rarity === 'magic' ? randInt(1, 2, rng) : 3;

  const availablePool = [...AFFIX_POOL];
  const affixes: Affix[] = [];
  for (let i = 0; i < affixCount && availablePool.length > 0; i++) {
    const idx = Math.floor(rng() * availablePool.length);
    const chosen = availablePool.splice(idx, 1)[0];
    const [minVal, maxVal] = tier === 1 ? chosen.tier1 : chosen.tier2;
    affixes.push({
      stat: chosen.stat,
      value: randInt(minVal, maxVal, rng),
      tier,
    });
  }

  let name = template.name;
  if (rarity === 'magic') {
    name = `${template.name} ${pickRandom(MAGIC_PREFIXES, rng)}`;
  } else if (rarity === 'rare') {
    name = `${template.name} ${pickRandom(RARE_TITLES, rng)}`;
  }

  const rarityMultiplier = rarity === 'normal' ? 1 : rarity === 'magic' ? 2 : 3.5;
  const sellValue = Math.round((15 + floor * 4) * rarityMultiplier);

  return {
    id: makeId('item', rng),
    name,
    slot,
    rarity,
    itemLevel: floor,
    upgradeLevel: 0,
    classRestriction: template.classRestriction,
    baseStats: { ...template.baseStats },
    affixes,
    sellValue,
  };
}

export function createStarterItem(
  classId: ClassId,
  slot: EquipmentSlot,
  rng: RngFn = defaultRng
): EquipmentItem {
  return generateEquipment(1, {
    forcedRarity: 'normal',
    forcedSlot: slot,
    classHint: classId,
    rng,
  });
}

export function canEquipItem(classId: ClassId, item: EquipmentItem): boolean {
  if (!item.classRestriction) return true;
  return item.classRestriction === classId;
}

export function upgradeEquipmentItem(
  item: EquipmentItem,
  gold: number,
  shards: number
):
  | { ok: true; item: EquipmentItem; gold: number; shards: number }
  | { ok: false; reason: string } {
  if (item.upgradeLevel >= MAX_UPGRADE_LEVEL) {
    return { ok: false, reason: `อุปกรณ์นี้ตีบวกถึงระดับสูงสุด (+${MAX_UPGRADE_LEVEL}) แล้ว` };
  }
  const cost = getUpgradeCost(item.upgradeLevel);
  if (gold < cost.gold || shards < cost.shards) {
    return {
      ok: false,
      reason: `ทรัพยากรไม่พอ (ต้องการ ${cost.gold} ทอง และ ${cost.shards} หินตีบวก)`,
    };
  }
  return {
    ok: true,
    item: {
      ...item,
      upgradeLevel: item.upgradeLevel + 1,
      sellValue: Math.round(item.sellValue * 1.25),
    },
    gold: gold - cost.gold,
    shards: shards - cost.shards,
  };
}

export function salvageEquipmentItem(item: EquipmentItem): { shards: number; gold: number } {
  const baseShards = item.rarity === 'normal' ? 1 : item.rarity === 'magic' ? 2 : 4;
  return {
    shards: baseShards + item.upgradeLevel,
    gold: Math.round(item.sellValue * 0.4),
  };
}
