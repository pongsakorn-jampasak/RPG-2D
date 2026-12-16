import {
  getAscendancyNode,
  getTotalAscendancyPointsForLevel,
} from '../data/ascendancies';
import { CLASSES } from '../data/classes';
import { EQUIPMENT_SLOTS, MAIN_STAT_RANGES } from '../data/items';
import { HERO_RARITIES, HERO_TRAITS } from '../data/traits';
import type { Affix, AffixStat, ComputedStats, EquipmentItem, Hero } from '../types/game';

export const MAX_HERO_LEVEL = 10;
export const FIXED_DEATHBLOW_RES = 65;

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

/**
 * Diminishing curve converting SPD into DODGE % (cap 55%):
 * SPD 10 -> 10%, SPD 18 -> 17%, SPD 30 -> 25%, SPD 50 -> 36%
 */
export function computeDodgeFromSpeed(speed: number): number {
  const safeSpd = Math.max(0, speed);
  return clamp(Math.round((safeSpd / (safeSpd + 90)) * 100), 0, 55);
}

/**
 * Genshin Impact piecewise Resistance Multiplier:
 * - RES < 0%: 1 - RES / 2
 * - 0% <= RES < 75%: 1 - RES
 * - RES >= 75%: 1 / (1 + 4 * RES)
 */
export function computeGenshinResMultiplier(resPct: number): number {
  const res = resPct / 100;
  if (res < 0) return 1 - res / 2;
  if (res < 0.75) return 1 - res;
  return 1 / (1 + 4 * res);
}

export function getEffectiveItemBaseStats(
  item: EquipmentItem,
  upgradeOverride?: number
): Partial<Record<AffixStat, number>> {
  const lv = upgradeOverride ?? item.upgradeLevel;
  const result: Partial<Record<AffixStat, number>> = {};
  for (const [k, v] of Object.entries(item.baseStats)) {
    if (typeof v === 'number') {
      const statKey = k as AffixStat;
      const cfg = MAIN_STAT_RANGES[statKey];
      const stepPct = cfg?.upgradeStepPct ?? 0.16;
      const minStep = cfg?.upgradeMinStep ?? 1;
      result[statKey] =
        lv > 0 ? Math.max(v + minStep * lv, Math.round(v * (1 + stepPct * lv))) : v;
    }
  }
  return result;
}

export interface GroupedSubstat {
  stat: AffixStat;
  total: number;
  count: number;
  rolls: number[];
}

export function getGroupedSubstats(affixes: Affix[]): GroupedSubstat[] {
  const order: AffixStat[] = [];
  const map = new Map<AffixStat, GroupedSubstat>();
  for (const a of affixes) {
    const existing = map.get(a.stat);
    if (existing) {
      existing.total += a.value;
      existing.count += 1;
      existing.rolls.push(a.value);
    } else {
      order.push(a.stat);
      map.set(a.stat, {
        stat: a.stat,
        total: a.value,
        count: 1,
        rolls: [a.value],
      });
    }
  }
  return order.map((stat) => map.get(stat)!);
}

export function getItemTotalStats(item: EquipmentItem): Record<AffixStat, number> {
  const totals: Record<AffixStat, number> = {
    hpFlat: 0,
    hpPct: 0,
    atkFlat: 0,
    atkPct: 0,
    prot: 0,
    acc: 0,
    critRate: 0,
    critDmg: 0,
    speed: 0,
    fireDmgPct: 0,
    waterDmgPct: 0,
    healBonusPct: 0,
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

/**
 * Genshin Impact × Darkest Dungeon × PoE Ascendancy Hybrid Stat Formula:
 * - Max HP = BaseHP * (1 + HP%) + FlatHP
 * - Total ATK = (BaseATK + WeaponMain1AtkFlat) * (1 + ATK%) + SubstatFlatATK
 * - DODGE% = clamp(round(SPD / (SPD + 90) * 100), 0, 55) (0% if Dreadnought Keystone)
 * - CRIT RATE = clamp(5% + bonuses, 0, 100)
 * - CRIT DMG = 150% + bonuses (uncapped!)
 */
export function computeHeroStats(hero: Hero): ComputedStats {
  const cls = CLASSES[hero.primaryClassId];
  const rarityCfg = HERO_RARITIES[hero.rarity ?? 'common'];

  const baseHp = Math.round(cls.baseStats.maxHp * rarityCfg.statScale);
  const baseAtk = Math.round(cls.baseStats.atk * rarityCfg.statScale);

  let weaponBaseAtk = 0;
  let hpFlatBonus = 0;
  let hpPctBonus = 0;
  let atkFlatBonus = 0;
  let atkPctBonus = 0;
  let prot = Math.round(cls.baseStats.prot * rarityCfg.statScale);
  let speed = cls.baseStats.speed + rarityCfg.bonusSpeed;
  let acc = cls.baseStats.acc;
  let critRate = cls.baseStats.critRate + rarityCfg.bonusCritRate;
  let critDmg = cls.baseStats.critDmg + rarityCfg.bonusCritDmg;
  let fireDmgPct = 0;
  let waterDmgPct = 0;
  let iceDmgPct = 0;
  let lightningDmgPct = 0;
  let radiantDmgPct = 0;
  let reactionDmgPct = 0;
  let healBonusPct = 0;
  let fireRes = 0;
  let waterRes = 0;
  let iceRes = 0;
  let lightningRes = 0;

  for (const slot of EQUIPMENT_SLOTS) {
    const item = hero.equipment[slot];
    if (!item) continue;

    const scaledBase = getEffectiveItemBaseStats(item);
    if (slot === 'weapon' && typeof scaledBase.atkFlat === 'number') {
      weaponBaseAtk += scaledBase.atkFlat;
    }

    const itemTotals = getItemTotalStats(item);
    hpFlatBonus += itemTotals.hpFlat;
    hpPctBonus += itemTotals.hpPct;
    const postPctAtkFlat =
      slot === 'weapon' && typeof scaledBase.atkFlat === 'number'
        ? itemTotals.atkFlat - scaledBase.atkFlat
        : itemTotals.atkFlat;
    atkFlatBonus += postPctAtkFlat;
    atkPctBonus += itemTotals.atkPct;
    prot += itemTotals.prot;
    speed += itemTotals.speed;
    acc += itemTotals.acc;
    critRate += itemTotals.critRate;
    critDmg += itemTotals.critDmg;
    fireDmgPct += itemTotals.fireDmgPct;
    waterDmgPct += itemTotals.waterDmgPct;
    healBonusPct += itemTotals.healBonusPct;
    fireRes += itemTotals.fireRes;
    waterRes += itemTotals.waterRes;
  }

  for (const traitId of hero.traits ?? []) {
    const defTrait = HERO_TRAITS[traitId];
    if (!defTrait) continue;
    hpPctBonus += defTrait.maxHpPct ?? 0;
    atkPctBonus += defTrait.atkPct ?? 0;
    prot += defTrait.protFlat ?? 0;
    acc += defTrait.accFlat ?? 0;
    critRate += defTrait.critRateFlat ?? 0;
    critDmg += defTrait.critDmgFlat ?? 0;
    speed += defTrait.speedFlat ?? 0;
    fireDmgPct += defTrait.fireDmgPct ?? 0;
    waterDmgPct += defTrait.waterDmgPct ?? 0;
    healBonusPct += defTrait.healBonusPct ?? 0;
    fireRes += defTrait.fireResFlat ?? 0;
    waterRes += defTrait.waterResFlat ?? 0;
  }

  // Apply PoE Ascendancy Node stat bonuses
  const ascNodes = hero.ascendancyNodes ?? [];
  for (const nodeId of ascNodes) {
    const node = getAscendancyNode(hero.ascendancyId, nodeId);
    const b = node?.statBonuses;
    if (!b) continue;
    hpPctBonus += b.maxHpPct ?? 0;
    atkPctBonus += b.atkPct ?? 0;
    prot += b.protFlat ?? 0;
    speed += b.speedFlat ?? 0;
    acc += b.accFlat ?? 0;
    critRate += b.critRateFlat ?? 0;
    critDmg += b.critDmgFlat ?? 0;
    const allElem = b.allElemDmgPct ?? 0;
    fireDmgPct += (b.fireDmgPct ?? 0) + allElem;
    waterDmgPct += (b.waterDmgPct ?? 0) + allElem;
    iceDmgPct += (b.iceDmgPct ?? 0) + allElem;
    lightningDmgPct += (b.lightningDmgPct ?? 0) + allElem;
    radiantDmgPct += b.radiantDmgPct ?? 0;
    reactionDmgPct += b.reactionDmgPct ?? 0;
    healBonusPct += b.healBonusPct ?? 0;
    const allRes = b.allResFlat ?? 0;
    fireRes += allRes;
    waterRes += allRes;
    iceRes += allRes;
    lightningRes += allRes;
  }

  // PoE Keystone Stat Conversions
  const finalSpeed = Math.max(1, speed);
  let dodge = computeDodgeFromSpeed(finalSpeed);
  let protCap = 75;

  // Vengeance Dreadnought Keystone: Unwavering Iron (0% Dodge -> converted to +PROT%, cap 82%)
  if (ascNodes.includes('vd_unwavering_iron')) {
    prot += dodge;
    dodge = 0;
    protCap = 82;
  }

  // Radiant Inquisitor Keystone: Righteous Zeal (100% Heal Bonus% -> Radiant & Lightning DMG%)
  if (ascNodes.includes('ri_righteous_zeal')) {
    const healVal = Math.max(0, healBonusPct);
    radiantDmgPct += healVal;
    lightningDmgPct += healVal;
  }

  const maxHp = Math.max(25, Math.round(baseHp * (1 + hpPctBonus / 100) + hpFlatBonus));
  const atk = Math.max(
    4,
    Math.round((baseAtk + weaponBaseAtk) * (1 + atkPctBonus / 100) + atkFlatBonus)
  );

  return {
    maxHp,
    hpFlatBonus,
    hpPctBonus,
    atk,
    atkFlatBonus: weaponBaseAtk + atkFlatBonus,
    atkPctBonus,
    prot: clamp(prot, 0, protCap),
    dodge,
    speed: finalSpeed,
    acc,
    critRate: clamp(critRate, 0, 100),
    critDmg: Math.max(100, critDmg),
    fireDmgPct: Math.max(0, fireDmgPct),
    waterDmgPct: Math.max(0, waterDmgPct),
    iceDmgPct: Math.max(0, iceDmgPct),
    lightningDmgPct: Math.max(0, lightningDmgPct),
    radiantDmgPct: Math.max(0, radiantDmgPct),
    reactionDmgPct: Math.max(0, reactionDmgPct),
    healBonusPct: Math.max(0, healBonusPct),
    fireRes: clamp(fireRes, -50, 95),
    waterRes: clamp(waterRes, -50, 95),
    iceRes: clamp(iceRes, -50, 95),
    lightningRes: clamp(lightningRes, -50, 95),
  };
}

export function applyExpToHero(
  hero: Hero,
  baseExpGain: number
): { hero: Hero; leveledUp: number; effectiveExp: number; ascendancyPointsGained: number } {
  const effectiveExp = Math.max(1, Math.round(baseExpGain * getHeroExpMultiplier(hero)));
  if (hero.level >= MAX_HERO_LEVEL) {
    return { hero, leveledUp: 0, effectiveExp, ascendancyPointsGained: 0 };
  }

  const prevLevel = hero.level;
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

  const prevAscTotal = getTotalAscendancyPointsForLevel(prevLevel);
  const nextAscTotal = getTotalAscendancyPointsForLevel(level);
  const ascendancyPointsGained = Math.max(0, nextAscTotal - prevAscTotal);

  return {
    hero: {
      ...hero,
      level,
      exp,
      skillPoints,
      ascendancyPoints: (hero.ascendancyPoints ?? 0) + ascendancyPointsGained,
    },
    leveledUp,
    effectiveExp,
    ascendancyPointsGained,
  };
}
