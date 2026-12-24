import type { AffixStat, EquipmentSlot, ItemRarity, MainEquipmentSlot } from '../types/game';

export const MAIN_EQUIPMENT_SLOTS: MainEquipmentSlot[] = ['weapon', 'armor', 'accessory'];
export const EQUIPMENT_SLOTS: EquipmentSlot[] = ['weapon', 'armor', 'accessory', 'artifact'];

export const SLOT_LABELS: Record<EquipmentSlot, string> = {
  weapon: 'อาวุธ (Weapon)',
  armor: 'เกราะ (Armor)',
  accessory: 'เครื่องประดับ (Accessory)',
  artifact: 'อาร์ติแฟกต์บอส (Relic)',
};

export const RARITY_LABELS: Record<ItemRarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  artifact: 'Boss Artifact',
};

export const MAX_UPGRADE_BY_RARITY: Record<ItemRarity, number> = {
  common: 1,
  rare: 3,
  epic: 5,
  artifact: 0,
};

export const MAX_UPGRADE_LEVEL = 5;

export function getMaxUpgradeLevel(rarity: ItemRarity): number {
  return MAX_UPGRADE_BY_RARITY[rarity] ?? 1;
}

export const RARITY_STAT_SCALE: Record<ItemRarity, number> = {
  common: 1.0,
  rare: 1.2,
  epic: 1.42,
  artifact: 1.5,
};

/** 9 Tiers across Floors 1-100: F1-10 (T1) .. F41-50 (T5), F51-60 (T6), F61-75 (T7), F76-85 (T8), F86-100 (T9) */
export function getItemTierForFloor(floor: number): 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 {
  if (floor >= 86) return 9;
  if (floor >= 76) return 8;
  if (floor >= 61) return 7;
  if (floor >= 51) return 6;
  if (floor >= 41) return 5;
  if (floor >= 31) return 4;
  if (floor >= 21) return 3;
  if (floor >= 11) return 2;
  return 1;
}

/** Multiplier applied to base tier-1 roll ranges per depth tier */
export const ITEM_TIER_SCALE: Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9, number> = {
  1: 1.0,
  2: 1.45,
  3: 1.95,
  4: 2.55,
  5: 3.2,
  6: 3.85,
  7: 4.55,
  8: 5.3,
  9: 6.1,
};

export const AFFIX_LABELS: Record<AffixStat, { label: string; suffix: string }> = {
  hpFlat: { label: 'HP', suffix: '' },
  hpPct: { label: 'HP%', suffix: '%' },
  atkFlat: { label: 'ATK', suffix: '' },
  atkPct: { label: 'ATK%', suffix: '%' },
  prot: { label: 'PROT', suffix: '%' },
  acc: { label: 'ACC', suffix: '%' },
  critRate: { label: 'CRIT RATE', suffix: '%' },
  critDmg: { label: 'CRIT DMG', suffix: '%' },
  speed: { label: 'SPD', suffix: '' },
  fireDmgPct: { label: 'โบนัสไฟ', suffix: '%' },
  waterDmgPct: { label: 'โบนัสน้ำ', suffix: '%' },
  iceDmgPct: { label: 'โบนัสน้ำแข็ง', suffix: '%' },
  lightningDmgPct: { label: 'โบนัสสายฟ้า', suffix: '%' },
  reactionDmgPct: { label: 'โบนัสคอมโบ', suffix: '%' },
  healBonusPct: { label: 'โบนัสฮีล', suffix: '%' },
  fireRes: { label: 'ต้านไฟ', suffix: '%' },
  waterRes: { label: 'ต้านน้ำ', suffix: '%' },
  iceRes: { label: 'ต้านน้ำแข็ง', suffix: '%' },
  lightningRes: { label: 'ต้านสายฟ้า', suffix: '%' },
};

export interface StatRollRange {
  stat: AffixStat;
  baseRange: [number, number]; // At Tier 1 (Floors 1-10)
  tierScaleMode: 'full' | 'gentle' | 'flat_step';
  upgradeStepPct: number;
  upgradeMinStep: number;
}

export const MAIN_STAT_RANGES: Record<AffixStat, StatRollRange> = {
  atkFlat: { stat: 'atkFlat', baseRange: [10, 15], tierScaleMode: 'full', upgradeStepPct: 0.18, upgradeMinStep: 2 },
  atkPct: { stat: 'atkPct', baseRange: [8, 13], tierScaleMode: 'gentle', upgradeStepPct: 0.16, upgradeMinStep: 2 },
  hpFlat: { stat: 'hpFlat', baseRange: [26, 40], tierScaleMode: 'full', upgradeStepPct: 0.18, upgradeMinStep: 6 },
  hpPct: { stat: 'hpPct', baseRange: [8, 13], tierScaleMode: 'gentle', upgradeStepPct: 0.16, upgradeMinStep: 2 },
  prot: { stat: 'prot', baseRange: [6, 10], tierScaleMode: 'gentle', upgradeStepPct: 0.14, upgradeMinStep: 2 },
  acc: { stat: 'acc', baseRange: [6, 10], tierScaleMode: 'gentle', upgradeStepPct: 0.14, upgradeMinStep: 2 },
  critRate: { stat: 'critRate', baseRange: [5, 9], tierScaleMode: 'gentle', upgradeStepPct: 0.15, upgradeMinStep: 2 },
  critDmg: { stat: 'critDmg', baseRange: [12, 20], tierScaleMode: 'gentle', upgradeStepPct: 0.16, upgradeMinStep: 4 },
  speed: { stat: 'speed', baseRange: [2, 3], tierScaleMode: 'flat_step', upgradeStepPct: 0.2, upgradeMinStep: 1 },
  fireDmgPct: { stat: 'fireDmgPct', baseRange: [9, 14], tierScaleMode: 'gentle', upgradeStepPct: 0.16, upgradeMinStep: 2 },
  waterDmgPct: { stat: 'waterDmgPct', baseRange: [9, 14], tierScaleMode: 'gentle', upgradeStepPct: 0.16, upgradeMinStep: 2 },
  iceDmgPct: { stat: 'iceDmgPct', baseRange: [9, 14], tierScaleMode: 'gentle', upgradeStepPct: 0.16, upgradeMinStep: 2 },
  lightningDmgPct: { stat: 'lightningDmgPct', baseRange: [9, 14], tierScaleMode: 'gentle', upgradeStepPct: 0.16, upgradeMinStep: 2 },
  reactionDmgPct: { stat: 'reactionDmgPct', baseRange: [10, 16], tierScaleMode: 'gentle', upgradeStepPct: 0.16, upgradeMinStep: 2 },
  healBonusPct: { stat: 'healBonusPct', baseRange: [9, 14], tierScaleMode: 'gentle', upgradeStepPct: 0.16, upgradeMinStep: 2 },
  fireRes: { stat: 'fireRes', baseRange: [10, 16], tierScaleMode: 'gentle', upgradeStepPct: 0.14, upgradeMinStep: 2 },
  waterRes: { stat: 'waterRes', baseRange: [10, 16], tierScaleMode: 'gentle', upgradeStepPct: 0.14, upgradeMinStep: 2 },
  iceRes: { stat: 'iceRes', baseRange: [10, 16], tierScaleMode: 'gentle', upgradeStepPct: 0.14, upgradeMinStep: 2 },
  lightningRes: { stat: 'lightningRes', baseRange: [10, 16], tierScaleMode: 'gentle', upgradeStepPct: 0.14, upgradeMinStep: 2 },
};

export function getTierAdjustedRange(
  cfg: StatRollRange,
  tier: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
): [number, number] {
  const [lo, hi] = cfg.baseRange;
  if (cfg.tierScaleMode === 'full') {
    const mult = ITEM_TIER_SCALE[tier];
    return [Math.round(lo * mult), Math.round(hi * mult)];
  }
  if (cfg.tierScaleMode === 'flat_step') {
    const add = tier - 1;
    return [lo + add, hi + add];
  }
  // gentle scaling for % stats so numbers stay readable & balanced across F1-F50
  const gentleMult = 1 + (tier - 1) * 0.28;
  return [Math.round(lo * gentleMult), Math.round(hi * gentleMult)];
}

export const SLOT_MAIN_STAT_RULES: Record<
  MainEquipmentSlot,
  { main1: AffixStat[]; main2: AffixStat[] }
> = {
  weapon: {
    main1: ['atkFlat'],
    main2: ['atkPct', 'critRate', 'critDmg', 'acc', 'hpPct', 'reactionDmgPct'],
  },
  armor: {
    main1: ['hpFlat'],
    main2: ['hpPct', 'prot', 'acc', 'atkPct'],
  },
  accessory: {
    main1: ['critRate', 'critDmg', 'prot', 'speed'],
    main2: [
      'fireDmgPct',
      'waterDmgPct',
      'iceDmgPct',
      'lightningDmgPct',
      'reactionDmgPct',
      'healBonusPct',
      'fireRes',
      'waterRes',
      'iceRes',
      'lightningRes',
    ],
  },
};

export interface SubstatRange {
  stat: AffixStat;
  baseRange: [number, number];
  tierScaleMode: 'full' | 'gentle' | 'flat_step';
}

export const SUBSTAT_POOL: SubstatRange[] = [
  { stat: 'atkPct', baseRange: [3, 5], tierScaleMode: 'gentle' },
  { stat: 'atkFlat', baseRange: [4, 7], tierScaleMode: 'full' },
  { stat: 'critRate', baseRange: [2, 4], tierScaleMode: 'gentle' },
  { stat: 'critDmg', baseRange: [5, 9], tierScaleMode: 'gentle' },
  { stat: 'acc', baseRange: [2, 4], tierScaleMode: 'gentle' },
  { stat: 'speed', baseRange: [1, 1], tierScaleMode: 'flat_step' },
  { stat: 'hpFlat', baseRange: [10, 18], tierScaleMode: 'full' },
  { stat: 'hpPct', baseRange: [3, 5], tierScaleMode: 'gentle' },
  { stat: 'prot', baseRange: [2, 4], tierScaleMode: 'gentle' },
  { stat: 'reactionDmgPct', baseRange: [4, 7], tierScaleMode: 'gentle' },
];

export interface BaseTemplate {
  name: string;
  slot: MainEquipmentSlot;
}

export const BASE_ITEM_TEMPLATES: BaseTemplate[] = [
  { name: 'ดาบเหล็กกล้าเรเดียนต์', slot: 'weapon' },
  { name: 'คทาผลึกเวทแสงอรุณ', slot: 'weapon' },
  { name: 'ธนูศิลาผนึก', slot: 'weapon' },
  { name: 'มีดสั้นเงาจันทรา', slot: 'weapon' },
  { name: 'หอกศิลาผู้พิทักษ์', slot: 'weapon' },
  { name: 'เกราะหนังนักผจญภัย', slot: 'armor' },
  { name: 'เกราะเกล็ดรุ่งอรุณ', slot: 'armor' },
  { name: 'เสื้อคลุมผนึกโบราณ', slot: 'armor' },
  { name: 'แหวนสายลมเรเดียนต์', slot: 'accessory' },
  { name: 'จี้คริสตัลธาตุโบราณ', slot: 'accessory' },
  { name: 'เข็มกลัดผู้พิชิตผนึก', slot: 'accessory' },
];

export const RARE_PREFIXES = ['เฉียบคม', 'ว่องไว', 'กันเพลิง', 'กันเหมันต์', 'แกร่งกล้า', 'สลักอัสนี'];
export const EPIC_TITLES = [
  'แห่งแสงอรุณ',
  'พิชิตหอคอย',
  'ผู้พิทักษ์ธาตุ',
  'เหมันต์นิรันดร์',
  'อัสนีคำราม',
  'สยบบาป',
];

export function getUpgradeCost(currentUpgradeLevel: number, itemLevel = 1): { gold: number; shards: number } {
  const next = currentUpgradeLevel + 1;
  const tier = getItemTierForFloor(itemLevel);
  return {
    gold: Math.round(next * (35 + tier * 15)),
    shards: next * (1 + Math.ceil(tier / 2)),
  };
}
