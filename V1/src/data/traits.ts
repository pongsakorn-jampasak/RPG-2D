import type {
  HeroBackgroundDef,
  HeroBackgroundId,
  HeroTraitDef,
  HeroTraitId,
} from '../types/game';

/** 8 Permanent Backgrounds from V1 Spec (replaces Hero Rarity) */
export const HERO_BACKGROUNDS: Record<HeroBackgroundId, HeroBackgroundDef> = {
  wall_guard: {
    id: 'wall_guard',
    name: 'ทหารยามกำแพงวงกลม',
    nameEn: 'Wall Sentinel',
    lore: 'อดีตทหารเฝ้าประตูหอคอยเรเดียนต์',
    summary: '+4% PROT และต้านการผลัก/ดึง +10%',
    protFlat: 4,
    moveResPct: 10,
  },
  flame_scholar: {
    id: 'flame_scholar',
    name: 'ศิษย์หอสมุดอัคนี',
    nameEn: 'Spire Scholar',
    lore: 'นักวิชาการที่ลงหอคอยเพื่อเก็บข้อมูลธาตุ',
    summary: '+8% ความแรงคอมโบธาตุ (Reaction DMG)',
    reactionDmgPct: 8,
  },
  alley_raider: {
    id: 'alley_raider',
    name: 'นักล่าสมบัติตรอกมืด',
    nameEn: 'Alley Raider',
    lore: 'เคยรอดตายจากชั้นลึกด้วยไหวพริบ',
    summary: '+10% ทองจากห้องต่อสู้ และ +1 SPD',
    goldPct: 10,
    speedFlat: 1,
  },
  sin_survivor: {
    id: 'sin_survivor',
    name: 'ผู้รอดชีวิตจากบาป',
    nameEn: 'Sin Survivor',
    lore: 'เคยรอดจากเหตุการณ์ Party Wipe ของปาร์ตี้เก่า',
    summary: '+8% Deathblow Res และ +4% ต้านทุกธาตุ',
    deathblowResFlat: 8,
    allResFlat: 4,
  },
  temple_acolyte: {
    id: 'temple_acolyte',
    name: 'ลูกศิษย์วิหารแห่งแสง',
    nameEn: 'Temple Acolyte',
    lore: 'เคยปรนนิบัติรูปปั้นเทวทูตสีทองในวิหาร',
    summary: '+10% ผลฮีลที่ได้รับ และ +6% ต้านทุกธาตุ',
    healReceivedPct: 10,
    allResFlat: 6,
  },
  wandering_smith: {
    id: 'wandering_smith',
    name: 'ช่างตีเหล็กพเนจร',
    nameEn: 'Wandering Smith',
    lore: 'คุ้นชินน้ำหนักอาวุธและจุดอ่อนเกราะ',
    summary: '+5% ACC และ +10% CRIT DMG',
    accFlat: 5,
    critDmgFlat: 10,
  },
  free_wanderer: {
    id: 'free_wanderer',
    name: 'นักเดินทางไร้สังกัด',
    nameEn: 'Free Wanderer',
    lore: 'เติบโตไวและปรับตัวเข้ากับทุกทีม',
    summary: '+12% EXP ที่ได้รับ',
    expPct: 12,
  },
  arena_duelist: {
    id: 'arena_duelist',
    name: 'อดีตนักสู้ลานประลอง',
    nameEn: 'Arena Duelist',
    lore: 'ชำนาญการขยับตำแหน่งในพื้นที่แคบ',
    summary: '+4% CRIT RATE และ +6% Max HP',
    critRateFlat: 4,
    maxHpPct: 6,
  },
};

export const ALL_BACKGROUND_IDS = Object.keys(HERO_BACKGROUNDS) as HeroBackgroundId[];

/** Darkest Dungeon-inspired Quirks (Positive / Negative / Tradeoff) */
export const HERO_TRAITS: Record<HeroTraitId, HeroTraitDef> = {
  // Positive Quirks
  quick_learner: {
    id: 'quick_learner',
    name: 'หัวไว',
    polarity: 'positive',
    summary: 'ได้รับ EXP +20%',
    expPct: 20,
  },
  steadfast: {
    id: 'steadfast',
    name: 'จิตใจมั่นคง',
    polarity: 'positive',
    summary: 'HP +8%, PROT +4%',
    maxHpPct: 8,
    protFlat: 4,
  },
  fireborn: {
    id: 'fireborn',
    name: 'ต้านเพลิงโดยกำเนิด',
    polarity: 'positive',
    summary: 'โบนัสไฟ +10%, ต้านไฟ +12%',
    fireDmgPct: 10,
    fireResFlat: 12,
  },
  tideblessed: {
    id: 'tideblessed',
    name: 'สายน้ำเอื้ออาทร',
    polarity: 'positive',
    summary: 'โบนัสน้ำ +10%, ต้านน้ำ +12%',
    waterDmgPct: 10,
    waterResFlat: 12,
  },
  hawkeye: {
    id: 'hawkeye',
    name: 'สายตาเหยี่ยว',
    polarity: 'positive',
    summary: 'ACC +6%, CRIT RATE +4%',
    accFlat: 6,
    critRateFlat: 4,
  },
  swiftstep: {
    id: 'swiftstep',
    name: 'ก้าวพริบตา',
    polarity: 'positive',
    summary: 'SPD +2',
    speedFlat: 2,
  },
  elemental_conduit: {
    id: 'elemental_conduit',
    name: 'สื่อนำธาตุ',
    polarity: 'positive',
    summary: 'ดาเมจทุกธาตุ +8%',
    allElemDmgPct: 8,
  },
  benevolent: {
    id: 'benevolent',
    name: 'ใจบุญสุนทาน',
    polarity: 'positive',
    summary: 'โบนัสฮีล +10%',
    healBonusPct: 10,
  },

  // Negative Quirks (curable in Temple!)
  slow_learner: {
    id: 'slow_learner',
    name: 'เรียนรู้ช้า',
    polarity: 'negative',
    summary: 'ได้รับ EXP -20%',
    expPct: -20,
  },
  timid: {
    id: 'timid',
    name: 'มือสั่น',
    polarity: 'negative',
    summary: 'ACC -5%, ATK -6%',
    accFlat: -5,
    atkPct: -6,
  },
  sluggish: {
    id: 'sluggish',
    name: 'ตื่นสนาม',
    polarity: 'negative',
    summary: 'SPD -2',
    speedFlat: -2,
  },
  dark_phobia: {
    id: 'dark_phobia',
    name: 'กลัวความมืด',
    polarity: 'negative',
    summary: 'ต้านทุกธาตุ -8% ตั้งแต่ชั้น 30+',
    deepFloorResPenalty: 8,
  },
  paranoid: {
    id: 'paranoid',
    name: 'หวาดระแวง',
    polarity: 'negative',
    summary: 'ผลฮีลที่ได้รับ -10%',
    healReceivedPct: -10,
  },

  // Tradeoff Quirks
  reckless: {
    id: 'reckless',
    name: 'บ้าเลือด',
    polarity: 'tradeoff',
    summary: 'ATK +15%, CRIT DMG +20%, PROT -6%',
    atkPct: 15,
    critDmgFlat: 20,
    protFlat: -6,
  },
  sturdy: {
    id: 'sturdy',
    name: 'ร่างยักษ์',
    polarity: 'tradeoff',
    summary: 'HP +18%, PROT +5%, SPD -2',
    maxHpPct: 18,
    protFlat: 5,
    speedFlat: -2,
  },
  greedy: {
    id: 'greedy',
    name: 'จอมโลภ',
    polarity: 'tradeoff',
    summary: 'ทองดรอป +20%, ต้านทุกธาตุ -10%',
    goldPct: 20,
    allResFlat: -10,
  },
  death_defier: {
    id: 'death_defier',
    name: 'ท้าความตาย',
    polarity: 'tradeoff',
    summary: 'ATK +25% เมื่อ HP < 40%, Max HP -10%',
    maxHpPct: -10,
    lowHpAtkBonusPct: 25,
  },
};

export const ALL_TRAIT_IDS = Object.keys(HERO_TRAITS) as HeroTraitId[];
export const POSITIVE_TRAIT_IDS = ALL_TRAIT_IDS.filter(
  (id) => HERO_TRAITS[id].polarity === 'positive'
);
export const NEGATIVE_TRAIT_IDS = ALL_TRAIT_IDS.filter(
  (id) => HERO_TRAITS[id].polarity === 'negative'
);
export const TRADEOFF_TRAIT_IDS = ALL_TRAIT_IDS.filter(
  (id) => HERO_TRAITS[id].polarity === 'tradeoff'
);

export const QUIRK_CLEANSE_COST = 80;
