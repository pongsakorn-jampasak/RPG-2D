import type { AffixStat, ClassId, EquipmentSlot, ItemRarity } from '../types/game';

export const EQUIPMENT_SLOTS: EquipmentSlot[] = ['weapon', 'armor', 'accessory'];

export const SLOT_LABELS: Record<EquipmentSlot, string> = {
  weapon: 'อาวุธ (Weapon)',
  armor: 'เกราะ (Armor)',
  accessory: 'เครื่องประดับ (Accessory)',
};

export const RARITY_LABELS: Record<ItemRarity, string> = {
  normal: 'Normal',
  magic: 'Magic',
  rare: 'Rare',
};

export const AFFIX_LABELS: Record<AffixStat, { label: string; suffix: string }> = {
  dmg: { label: 'DMG', suffix: '' },
  maxHp: { label: 'MAX HP', suffix: '' },
  prot: { label: 'PROT', suffix: '%' },
  dodge: { label: 'DODGE', suffix: '' },
  speed: { label: 'SPD', suffix: '' },
  accMod: { label: 'ACC MOD', suffix: '' },
  crit: { label: 'CRIT', suffix: '%' },
  fireRes: { label: 'ต้านไฟ', suffix: '%' },
  waterRes: { label: 'ต้านน้ำ', suffix: '%' },
};

export interface AffixRange {
  stat: AffixStat;
  tier2: [number, number]; // Floors 1-5
  tier1: [number, number]; // Floors 6-10
}

export const AFFIX_POOL: AffixRange[] = [
  { stat: 'dmg', tier2: [3, 8], tier1: [9, 18] },
  { stat: 'maxHp', tier2: [15, 35], tier1: [40, 80] },
  { stat: 'prot', tier2: [4, 9], tier1: [10, 18] },
  { stat: 'dodge', tier2: [4, 9], tier1: [10, 18] },
  { stat: 'speed', tier2: [1, 2], tier1: [2, 4] },
  { stat: 'accMod', tier2: [4, 9], tier1: [10, 18] },
  { stat: 'crit', tier2: [3, 7], tier1: [8, 15] },
  { stat: 'fireRes', tier2: [8, 18], tier1: [20, 35] },
  { stat: 'waterRes', tier2: [8, 18], tier1: [20, 35] },
];

export interface BaseTemplate {
  name: string;
  slot: EquipmentSlot;
  classRestriction?: ClassId;
  baseStats: Partial<Record<AffixStat, number>>;
}

export const BASE_ITEM_TEMPLATES: BaseTemplate[] = [
  // Weapons (class-specific)
  {
    name: 'โล่ดาบเหล็กกล้า',
    slot: 'weapon',
    classRestriction: 'tank',
    baseStats: { dmg: 8, prot: 5, accMod: 3 },
  },
  {
    name: 'โล่หอคอยแสงอรุณ',
    slot: 'weapon',
    classRestriction: 'tank',
    baseStats: { dmg: 13, prot: 9, accMod: 6 },
  },
  {
    name: 'ไม้เท้าผลึกเวท',
    slot: 'weapon',
    classRestriction: 'mage',
    baseStats: { dmg: 14, crit: 4, accMod: 4 },
  },
  {
    name: 'ไม้เท้าเพลิงวารี',
    slot: 'weapon',
    classRestriction: 'mage',
    baseStats: { dmg: 21, crit: 8, accMod: 7 },
  },
  {
    name: 'คทาพรแห่งป่า',
    slot: 'weapon',
    classRestriction: 'healer',
    baseStats: { dmg: 11, maxHp: 12, accMod: 4 },
  },
  {
    name: 'คทาศักดิ์สิทธิ์',
    slot: 'weapon',
    classRestriction: 'healer',
    baseStats: { dmg: 17, maxHp: 20, crit: 5, accMod: 7 },
  },
  // Armor (shared)
  {
    name: 'เกราะหนังนักผจญภัย',
    slot: 'armor',
    baseStats: { maxHp: 26, prot: 6, dodge: 5 },
  },
  {
    name: 'เกราะเกล็ดรุ่งอรุณ',
    slot: 'armor',
    baseStats: { maxHp: 48, prot: 12, dodge: 8 },
  },
  // Accessory (shared)
  {
    name: 'แหวนสายลม',
    slot: 'accessory',
    baseStats: { speed: 1, dodge: 6, crit: 3, fireRes: 6, waterRes: 6 },
  },
  {
    name: 'จี้คริสตัลธาตุ',
    slot: 'accessory',
    baseStats: { speed: 2, accMod: 6, crit: 5, fireRes: 10, waterRes: 10 },
  },
];

export const MAGIC_PREFIXES = ['เฉียบคม', 'ว่องไว', 'กันเพลิง', 'กันวารี', 'แกร่งกล้า'];
export const RARE_TITLES = ['แห่งแสงอรุณ', 'พิชิตหอคอย', 'ผู้พิทักษ์ธาตุ', 'ปฐพีวารี', 'อัคคีนิรันดร์'];

export const MAX_UPGRADE_LEVEL = 5;

export function getUpgradeCost(currentUpgradeLevel: number): { gold: number; shards: number } {
  const next = currentUpgradeLevel + 1;
  return {
    gold: next * 40,
    shards: next * 2,
  };
}
