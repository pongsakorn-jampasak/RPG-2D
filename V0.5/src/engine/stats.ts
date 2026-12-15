import { CLASSES } from '../data/classes';
import { EQUIPMENT_SLOTS } from '../data/items';
import { HERO_RARITIES, HERO_TRAITS } from '../data/traits';
import type { AffixStat, ComputedStats, EquipmentItem, Hero } from '../types/game';

export const MAX_HERO_LEVEL = 10;
export const BASE_DEATHBLOW_RES = 65;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getExpToNextLevel(level: number): number {
  return level * 60;
}

export function getSkillLevelMultiplier(baseMult: number, skillLevel: number): number {
  const lv = Math.max(1, skillLevel);
  return Number((baseMult * (1 + 0.15 * (lv - 1))).toFixed(3));
}

export function getEffectiveItemBaseStats(item: EquipmentItem): Partial<Record<AffixStat, number>> {
  const scale = 1 + 0.1 * item.upgradeLevel;
  const result: Partial<Record<AffixStat, number>> = {};
  for (const [k, v] of Object.entries(item.baseStats)) {
    if (typeof v === 'number') {
      result[k as AffixStat] = Math.round(v * scale);
    }
  }
  return result;
}

export function getHeroExpMultiplier(hero: Pick<Hero, 'traits'>): number {
  let expPct = 0;
  for (const traitId of hero.traits ?? []) {
    const def = HERO_TRAITS[traitId];
    if (def?.expPct) expPct += def.expPct;
  }
  return Math.max(0.25, 1 + expPct / 100);
}

export function getPartyGoldBonusPct(heroes: Pick<Hero, 'traits'>[]): number {
  let goldPct = 0;
  for (const hero of heroes) {
    for (const traitId of hero.traits ?? []) {
      const def = HERO_TRAITS[traitId];
      if (def?.goldPct) goldPct += def.goldPct;
    }
  }
  return goldPct;
}

export function computeHeroStats(hero: Hero): ComputedStats {
  const cls = CLASSES[hero.primaryClassId];
  const rarityCfg = HERO_RARITIES[hero.rarity ?? 'common'];

  let maxHp = Math.round(cls.baseStats.maxHp * rarityCfg.statScale);
  let atk = Math.round(cls.baseStats.atk * rarityCfg.statScale);
  let def = Math.round(cls.baseStats.def * rarityCfg.statScale);
  let speed = cls.baseStats.speed + rarityCfg.bonusSpeed;
  let fireRes = 0;
  let waterRes = 0;
  let deathblowRes = BASE_DEATHBLOW_RES;

  for (const slot of EQUIPMENT_SLOTS) {
    const item = hero.equipment[slot];
    if (!item) continue;

    const scaledBase = getEffectiveItemBaseStats(item);
    maxHp += scaledBase.maxHp ?? 0;
    atk += scaledBase.atk ?? 0;
    def += scaledBase.def ?? 0;
    speed += scaledBase.speed ?? 0;
    fireRes += scaledBase.fireRes ?? 0;
    waterRes += scaledBase.waterRes ?? 0;

    for (const affix of item.affixes) {
      if (affix.stat === 'maxHp') maxHp += affix.value;
      if (affix.stat === 'atk') atk += affix.value;
      if (affix.stat === 'def') def += affix.value;
      if (affix.stat === 'speed') speed += affix.value;
      if (affix.stat === 'fireRes') fireRes += affix.value;
      if (affix.stat === 'waterRes') waterRes += affix.value;
    }
  }

  // Apply personality trait modifiers
  let maxHpPct = 0;
  let atkPct = 0;
  let defPct = 0;
  for (const traitId of hero.traits ?? []) {
    const defTrait = HERO_TRAITS[traitId];
    if (!defTrait) continue;
    maxHpPct += defTrait.maxHpPct ?? 0;
    atkPct += defTrait.atkPct ?? 0;
    defPct += defTrait.defPct ?? 0;
    speed += defTrait.speedFlat ?? 0;
    fireRes += defTrait.fireResFlat ?? 0;
    waterRes += defTrait.waterResFlat ?? 0;
    deathblowRes += defTrait.deathblowResFlat ?? 0;
  }

  maxHp = Math.max(20, Math.round(maxHp * (1 + maxHpPct / 100)));
  atk = Math.max(5, Math.round(atk * (1 + atkPct / 100)));
  def = Math.max(0, Math.round(def * (1 + defPct / 100)));
  speed = Math.max(1, speed);

  return {
    maxHp,
    atk,
    def,
    speed,
    fireRes: clamp(fireRes, -50, 75),
    waterRes: clamp(waterRes, -50, 75),
    deathblowRes: clamp(deathblowRes, 15, 85),
  };
}

export function applyExpToHero(
  hero: Hero,
  baseExpGain: number
): { hero: Hero; leveledUp: number; effectiveExp: number } {
  if (baseExpGain <= 0 || hero.level >= MAX_HERO_LEVEL) {
    return { hero, leveledUp: 0, effectiveExp: 0 };
  }

  const effectiveExp = Math.max(1, Math.round(baseExpGain * getHeroExpMultiplier(hero)));

  let level = hero.level;
  let exp = hero.exp + effectiveExp;
  let skillPoints = hero.skillPoints;
  let leveledUp = 0;

  while (level < MAX_HERO_LEVEL && exp >= getExpToNextLevel(level)) {
    exp -= getExpToNextLevel(level);
    level += 1;
    skillPoints += 1;
    leveledUp += 1;
  }

  if (level >= MAX_HERO_LEVEL) {
    exp = 0;
  }

  return {
    hero: {
      ...hero,
      level,
      exp,
      skillPoints,
    },
    leveledUp,
    effectiveExp,
  };
}
