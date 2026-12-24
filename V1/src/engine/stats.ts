import {
  getAscendancyNode,
  getTotalAscendancyPointsForLevel,
} from '../data/ascendancies';
import { CLASSES } from '../data/classes';
import { EQUIPMENT_SLOTS, MAIN_STAT_RANGES } from '../data/items';
import { HERO_BACKGROUNDS, HERO_TRAITS } from '../data/traits';
import type { Affix, AffixStat, ComputedStats, EquipmentItem, Hero } from '../types/game';

export const MAX_HERO_LEVEL = 20;
export const FIXED_DEATHBLOW_RES = 65;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getExpToNextLevel(level: number): number {
  return Math.round(55 * level + 15 * level * level);
}

export function getSkillLevelMultiplier(baseMult: number, skillLevel: number): number {
  const lv = Math.max(1, skillLevel);
  return Number((baseMult * (1 + 0.15 * (lv - 1))).toFixed(3));
}

export function computeDodgeFromSpeed(speed: number): number {
  const safeSpd = Math.max(0, speed);
  return clamp(Math.round((safeSpd / (safeSpd + 90)) * 100), 0, 55);
}

export function computeGenshinResMultiplier(resPct: number): number {
  const res = resPct / 100;
  if (res < 0) return 1 - res / 2;
  if (res < 0.75) return 1 - res;
  return 1 / (1 + 4 * res);
}

/**
 * Piecewise PROT Mitigation:
 * - 0%..50%: linear `1 - prot / 100` (classic Darkest Dungeon feel)
 * - >50%..82%: smooth hyperbolic diminishing return `50 / (50 + prot)`
 *   so every +1% PROT above 50% adds constant +2% effective HP instead of exploding.
 */
export function computeProtMitigation(protPct: number): number {
  const clamped = clamp(protPct, 0, 82);
  if (clamped <= 50) {
    return 1 - clamped / 100;
  }
  return 50 / (50 + clamped);
}

export function getEffectiveItemBaseStats(
  item: EquipmentItem,
  upgradeOverride?: number
): Partial<Record<AffixStat, number>> {
  const lv = item.slot === 'artifact' ? 0 : (upgradeOverride ?? item.upgradeLevel);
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
    iceDmgPct: 0,
    lightningDmgPct: 0,
    reactionDmgPct: 0,
    healBonusPct: 0,
    fireRes: 0,
    waterRes: 0,
    iceRes: 0,
    lightningRes: 0,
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

export function getHeroExpMultiplier(
  hero: Pick<Hero, 'traits' | 'backgroundId'>
): number {
  let expPct = 0;
  const bg = hero.backgroundId ? HERO_BACKGROUNDS[hero.backgroundId] : undefined;
  if (bg?.expPct) expPct += bg.expPct;
  for (const traitId of hero.traits ?? []) {
    const def = HERO_TRAITS[traitId];
    if (def?.expPct) expPct += def.expPct;
  }
  return Math.max(0.25, 1 + expPct / 100);
}

export function getPartyGoldBonusPct(
  heroes: Pick<Hero, 'traits' | 'backgroundId' | 'equipment'>[]
): number {
  let goldPct = 0;
  for (const hero of heroes) {
    const bg = hero.backgroundId ? HERO_BACKGROUNDS[hero.backgroundId] : undefined;
    if (bg?.goldPct) goldPct += bg.goldPct;
    for (const traitId of hero.traits ?? []) {
      const def = HERO_TRAITS[traitId];
      if (def?.goldPct) goldPct += def.goldPct;
    }
    if (hero.equipment?.artifact?.artifactId === 'artifact_f50_mammon_scale') {
      goldPct += 25;
    }
  }
  return goldPct;
}

/**
 * V1.0 Stat Computation (No Hero Rarity — Equal Base Stats + Odd-Level Growth + Background + Quirks + 3+1 Gear + 12 PoE Ascendancies)
 */
export function computeHeroStats(hero: Hero): ComputedStats {
  const cls = CLASSES[hero.primaryClassId];
  const lv = Math.max(1, Math.min(MAX_HERO_LEVEL, hero.level ?? 1));
  const oddSteps = Math.floor((lv - 1) / 2); // LV.3=1, LV.5=2, ..., LV.19=9

  const baseHp = cls.baseStats.maxHp + oddSteps * cls.levelGrowth.hpPerOddLv;
  const baseAtk = cls.baseStats.atk + oddSteps * cls.levelGrowth.atkPerOddLv;

  let weaponBaseAtk = 0;
  let hpFlatBonus = 0;
  let hpPctBonus = 0;
  let atkFlatBonus = 0;
  let atkPctBonus = 0;
  let prot =
    cls.baseStats.prot +
    (cls.levelGrowth.protPer4Lv ? Math.floor((lv - 1) / 4) * cls.levelGrowth.protPer4Lv : 0);
  let speed = cls.baseStats.speed;
  let acc = cls.baseStats.acc;
  let critRate = cls.baseStats.critRate;
  let critDmg = cls.baseStats.critDmg;
  let fireDmgPct = 0;
  let waterDmgPct = 0;
  let iceDmgPct = 0;
  let lightningDmgPct = 0;
  let radiantDmgPct = 0;
  let poisonDmgPct = 0;
  let reactionDmgPct = 0;
  let healBonusPct = oddSteps * (cls.levelGrowth.healBonusPerOddLv ?? 0);
  let healReceivedPct = 0;
  let deathblowResBonus = 0;
  let fireRes = 0;
  let waterRes = 0;
  let iceRes = 0;
  let lightningRes = 0;

  // 1. Background (permanent minor hook)
  const bg = hero.backgroundId ? HERO_BACKGROUNDS[hero.backgroundId] : undefined;
  if (bg) {
    hpPctBonus += bg.maxHpPct ?? 0;
    prot += bg.protFlat ?? 0;
    speed += bg.speedFlat ?? 0;
    acc += bg.accFlat ?? 0;
    critRate += bg.critRateFlat ?? 0;
    critDmg += bg.critDmgFlat ?? 0;
    reactionDmgPct += bg.reactionDmgPct ?? 0;
    healReceivedPct += bg.healReceivedPct ?? 0;
    deathblowResBonus += bg.deathblowResFlat ?? 0;
    const allRes = bg.allResFlat ?? 0;
    fireRes += allRes;
    waterRes += allRes;
    iceRes += allRes;
    lightningRes += allRes;
  }

  // 2. Equipment (3 main slots + 4th Boss Artifact slot)
  for (const slot of EQUIPMENT_SLOTS) {
    const item = hero.equipment?.[slot];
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
    iceDmgPct += itemTotals.iceDmgPct;
    lightningDmgPct += itemTotals.lightningDmgPct;
    reactionDmgPct += itemTotals.reactionDmgPct;
    healBonusPct += itemTotals.healBonusPct;
    fireRes += itemTotals.fireRes;
    waterRes += itemTotals.waterRes;
    iceRes += itemTotals.iceRes;
    lightningRes += itemTotals.lightningRes;
  }

  // 3. Quirks / Traits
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
    const allElem = defTrait.allElemDmgPct ?? 0;
    fireDmgPct += (defTrait.fireDmgPct ?? 0) + allElem;
    waterDmgPct += (defTrait.waterDmgPct ?? 0) + allElem;
    iceDmgPct += allElem;
    lightningDmgPct += allElem;
    healBonusPct += defTrait.healBonusPct ?? 0;
    healReceivedPct += defTrait.healReceivedPct ?? 0;
    const allRes = defTrait.allResFlat ?? 0;
    fireRes += (defTrait.fireResFlat ?? 0) + allRes;
    waterRes += (defTrait.waterResFlat ?? 0) + allRes;
    iceRes += allRes;
    lightningRes += allRes;
  }

  // 4. PoE Ascendancy Nodes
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
    poisonDmgPct += b.poisonDmgPct ?? 0;
    reactionDmgPct += b.reactionDmgPct ?? 0;
    healBonusPct += b.healBonusPct ?? 0;
    deathblowResBonus += b.deathblowResFlat ?? 0;
    const allRes = b.allResFlat ?? 0;
    fireRes += allRes;
    waterRes += allRes;
    iceRes += allRes;
    lightningRes += allRes;
  }

  // 5. PoE Keystone Stat Conversions
  const finalSpeed = Math.max(1, speed);
  let dodge = computeDodgeFromSpeed(finalSpeed);
  let protCap = 75;

  if (ascNodes.includes('vd_unwavering_iron')) {
    prot += dodge;
    dodge = 0;
    protCap = 82;
  }

  if (ascNodes.includes('ri_righteous_zeal')) {
    const healVal = Math.max(0, healBonusPct);
    radiantDmgPct += healVal;
    lightningDmgPct += healVal;
  }

  // Archer Over-Crit: allow CRIT RATE above 100% (up to 200%) for Super-Crit conversion
  const critCap = hero.primaryClassId === 'archer' ? 200 : 100;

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
    critRate: clamp(critRate, 0, critCap),
    critDmg: Math.max(100, critDmg),
    fireDmgPct: Math.max(0, fireDmgPct),
    waterDmgPct: Math.max(0, waterDmgPct),
    iceDmgPct: Math.max(0, iceDmgPct),
    lightningDmgPct: Math.max(0, lightningDmgPct),
    radiantDmgPct: Math.max(0, radiantDmgPct),
    poisonDmgPct: Math.max(0, poisonDmgPct),
    reactionDmgPct: Math.max(0, reactionDmgPct),
    healBonusPct: Math.max(0, healBonusPct),
    healReceivedPct: clamp(healReceivedPct, -50, 100),
    deathblowResBonus: clamp(deathblowResBonus, 0, 20),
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
