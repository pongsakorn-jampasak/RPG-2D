import { getScaledSkill } from '../../data/skills';
import type {
  CombatUnit,
  ElementAura,
  ElementalReactionId,
  ElementType,
  SkillDef,
} from '../../types/game';
import {
  clamp,
  computeDodgeFromSpeed,
  computeGenshinResMultiplier,
  computeProtMitigation,
  FIXED_DEATHBLOW_RES,
} from '../stats';

export interface UnitEffectiveStats {
  atk: number;
  prot: number;
  dodge: number;
  speed: number;
  acc: number;
  critRate: number;
  critDmg: number;
  fireDmgPct: number;
  waterDmgPct: number;
  iceDmgPct: number;
  lightningDmgPct: number;
  radiantDmgPct: number;
  poisonDmgPct: number;
  reactionDmgPct: number;
  healBonusPct: number;
  healReceivedPct: number;
  fireRes: number;
  waterRes: number;
  iceRes: number;
  lightningRes: number;
  deathblowRes: number;
}

export interface ElementalReactionResult {
  triggered: boolean;
  reactionId: ElementalReactionId | null;
  labelTh: string;
  amplifyingMult: number;
  transformativeRatio: number;
  transformativeElement?: ElementAura;
  shieldBreakMult: number;
}

export interface SkillTargetPreview {
  hitChance: number;
  critChance: number;
  minDamage: number;
  maxDamage: number;
  willVaporize: boolean;
  vaporizeMult: number;
  reactionId: ElementalReactionId | null;
  reactionLabel: string | null;
  isHeal: boolean;
  healAmount: number;
}

export function safeNum(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

export function hasAscNode(unit: Pick<CombatUnit, 'ascendancyNodes'>, nodeId: string): boolean {
  return Array.isArray(unit.ascendancyNodes) && unit.ascendancyNodes.includes(nodeId);
}

export function getElementResForUnit(eff: UnitEffectiveStats, element: ElementType): number {
  switch (element) {
    case 'fire':
      return eff.fireRes;
    case 'water':
      return eff.waterRes;
    case 'ice':
      return eff.iceRes;
    case 'lightning':
      return eff.lightningRes;
    default:
      return 0;
  }
}

export function getElementBonusForUnit(eff: UnitEffectiveStats, element: ElementType): number {
  switch (element) {
    case 'fire':
      return eff.fireDmgPct;
    case 'water':
      return eff.waterDmgPct;
    case 'ice':
      return eff.iceDmgPct;
    case 'lightning':
      return eff.lightningDmgPct;
    case 'radiant':
      return eff.radiantDmgPct;
    case 'poison':
      return eff.poisonDmgPct;
    default:
      return 0;
  }
}

export function getUnitEffectiveStats(unit: CombatUnit): UnitEffectiveStats {
  let atkPct = 0;
  let protFlat = 0;
  let accFlat = 0;
  let critRateFlat = 0;
  let critDmgFlat = 0;
  let speedFlat = 0;
  let dodgeFlat = 0;
  let allResFlat = 0;
  let healBonusFlat = 0;

  for (const buff of unit.buffs ?? []) {
    atkPct += safeNum(buff.atkPct, 0);
    protFlat += safeNum(buff.protFlat, 0);
    accFlat += safeNum(buff.accFlat, 0);
    critRateFlat += safeNum(buff.critRateFlat, 0);
    critDmgFlat += safeNum(buff.critDmgFlat, 0);
    speedFlat += safeNum(buff.speedFlat, 0);
    dodgeFlat += safeNum(buff.dodgeFlat, 0);
    allResFlat += safeNum(buff.allResFlat, 0);
    healBonusFlat += safeNum(buff.healBonusPct, 0);
  }

  if (unit.isDeathsDoor) {
    if (hasAscNode(unit, 'cb_deaths_door_berserker')) {
      atkPct += 45;
      critRateFlat += 25;
    } else {
      atkPct -= 15;
      speedFlat -= 2;
    }
  }

  if (unit.traits?.includes('death_defier') && unit.maxHp > 0 && unit.hp / unit.maxHp < 0.4) {
    atkPct += 25;
  }

  if ((unit.brandTurns ?? 0) > 0) {
    protFlat -= 15;
  }

  if ((unit.markTurns ?? 0) > 0) {
    protFlat -= 10;
    dodgeFlat -= 20;
  }

  if ((unit.curseTurns ?? 0) > 0) {
    atkPct -= 20;
    critRateFlat -= 15;
  }

  if ((unit.shackleTurns ?? 0) > 0) {
    atkPct -= safeNum(unit.shackleAtkPenalty, 18);
    protFlat -= safeNum(unit.shackleProtPenalty, 12);
  }

  if ((unit.gluttonyStacks ?? 0) > 0) {
    atkPct += (unit.gluttonyStacks ?? 0) * 10;
  }

  if (hasAscNode(unit, 'vd_blood_tempered') && unit.maxHp > 0) {
    const missingSteps = Math.floor(((unit.maxHp - unit.hp) / unit.maxHp) * 10);
    atkPct += missingSteps * 6;
    critRateFlat += missingSteps * 4;
  }

  const baseAtk = safeNum(unit.atk, 20);
  const atk = Math.max(1, Math.round(baseAtk * (1 + atkPct / 100)));
  const speed = Math.max(1, safeNum(unit.speed, 10) + speedFlat);
  const unwaverIron = hasAscNode(unit, 'vd_unwavering_iron');
  const protCap = unwaverIron ? 82 : 75;
  const dodge = unwaverIron ? 0 : clamp(computeDodgeFromSpeed(speed) + dodgeFlat, 0, 65);
  const critCap = unit.classId === 'archer' ? 200 : 100;

  return {
    atk,
    prot: clamp(safeNum(unit.prot, 0) + protFlat, 0, protCap),
    dodge,
    speed,
    acc: safeNum(unit.acc, 0) + accFlat,
    critRate: clamp(safeNum(unit.critRate, 5) + critRateFlat, 0, critCap),
    critDmg: Math.max(100, safeNum(unit.critDmg, 150) + critDmgFlat),
    fireDmgPct: Math.max(0, safeNum(unit.fireDmgPct, 0)),
    waterDmgPct: Math.max(0, safeNum(unit.waterDmgPct, 0)),
    iceDmgPct: Math.max(0, safeNum(unit.iceDmgPct, 0)),
    lightningDmgPct: Math.max(0, safeNum(unit.lightningDmgPct, 0)),
    radiantDmgPct: Math.max(0, safeNum(unit.radiantDmgPct, 0)),
    poisonDmgPct: Math.max(0, safeNum(unit.poisonDmgPct, 0)),
    reactionDmgPct: Math.max(0, safeNum(unit.reactionDmgPct, 0)),
    healBonusPct: Math.max(0, safeNum(unit.healBonusPct, 0) + healBonusFlat),
    healReceivedPct: safeNum(unit.healReceivedPct, 0),
    fireRes: clamp(safeNum(unit.fireRes, 0) + allResFlat, -50, 95),
    waterRes: clamp(safeNum(unit.waterRes, 0) + allResFlat, -50, 95),
    iceRes: clamp(safeNum(unit.iceRes, 0) + allResFlat, -50, 95),
    lightningRes: clamp(safeNum(unit.lightningRes, 0) + allResFlat, -50, 95),
    deathblowRes: clamp(
      FIXED_DEATHBLOW_RES + safeNum(unit.deathblowResBonus, 0) - safeNum(unit.deathblowResPenalty, 0),
      15,
      85
    ),
  };
}

export function calculateHitChance(
  skillAccuracy: number,
  attackerAcc: number,
  targetDodge: number
): number {
  return clamp(Math.round(skillAccuracy + attackerAcc - targetDodge), 10, 95);
}

export function calculateDamage(
  baseAtk: number,
  skillMult: number,
  targetProtPct: number,
  elemRes: number,
  reactionMult: number,
  elemBonusPct = 0,
  isCrit = false,
  critDmgPct = 150
): number {
  const protMitigation = computeProtMitigation(targetProtPct);
  const elemMultiplier = computeGenshinResMultiplier(elemRes);
  const bonusMultiplier = 1 + Math.max(0, elemBonusPct) / 100;
  const critMultiplier = isCrit ? Math.max(1, critDmgPct / 100) : 1.0;
  const raw =
    baseAtk *
    skillMult *
    bonusMultiplier *
    protMitigation *
    elemMultiplier *
    reactionMult *
    critMultiplier;
  return Math.max(1, Math.round(raw));
}

export function getElementalReaction(
  existingAura: ElementAura | null,
  attackElement: ElementType,
  attackerSide: 'hero' | 'enemy' = 'hero',
  reactionDmgPct = 0
): ElementalReactionResult {
  const none: ElementalReactionResult = {
    triggered: false,
    reactionId: null,
    labelTh: '',
    amplifyingMult: 1.0,
    transformativeRatio: 0,
    shieldBreakMult: 1.0,
  };
  if (
    !existingAura ||
    attackElement === 'physical' ||
    attackElement === 'radiant' ||
    attackElement === 'poison' ||
    attackElement === 'curse' ||
    existingAura === attackElement
  ) {
    return none;
  }

  const pair = new Set<ElementAura>([existingAura, attackElement]);
  const isPlayer = attackerSide === 'hero';
  const reactScale = 1 + Math.max(0, reactionDmgPct) / 100;

  if (pair.has('fire') && pair.has('water')) {
    const base = isPlayer ? 1.75 : 1.4;
    return {
      triggered: true,
      reactionId: 'vaporize',
      labelTh: 'ระเหย (VAPORIZE)',
      amplifyingMult: Number((1 + (base - 1) * reactScale).toFixed(2)),
      transformativeRatio: 0,
      shieldBreakMult: 1.0,
    };
  }
  if (pair.has('fire') && pair.has('ice')) {
    const base = isPlayer ? 2.0 : 1.55;
    return {
      triggered: true,
      reactionId: 'melt',
      labelTh: 'ละลาย (MELT)',
      amplifyingMult: Number((1 + (base - 1) * reactScale).toFixed(2)),
      transformativeRatio: 0,
      shieldBreakMult: 1.0,
    };
  }
  if (pair.has('water') && pair.has('ice')) {
    return {
      triggered: true,
      reactionId: 'freeze',
      labelTh: 'แช่แข็ง (FREEZE)',
      amplifyingMult: 1.0,
      transformativeRatio: 0,
      shieldBreakMult: 1.0,
    };
  }
  if (pair.has('fire') && pair.has('lightning')) {
    return {
      triggered: true,
      reactionId: 'overload',
      labelTh: 'โอเวอร์โหลด (OVERLOAD)',
      amplifyingMult: 1.0,
      transformativeRatio: (isPlayer ? 0.65 : 0.45) * reactScale,
      transformativeElement: 'fire',
      shieldBreakMult: isPlayer ? 2.5 : 1.75,
    };
  }
  if (pair.has('water') && pair.has('lightning')) {
    return {
      triggered: true,
      reactionId: 'electro_charged',
      labelTh: 'ชาร์จไฟฟ้า (ELECTRO-CHARGED)',
      amplifyingMult: 1.0,
      transformativeRatio: (isPlayer ? 0.45 : 0.3) * reactScale,
      transformativeElement: 'lightning',
      shieldBreakMult: 1.0,
    };
  }
  if (pair.has('ice') && pair.has('lightning')) {
    return {
      triggered: true,
      reactionId: 'superconduct',
      labelTh: 'นำไฟฟ้ายิ่งยวด (SUPERCONDUCT)',
      amplifyingMult: 1.0,
      transformativeRatio: (isPlayer ? 0.4 : 0.28) * reactScale,
      transformativeElement: 'ice',
      shieldBreakMult: 1.0,
    };
  }

  return none;
}

export function getVaporizeMultiplier(
  existingAura: ElementAura | null,
  attackElement: ElementType
): { triggered: boolean; multiplier: number } {
  const r = getElementalReaction(existingAura, attackElement, 'hero', 0);
  if (r.reactionId === 'vaporize') {
    return { triggered: true, multiplier: r.amplifyingMult };
  }
  return { triggered: false, multiplier: 1.0 };
}

export function pickPrismaticElement(existingAura: ElementAura | null): ElementAura {
  if (existingAura === 'ice') return 'fire';
  if (existingAura === 'water') return 'fire';
  if (existingAura === 'fire') return 'water';
  if (existingAura === 'lightning') return 'fire';
  return 'fire';
}

export function previewSkillOnTarget(
  actor: CombatUnit,
  skill: SkillDef,
  target: CombatUnit,
  elementBuffActive = false
): SkillTargetPreview {
  const actorEff = getUnitEffectiveStats(actor);
  const skillLv = actor.skillLevels[skill.id] ?? 1;
  const scaled = getScaledSkill(skill, skillLv);

  if (skill.isHeal) {
    let healAmt = Math.max(
      1,
      Math.round(actorEff.atk * scaled.multiplier * (1 + actorEff.healBonusPct / 100))
    );
    if (
      skill.triageThresholdPct &&
      skill.triageBonusPct &&
      (target.isDeathsDoor || (target.hp / Math.max(1, target.maxHp)) * 100 < skill.triageThresholdPct)
    ) {
      healAmt = Math.round(healAmt * (1 + skill.triageBonusPct / 100));
    }
    return {
      hitChance: 100,
      critChance: 0,
      minDamage: 0,
      maxDamage: 0,
      willVaporize: false,
      vaporizeMult: 1.0,
      reactionId: null,
      reactionLabel: null,
      isHeal: true,
      healAmount: healAmt,
    };
  }

  const targetEff = getUnitEffectiveStats(target);
  const hitChance = calculateHitChance(scaled.accuracy, actorEff.acc, targetEff.dodge);
  const critChance = clamp(actorEff.critRate + scaled.critMod, 0, 100);
  const effectiveElement: ElementType = skill.prismaticAutoReact
    ? pickPrismaticElement(target.aura?.element ?? null)
    : skill.spreadAura && target.aura
      ? target.aura.element
      : skill.element;
  let res = getElementResForUnit(targetEff, effectiveElement);
  if (hasAscNode(actor, 'el_mastermind') && effectiveElement !== 'physical' && effectiveElement !== 'radiant') {
    res -= 20;
  }
  const heroElemBonus = getElementBonusForUnit(actorEff, effectiveElement);
  const reaction = skill.spreadAura
    ? getElementalReaction(null, effectiveElement)
    : getElementalReaction(
        target.aura?.element ?? null,
        effectiveElement,
        actor.side,
        actorEff.reactionDmgPct
      );
  const extraElem =
    heroElemBonus + (elementBuffActive && effectiveElement !== 'physical' ? 20 : 0);
  const vulnerableMult =
    ((target.exposedTurns ?? 0) > 0 ? 1.2 : 1.0) * ((target.brandTurns ?? 0) > 0 ? 1.15 : 1.0);
  const vengeanceBonus =
    skill.vengeanceDamageBonusRatio && actor.damageTakenSinceLastTurn
      ? Math.round(actor.damageTakenSinceLastTurn * skill.vengeanceDamageBonusRatio)
      : 0;

  return {
    hitChance,
    critChance,
    minDamage:
      Math.round(
        calculateDamage(
          actorEff.atk * 0.94,
          scaled.multiplier,
          targetEff.prot,
          res,
          reaction.amplifyingMult,
          extraElem,
          false,
          actorEff.critDmg
        ) * vulnerableMult
      ) + vengeanceBonus,
    maxDamage:
      Math.round(
        calculateDamage(
          actorEff.atk * 1.06,
          scaled.multiplier,
          targetEff.prot,
          res,
          reaction.amplifyingMult,
          extraElem,
          false,
          actorEff.critDmg
        ) * vulnerableMult
      ) + vengeanceBonus,
    willVaporize: reaction.triggered,
    vaporizeMult: reaction.amplifyingMult,
    reactionId: reaction.reactionId,
    reactionLabel: reaction.triggered ? reaction.labelTh : null,
    isHeal: false,
    healAmount: 0,
  };
}
