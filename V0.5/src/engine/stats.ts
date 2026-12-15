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

export function getItemTotalStats(item: EquipmentItem): Record<AffixStat, number> {
  const totals: Record<AffixStat, number> = {
    dmg: 0,
    maxHp: 0,
    prot: 0,
    dodge: 0,
    speed: 0,
    accMod: 0,
    crit: 0,
    fireRes: 0,
    waterRes: 0,
  };
  const scaledBase = getEffectiveItemBaseStats(item);
  for (const [k, v] of Object.entries(scaledBase)) {
    if (typeof v === 'number' && k in totals) {
      totals[k as AffixStat] += v;
    }
  }
  for (const affix of item.affixes) {
    if (affix.stat in totals) {
      totals[affix.stat] += affix.value;
    }
  }
  return totals;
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
  let dmgMin = Math.round(cls.baseStats.dmgMin * rarityCfg.statScale);
  let dmgMax = Math.round(cls.baseStats.dmgMax * rarityCfg.statScale);
  let prot = Math.round(cls.baseStats.prot * rarityCfg.statScale);
  let dodge = cls.baseStats.dodge;
  let speed = cls.baseStats.speed + rarityCfg.bonusSpeed;
  let accMod = cls.baseStats.accMod;
  let crit = cls.baseStats.crit + rarityCfg.bonusCrit;
  let fireRes = 0;
  let waterRes = 0;
  let deathblowRes = BASE_DEATHBLOW_RES;
  const moveRes = cls.baseStats.moveRes;

  for (const slot of EQUIPMENT_SLOTS) {
    const item = hero.equipment[slot];
    if (!item) continue;

    const itemTotals = getItemTotalStats(item);
    maxHp += itemTotals.maxHp;
    // Flat DMG bonus adds cleanly to both min & max (slightly wider top-end)
    dmgMin += Math.round(itemTotals.dmg * 0.85);
    dmgMax += Math.round(itemTotals.dmg * 1.15);
    prot += itemTotals.prot;
    dodge += itemTotals.dodge;
    speed += itemTotals.speed;
    accMod += itemTotals.accMod;
    crit += itemTotals.crit;
    fireRes += itemTotals.fireRes;
    waterRes += itemTotals.waterRes;
  }

  // Apply personality trait modifiers
  let maxHpPct = 0;
  let atkPct = 0;
  for (const traitId of hero.traits ?? []) {
    const defTrait = HERO_TRAITS[traitId];
    if (!defTrait) continue;
    maxHpPct += defTrait.maxHpPct ?? 0;
    atkPct += defTrait.atkPct ?? 0;
    prot += defTrait.protFlat ?? 0;
    dodge += defTrait.dodgeFlat ?? 0;
    accMod += defTrait.accModFlat ?? 0;
    crit += defTrait.critFlat ?? 0;
    speed += defTrait.speedFlat ?? 0;
    fireRes += defTrait.fireResFlat ?? 0;
    waterRes += defTrait.waterResFlat ?? 0;
    deathblowRes += defTrait.deathblowResFlat ?? 0;
  }

  maxHp = Math.max(20, Math.round(maxHp * (1 + maxHpPct / 100)));
  dmgMin = Math.max(3, Math.round(dmgMin * (1 + atkPct / 100)));
  dmgMax = Math.max(dmgMin + 2, Math.round(dmgMax * (1 + atkPct / 100)));
  const atk = Math.round((dmgMin + dmgMax) / 2);

  return {
    maxHp,
    dmgMin,
    dmgMax,
    atk,
    prot: clamp(prot, 0, 75),
    dodge: clamp(dodge, 0, 70),
    speed: Math.max(1, speed),
    accMod,
    crit: clamp(crit, 0, 80),
    fireRes: clamp(fireRes, -50, 75),
    waterRes: clamp(waterRes, -50, 75),
    deathblowRes: clamp(deathblowRes, 15, 85),
    moveRes: clamp(moveRes, 0, 85),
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
