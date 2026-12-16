import type { AffixStat, EquipmentSlot, ItemRarity } from '../types/game';

export const EQUIPMENT_SLOTS: EquipmentSlot[] = ['weapon', 'armor', 'accessory'];

export const SLOT_LABELS: Record<EquipmentSlot, string> = {
  weapon: 'อาวุธ (Weapon)',
  armor: 'เกราะ (Armor)',
  accessory: 'เครื่องประดับ (Accessory)',
};

export const RARITY_LABELS: Record<ItemRarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
};

export const MAX_UPGRADE_BY_RARITY: Record<ItemRarity, number> = {
  common: 1,
  rare: 3,
  epic: 5,
};

export const MAX_UPGRADE_LEVEL = 5;

export function getMaxUpgradeLevel(rarity: ItemRarity): number {
  return MAX_UPGRADE_BY_RARITY[rarity] ?? 1;
}

export const RARITY_STAT_SCALE: Record<ItemRarity, number> = {
  common: 1.0,
  rare: 1.18,
  epic: 1.38,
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
  healBonusPct: { label: 'โบนัสฮีล', suffix: '%' },
  fireRes: { label: 'ต้านไฟ', suffix: '%' },
  waterRes: { label: 'ต้านน้ำ', suffix: '%' },
};

export interface StatRollRange {
  stat: AffixStat;
  tier2: [number, number]; // Floors 1-5
  tier1: [number, number]; // Floors 6-10
  upgradeStepPct: number; // % growth per upgrade level
  upgradeMinStep: number; // Minimum flat growth per upgrade level
}

/** Main Stat base roll ranges (at +0 Common; scaled by RARITY_STAT_SCALE) */
export const MAIN_STAT_RANGES: Record<AffixStat, StatRollRange> = {
  atkFlat: { stat: 'atkFlat', tier2: [8, 12], tier1: [14, 20], upgradeStepPct: 0.18, upgradeMinStep: 2 },
  atkPct: { stat: 'atkPct', tier2: [8, 12], tier1: [14, 20], upgradeStepPct: 0.18, upgradeMinStep: 2 },
  hpFlat: { stat: 'hpFlat', tier2: [22, 34], tier1: [40, 62], upgradeStepPct: 0.18, upgradeMinStep: 5 },
  hpPct: { stat: 'hpPct', tier2: [8, 12], tier1: [14, 20], upgradeStepPct: 0.18, upgradeMinStep: 2 },
  prot: { stat: 'prot', tier2: [6, 9], tier1: [10, 15], upgradeStepPct: 0.15, upgradeMinStep: 2 },
  acc: { stat: 'acc', tier2: [6, 10], tier1: [11, 16], upgradeStepPct: 0.15, upgradeMinStep: 2 },
  critRate: { stat: 'critRate', tier2: [5, 8], tier1: [9, 14], upgradeStepPct: 0.16, upgradeMinStep: 2 },
  critDmg: { stat: 'critDmg', tier2: [12, 18], tier1: [20, 30], upgradeStepPct: 0.18, upgradeMinStep: 4 },
  speed: { stat: 'speed', tier2: [2, 3], tier1: [3, 5], upgradeStepPct: 0.25, upgradeMinStep: 1 },
  fireDmgPct: { stat: 'fireDmgPct', tier2: [8, 12], tier1: [14, 22], upgradeStepPct: 0.18, upgradeMinStep: 2 },
  waterDmgPct: { stat: 'waterDmgPct', tier2: [8, 12], tier1: [14, 22], upgradeStepPct: 0.18, upgradeMinStep: 2 },
  healBonusPct: { stat: 'healBonusPct', tier2: [8, 12], tier1: [14, 22], upgradeStepPct: 0.18, upgradeMinStep: 2 },
  fireRes: { stat: 'fireRes', tier2: [10, 16], tier1: [18, 28], upgradeStepPct: 0.16, upgradeMinStep: 3 },
  waterRes: { stat: 'waterRes', tier2: [10, 16], tier1: [18, 28], upgradeStepPct: 0.16, upgradeMinStep: 3 },
};

/** Exact Slot Main Stat 1 & Main Stat 2 Pools (Genshin-style locked primary + rolled secondary) */
export const SLOT_MAIN_STAT_RULES: Record<
  EquipmentSlot,
  { main1: AffixStat[]; main2: AffixStat[] }
> = {
  weapon: {
    main1: ['atkFlat'],
    main2: ['atkPct', 'critRate', 'critDmg', 'acc', 'hpPct'],
  },
  armor: {
    main1: ['hpFlat'],
    main2: ['hpPct', 'prot', 'acc', 'atkPct'],
  },
  accessory: {
    main1: ['critRate', 'critDmg', 'prot', 'speed'],
    main2: ['fireDmgPct', 'waterDmgPct', 'healBonusPct', 'fireRes', 'waterRes'],
  },
};

export interface SubstatRange {
  stat: AffixStat;
  tier2: [number, number]; // Floors 1-5 (~35-45% of Main Stat)
  tier1: [number, number]; // Floors 6-10
}

/** Shared Substat Pool across all 3 slots (duplicates allowed on upgrade!) */
export const SUBSTAT_POOL: SubstatRange[] = [
  { stat: 'atkPct', tier2: [3, 5], tier1: [6, 9] },
  { stat: 'atkFlat', tier2: [3, 5], tier1: [6, 9] },
  { stat: 'critRate', tier2: [2, 4], tier1: [4, 6] },
  { stat: 'critDmg', tier2: [5, 8], tier1: [9, 14] },
  { stat: 'acc', tier2: [2, 4], tier1: [5, 8] },
  { stat: 'speed', tier2: [1, 1], tier1: [1, 2] },
  { stat: 'hpFlat', tier2: [9, 15], tier1: [18, 28] },
  { stat: 'hpPct', tier2: [3, 5], tier1: [6, 9] },
  { stat: 'prot', tier2: [2, 4], tier1: [4, 6] },
];

export interface BaseTemplate {
  name: string;
  slot: EquipmentSlot;
}

/** Class-agnostic templates: ANY hero class can equip ANY weapon, armor, or accessory! */
export const BASE_ITEM_TEMPLATES: BaseTemplate[] = [
  // Weapons (Tier 2 & Tier 1 names)
  { name: 'ดาบเหล็กกล้าเรเดียนต์', slot: 'weapon' },
  { name: 'คทาผลึกเวทแสงอรุณ', slot: 'weapon' },
  { name: 'หอกศิลาผู้พิทักษ์', slot: 'weapon' },
  { name: 'ศาสตราวุธแห่งหอคอย', slot: 'weapon' },
  // Armor
  { name: 'เกราะหนังนักผจญภัย', slot: 'armor' },
  { name: 'เกราะเกล็ดรุ่งอรุณ', slot: 'armor' },
  // Accessory
  { name: 'แหวนสายลมเรเดียนต์', slot: 'accessory' },
  { name: 'จี้คริสตัลธาตุโบราณ', slot: 'accessory' },
];

export const RARE_PREFIXES = ['เฉียบคม', 'ว่องไว', 'กันเพลิง', 'กันวารี', 'แกร่งกล้า'];
export const EPIC_TITLES = ['แห่งแสงอรุณ', 'พิชิตหอคอย', 'ผู้พิทักษ์ธาตุ', 'ปฐพีวารี', 'อัคคีนิรันดร์'];

export function getUpgradeCost(currentUpgradeLevel: number): { gold: number; shards: number } {
  const next = currentUpgradeLevel + 1;
  return {
    gold: next * 40,
    shards: next * 2,
  };
}
