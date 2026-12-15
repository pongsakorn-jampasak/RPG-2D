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
  atk: { label: 'ATK', suffix: '' },
  maxHp: { label: 'Max HP', suffix: '' },
  def: { label: 'DEF', suffix: '' },
  speed: { label: 'Speed', suffix: '' },
  fireRes: { label: 'ต้านไฟ (Fire Res)', suffix: '%' },
  waterRes: { label: 'ต้านน้ำ (Water Res)', suffix: '%' },
};

export interface AffixRange {
  stat: AffixStat;
  tier2: [number, number]; // Floors 1-5
  tier1: [number, number]; // Floors 6-10
}

export const AFFIX_POOL: AffixRange[] = [
  { stat: 'atk', tier2: [3, 8], tier1: [9, 18] },
  { stat: 'maxHp', tier2: [15, 35], tier1: [40, 80] },
  { stat: 'def', tier2: [3, 8], tier1: [9, 16] },
  { stat: 'speed', tier2: [1, 2], tier1: [2, 4] },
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
  { name: 'โล่ดาบเหล็กกล้า', slot: 'weapon', classRestriction: 'tank', baseStats: { atk: 8, def: 4 } },
  { name: 'โล่หอคอยแสงอรุณ', slot: 'weapon', classRestriction: 'tank', baseStats: { atk: 12, def: 7 } },
  { name: 'ไม้เท้าผลึกเวท', slot: 'weapon', classRestriction: 'mage', baseStats: { atk: 14 } },
  { name: 'ไม้เท้าเพลิงวารี', slot: 'weapon', classRestriction: 'mage', baseStats: { atk: 20 } },
  { name: 'คทาพรแห่งป่า', slot: 'weapon', classRestriction: 'healer', baseStats: { atk: 11, maxHp: 10 } },
  { name: 'คทาศักดิ์สิทธิ์', slot: 'weapon', classRestriction: 'healer', baseStats: { atk: 16, maxHp: 18 } },
  // Armor (shared)
  { name: 'เกราะหนังนักผจญภัย', slot: 'armor', baseStats: { maxHp: 25, def: 6 } },
  { name: 'เกราะเกล็ดรุ่งอรุณ', slot: 'armor', baseStats: { maxHp: 45, def: 11 } },
  // Accessory (shared)
  { name: 'แหวนสายลม', slot: 'accessory', baseStats: { speed: 1, fireRes: 6, waterRes: 6 } },
  { name: 'จี้คริสตัลธาตุ', slot: 'accessory', baseStats: { speed: 2, fireRes: 10, waterRes: 10 } },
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
