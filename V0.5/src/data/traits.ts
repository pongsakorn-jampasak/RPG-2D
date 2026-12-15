import type { HeroRarity, HeroTraitDef, HeroTraitId } from '../types/game';

export interface HeroRarityConfig {
  id: HeroRarity;
  label: string;
  statScale: number; // multiplier on class base HP/ATK/DEF
  bonusSpeed: number;
  recruitCost: number;
  traitCount: [number, number];
}

export const HERO_RARITIES: Record<HeroRarity, HeroRarityConfig> = {
  common: {
    id: 'common',
    label: 'Common',
    statScale: 1.0,
    bonusSpeed: 0,
    recruitCost: 45,
    traitCount: [1, 1],
  },
  rare: {
    id: 'rare',
    label: 'Rare',
    statScale: 1.12,
    bonusSpeed: 1,
    recruitCost: 110,
    traitCount: [1, 2],
  },
  epic: {
    id: 'epic',
    label: 'Epic',
    statScale: 1.25,
    bonusSpeed: 2,
    recruitCost: 220,
    traitCount: [2, 2],
  },
};

export const HERO_TRAITS: Record<HeroTraitId, HeroTraitDef> = {
  quick_learner: {
    id: 'quick_learner',
    name: 'หัวไว',
    polarity: 'positive',
    summary: 'ได้รับ EXP +25%',
    expPct: 25,
  },
  steadfast: {
    id: 'steadfast',
    name: 'จิตใจมั่นคง',
    polarity: 'positive',
    summary: 'ต้านทาน Deathblow +15%',
    deathblowResFlat: 15,
  },
  fireborn: {
    id: 'fireborn',
    name: 'ต้านเพลิงโดยกำเนิด',
    polarity: 'positive',
    summary: 'ต้านไฟ +18%',
    fireResFlat: 18,
  },
  tideblessed: {
    id: 'tideblessed',
    name: 'สายน้ำเอื้ออาทร',
    polarity: 'positive',
    summary: 'ต้านน้ำ +18%',
    waterResFlat: 18,
  },
  slow_learner: {
    id: 'slow_learner',
    name: 'เรียนรู้ช้า',
    polarity: 'negative',
    summary: 'ได้รับ EXP -25%',
    expPct: -25,
  },
  timid: {
    id: 'timid',
    name: 'ขี้ขลาด',
    polarity: 'negative',
    summary: 'ATK -10%, ต้าน Deathblow -15%',
    atkPct: -10,
    deathblowResFlat: -15,
  },
  sluggish: {
    id: 'sluggish',
    name: 'เชื่องช้า',
    polarity: 'negative',
    summary: 'Speed -2',
    speedFlat: -2,
  },
  reckless: {
    id: 'reckless',
    name: 'บ้าเลือด',
    polarity: 'tradeoff',
    summary: 'ATK +18%, DEF -15%',
    atkPct: 18,
    defPct: -15,
  },
  sturdy: {
    id: 'sturdy',
    name: 'ร่างยักษ์',
    polarity: 'tradeoff',
    summary: 'Max HP +20%, Speed -1',
    maxHpPct: 20,
    speedFlat: -1,
  },
  greedy: {
    id: 'greedy',
    name: 'นักล่าสมบัติ',
    polarity: 'tradeoff',
    summary: 'ทองจากห้องต่อสู้ +20%, ต้านไฟ/น้ำ -10%',
    goldPct: 20,
    fireResFlat: -10,
    waterResFlat: -10,
  },
};

export const POSITIVE_TRAIT_IDS: HeroTraitId[] = Object.values(HERO_TRAITS)
  .filter((t) => t.polarity === 'positive')
  .map((t) => t.id);

export const NEGATIVE_TRAIT_IDS: HeroTraitId[] = Object.values(HERO_TRAITS)
  .filter((t) => t.polarity === 'negative')
  .map((t) => t.id);

export const TRADEOFF_TRAIT_IDS: HeroTraitId[] = Object.values(HERO_TRAITS)
  .filter((t) => t.polarity === 'tradeoff')
  .map((t) => t.id);

export const ALL_TRAIT_IDS: HeroTraitId[] = Object.keys(HERO_TRAITS) as HeroTraitId[];
