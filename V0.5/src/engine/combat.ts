import { MONSTERS } from '../data/monsters';
import {
  getAllUnlockedHeroSkills,
  getScaledSkill,
  MAX_EQUIPPED_ACTIVES,
  normalizeEquippedLoadout,
  SKILLS,
} from '../data/skills';
import type {
  CombatEventFX,
  CombatState,
  CombatSummon,
  CombatUnit,
  ElementAura,
  ElementalReactionId,
  ElementType,
  Hero,
  MonsterDef,
  MonsterSkillDef,
  SkillDef,
  StatusBuff,
} from '../types/game';
import { defaultRng, makeId, pickRandom, randInt, type RngFn } from './rng';
import {
  clamp,
  computeDodgeFromSpeed,
  computeGenshinResMultiplier,
  computeHeroStats,
  FIXED_DEATHBLOW_RES,
} from './stats';

export interface HeroRunSnapshot {
  hp: number;
  ultimateGauge: number;
  isDead: boolean;
  isDeathsDoor: boolean;
}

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
  reactionDmgPct: number;
  healBonusPct: number;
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
  amplifyingMult: number; // >1 for Vaporize (1.75) & Melt (2.0)
  transformativeRatio: number; // >0 for Overload (0.65), Electro-Charged (0.45), Superconduct (0.40)
  transformativeElement?: ElementAura;
  shieldBreakMult: number; // 2.5 for Overload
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

function safeNum(val: unknown, fallback: number): number {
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
  let allResFlat = 0;
  let healBonusFlat = 0;

  for (const buff of unit.buffs ?? []) {
    atkPct += safeNum(buff.atkPct, 0);
    protFlat += safeNum(buff.protFlat, 0);
    accFlat += safeNum(buff.accFlat, 0);
    critRateFlat += safeNum(buff.critRateFlat, 0);
    critDmgFlat += safeNum(buff.critDmgFlat, 0);
    speedFlat += safeNum(buff.speedFlat, 0);
    allResFlat += safeNum(buff.allResFlat, 0);
    healBonusFlat += safeNum(buff.healBonusPct, 0);
  }

  if (unit.isDeathsDoor) {
    atkPct -= 15;
    speedFlat -= 2;
  }

  // Brand of Judgment reduces target PROT by 15%
  if ((unit.brandTurns ?? 0) > 0) {
    protFlat -= 15;
  }

  // Vengeance Dreadnought: Blood-Tempered Armor (+6% ATK & +4% CRIT per 10% missing HP)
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
  const dodge = unwaverIron ? 0 : computeDodgeFromSpeed(speed);

  return {
    atk,
    prot: clamp(safeNum(unit.prot, 0) + protFlat, 0, protCap),
    dodge,
    speed,
    acc: safeNum(unit.acc, 0) + accFlat,
    critRate: clamp(safeNum(unit.critRate, 5) + critRateFlat, 0, 100),
    critDmg: Math.max(100, safeNum(unit.critDmg, 150) + critDmgFlat),
    fireDmgPct: Math.max(0, safeNum(unit.fireDmgPct, 0)),
    waterDmgPct: Math.max(0, safeNum(unit.waterDmgPct, 0)),
    iceDmgPct: Math.max(0, safeNum(unit.iceDmgPct, 0)),
    lightningDmgPct: Math.max(0, safeNum(unit.lightningDmgPct, 0)),
    radiantDmgPct: Math.max(0, safeNum(unit.radiantDmgPct, 0)),
    reactionDmgPct: Math.max(0, safeNum(unit.reactionDmgPct, 0)),
    healBonusPct: Math.max(0, safeNum(unit.healBonusPct, 0) + healBonusFlat),
    fireRes: clamp(safeNum(unit.fireRes, 0) + allResFlat, -50, 95),
    waterRes: clamp(safeNum(unit.waterRes, 0) + allResFlat, -50, 95),
    iceRes: clamp(safeNum(unit.iceRes, 0) + allResFlat, -50, 95),
    lightningRes: clamp(safeNum(unit.lightningRes, 0) + allResFlat, -50, 95),
    deathblowRes: clamp(
      FIXED_DEATHBLOW_RES - safeNum(unit.deathblowResPenalty, 0),
      15,
      FIXED_DEATHBLOW_RES
    ),
  };
}

export function getCombatEquippedSkills(unit: CombatUnit): SkillDef[] {
  if (unit.side !== 'hero' || !unit.classId) return [];
  const allUnlocked = getAllUnlockedHeroSkills({
    primaryClassId: unit.classId,
    ascendancyId: unit.ascendancyId ?? null,
    ascendancyNodes: unit.ascendancyNodes ?? [],
    skillLevels: unit.skillLevels,
  });
  const unlockedMap = new Map(allUnlocked.map((s) => [s.id, s]));

  const actives: SkillDef[] = [];
  if (Array.isArray(unit.equippedActiveIds) && unit.equippedActiveIds.length > 0) {
    for (const id of unit.equippedActiveIds) {
      const sk = unlockedMap.get(id);
      if (sk && sk.kind !== 'ultimate' && actives.length < MAX_EQUIPPED_ACTIVES) {
        actives.push(sk);
      }
    }
  }
  if (actives.length === 0) {
    for (const sk of allUnlocked) {
      if (sk.kind !== 'ultimate' && actives.length < MAX_EQUIPPED_ACTIVES) {
        actives.push(sk);
      }
    }
  }

  let ult: SkillDef | undefined;
  if (unit.equippedUltimateId) {
    const candidate = unlockedMap.get(unit.equippedUltimateId);
    if (candidate && candidate.kind === 'ultimate') ult = candidate;
  } else {
    ult = allUnlocked.find((s) => s.kind === 'ultimate');
  }

  return ult ? [...actives, ult] : actives;
}

export function hasUnlockedUltimate(unit: CombatUnit): boolean {
  if (unit.side !== 'hero' || !unit.classId) return false;
  return getCombatEquippedSkills(unit).some((s) => s.kind === 'ultimate');
}

function addUltimateGaugeIfUnlocked(unit: CombatUnit, delta: number): number {
  if (!hasUnlockedUltimate(unit)) return 0;
  return clamp(unit.ultimateGauge + delta, 0, 100);
}

export function unitOccupiesRank(unit: CombatUnit, rank: number): boolean {
  if (unit.isDead) return false;
  return rank >= unit.rank && rank < unit.rank + unit.size;
}

export function unitMatchesAnyRank(unit: CombatUnit, ranks: number[]): boolean {
  return ranks.some((r) => unitOccupiesRank(unit, r));
}

export function compressRanks(units: CombatUnit[]): CombatUnit[] {
  const living = units
    .filter((u) => !u.isDead)
    .sort((a, b) => a.rank - b.rank);
  const dead = units.filter((u) => u.isDead);

  let nextRank = 1;
  const repositioned = living.map((u) => {
    const updated = { ...u, rank: nextRank };
    nextRank += u.size;
    return updated;
  });

  return [...repositioned, ...dead];
}

export function rollTurnOrder(
  heroes: CombatUnit[],
  enemies: CombatUnit[],
  rng: RngFn = defaultRng
): string[] {
  const allLiving = [...heroes, ...enemies].filter((u) => !u.isDead);
  const scored = allLiving.map((u) => {
    const eff = getUnitEffectiveStats(u);
    return {
      id: u.id,
      initiative: eff.speed + randInt(1, 4, rng),
      tieBreak: u.side === 'hero' ? 1 : 0,
    };
  });
  scored.sort((a, b) => b.initiative - a.initiative || b.tieBreak - a.tieBreak);
  return scored.map((s) => s.id);
}

export function buildCombatState(
  floor: number,
  partyHeroes: Hero[],
  snapshots: Record<string, HeroRunSnapshot>,
  monsterIds: string[],
  rng: RngFn = defaultRng
): CombatState {
  const heroes: CombatUnit[] = [];
  let rank = 1;
  for (const hero of partyHeroes) {
    const stats = computeHeroStats(hero);
    const snap = snapshots[hero.id];
    const isDead = snap ? snap.isDead : hero.status !== 'alive';
    const hp = snap ? clamp(snap.hp, 0, stats.maxHp) : stats.maxHp;
    const isDeathsDoor = !isDead && (snap ? snap.isDeathsDoor : hp === 0);
    const loadout = normalizeEquippedLoadout(hero);
    const ascNodes = hero.ascendancyNodes ?? [];

    // Aegis Warden N5 (Fortified Bulwark): start combat with 18% Max HP Shield (scaled by PROT%)
    let startingShield = 0;
    if (!isDead && ascNodes.includes('aw_fortified')) {
      startingShield = Math.round(stats.maxHp * 0.18 * (1 + stats.prot * 0.015));
    }

    heroes.push({
      id: `hero_${hero.id}`,
      sourceId: hero.id,
      name: hero.name,
      side: 'hero',
      classId: hero.primaryClassId,
      ascendancyId: hero.ascendancyId ?? null,
      ascendancyNodes: [...ascNodes],
      equippedActiveIds: loadout.equippedActiveIds,
      equippedUltimateId: loadout.equippedUltimateId,
      rank: isDead ? 4 : rank,
      size: 1,
      hp: isDead ? 0 : hp,
      maxHp: stats.maxHp,
      shield: startingShield,
      atk: stats.atk,
      prot: stats.prot,
      speed: stats.speed,
      acc: stats.acc,
      critRate: stats.critRate,
      critDmg: stats.critDmg,
      fireDmgPct: stats.fireDmgPct,
      waterDmgPct: stats.waterDmgPct,
      iceDmgPct: stats.iceDmgPct,
      lightningDmgPct: stats.lightningDmgPct,
      radiantDmgPct: stats.radiantDmgPct,
      reactionDmgPct: stats.reactionDmgPct,
      healBonusPct: stats.healBonusPct,
      fireRes: stats.fireRes,
      waterRes: stats.waterRes,
      iceRes: stats.iceRes,
      lightningRes: stats.lightningRes,
      deathblowResPenalty: 0,
      isDeathsDoor,
      isDead,
      ultimateGauge: snap ? clamp(snap.ultimateGauge, 0, 100) : 0,
      cooldowns: {},
      aura: null,
      burn: null,
      shock: null,
      bleed: null,
      riposteTurns: 0,
      exposedTurns: 0,
      brandTurns: 0,
      frozenTurns: 0,
      freezeImmuneTurns: 0,
      damageTakenSinceLastTurn: 0,
      aegisOathUsed: false,
      saintWardUsed: false,
      lingeringAuraUsedRound: 0,
      buffs: [],
      skillLevels: { ...hero.skillLevels },
    });
    if (!isDead) rank += 1;
  }

  const enemies: CombatUnit[] = [];
  let enemyRank = 1;
  const hpFloorScale = 1 + (floor - 1) * 0.13;
  const statFloorScale = 1 + (floor - 1) * 0.1;

  for (const mId of monsterIds) {
    const def: MonsterDef | undefined = MONSTERS[mId];
    if (!def) continue;
    const isFixedBoss = Boolean(def.isBoss || def.isMiniBoss);
    const hpScale = isFixedBoss ? 1 : hpFloorScale;
    const statScale = isFixedBoss ? 1 : statFloorScale;
    const maxHp = Math.round(def.stats.maxHp * hpScale);
    const atk = Math.round(def.stats.atk * statScale);

    enemies.push({
      id: makeId(`enemy_${mId}`, rng),
      sourceId: mId,
      name: def.name,
      side: 'enemy',
      monsterId: mId,
      isBossOrMiniBoss: isFixedBoss,
      rank: enemyRank,
      size: def.size,
      hp: maxHp,
      maxHp,
      shield: 0,
      atk,
      prot: clamp(Math.round(def.stats.prot + (isFixedBoss ? 0 : (floor - 1) * 1.5)), 0, 60),
      speed: def.stats.speed + (isFixedBoss ? 0 : Math.floor((floor - 1) / 3)),
      acc: def.stats.acc + (isFixedBoss ? 0 : Math.floor((floor - 1) / 2)),
      critRate: def.stats.critRate,
      critDmg: def.stats.critDmg,
      fireDmgPct: 0,
      waterDmgPct: 0,
      iceDmgPct: 0,
      lightningDmgPct: 0,
      radiantDmgPct: 0,
      reactionDmgPct: 0,
      healBonusPct: 0,
      fireRes: def.stats.fireRes,
      waterRes: def.stats.waterRes,
      iceRes: def.stats.iceRes ?? 0,
      lightningRes: def.stats.lightningRes ?? 0,
      deathblowResPenalty: 0,
      isDeathsDoor: false,
      isDead: false,
      ultimateGauge: 0,
      cooldowns: {},
      aura: null,
      burn: null,
      shock: null,
      bleed: null,
      exposedTurns: 0,
      brandTurns: 0,
      frozenTurns: 0,
      freezeImmuneTurns: 0,
      buffs: [],
      skillLevels: {},
    });
    enemyRank += def.size;
  }

  const compressedHeroes = compressRanks(heroes);
  const compressedEnemies = compressRanks(enemies);
  const turnOrder = rollTurnOrder(compressedHeroes, compressedEnemies, rng);

  const initial: CombatState = {
    floor,
    round: 1,
    heroes: compressedHeroes,
    enemies: compressedEnemies,
    summons: [],
    turnOrder,
    activeUnitIndex: 0,
    logs: [`เข้าสู่การต่อสู้ชั้นที่ ${floor} — รอบที่ 1`],
    status: 'ongoing',
    lastFx: null,
  };

  return processTurnStartForActiveUnit(initial, rng);
}

export function findUnit(state: CombatState, unitId: string): CombatUnit | undefined {
  return (
    state.heroes.find((u) => u.id === unitId) ?? state.enemies.find((u) => u.id === unitId)
  );
}

export function getActiveUnit(state: CombatState): CombatUnit | undefined {
  if (state.status !== 'ongoing') return undefined;
  const id = state.turnOrder[state.activeUnitIndex];
  return id ? findUnit(state, id) : undefined;
}

export function calculateHitChance(
  skillAccuracy: number,
  attackerAcc: number,
  targetDodge: number
): number {
  return clamp(Math.round(skillAccuracy + attackerAcc - targetDodge), 10, 95);
}

/**
 * Genshin Impact × Darkest Dungeon Hybrid Damage Formula:
 * Final = ATK * SkillMult * (1 + ElemBonus%) * (1 - PROT%) * GenshinResMult * ReactionMult * CritMult
 */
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
  const protMitigation = 1 - clamp(targetProtPct, 0, 82) / 100;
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

/**
 * Symmetric 6-Reaction Resolver (Order-Agnostic per V1/docs/07-elemental-combos.md)
 * - Fire + Water = Vaporize (1.75x player / 1.40x enemy)
 * - Fire + Ice = Melt (2.00x player / 1.55x enemy)
 * - Water + Ice = Freeze (1-turn stun on normal / -4 SPD on boss)
 * - Fire + Lightning = Overload (65% ATK + 50% splash + 2.5x Shield break, no aura, no push)
 * - Water + Lightning = Electro-Charged (45% ATK chain + wet targets + 40% DoT 2 turns)
 * - Ice + Lightning = Superconduct (40% ATK + splash + -30% PROT 2 turns)
 */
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

/** Backward-compatible helper for Symmetric Vaporize (1.75x in both directions) */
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

function pickPrismaticElement(existingAura: ElementAura | null): ElementAura {
  if (existingAura === 'ice') return 'fire'; // Melt 2.0x!
  if (existingAura === 'water') return 'fire'; // Vaporize 1.75x!
  if (existingAura === 'fire') return 'water'; // Vaporize 1.75x!
  if (existingAura === 'lightning') return 'fire'; // Overload!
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

export function getValidTargetIds(
  state: CombatState,
  actor: CombatUnit,
  skill: SkillDef
): string[] {
  const allies = (actor.side === 'hero' ? state.heroes : state.enemies).filter((u) => !u.isDead);
  const foes = (actor.side === 'hero' ? state.enemies : state.heroes).filter((u) => !u.isDead);

  switch (skill.targetScope) {
    case 'self':
      return [actor.id];
    case 'ally_single':
      if (skill.guardAllyTurns || skill.swapAndShieldRatio) {
        return allies.filter((a) => a.id !== actor.id).map((a) => a.id);
      }
      return allies.map((a) => a.id);
    case 'ally_all':
      return allies.map((a) => a.id);
    case 'enemy_all':
      return foes.map((f) => f.id);
    case 'enemy_back3': {
      const matches = foes.filter((f) => unitMatchesAnyRank(f, [2, 3, 4]));
      return matches.length > 0 ? matches.map((f) => f.id) : foes.map((f) => f.id);
    }
    case 'enemy_pair': {
      const allowed = skill.targetRanks ?? [1, 2];
      const matches = foes.filter((f) => unitMatchesAnyRank(f, allowed));
      return matches.map((f) => f.id);
    }
    case 'enemy_single': {
      const allowed = skill.targetRanks ?? [1, 2, 3, 4];
      const inRange = foes.filter((f) => unitMatchesAnyRank(f, allowed));
      const taunting = inRange.filter((f) => f.buffs.some((b) => b.taunt));
      return (taunting.length > 0 ? taunting : inRange).map((f) => f.id);
    }
  }
}

export function canUseSkill(
  state: CombatState,
  actor: CombatUnit,
  skillId: string
): { ok: boolean; reason?: string } {
  if (actor.isDead) return { ok: false, reason: 'ตัวละครเสียชีวิตแล้ว' };
  const skill = SKILLS[skillId];
  if (!skill) return { ok: false, reason: 'ไม่พบสกิล' };

  const isUnlocked = skill.ascendancyNodeId
    ? hasAscNode(actor, skill.ascendancyNodeId)
    : (actor.skillLevels[skillId] ?? 0) > 0;
  if (!isUnlocked) return { ok: false, reason: 'ยังไม่ปลดล็อกสกิลนี้' };

  if (!unitMatchesAnyRank(actor, skill.launchRanks)) {
    return {
      ok: false,
      reason: `ต้องยืน Rank ${skill.launchRanks.join(', ')} (ตอนนี้ยืน Rank ${actor.rank})`,
    };
  }
  const cd = actor.cooldowns[skillId] ?? 0;
  if (cd > 0) return { ok: false, reason: `ติด Cooldown ${cd} เทิร์น` };
  if (skill.kind === 'ultimate' && actor.ultimateGauge < 100) {
    return { ok: false, reason: `เกจ Ultimate ยังไม่ครบ 100% (${actor.ultimateGauge}%)` };
  }
  if (skill.detonateSummon) {
    const hasMySummon = (state.summons ?? []).some((s) => s.ownerHeroId === actor.sourceId && s.hp > 0);
    if (!hasMySummon) {
      return { ok: false, reason: 'ต้องมีสัตว์อัญเชิญในสนามอย่างน้อย 1 ตัว' };
    }
  }
  const targets = getValidTargetIds(state, actor, skill);
  if (targets.length === 0) {
    return { ok: false, reason: 'ไม่มีเป้าหมายในระยะ Rank' };
  }
  return { ok: true };
}

function updateUnitInLists(
  heroes: CombatUnit[],
  enemies: CombatUnit[],
  updated: CombatUnit
): { heroes: CombatUnit[]; enemies: CombatUnit[] } {
  if (updated.side === 'hero') {
    return {
      heroes: heroes.map((h) => (h.id === updated.id ? updated : h)),
      enemies,
    };
  }
  return {
    heroes,
    enemies: enemies.map((e) => (e.id === updated.id ? updated : e)),
  };
}

function applyDamageToUnit(
  target: CombatUnit,
  damage: number,
  rng: RngFn,
  logs: string[],
  options: { shieldDamageMult?: number; allHeroes?: CombatUnit[] } = {}
): {
  unit: CombatUnit;
  triggeredDeathsDoor: boolean;
  died: boolean;
  savedBySaintId?: string;
  savedByAegisId?: string;
} {
  let remaining = Math.max(0, damage);
  let shield = target.shield;
  const shieldMult = options.shieldDamageMult ?? 1.0;

  if (shield > 0 && remaining > 0) {
    const effectiveShieldHit = Math.round(remaining * shieldMult);
    if (effectiveShieldHit <= shield) {
      shield -= effectiveShieldHit;
      remaining = 0;
    } else {
      // Break shield, convert remaining back to 1.0x HP damage!
      const rawUsedToBreak = Math.ceil(shield / shieldMult);
      shield = 0;
      remaining = Math.max(0, remaining - rawUsedToBreak);
      if (shieldMult > 1.0) {
        logs.push(`💥 เกราะป้องกันของ ${target.name} แตกกระจายจากการทลายโล่ (${shieldMult}×)!`);
      }
    }
  }

  let hp = target.hp;
  let isDeathsDoor = target.isDeathsDoor;
  let isDead = target.isDead;
  let deathblowResPenalty = target.deathblowResPenalty;
  let ultimateGauge = target.ultimateGauge;
  let triggeredDeathsDoor = false;
  let died = false;
  let savedBySaintId: string | undefined;
  let savedByAegisId: string | undefined;
  const damageTracked = (target.damageTakenSinceLastTurn ?? 0) + remaining;

  if (remaining > 0) {
    if (target.side === 'hero') {
      ultimateGauge = addUltimateGaugeIfUnlocked(target, 15);
      if (isDeathsDoor) {
        const eff = getUnitEffectiveStats(target);
        const roll = rng() * 100;
        if (roll < eff.deathblowRes) {
          deathblowResPenalty += 10;
          logs.push(
            `⚡ ${target.name} ยืนหยัดฝืนความตายในสถานะ Death's Door! (ต้านทานครั้งถัดไปลดลง)`
          );
        } else {
          isDead = true;
          isDeathsDoor = false;
          hp = 0;
          died = true;
          logs.push(`💀 DEATHBLOW! ${target.name} พ่ายแพ้และเสียชีวิตในการต่อสู้!`);
        }
      } else if (hp - remaining <= 0) {
        // Check Radiant Saint Guardian Angel (1/fight)
        const saintSaver = options.allHeroes?.find(
          (h) => !h.isDead && hasAscNode(h, 'rs_guardian_angel') && !h.saintWardUsed
        );
        // Check Aegis Warden Undying Oath (1/fight, for an ally)
        const aegisSaver =
          !saintSaver
            ? options.allHeroes?.find(
                (h) =>
                  !h.isDead &&
                  h.id !== target.id &&
                  hasAscNode(h, 'aw_oath') &&
                  !h.aegisOathUsed
              )
            : undefined;

        if (saintSaver) {
          hp = 1;
          shield += Math.round(target.maxHp * 0.2);
          savedBySaintId = saintSaver.id;
          logs.push(
            `✨ ปาฏิหาริย์กันตาย (${saintSaver.name})! ช่วย ${target.name} รอดจาก Death's Door ที่ 1 HP + เกราะคุ้มครอง!`
          );
        } else if (aegisSaver) {
          hp = 1;
          savedByAegisId = aegisSaver.id;
          logs.push(
            `🛡️ คำสาบานไม่ทิ้งใคร (${aegisSaver.name})! พุ่งรับดาเมจกันตายแทน ${target.name}!`
          );
        } else {
          hp = 0;
          isDeathsDoor = true;
          triggeredDeathsDoor = true;
          logs.push(`⚠️ ${target.name} เข้าสู่สถานะ DEATH'S DOOR! (โดนตีซ้ำเสี่ยงตายจริง)`);
        }
      } else {
        hp -= remaining;
      }
    } else {
      hp = Math.max(0, hp - remaining);
      if (hp === 0) {
        isDead = true;
        died = true;
        logs.push(`✨ ${target.name} ถูกกำจัด!`);
      }
    }
  }

  return {
    unit: {
      ...target,
      hp,
      shield,
      isDeathsDoor,
      isDead,
      deathblowResPenalty,
      ultimateGauge,
      damageTakenSinceLastTurn: damageTracked,
      burn: savedBySaintId ? null : target.burn,
      shock: savedBySaintId ? null : target.shock,
    },
    triggeredDeathsDoor,
    died,
    savedBySaintId,
    savedByAegisId,
  };
}

function pushUnitBack(units: CombatUnit[], unitId: string, steps: number): CombatUnit[] {
  const target = units.find((u) => u.id === unitId);
  if (!target || target.isDead || target.size > 1) return units;

  const living = units.filter((u) => !u.isDead).sort((a, b) => a.rank - b.rank);
  const dead = units.filter((u) => u.isDead);
  const idx = living.findIndex((u) => u.id === unitId);
  if (idx === -1 || idx >= living.length - 1) return units;

  const newIdx = Math.min(living.length - 1, idx + steps);
  const reordered = [...living];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(newIdx, 0, moved);

  let r = 1;
  const assigned = reordered.map((u) => {
    const next = { ...u, rank: r };
    r += u.size;
    return next;
  });
  return [...assigned, ...dead];
}

function moveUnitForward(units: CombatUnit[], unitId: string, steps: number): CombatUnit[] {
  const target = units.find((u) => u.id === unitId);
  if (!target || target.isDead || target.size > 1) return units;

  const living = units.filter((u) => !u.isDead).sort((a, b) => a.rank - b.rank);
  const dead = units.filter((u) => u.isDead);
  const idx = living.findIndex((u) => u.id === unitId);
  if (idx <= 0) return units;

  const newIdx = Math.max(0, idx - steps);
  const reordered = [...living];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(newIdx, 0, moved);

  let r = 1;
  const assigned = reordered.map((u) => {
    const next = { ...u, rank: r };
    r += u.size;
    return next;
  });
  return [...assigned, ...dead];
}

function swapTwoHeroRanks(heroes: CombatUnit[], idA: string, idB: string): CombatUnit[] {
  const a = heroes.find((h) => h.id === idA && !h.isDead);
  const b = heroes.find((h) => h.id === idB && !h.isDead);
  if (!a || !b || a.id === b.id) return heroes;
  return heroes.map((h) => {
    if (h.id === a.id) return { ...h, rank: b.rank };
    if (h.id === b.id) return { ...h, rank: a.rank };
    return h;
  });
}

function checkCombatOutcome(
  heroes: CombatUnit[],
  enemies: CombatUnit[]
): 'ongoing' | 'victory' | 'defeat' {
  if (enemies.every((e) => e.isDead)) return 'victory';
  if (heroes.every((h) => h.isDead)) return 'defeat';
  return 'ongoing';
}

function healHeroWithSaintRules(
  heroes: CombatUnit[],
  healer: CombatUnit | null,
  targetId: string,
  baseAmount: number,
  logs: string[],
  options: { cleanse?: boolean; cleanseAura?: boolean; skillName?: string; allowEcho?: boolean; allowSelfGrace?: boolean } = {}
): CombatUnit[] {
  let nextHeroes = [...heroes];
  const target = nextHeroes.find((h) => h.id === targetId && !h.isDead);
  if (!target) return nextHeroes;

  const wasDD = target.isDeathsDoor;
  const overheal = Math.max(0, target.hp + baseAmount - target.maxHp);
  const nextHp = clamp(target.hp + baseAmount, 0, target.maxHp);
  let bonusShield = 0;

  if (healer && hasAscNode(healer, 'rs_overheal_shield') && overheal > 0) {
    const maxCap = Math.round(target.maxHp * 0.35);
    bonusShield = Math.min(maxCap, Math.round(overheal * 0.5));
  }

  const cleansedSomething =
    (options.cleanse && Boolean(target.burn || target.shock || target.bleed)) ||
    (options.cleanseAura && Boolean(target.aura));

  let nextBuffs = target.buffs;
  if (healer && hasAscNode(healer, 'rs_purging_radiance') && cleansedSomething) {
    nextBuffs = [
      ...nextBuffs,
      { id: `purge_${Date.now()}_${target.id}`, label: 'แสงชำระล้าง', turns: 2, atkPct: 15 },
    ];
  }

  nextHeroes = nextHeroes.map((h) =>
    h.id === targetId
      ? {
          ...h,
          hp: nextHp,
          shield: h.shield + bonusShield,
          isDeathsDoor: nextHp > 0 ? false : h.isDeathsDoor,
          burn: options.cleanse ? null : h.burn,
          shock: options.cleanse ? null : h.shock,
          bleed: options.cleanse ? null : h.bleed,
          aura: options.cleanseAura || options.cleanse ? null : h.aura,
          buffs: nextBuffs,
        }
      : h
  );

  if (options.skillName && healer) {
    logs.push(
      `💚 ${healer.name} ใช้ [${options.skillName}] ฟื้นฟู ${target.name} +${baseAmount} HP${
        bonusShield > 0 ? ` (+เกราะล้น ${bonusShield})` : ''
      }${wasDD && nextHp > 0 ? " (หลุดจาก Death's Door!)" : ''}`
    );
  }

  // Radiant Saint: Shared Grace (35% self-heal when healing an ally)
  if (
    options.allowSelfGrace &&
    healer &&
    healer.id !== targetId &&
    hasAscNode(healer, 'rs_shared_grace')
  ) {
    const selfHeal = Math.max(2, Math.round(baseAmount * 0.35));
    const currentHealer = nextHeroes.find((h) => h.id === healer.id && !h.isDead);
    if (currentHealer) {
      const hNextHp = clamp(currentHealer.hp + selfHeal, 0, currentHealer.maxHp);
      nextHeroes = nextHeroes.map((h) =>
        h.id === healer.id
          ? { ...h, hp: hNextHp, isDeathsDoor: hNextHp > 0 ? false : h.isDeathsDoor }
          : h
      );
    }
  }

  // Radiant Saint: Echoing Benediction (50% heal to 1 adjacent living ally)
  if (options.allowEcho && healer && hasAscNode(healer, 'rs_echo_benediction')) {
    const adjacent = nextHeroes.find(
      (h) => !h.isDead && h.id !== targetId && Math.abs(h.rank - target.rank) === 1
    );
    if (adjacent) {
      const echoAmt = Math.max(2, Math.round(baseAmount * 0.5));
      nextHeroes = healHeroWithSaintRules(nextHeroes, healer, adjacent.id, echoAmt, logs, {
        allowEcho: false,
        allowSelfGrace: false,
      });
      logs.push(`✨ เสียงสวดสะท้อนข้างแถว! ฟื้นฟู ${adjacent.name} +${echoAmt} HP`);
    }
  }

  return nextHeroes;
}

/** Execute summons owned by the acting hero right after their action */
function runOwnerSummonActions(
  enemies: CombatUnit[],
  summons: CombatSummon[],
  ownerHeroSourceId: string,
  rng: RngFn,
  logs: string[]
): { enemies: CombatUnit[]; summons: CombatSummon[] } {
  let nextEnemies = [...enemies];
  const mySummons = summons.filter((s) => s.ownerHeroId === ownerHeroSourceId && s.hp > 0);
  if (mySummons.length === 0) return { enemies: nextEnemies, summons };

  for (const sum of mySummons) {
    const livingEnemies = nextEnemies.filter((e) => !e.isDead).sort((a, b) => a.rank - b.rank);
    if (livingEnemies.length === 0) break;

    const target =
      sum.kind === 'ember_golem'
        ? livingEnemies[0]
        : pickRandom(livingEnemies, rng);
    const tEff = getUnitEffectiveStats(target);
    const res = getElementResForUnit(tEff, sum.element);
    const react = getElementalReaction(target.aura?.element ?? null, sum.element, 'hero', 0);
    const isCrit = rng() * 100 < sum.critRate;
    const mult = sum.kind === 'ember_golem' ? 0.8 : 0.75;
    const dmg = calculateDamage(
      sum.atk,
      mult,
      tEff.prot,
      res,
      react.amplifyingMult,
      sum.elemDmgPct,
      isCrit,
      sum.critDmg
    );

    const nextAura = react.triggered ? null : { element: sum.element, turns: 2 };
    logs.push(
      `🔮 สัตว์อัญเชิญ [${sum.name}] โจมตี ${target.name} ${dmg} ดาเมจ${
        react.triggered ? ` · 💥 ${react.labelTh}!` : ''
      }`
    );

    const dmgRes = applyDamageToUnit({ ...target, aura: nextAura }, dmg, rng, logs, {
      shieldDamageMult: react.shieldBreakMult,
    });
    nextEnemies = nextEnemies.map((e) => (e.id === target.id ? dmgRes.unit : e));

    // Apply transformative bonus if summon triggered Overload / Electro-Charged / Superconduct
    if (react.triggered && react.transformativeRatio > 0 && react.transformativeElement) {
      const bonusDmg = Math.max(
        2,
        Math.round(
          sum.atk *
            react.transformativeRatio *
            computeGenshinResMultiplier(getElementResForUnit(tEff, react.transformativeElement))
        )
      );
      const curTarget = nextEnemies.find((e) => e.id === target.id);
      if (curTarget && !curTarget.isDead) {
        const bRes = applyDamageToUnit(curTarget, bonusDmg, rng, logs, {
          shieldDamageMult: react.shieldBreakMult,
        });
        nextEnemies = nextEnemies.map((e) => (e.id === target.id ? bRes.unit : e));
      }
    }
  }

  return { enemies: compressRanks(nextEnemies), summons };
}

function processTurnStartForActiveUnit(state: CombatState, rng: RngFn): CombatState {
  if (state.status !== 'ongoing') return state;

  let heroes = state.heroes;
  let enemies = state.enemies;
  let turnOrder = state.turnOrder;
  let activeUnitIndex = state.activeUnitIndex;
  let round = state.round;
  const logs = [...state.logs];

  let safety = 0;
  while (safety < 28) {
    safety += 1;
    if (activeUnitIndex >= turnOrder.length) {
      round += 1;
      turnOrder = rollTurnOrder(heroes, enemies, rng);
      activeUnitIndex = 0;
      logs.push(`--- รอบที่ ${round} ---`);
    }

    const activeId = turnOrder[activeUnitIndex];
    const current =
      heroes.find((u) => u.id === activeId) ?? enemies.find((u) => u.id === activeId);

    if (!current || current.isDead) {
      activeUnitIndex += 1;
      continue;
    }

    const nextCooldowns: Record<string, number> = {};
    for (const [k, v] of Object.entries(current.cooldowns)) {
      nextCooldowns[k] = Math.max(0, v - 1);
    }

    // Trigger Radiant Sanctuary regen buff before decrementing
    let startRegenHeal = 0;
    for (const b of current.buffs) {
      if (b.regenRatio && current.side === 'hero' && !current.isDead) {
        startRegenHeal += Math.max(4, Math.round(current.maxHp * b.regenRatio));
      }
    }

    const nextBuffs = current.buffs
      .map((b) => ({ ...b, turns: b.turns - 1 }))
      .filter((b) => b.turns > 0);

    const nextAura = current.aura
      ? current.aura.turns - 1 > 0
        ? { ...current.aura, turns: current.aura.turns - 1 }
        : null
      : null;

    let updatedUnit: CombatUnit = {
      ...current,
      hp: startRegenHeal > 0 ? clamp(current.hp + startRegenHeal, 0, current.maxHp) : current.hp,
      isDeathsDoor: startRegenHeal > 0 ? false : current.isDeathsDoor,
      cooldowns: nextCooldowns,
      buffs: nextBuffs,
      aura: nextAura,
      riposteTurns: Math.max(0, (current.riposteTurns ?? 0) - 1),
      exposedTurns: Math.max(0, (current.exposedTurns ?? 0) - 1),
      brandTurns: Math.max(0, (current.brandTurns ?? 0) - 1),
      freezeImmuneTurns: Math.max(0, (current.freezeImmuneTurns ?? 0) - 1),
      damageTakenSinceLastTurn: current.side === 'hero' ? current.damageTakenSinceLastTurn ?? 0 : 0,
    };

    if (startRegenHeal > 0) {
      logs.push(`✨ วงแหวนแสงศักดิ์สิทธิ์ฟื้นฟู ${updatedUnit.name} +${startRegenHeal} HP`);
    }

    // Burn DoT (Fire Wall — keeps Fire aura)
    if (updatedUnit.burn && !updatedUnit.isDead) {
      const burnDmg = updatedUnit.burn.damage;
      const burnRemaining = updatedUnit.burn.turns - 1;
      updatedUnit = {
        ...updatedUnit,
        aura: { element: 'fire', turns: 2 },
        burn: burnRemaining > 0 ? { ...updatedUnit.burn, turns: burnRemaining } : null,
      };
      logs.push(`🔥 ${updatedUnit.name} โดนเผาจากกำแพงไฟ ${burnDmg} ดาเมจ (คงสถานะ [ติดไฟ])`);
      const dmgRes = applyDamageToUnit(updatedUnit, burnDmg, rng, logs, { allHeroes: heroes });
      updatedUnit = dmgRes.unit;
    }

    // Electro-Charged Shock DoT (does NOT re-apply aura)
    if (updatedUnit.shock && !updatedUnit.isDead) {
      const shockDmg = updatedUnit.shock.damage;
      const shockRem = updatedUnit.shock.turns - 1;
      updatedUnit = {
        ...updatedUnit,
        shock: shockRem > 0 ? { ...updatedUnit.shock, turns: shockRem } : null,
      };
      logs.push(`⚡ ${updatedUnit.name} โดนไฟฟ้าช็อตต่อเนื่อง ${shockDmg} ดาเมจ`);
      const dmgRes = applyDamageToUnit(updatedUnit, shockDmg, rng, logs, { allHeroes: heroes });
      updatedUnit = dmgRes.unit;
    }

    // Bleed DoT (non-interfering — does NOT touch elemental aura)
    if (updatedUnit.bleed && !updatedUnit.isDead) {
      const bleedDmg = updatedUnit.bleed.damage;
      const bleedRem = updatedUnit.bleed.turns - 1;
      updatedUnit = {
        ...updatedUnit,
        bleed: bleedRem > 0 ? { ...updatedUnit.bleed, turns: bleedRem } : null,
      };
      logs.push(`🩸 ${updatedUnit.name} เสียเลือดต่อเนื่อง ${bleedDmg} ดาเมจ`);
      const dmgRes = applyDamageToUnit(updatedUnit, bleedDmg, rng, logs, { allHeroes: heroes });
      updatedUnit = dmgRes.unit;
    }

    // Frozen turn skip!
    if ((updatedUnit.frozenTurns ?? 0) > 0 && !updatedUnit.isDead) {
      const remFreeze = (updatedUnit.frozenTurns ?? 1) - 1;
      updatedUnit = {
        ...updatedUnit,
        frozenTurns: remFreeze,
        freezeImmuneTurns: remFreeze === 0 ? (updatedUnit.side === 'hero' ? 2 : 1) : 0,
      };
      logs.push(`❄️ ${updatedUnit.name} ถูกแช่แข็ง! ข้ามเทิร์นนี้`);
      const fLists = updateUnitInLists(heroes, enemies, updatedUnit);
      heroes = compressRanks(fLists.heroes);
      enemies = compressRanks(fLists.enemies);
      activeUnitIndex += 1;
      continue;
    }

    const lists = updateUnitInLists(heroes, enemies, updatedUnit);
    heroes = compressRanks(lists.heroes);
    enemies = compressRanks(lists.enemies);

    const outcome = checkCombatOutcome(heroes, enemies);
    if (outcome !== 'ongoing') {
      return {
        ...state,
        round,
        heroes,
        enemies,
        turnOrder,
        activeUnitIndex,
        logs: logs.slice(-40),
        status: outcome,
      };
    }

    if (updatedUnit.isDead) {
      activeUnitIndex += 1;
      continue;
    }

    return {
      ...state,
      round,
      heroes,
      enemies,
      turnOrder,
      activeUnitIndex,
      logs: logs.slice(-40),
      status: 'ongoing',
    };
  }

  return {
    ...state,
    round,
    heroes,
    enemies,
    turnOrder,
    activeUnitIndex,
    logs: logs.slice(-40),
  };
}

function advanceTurn(state: CombatState, rng: RngFn): CombatState {
  const outcome = checkCombatOutcome(state.heroes, state.enemies);
  if (outcome !== 'ongoing') {
    return { ...state, status: outcome };
  }
  return processTurnStartForActiveUnit(
    { ...state, activeUnitIndex: state.activeUnitIndex + 1 },
    rng
  );
}

export function applySkillAction(
  state: CombatState,
  actorId: string,
  skillId: string,
  primaryTargetId?: string,
  options: { rng?: RngFn; elementBuffActive?: boolean; guaranteedHit?: boolean } = {}
): CombatState {
  const rng = options.rng ?? defaultRng;
  const actor = findUnit(state, actorId);
  const skill = SKILLS[skillId];
  if (!actor || !skill || state.status !== 'ongoing') return state;

  const check = canUseSkill(state, actor, skillId);
  if (!check.ok) return state;

  let heroes = [...state.heroes];
  let enemies = [...state.enemies];
  let summons = [...(state.summons ?? [])];
  let turnOrder = [...state.turnOrder];
  const logs = [...state.logs];

  const actorEff = getUnitEffectiveStats(actor);
  const skillLv = skill.ascendancyId ? 1 : (actor.skillLevels[skillId] ?? 1);
  const scaled = getScaledSkill(skill, skillLv);
  const scaledMult = scaled.multiplier;
  const extraElemBonus =
    options.elementBuffActive && skill.element !== 'physical' ? 20 : 0;

  const ultGain = skill.kind === 'ultimate' ? 0 : 20;
  const nextUlt =
    skill.kind === 'ultimate' ? 0 : addUltimateGaugeIfUnlocked(actor, ultGain);
  const nextCooldowns = { ...actor.cooldowns };
  if (scaled.cooldown > 0) {
    nextCooldowns[skill.id] = scaled.cooldown + 1;
  }

  // Save vengeance damage before resetting on actor's turn completion
  const savedVengeanceDmg = actor.damageTakenSinceLastTurn ?? 0;

  const updatedActor: CombatUnit = {
    ...actor,
    ultimateGauge: nextUlt,
    cooldowns: nextCooldowns,
    damageTakenSinceLastTurn: 0,
  };

  const lists = updateUnitInLists(heroes, enemies, updatedActor);
  heroes = lists.heroes;
  enemies = lists.enemies;

  let targetIds: string[] = [];
  if (skill.targetScope === 'self') {
    targetIds = [actor.id];
  } else if (skill.targetScope === 'ally_all') {
    targetIds = heroes.filter((h) => !h.isDead).map((h) => h.id);
  } else if (skill.targetScope === 'enemy_all') {
    targetIds = enemies.filter((e) => !e.isDead).map((e) => e.id);
  } else if (skill.targetScope === 'enemy_back3') {
    const back = enemies.filter((e) => !e.isDead && unitMatchesAnyRank(e, [2, 3, 4]));
    targetIds = (back.length > 0 ? back : enemies.filter((e) => !e.isDead)).map((e) => e.id);
  } else if (skill.targetScope === 'enemy_pair') {
    const livingEnemies = enemies.filter((e) => !e.isDead).sort((a, b) => a.rank - b.rank);
    const chosen = livingEnemies.find((e) => e.id === primaryTargetId) ?? livingEnemies[0];
    if (chosen) {
      const idx = livingEnemies.findIndex((e) => e.id === chosen.id);
      const second = livingEnemies[idx + 1] ?? livingEnemies[idx - 1];
      targetIds = second ? [chosen.id, second.id] : [chosen.id];
    }
  } else {
    const valid = getValidTargetIds(state, actor, skill);
    const chosen = primaryTargetId && valid.includes(primaryTargetId) ? primaryTargetId : valid[0];
    if (chosen) targetIds = [chosen];
  }

  // Shield power scaling from Aegis Warden Fortified Bulwark
  const shieldPowerScale = hasAscNode(actor, 'aw_fortified')
    ? 1 + actorEff.prot * 0.015
    : 1.0;

  let lastFx: CombatEventFX = {
    id: makeId('fx', rng),
    actorId: actor.id,
    targetIds,
    kind: skill.isHeal ? 'heal' : skill.multiplier > 0 ? 'hit' : 'buff',
    element: skill.element,
  };

  // ================= 1. SUMMONING SKILLS (Summoner Ascendancy) =================
  if (skill.summonKind) {
    const maxSlots = hasAscNode(actor, 'su_twin_binding') ? 2 : 1;
    const hpMult = hasAscNode(actor, 'su_twin_binding') ? 1.25 : 1.0;
    const aid = hasAscNode(actor, 'su_spiritual_aid');
    const isGolem = skill.summonKind === 'ember_golem';

    const mySummons = summons.filter((s) => s.ownerHeroId === actor.sourceId && s.hp > 0);
    if (mySummons.length >= maxSlots) {
      // Replace oldest summon of this owner
      const oldestId = mySummons[0].id;
      summons = summons.filter((s) => s.id !== oldestId);
    }

    const sumMaxHp = Math.round(actor.maxHp * (isGolem ? 0.85 : 0.5) * hpMult);
    const newSummon: CombatSummon = {
      id: makeId('sum', rng),
      ownerHeroId: actor.sourceId,
      ownerName: actor.name,
      kind: skill.summonKind,
      name: isGolem ? 'โกเลมศิลาเพลิง' : 'ภูตวารี-อัสนี',
      element: isGolem ? 'fire' : 'water',
      hp: sumMaxHp,
      maxHp: sumMaxHp,
      atk: Math.round(actorEff.atk * (aid ? 1.25 : 1.0)),
      prot: isGolem ? 25 : 10,
      critRate: aid ? actorEff.critRate : 5,
      critDmg: aid ? actorEff.critDmg : 150,
      elemDmgPct: aid ? (isGolem ? actorEff.fireDmgPct : actorEff.waterDmgPct) : 0,
      soakFrontlinePct: isGolem ? 0.3 : 0,
    };

    summons = [...summons, newSummon];
    logs.push(
      `🔮 ${actor.name} อัญเชิญ [${newSummon.name}] (HP ${newSummon.maxHp}) ลง Summon Layer! (${
        summons.filter((s) => s.ownerHeroId === actor.sourceId).length
      }/${maxSlots} ช่อง)`
    );
    lastFx = { ...lastFx, kind: 'summon', valueText: `อัญเชิญ ${newSummon.name}!` };
  }
  // ================= 2. DETONATE SUMMON =================
  else if (skill.detonateSummon) {
    const mySummon = summons.find((s) => s.ownerHeroId === actor.sourceId && s.hp > 0);
    if (mySummon) {
      summons = summons.filter((s) => s.id !== mySummon.id);
      const blastElement = mySummon.element;
      const baseBlast = Math.round(mySummon.hp * 1.2 + actorEff.atk * 0.95);
      let maxShown = 0;

      for (const e of enemies.filter((u) => !u.isDead)) {
        const eEff = getUnitEffectiveStats(e);
        const res = getElementResForUnit(eEff, blastElement);
        const react = getElementalReaction(
          e.aura?.element ?? null,
          blastElement,
          'hero',
          actorEff.reactionDmgPct
        );
        const dmg = calculateDamage(
          baseBlast,
          1.0,
          eEff.prot,
          res,
          react.amplifyingMult,
          getElementBonusForUnit(actorEff, blastElement),
          false,
          actorEff.critDmg
        );
        maxShown = Math.max(maxShown, dmg);
        const nextAura = react.triggered ? null : { element: blastElement, turns: 2 };
        logs.push(
          `💥 ${actor.name} ระเบิดพลีชีพ [${mySummon.name}] ใส่ ${e.name} ${dmg} ดาเมจ${
            react.triggered ? ` · ${react.labelTh}!` : ''
          }`
        );
        const dRes = applyDamageToUnit({ ...e, aura: nextAura }, dmg, rng, logs, {
          shieldDamageMult: react.shieldBreakMult,
        });
        enemies = enemies.map((u) => (u.id === e.id ? dRes.unit : u));
      }
      lastFx = {
        ...lastFx,
        kind: 'overload',
        element: blastElement,
        valueText: `ระเบิดพลีชีพ! -${maxShown}`,
      };
    }
  }
  // ================= 3. ELEMENTAL CATALYST (Spread Aura to ALL Enemies!) =================
  else if (skill.spreadAura && targetIds[0]) {
    const anchorEnemy = enemies.find((e) => e.id === targetIds[0] && !e.isDead);
    const spreadElem: ElementAura = anchorEnemy?.aura?.element ?? 'lightning';
    let maxShown = 0;

    for (const e of enemies.filter((u) => !u.isDead)) {
      const eEff = getUnitEffectiveStats(e);
      let res = getElementResForUnit(eEff, spreadElem);
      if (hasAscNode(actor, 'el_mastermind')) res -= 20;
      const dmg = calculateDamage(
        actorEff.atk,
        scaledMult,
        eEff.prot,
        res,
        1.0,
        getElementBonusForUnit(actorEff, spreadElem) + extraElemBonus,
        false,
        actorEff.critDmg
      );
      maxShown = Math.max(maxShown, dmg);
      const dRes = applyDamageToUnit(
        { ...e, aura: { element: spreadElem, turns: 2 } },
        dmg,
        rng,
        logs
      );
      enemies = enemies.map((u) => (u.id === e.id ? dRes.unit : u));
    }
    logs.push(
      `🌀 ${actor.name} ใช้ [วงเวทแพร่ธาตุ] กระจายออร่า [${spreadElem}] ลามศัตรูทั้งแผง! (${maxShown} ดาเมจ)`
    );
    lastFx = {
      ...lastFx,
      targetIds: enemies.filter((e) => !e.isDead).map((e) => e.id),
      kind: 'electro_charged',
      element: spreadElem,
      valueText: `แพร่ธาตุ! -${maxShown}`,
    };
  }
  // ================= 4. HEAL SKILLS (with Triage + Overheal Shield + Echo + Cleanse) =================
  else if (skill.isHeal) {
    let maxHealShown = 0;
    for (const tId of targetIds) {
      const target = heroes.find((h) => h.id === tId);
      if (!target || target.isDead) continue;

      let healAmount = Math.max(
        1,
        Math.round(actorEff.atk * scaledMult * (1 + actorEff.healBonusPct / 100))
      );
      const isTriage =
        Boolean(skill.triageThresholdPct && skill.triageBonusPct) &&
        (target.isDeathsDoor ||
          (target.hp / Math.max(1, target.maxHp)) * 100 < (skill.triageThresholdPct ?? 0));
      if (isTriage) {
        healAmount = Math.round(healAmount * (1 + (skill.triageBonusPct ?? 0) / 100));
      }
      maxHealShown = Math.max(maxHealShown, healAmount);

      heroes = healHeroWithSaintRules(heroes, actor, tId, healAmount, logs, {
        cleanse: skill.cleanse,
        cleanseAura: skill.cleanseAllyAura,
        skillName: isTriage ? `${skill.name} · Triage!` : skill.name,
        allowEcho: skill.targetScope === 'ally_single',
        allowSelfGrace: true,
      });

      if (scaled.buff) {
        heroes = heroes.map((h) =>
          h.id === tId
            ? {
                ...h,
                buffs: [
                  ...h.buffs,
                  {
                    id: makeId('buff', rng),
                    label: skill.name,
                    turns: scaled.buff!.turns,
                    allResFlat: scaled.buff!.allResFlat,
                    atkPct: scaled.buff!.atkPct,
                    protFlat: scaled.buff!.protFlat,
                    speedFlat: scaled.buff!.speedFlat,
                    healBonusPct: scaled.buff!.healBonusPct,
                    regenRatio: skill.isRadiantSanctuary ? 0.14 : undefined,
                    radiantWard: skill.isRadiantSanctuary,
                  },
                ],
              }
            : h
        );
      }
    }
    lastFx = { ...lastFx, kind: 'heal', valueText: `+${maxHealShown}` };
  }
  // ================= 5. NON-DAMAGE UTILITY / GUARD / TAUNT / BUFF / INTERVENTION =================
  else if (skill.multiplier === 0) {
    if (skill.swapAndShieldRatio && targetIds[0]) {
      const tId = targetIds[0];
      const shieldVal = Math.round(actor.maxHp * skill.swapAndShieldRatio * shieldPowerScale);
      heroes = swapTwoHeroRanks(heroes, actor.id, tId);
      heroes = heroes.map((h) => {
        if (h.id === actor.id || h.id === tId) {
          return {
            ...h,
            shield: h.shield + shieldVal,
            aura: h.id === tId ? null : h.aura,
            burn: h.id === tId ? null : h.burn,
            shock: h.id === tId ? null : h.shock,
          };
        }
        return h;
      });
      const ally = heroes.find((h) => h.id === tId);
      logs.push(
        `🛡️ ${actor.name} ใช้ [แทรกแซงแห่งปราการ] สลับแถวช่วย ${ally?.name ?? 'เพื่อน'} + ล้างดีบัฟ + เกราะ +${shieldVal}!`
      );
      lastFx = { ...lastFx, kind: 'buff', valueText: `สลับ+เกราะ +${shieldVal}` };
    } else if (scaled.shieldAllRatio) {
      const shieldVal = Math.round(actor.maxHp * scaled.shieldAllRatio * shieldPowerScale);
      heroes = heroes.map((h) => (h.isDead ? h : { ...h, shield: h.shield + shieldVal }));
      logs.push(
        `🛡️ ${actor.name} ใช้ [${skill.name} LV.${skillLv}] มอบเกราะ +${shieldVal} ให้เพื่อนทั้งทีม!`
      );
      lastFx = { ...lastFx, kind: 'buff', valueText: `เกราะ +${shieldVal}` };
    } else if (scaled.selfShieldRatio) {
      const shieldVal = Math.round(actor.maxHp * scaled.selfShieldRatio * shieldPowerScale);
      heroes = heroes.map((h) =>
        h.id === actor.id
          ? {
              ...h,
              shield: h.shield + shieldVal,
              buffs: skill.applyReflectIceTurns
                ? [
                    ...h.buffs,
                    {
                      id: makeId('fbulwark', rng),
                      label: 'สะท้อนเหมันต์',
                      turns: skill.applyReflectIceTurns,
                      reflectIce: true,
                    },
                  ]
                : h.buffs,
            }
          : h
      );
      logs.push(
        `❄️ ${actor.name} ใช้ [${skill.name}] กางเกราะ +${shieldVal} และสะท้อน [หนาวเย็น] ใส่ผู้โจมตี!`
      );
      lastFx = { ...lastFx, kind: 'buff', valueText: `เกราะ +${shieldVal}` };
    } else if (scaled.tauntTurns) {
      const self = heroes.find((h) => h.id === actor.id);
      if (self) {
        const buffed: CombatUnit = {
          ...self,
          aura: skill.cleanseSelfAura ? null : self.aura,
          buffs: [
            ...self.buffs,
            {
              id: makeId('buff', rng),
              label: 'ยั่วยุ',
              turns: scaled.tauntTurns,
              taunt: true,
              protFlat: scaled.buff?.protFlat,
            },
          ],
        };
        heroes = heroes.map((h) => (h.id === actor.id ? buffed : h));
        logs.push(
          `🛡️ ${actor.name} ใช้ [${skill.name} LV.${skillLv}] ยั่วยุ +${scaled.buff?.protFlat ?? 20}% PROT${
            skill.cleanseSelfAura ? ' + ล้างออร่าบนตนเอง' : ''
          } (${scaled.tauntTurns} เทิร์น)!`
        );
      }
      lastFx = { ...lastFx, kind: 'buff', valueText: `ยั่วยุ +${scaled.buff?.protFlat ?? 20}% PROT` };
    } else if (scaled.guardAllyTurns && targetIds[0]) {
      const tId = targetIds[0];
      const maxGuards = hasAscNode(actor, 'aw_twin_guard') ? 2 : 1;
      // Enforce max active guards by this hero
      const currentlyGuarded = heroes.filter((h) =>
        h.buffs.some((b) => b.guardedByHeroId === actor.id)
      );
      if (currentlyGuarded.length >= maxGuards && !currentlyGuarded.some((h) => h.id === tId)) {
        const dropId = currentlyGuarded[0].id;
        heroes = heroes.map((h) =>
          h.id === dropId
            ? { ...h, buffs: h.buffs.filter((b) => b.guardedByHeroId !== actor.id) }
            : h
        );
      }

      const sanctuaryRes = hasAscNode(actor, 'aw_sanctuary_aura') ? 18 : undefined;
      heroes = heroes.map((h) => {
        if (h.id === tId) {
          return {
            ...h,
            buffs: [
              ...h.buffs.filter((b) => b.guardedByHeroId !== actor.id),
              {
                id: makeId('guard', rng),
                label: `คุ้มครองโดย ${actor.name}`,
                turns: scaled.guardAllyTurns!,
                guardedByHeroId: actor.id,
                allResFlat: sanctuaryRes,
              },
            ],
          };
        }
        if (h.id === actor.id && scaled.guardSelfProtFlat > 0) {
          return {
            ...h,
            buffs: [
              ...h.buffs,
              {
                id: makeId('guardprot', rng),
                label: 'โล่คุ้มครอง',
                turns: scaled.guardAllyTurns!,
                protFlat: scaled.guardSelfProtFlat,
              },
            ],
          };
        }
        return h;
      });
      if (skill.selfForward) {
        heroes = moveUnitForward(heroes, actor.id, skill.selfForward);
      }
      const guarded = heroes.find((h) => h.id === tId);
      logs.push(
        `🛡️ ${actor.name} เข้าคุ้มครอง ${guarded?.name ?? 'เพื่อน'} (${scaled.guardAllyTurns} เทิร์น)${
          maxGuards === 2 ? ' [โล่เชื่อมสองวิญญาณ]' : ''
        }!`
      );
      lastFx = { ...lastFx, kind: 'buff', valueText: 'Guard' };
    } else if (scaled.buff) {
      for (const tId of targetIds) {
        const applyBuffTo = (id: string, scale = 1.0) => {
          heroes = heroes.map((h) =>
            h.id === id
              ? {
                  ...h,
                  buffs: [
                    ...h.buffs,
                    {
                      id: makeId('buff', rng),
                      label: scale < 1 ? `${skill.name} (สะท้อน)` : skill.name,
                      turns: scaled.buff!.turns,
                      atkPct: scaled.buff!.atkPct ? Math.round(scaled.buff!.atkPct * scale) : undefined,
                      protFlat: scaled.buff!.protFlat ? Math.round(scaled.buff!.protFlat * scale) : undefined,
                      accFlat: scaled.buff!.accFlat ? Math.round(scaled.buff!.accFlat * scale) : undefined,
                      critRateFlat: scaled.buff!.critRateFlat
                        ? Math.round(scaled.buff!.critRateFlat * scale)
                        : undefined,
                      critDmgFlat: scaled.buff!.critDmgFlat
                        ? Math.round(scaled.buff!.critDmgFlat * scale)
                        : undefined,
                      speedFlat: scaled.buff!.speedFlat
                        ? Math.max(1, Math.round(scaled.buff!.speedFlat * scale))
                        : undefined,
                      allResFlat: scaled.buff!.allResFlat
                        ? Math.round(scaled.buff!.allResFlat * scale)
                        : undefined,
                      healBonusPct: scaled.buff!.healBonusPct
                        ? Math.round(scaled.buff!.healBonusPct * scale)
                        : undefined,
                    },
                  ],
                }
              : h
          );
        };

        applyBuffTo(tId, 1.0);

        // Radiant Saint Echoing Benediction (50% single-target buff echo to adjacent ally)
        if (skill.targetScope === 'ally_single' && hasAscNode(actor, 'rs_echo_benediction')) {
          const mainTarget = heroes.find((h) => h.id === tId);
          const adj = mainTarget
            ? heroes.find((h) => !h.isDead && h.id !== tId && Math.abs(h.rank - mainTarget.rank) === 1)
            : undefined;
          if (adj) {
            applyBuffTo(adj.id, 0.5);
            logs.push(`✨ เสียงสวดสะท้อนข้างแถว! ส่งต่อบัฟ 50% ให้ ${adj.name}`);
          }
        }

        // Turn Conductor: pull target ally up to act IMMEDIATELY next in this round!
        if (skill.pullTurnNext && tId !== actor.id) {
          const idxInOrder = turnOrder.indexOf(tId);
          const nextSlot = state.activeUnitIndex + 1;
          if (idxInOrder > nextSlot) {
            turnOrder.splice(idxInOrder, 1);
            turnOrder.splice(nextSlot, 0, tId);
            const pulled = heroes.find((h) => h.id === tId);
            logs.push(`⏩ ${pulled?.name ?? 'เพื่อน'} ถูกดึงลำดับเทิร์นขึ้นมาออกทันทีเป็นคนถัดไป!`);
          }
        }
      }
      const targetName = heroes.find((h) => h.id === targetIds[0])?.name ?? 'เพื่อน';
      logs.push(`✨ ${actor.name} ใช้ [${skill.name} LV.${skillLv}] เสริมพลังให้ ${targetName}!`);
      lastFx = { ...lastFx, kind: 'buff', valueText: `+${scaled.buff.atkPct ?? 25}% ATK` };
    }
  }
  // ================= 6. OFFENSIVE SKILLS (6 Symmetric Reactions + All Class Mechanics!) =================
  else {
    // Expand Chain Lightning to hit adjacent enemies too
    let resolvedHits: { id: string; multScale: number }[] = targetIds.map((id) => ({
      id,
      multScale: 1.0,
    }));
    if (skill.chainAdjacent && targetIds[0]) {
      const mainEnemy = enemies.find((e) => e.id === targetIds[0] && !e.isDead);
      if (mainEnemy) {
        const adj = enemies.filter(
          (e) =>
            !e.isDead &&
            e.id !== mainEnemy.id &&
            Math.abs(e.rank - mainEnemy.rank) === 1
        );
        for (const a of adj) {
          resolvedHits.push({ id: a.id, multScale: 0.78 });
        }
      }
    }

    // Activate Riposte on self if skill grants Riposte
    if (scaled.riposteTurns) {
      heroes = heroes.map((h) =>
        h.id === actor.id ? { ...h, riposteTurns: scaled.riposteTurns } : h
      );
      logs.push(`🛡️ ${actor.name} ตั้งท่า [Riposte] นาน ${scaled.riposteTurns} เทิร์น!`);
    }

    let triggeredReactionId: ElementalReactionId | null = null;
    let reactionTriggeredAny = false;
    let critTriggeredAny = false;
    let hitAny = false;
    let maxDmgShown = 0;

    for (const hitSpec of resolvedHits) {
      const tId = hitSpec.id;
      const target = enemies.find((e) => e.id === tId);
      if (!target || target.isDead) continue;

      const tEff = getUnitEffectiveStats(target);
      const hitChance = calculateHitChance(scaled.accuracy, actorEff.acc, tEff.dodge);
      const hitRoll = rng() * 100;

      if (!options.guaranteedHit && hitRoll >= hitChance) {
        logs.push(`💨 ${target.name} หลบ [${skill.name}] ของ ${actor.name} ได้! (DODGE)`);
        continue;
      }

      hitAny = true;
      const effectiveElement: ElementType = skill.prismaticAutoReact
        ? pickPrismaticElement(target.aura?.element ?? null)
        : skill.element;

      const critChance = clamp(actorEff.critRate + scaled.critMod, 0, 100);
      const isCrit = rng() * 100 < critChance;
      if (isCrit) critTriggeredAny = true;

      let res = getElementResForUnit(tEff, effectiveElement);
      if (
        hasAscNode(actor, 'el_mastermind') &&
        effectiveElement !== 'physical' &&
        effectiveElement !== 'radiant'
      ) {
        res -= 20;
      }
      // Radiant Inquisitor: Inevitable Judgment (CRIT ignores positive enemy Elem Res!)
      if (isCrit && hasAscNode(actor, 'ri_inevitable') && res > 0) {
        res = 0;
      }

      const heroElemBonus = getElementBonusForUnit(actorEff, effectiveElement);
      const reaction = getElementalReaction(
        target.aura?.element ?? null,
        effectiveElement,
        actor.side,
        actorEff.reactionDmgPct
      );

      const variance = 0.94 + rng() * 0.12;
      const vulnerableMult =
        ((target.exposedTurns ?? 0) > 0 ? 1.2 : 1.0) *
        ((target.brandTurns ?? 0) > 0 ? 1.15 : 1.0);
      const vengeanceBonus =
        skill.vengeanceDamageBonusRatio && savedVengeanceDmg > 0
          ? Math.round(savedVengeanceDmg * skill.vengeanceDamageBonusRatio)
          : 0;

      const dmg =
        Math.round(
          calculateDamage(
            actorEff.atk * variance,
            scaledMult * hitSpec.multScale,
            tEff.prot,
            res,
            reaction.amplifyingMult,
            heroElemBonus + extraElemBonus,
            isCrit,
            actorEff.critDmg
          ) * vulnerableMult
        ) + vengeanceBonus;

      maxDmgShown = Math.max(maxDmgShown, dmg);

      // Aura update (respecting Elementalist Lingering Catalyst once/round & Arcane Bolt extend!)
      let nextAura = target.aura;
      if (reaction.triggered) {
        reactionTriggeredAny = true;
        triggeredReactionId = reaction.reactionId;
        const currentActorState = heroes.find((h) => h.id === actor.id);
        const canLinger =
          currentActorState &&
          hasAscNode(currentActorState, 'el_lingering_aura') &&
          currentActorState.lingeringAuraUsedRound !== state.round;
        if (canLinger) {
          heroes = heroes.map((h) =>
            h.id === actor.id ? { ...h, lingeringAuraUsedRound: state.round } : h
          );
          logs.push(`✨ สื่อนำออร่าคงค้าง! คงออร่าเดิมบน ${target.name} ไว้ให้เพื่อนปิดซ้ำ!`);
        } else {
          nextAura = null;
        }
      } else if (skill.extendAuraTurns && target.aura) {
        nextAura = { ...target.aura, turns: target.aura.turns + skill.extendAuraTurns };
      } else if (skill.applyAura || skill.prismaticAutoReact) {
        const auraToApply = skill.prismaticAutoReact
          ? (effectiveElement as ElementAura)
          : skill.applyAura;
        if (auraToApply) {
          nextAura = { element: auraToApply, turns: 2 };
        }
      }

      let nextBurn = target.burn;
      if (scaled.burnDotTurns && scaled.burnDotMultiplier) {
        const dotDmg = Math.max(
          2,
          Math.round(actorEff.atk * scaled.burnDotMultiplier * (1 + actorEff.fireDmgPct / 100))
        );
        nextBurn = { turns: scaled.burnDotTurns, damage: dotDmg, sourceName: skill.name };
      }

      let nextBuffs = target.buffs;
      if (skill.debuffEnemyAllRes && skill.debuffEnemyTurns) {
        nextBuffs = [
          ...nextBuffs,
          {
            id: makeId('resdebuff', rng),
            label: `ลดต้านธาตุ -${skill.debuffEnemyAllRes}%`,
            turns: skill.debuffEnemyTurns,
            allResFlat: -skill.debuffEnemyAllRes,
          },
        ];
      }
      if (
        hasAscNode(actor, 'ri_dispel_hubris') &&
        (effectiveElement === 'radiant' || effectiveElement === 'lightning')
      ) {
        nextBuffs = [
          ...nextBuffs,
          {
            id: makeId('hubris', rng),
            label: 'ลดเกราะ -10%',
            turns: 2,
            protFlat: -10,
          },
        ];
      }

      let targetAfter: CombatUnit = {
        ...target,
        aura: nextAura,
        burn: nextBurn,
        buffs: nextBuffs,
        exposedTurns: skill.applyExposedTurns
          ? Math.max(target.exposedTurns ?? 0, skill.applyExposedTurns)
          : 0, // Exposed consumed by hit unless re-applied
        brandTurns: skill.applyBrandTurns
          ? Math.max(target.brandTurns ?? 0, skill.applyBrandTurns)
          : target.brandTurns ?? 0,
      };

      const shieldMultOnDirect =
        hasAscNode(actor, 'ri_dispel_hubris') &&
        (effectiveElement === 'radiant' || effectiveElement === 'lightning')
          ? 2.0
          : 1.0;

      const reactPrefix = reaction.triggered
        ? reaction.amplifyingMult > 1
          ? `💥 ${reaction.labelTh} ${reaction.amplifyingMult}×! `
          : `💥 ${reaction.labelTh}! `
        : '';
      const prefix = `${reactPrefix}${isCrit ? `⚡ CRIT ${actorEff.critDmg}%! ` : ''}`;
      logs.push(`${prefix}${actor.name} ใช้ [${skill.name}] โจมตี ${target.name} ${dmg} ดาเมจ`);

      const dmgRes = applyDamageToUnit(targetAfter, dmg, rng, logs, {
        shieldDamageMult: shieldMultOnDirect,
      });
      targetAfter = dmgRes.unit;
      enemies = enemies.map((e) => (e.id === tId ? targetAfter : e));

      // Radiant Inquisitor: Atonement (20% of dmg dealt to a Branded enemy heals lowest-HP% ally!)
      if ((target.brandTurns ?? 0) > 0 || (skill.applyBrandTurns ?? 0) > 0) {
        const atonementHealer = heroes.find(
          (h) => !h.isDead && hasAscNode(h, 'ri_atonement')
        );
        if (atonementHealer) {
          const lowestAlly = [...heroes]
            .filter((h) => !h.isDead)
            .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
          if (lowestAlly) {
            const atoneHeal = Math.max(2, Math.round(dmg * 0.2));
            heroes = healHeroWithSaintRules(heroes, atonementHealer, lowestAlly.id, atoneHeal, logs);
            logs.push(`✨ ไถ่บาป (Atonement)! ฟื้นฟู ${lowestAlly.name} +${atoneHeal} HP`);
          }
        }
      }

      // ================= TRANSFORMATIVE / CONTROL REACTIONS =================
      if (reaction.triggered) {
        const canReactCrit = hasAscNode(actor, 'el_crit_reactions');
        const reactCrit = canReactCrit && rng() * 100 < actorEff.critRate;
        const reactCritMult = reactCrit ? actorEff.critDmg / 100 : 1.0;

        if (reaction.reactionId === 'freeze' && !targetAfter.isDead) {
          if (targetAfter.isBossOrMiniBoss) {
            enemies = enemies.map((e) =>
              e.id === tId
                ? {
                    ...e,
                    buffs: [
                      ...e.buffs,
                      { id: makeId('bfreeze', rng), label: 'หนาวหน่วง -4 SPD', turns: 2, speedFlat: -4 },
                    ],
                  }
                : e
            );
            logs.push(`❄️ แช่แข็งใส่บอส ${targetAfter.name}! แช่ไม่ได้แต่ลด SPD -4 นาน 2 เทิร์น`);
          } else if ((targetAfter.freezeImmuneTurns ?? 0) > 0) {
            logs.push(`❄️ ${targetAfter.name} กำลังต้านทานแช่แข็งชั่วคราว!`);
          } else {
            enemies = enemies.map((e) => (e.id === tId ? { ...e, frozenTurns: 1 } : e));
            logs.push(`❄️ ${targetAfter.name} ถูกแช่แข็ง! จะข้ามเทิร์นถัดไปและขยับแถวไม่ได้`);
          }
        } else if (reaction.reactionId === 'overload') {
          const fireResMult = computeGenshinResMultiplier(tEff.fireRes);
          const blastDmg = Math.max(
            2,
            Math.round(actorEff.atk * reaction.transformativeRatio * fireResMult * reactCritMult)
          );
          if (!targetAfter.isDead) {
            const oRes = applyDamageToUnit(targetAfter, blastDmg, rng, logs, {
              shieldDamageMult: reaction.shieldBreakMult,
            });
            targetAfter = oRes.unit;
            enemies = enemies.map((e) => (e.id === tId ? targetAfter : e));
          }
          logs.push(
            `🔥⚡ ระเบิดโอเวอร์โหลด ${blastDmg} ดาเมจ${reactCrit ? ' (CRIT!)' : ''} (ทลาย Shield 2.5×, ไม่แปะออร่าซ้ำ)`
          );
          // 50% splash to adjacent enemies
          const adjEnemies = enemies.filter(
            (e) => !e.isDead && e.id !== tId && Math.abs(e.rank - target.rank) === 1
          );
          for (const adj of adjEnemies) {
            const adjEff = getUnitEffectiveStats(adj);
            const splashDmg = Math.max(
              1,
              Math.round(
                actorEff.atk *
                  (reaction.transformativeRatio * 0.5) *
                  computeGenshinResMultiplier(adjEff.fireRes) *
                  reactCritMult
              )
            );
            const sRes = applyDamageToUnit(adj, splashDmg, rng, logs, {
              shieldDamageMult: reaction.shieldBreakMult,
            });
            enemies = enemies.map((e) => (e.id === adj.id ? sRes.unit : e));
          }
        } else if (reaction.reactionId === 'electro_charged') {
          const shockDot = Math.max(
            2,
            Math.round(actorEff.atk * 0.4 * (1 + actorEff.reactionDmgPct / 100))
          );
          if (!targetAfter.isDead) {
            const ecMainDmg = Math.max(
              2,
              Math.round(
                actorEff.atk *
                  reaction.transformativeRatio *
                  computeGenshinResMultiplier(tEff.lightningRes) *
                  reactCritMult
              )
            );
            const mRes = applyDamageToUnit(
              {
                ...targetAfter,
                shock: { turns: 2, damage: shockDot, sourceName: 'ชาร์จไฟฟ้า' },
              },
              ecMainDmg,
              rng,
              logs
            );
            targetAfter = mRes.unit;
            enemies = enemies.map((e) => (e.id === tId ? targetAfter : e));
          }
          // Chain to adjacent AND all wet enemies (without clearing their wet aura!)
          const chainTargets = enemies.filter(
            (e) =>
              !e.isDead &&
              e.id !== tId &&
              (Math.abs(e.rank - target.rank) === 1 || e.aura?.element === 'water')
          );
          for (const ct of chainTargets) {
            const ctEff = getUnitEffectiveStats(ct);
            const chainDmg = Math.max(
              2,
              Math.round(
                actorEff.atk *
                  reaction.transformativeRatio *
                  computeGenshinResMultiplier(ctEff.lightningRes) *
                  reactCritMult
              )
            );
            const cRes = applyDamageToUnit(ct, chainDmg, rng, logs);
            enemies = enemies.map((e) => (e.id === ct.id ? cRes.unit : e));
          }
          logs.push(
            `💧⚡ ชาร์จไฟฟ้า! ชิ่งสายฟ้า ${chainTargets.length} เป้าหมาย + แปะช็อต ${shockDot}/เทิร์น (2 เทิร์น)`
          );
        } else if (reaction.reactionId === 'superconduct') {
          const scDmg = Math.max(
            2,
            Math.round(
              actorEff.atk *
                reaction.transformativeRatio *
                computeGenshinResMultiplier(tEff.iceRes) *
                reactCritMult
            )
          );
          if (!targetAfter.isDead) {
            const scRes = applyDamageToUnit(
              {
                ...targetAfter,
                buffs: [
                  ...targetAfter.buffs,
                  { id: makeId('scprot', rng), label: 'นำไฟฟ้ายิ่งยวด -30% PROT', turns: 2, protFlat: -30 },
                ],
              },
              scDmg,
              rng,
              logs
            );
            targetAfter = scRes.unit;
            enemies = enemies.map((e) => (e.id === tId ? targetAfter : e));
          }
          const adjEnemies = enemies.filter(
            (e) => !e.isDead && e.id !== tId && Math.abs(e.rank - target.rank) === 1
          );
          for (const adj of adjEnemies) {
            const adjEff = getUnitEffectiveStats(adj);
            const sDmg = Math.max(
              1,
              Math.round(
                actorEff.atk *
                  reaction.transformativeRatio *
                  computeGenshinResMultiplier(adjEff.iceRes) *
                  reactCritMult
              )
            );
            const aRes = applyDamageToUnit(adj, sDmg, rng, logs);
            enemies = enemies.map((e) => (e.id === adj.id ? aRes.unit : e));
          }
          logs.push(`❄️⚡ นำไฟฟ้ายิ่งยวด! ระเบิดเย็น ${scDmg} + ลดเกราะ PROT -30% (2 เทิร์น)`);
        }
      }

      // Push or Pull + Dreadnought Bleed Synergy!
      if (!targetAfter.isDead && (skill.push || skill.pull) && targetAfter.size < 2 && (targetAfter.frozenTurns ?? 0) <= 0) {
        const chance = clamp(((skill.push ? skill.pushChance : skill.pullChance) ?? 1.0) * 100, 0, 100);
        if (rng() * 100 < chance) {
          const beforeRank = targetAfter.rank;
          enemies = skill.push
            ? pushUnitBack(enemies, tId, skill.push)
            : moveUnitForward(enemies, tId, skill.pull ?? 1);
          const movedUnit = enemies.find((e) => e.id === tId);
          if (movedUnit && movedUnit.rank !== beforeRank) {
            logs.push(
              `↔️ ${movedUnit.name} ถูก${skill.push ? 'ผลักถอย' : 'ดึงมา'}อยู่ Rank ${movedUnit.rank}!`
            );
            // If Dreadnought Bleed Bastion or target is already bleeding -> rupture bleed 2x!
            if (movedUnit.bleed) {
              const ruptureDmg = movedUnit.bleed.damage * 2;
              logs.push(`🩸 แผลเลือดไหลฉีกขาดจากการขยับแถว! ${movedUnit.name} โดน ${ruptureDmg} ดาเมจ!`);
              const rRes = applyDamageToUnit(movedUnit, ruptureDmg, rng, logs);
              enemies = enemies.map((e) => (e.id === tId ? rRes.unit : e));
            } else if (hasAscNode(actor, 'vd_bleed_bastion')) {
              const bleedDmg = Math.max(3, Math.round(actorEff.atk * 0.35));
              enemies = enemies.map((e) =>
                e.id === tId
                  ? { ...e, bleed: { turns: 2, damage: bleedDmg, sourceName: actor.name } }
                  : e
              );
            }
          }
        }
      }
    }

    // Solar Judgment Ultimate extra: Brand all enemies + Team Heal 115% ATK!
    if (skill.id === 'solar_judgment') {
      enemies = enemies.map((e) => (e.isDead ? e : { ...e, brandTurns: Math.max(e.brandTurns ?? 0, 3) }));
      const solarHeal = Math.max(4, Math.round(actorEff.atk * 1.15 * (1 + actorEff.healBonusPct / 100)));
      for (const h of heroes.filter((u) => !u.isDead)) {
        heroes = healHeroWithSaintRules(heroes, actor, h.id, solarHeal, logs);
      }
      logs.push(`☀️ หอกสุริยะลงทัณฑ์แปะ [ตราพิพากษา] ทั้งสนามและฟื้นฟูทีม +${solarHeal} HP!`);
    }

    // Purifying Stream passive: Soothing Mist (heal lowest-HP% living ally 30% ATK)
    if (hitAny && skill.healLowestAllyRatio) {
      const lowest = [...heroes]
        .filter((h) => !h.isDead)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (lowest) {
        const mistHeal = Math.max(
          2,
          Math.round(actorEff.atk * skill.healLowestAllyRatio * (1 + actorEff.healBonusPct / 100))
        );
        heroes = healHeroWithSaintRules(heroes, actor, lowest.id, mistHeal, logs);
        logs.push(`💧 ละอองน้ำชำระล้างฟื้นฟู ${lowest.name} +${mistHeal} HP`);
      }
    }

    // Post-Reaction Bonuses (Ultimate Gauge + Elementalist Arcane Aegis & Prismatic Flow!)
    if ((reactionTriggeredAny || critTriggeredAny) && skill.kind !== 'ultimate') {
      const bonusUlt = (reactionTriggeredAny ? 15 : 0) + (critTriggeredAny ? 10 : 0);
      heroes = heroes.map((h) =>
        h.id === actor.id
          ? { ...h, ultimateGauge: addUltimateGaugeIfUnlocked(h, bonusUlt) }
          : h
      );
      if (reactionTriggeredAny && hasUnlockedUltimate(actor)) {
        logs.push(`⚡ ${actor.name} ได้รับโบนัส Ultimate +15% จากการปิดคอมโบธาตุ!`);
      }
    }

    if (reactionTriggeredAny) {
      if (hasAscNode(actor, 'el_arcane_aegis')) {
        const aegisShield = Math.round(actor.maxHp * 0.18);
        heroes = heroes.map((h) =>
          h.id === actor.id ? { ...h, shield: h.shield + aegisShield } : h
        );
        logs.push(`🛡️ ม่านมานาปกป้อง! ${actor.name} ได้รับเกราะ +${aegisShield}`);
      }
      if (hasAscNode(actor, 'el_prismatic_flow')) {
        heroes = heroes.map((h) => {
          if (h.id !== actor.id) return h;
          const reduced: Record<string, number> = {};
          for (const [k, v] of Object.entries(h.cooldowns)) {
            reduced[k] = Math.max(0, v - 1);
          }
          return { ...h, cooldowns: reduced };
        });
      }
    }

    enemies = compressRanks(enemies);
    const fxKind: CombatEventFX['kind'] = !hitAny
      ? 'dodge'
      : triggeredReactionId
        ? triggeredReactionId
        : critTriggeredAny
          ? 'crit'
          : 'hit';
    const fxText = !hitAny
      ? 'DODGE!'
      : triggeredReactionId === 'vaporize'
        ? `ระเหย! -${maxDmgShown}`
        : triggeredReactionId === 'melt'
          ? `ละลาย 2×! -${maxDmgShown}`
          : triggeredReactionId === 'freeze'
            ? `แช่แข็ง! -${maxDmgShown}`
            : triggeredReactionId === 'overload'
              ? `โอเวอร์โหลด! -${maxDmgShown}`
              : triggeredReactionId === 'electro_charged'
                ? `ชาร์จไฟฟ้า! -${maxDmgShown}`
                : triggeredReactionId === 'superconduct'
                  ? `ลดเกราะ! -${maxDmgShown}`
                  : critTriggeredAny
                    ? `CRIT! -${maxDmgShown}`
                    : `-${maxDmgShown}`;

    lastFx = {
      ...lastFx,
      kind: fxKind,
      valueText: fxText,
    };
  }

  // Trigger Summon Layer actions for the acting hero (unless they just summoned this turn? Let summons act right away so it feels super responsive!)
  if (actor.side === 'hero' && !skill.detonateSummon && summons.length > 0) {
    const sumRes = runOwnerSummonActions(enemies, summons, actor.sourceId, rng, logs);
    enemies = sumRes.enemies;
    summons = sumRes.summons;
  }

  const nextState: CombatState = {
    ...state,
    heroes: compressRanks(heroes),
    enemies: compressRanks(enemies),
    summons,
    turnOrder,
    logs: logs.slice(-40),
    lastFx,
  };

  return advanceTurn(nextState, rng);
}

export function applyMoveAction(
  state: CombatState,
  actorId: string,
  direction: 'forward' | 'back',
  rng: RngFn = defaultRng
): CombatState {
  if (state.status !== 'ongoing') return state;
  const actor = state.heroes.find((h) => h.id === actorId);
  if (!actor || actor.isDead) return state;

  const updatedHeroes =
    direction === 'forward'
      ? moveUnitForward(state.heroes, actorId, 1)
      : pushUnitBack(state.heroes, actorId, 1);

  const newRank = updatedHeroes.find((h) => h.id === actorId)?.rank ?? actor.rank;
  const logs = [...state.logs, `👣 ${actor.name} ขยับตำแหน่งไปยัง Rank ${newRank}`].slice(-40);

  return advanceTurn(
    {
      ...state,
      heroes: updatedHeroes,
      logs,
      lastFx: {
        id: makeId('fx', rng),
        actorId,
        targetIds: [actorId],
        kind: 'push',
        element: 'physical',
        valueText: `Rank ${newRank}`,
      },
    },
    rng
  );
}

export function applyPassAction(
  state: CombatState,
  actorId: string,
  rng: RngFn = defaultRng
): CombatState {
  if (state.status !== 'ongoing') return state;
  const actor = state.heroes.find((h) => h.id === actorId);
  if (!actor || actor.isDead) return state;

  const logs = [...state.logs, `⏭ ${actor.name} ตั้งหลักรอจังหวะ (ข้ามเทิร์น)`].slice(-40);
  return advanceTurn(
    {
      ...state,
      logs,
      lastFx: {
        id: makeId('fx', rng),
        actorId,
        targetIds: [actorId],
        kind: 'buff',
        element: 'physical',
        valueText: 'ตั้งหลัก',
      },
    },
    rng
  );
}

export function applyPotionInCombat(
  state: CombatState,
  targetHeroUnitId: string,
  rng: RngFn = defaultRng
): CombatState {
  const target = state.heroes.find((h) => h.id === targetHeroUnitId);
  if (!target || target.isDead) return state;

  const healAmt = Math.max(15, Math.round(target.maxHp * 0.45));
  const nextHp = clamp(target.hp + healAmt, 0, target.maxHp);
  const wasDD = target.isDeathsDoor;

  const heroes = state.heroes.map((h) =>
    h.id === targetHeroUnitId
      ? { ...h, hp: nextHp, isDeathsDoor: nextHp > 0 ? false : h.isDeathsDoor }
      : h
  );

  return {
    ...state,
    heroes,
    logs: [
      ...state.logs,
      `🧪 ใช้โพชันฟื้นฟูให้ ${target.name} +${healAmt} HP${wasDD ? " (หลุดจาก Death's Door!)" : ''}`,
    ].slice(-40),
    lastFx: {
      id: makeId('fx', rng),
      actorId: targetHeroUnitId,
      targetIds: [targetHeroUnitId],
      kind: 'heal',
      element: 'water',
      valueText: `+${healAmt}`,
    },
  };
}

export function applyResistPotionInCombat(
  state: CombatState,
  rng: RngFn = defaultRng
): CombatState {
  const livingHeroes = state.heroes.filter((h) => !h.isDead);
  if (livingHeroes.length === 0) return state;

  const resistBuff: StatusBuff = {
    id: 'buff_resist_potion',
    label: 'ยาต้านธาตุ',
    turns: 3,
    allResFlat: 30,
  };

  const heroes = state.heroes.map((h) => {
    if (h.isDead) return h;
    const filteredBuffs = h.buffs.filter((b) => b.id !== 'buff_resist_potion');
    return {
      ...h,
      buffs: [...filteredBuffs, { ...resistBuff }],
    };
  });

  return {
    ...state,
    heroes,
    logs: [
      ...state.logs,
      '🛡️ ใช้ยาต้านธาตุ! ทั้งทีมได้รับ +30% ต้านทานทั้ง 4 ธาตุ (3 เทิร์น)',
    ].slice(-40),
    lastFx: {
      id: makeId('fx', rng),
      actorId: livingHeroes[0].id,
      targetIds: livingHeroes.map((h) => h.id),
      kind: 'buff',
      element: 'water',
      valueText: '+30% ต้านธาตุ',
    },
  };
}

export function executeEnemyTurn(state: CombatState, rng: RngFn = defaultRng): CombatState {
  if (state.status !== 'ongoing') return state;
  const enemy = getActiveUnit(state);
  if (!enemy || enemy.side !== 'enemy' || enemy.isDead) return state;

  const def = enemy.monsterId ? MONSTERS[enemy.monsterId] : undefined;
  const logs = [...state.logs];
  let heroes = [...state.heroes];
  let enemies = [...state.enemies];
  let summons = [...(state.summons ?? [])];

  const usableSkills: MonsterSkillDef[] = (def?.skills ?? []).filter((s) =>
    unitMatchesAnyRank(enemy, s.launchRanks)
  );

  const livingHeroes = heroes.filter((h) => !h.isDead).sort((a, b) => a.rank - b.rank);
  if (livingHeroes.length === 0) {
    return { ...state, status: 'defeat' };
  }

  if (usableSkills.length === 0) {
    const firstSkill = def?.skills[0];
    const wantsBackRank = firstSkill && Math.min(...firstSkill.launchRanks) > enemy.rank;
    const livingEnemies = enemies.filter((e) => !e.isDead);
    if (wantsBackRank && livingEnemies.length > 1) {
      enemies = pushUnitBack(enemies, enemy.id, 1);
      logs.push(`👣 ${enemy.name} ถอยกลับสู่แนวหลังเพื่อตั้งหลัก`);
      return advanceTurn({ ...state, enemies, logs: logs.slice(-40) }, rng);
    }
    if (!wantsBackRank && enemy.rank > 1) {
      enemies = moveUnitForward(enemies, enemy.id, 1);
      logs.push(`👣 ${enemy.name} ขยับเข้าใกล้แนวหน้า`);
      return advanceTurn({ ...state, enemies, logs: logs.slice(-40) }, rng);
    }
    const eEff = getUnitEffectiveStats(enemy);
    const target = livingHeroes[0];
    const tEff = getUnitEffectiveStats(target);
    const dmg = calculateDamage(eEff.atk, 0.75, tEff.prot, 0, 1.0);
    logs.push(`⚔️ ${enemy.name} ใช้ [โจมตีฉุกเฉิน] ใส่ ${target.name} ${dmg} ดาเมจ`);
    const resDmg = applyDamageToUnit(target, dmg, rng, logs, { allHeroes: heroes });
    heroes = compressRanks(heroes.map((h) => (h.id === target.id ? resDmg.unit : h)));
    return advanceTurn(
      {
        ...state,
        heroes,
        logs: logs.slice(-40),
        lastFx: {
          id: makeId('fx', rng),
          actorId: enemy.id,
          targetIds: [target.id],
          kind: resDmg.died ? 'death' : resDmg.triggeredDeathsDoor ? 'deaths_door' : 'hit',
          element: 'physical',
          valueText: `-${dmg}`,
        },
      },
      rng
    );
  }

  let skill: MonsterSkillDef | undefined = usableSkills.find((s) => {
    if (s.targetScope === 'self' || s.element === 'physical') return false;
    const allowed = s.targetRanks ?? [1, 2, 3, 4];
    const inRange = livingHeroes.filter((h) => unitMatchesAnyRank(h, allowed));
    const pool = inRange.length > 0 ? inRange : livingHeroes;
    return pool.some((h) => getElementalReaction(h.aura?.element ?? null, s.element, 'enemy').triggered);
  });
  if (!skill) {
    skill = pickRandom(usableSkills, rng);
  }
  const eEff = getUnitEffectiveStats(enemy);

  if (skill.targetScope === 'self') {
    enemies = enemies.map((e) =>
      e.id === enemy.id
        ? {
            ...e,
            buffs: [
              ...e.buffs,
              {
                id: makeId('ebuff', rng),
                label: skill!.name,
                turns: skill!.tauntTurns ?? 2,
                taunt: Boolean(skill!.tauntTurns),
                protFlat: skill!.protFlat,
              },
            ],
          }
        : e
    );
    logs.push(`🛡️ ${enemy.name} ใช้ [${skill.name}] เสริมเกราะ +${skill.protFlat ?? 15}% PROT!`);
    return advanceTurn(
      {
        ...state,
        enemies,
        logs: logs.slice(-40),
        lastFx: {
          id: makeId('fx', rng),
          actorId: enemy.id,
          targetIds: [enemy.id],
          kind: 'buff',
          element: 'physical',
          valueText: 'PROT+',
        },
      },
      rng
    );
  }

  const globalTaunters = livingHeroes.filter((h) => h.buffs.some((b) => b.taunt));

  let targetEntries: { hero: CombatUnit; wasGuarded: boolean }[] = [];
  if (skill.targetScope === 'enemy_all') {
    targetEntries = livingHeroes.map((h) => ({ hero: h, wasGuarded: false }));
  } else if (skill.targetScope === 'enemy_pair') {
    if (globalTaunters.length > 0) {
      const taunter = pickRandom(globalTaunters, rng);
      const tIdx = livingHeroes.findIndex((h) => h.id === taunter.id);
      const neighbor = livingHeroes[tIdx + 1] ?? livingHeroes[tIdx - 1];
      targetEntries = neighbor
        ? [
            { hero: taunter, wasGuarded: false },
            { hero: neighbor, wasGuarded: false },
          ]
        : [{ hero: taunter, wasGuarded: false }];
    } else {
      const allowed = skill.targetRanks ?? [1, 2];
      const inRange = livingHeroes.filter((h) => unitMatchesAnyRank(h, allowed));
      targetEntries = (inRange.length > 0 ? inRange : livingHeroes)
        .slice(0, 2)
        .map((h) => ({ hero: h, wasGuarded: false }));
    }
  } else {
    const allowed = skill.targetRanks ?? [1, 2, 3, 4];
    const inRange = livingHeroes.filter((h) => unitMatchesAnyRank(h, allowed));
    const pool = inRange.length > 0 ? inRange : livingHeroes;

    let chosen: CombatUnit;
    if (globalTaunters.length > 0) {
      chosen = pickRandom(globalTaunters, rng);
    } else {
      const reactTargets = pool.filter(
        (h) => getElementalReaction(h.aura?.element ?? null, skill!.element, 'enemy').triggered
      );
      if (reactTargets.length > 0) {
        chosen = reactTargets[0];
      } else if (rng() < 0.65) {
        chosen = [...pool].sort((a, b) => a.hp - b.hp)[0];
      } else {
        chosen = pickRandom(pool, rng);
      }
    }

    let wasGuarded = false;
    const guardBuff = chosen.buffs.find((b) => b.guardedByHeroId);
    if (guardBuff?.guardedByHeroId) {
      const guardian = livingHeroes.find((h) => h.id === guardBuff.guardedByHeroId);
      if (guardian) {
        logs.push(`🛡️ ${guardian.name} พุ่งมารับดาเมจแทน ${chosen.name}!`);
        chosen = guardian;
        wasGuarded = true;
      }
    }
    targetEntries = [{ hero: chosen, wasGuarded }];
  }

  let maxDmg = 0;
  let reacted = false;
  let critAny = false;
  let hitAny = false;
  let anyDied = false;
  let anyDD = false;

  for (const entry of targetEntries) {
    const currentT = heroes.find((h) => h.id === entry.hero.id);
    if (!currentT || currentT.isDead) continue;

    const tEff = getUnitEffectiveStats(currentT);
    const hitChance = calculateHitChance(skill.accuracy, eEff.acc, tEff.dodge);
    if (rng() * 100 >= hitChance) {
      logs.push(`💨 ${currentT.name} หลบ [${skill.name}] ของ ${enemy.name} ได้! (DODGE)`);
      continue;
    }

    hitAny = true;
    const res = getElementResForUnit(tEff, skill.element);
    const reaction = getElementalReaction(currentT.aura?.element ?? null, skill.element, 'enemy', 0);
    const isCrit = rng() * 100 < clamp(eEff.critRate + (skill.critMod ?? 0), 0, 100);
    if (isCrit) critAny = true;

    const variance = 0.94 + rng() * 0.12;
    let dmg = calculateDamage(
      eEff.atk * variance,
      skill.multiplier,
      tEff.prot,
      res,
      reaction.amplifyingMult,
      0,
      isCrit,
      eEff.critDmg
    );

    // Aegis Warden Twin Aegis: -20% damage when guarding an ally
    if (entry.wasGuarded && hasAscNode(currentT, 'aw_twin_guard')) {
      dmg = Math.max(1, Math.round(dmg * 0.8));
    }

    // Aegis Warden Sanctuary Aura: -20% elemental dmg while shielded
    if (currentT.shield > 0 && skill.element !== 'physical' && hasAscNode(currentT, 'aw_sanctuary_aura')) {
      dmg = Math.max(1, Math.round(dmg * 0.8));
    }

    // Summoner Ember Golem 30% Frontline Soak OR Soul Link Ward 35% transfer!
    const golem = summons.find((s) => s.kind === 'ember_golem' && s.hp > 0);
    const ownerSummon = summons.find((s) => s.ownerHeroId === currentT.sourceId && s.hp > 0);
    if (ownerSummon && hasAscNode(currentT, 'su_soul_ward')) {
      const transferred = Math.max(1, Math.round(dmg * 0.35));
      const absorbed = Math.min(ownerSummon.hp, transferred);
      dmg = Math.max(1, dmg - absorbed);
      summons = summons
        .map((s) => (s.id === ownerSummon.id ? { ...s, hp: s.hp - absorbed } : s))
        .filter((s) => s.hp > 0);
      logs.push(`🔮 โล่วิญญาณรับเคราะห์! [${ownerSummon.name}] รับดาเมจแทน ${currentT.name} ${absorbed} หน่วย`);
    } else if (golem && currentT.rank <= 2 && golem.soakFrontlinePct) {
      const soaked = Math.min(golem.hp, Math.max(1, Math.round(dmg * golem.soakFrontlinePct)));
      dmg = Math.max(1, dmg - soaked);
      summons = summons
        .map((s) => (s.id === golem.id ? { ...s, hp: s.hp - soaked } : s))
        .filter((s) => s.hp > 0);
      logs.push(`🔥 โกเลมศิลาเพลิงช่วยรับดาเมจแนวหน้า ${soaked} หน่วย!`);
    }

    maxDmg = Math.max(maxDmg, dmg);

    let nextAura = currentT.aura;
    if (reaction.triggered) {
      nextAura = null;
      reacted = true;
    } else if (skill.applyAura) {
      nextAura = { element: skill.applyAura, turns: 2 };
    }

    logs.push(
      `${reaction.triggered ? `💥 ศัตรูปิดคอมโบ${reaction.labelTh}! ` : ''}${
        isCrit ? `⚡ CRIT ${eEff.critDmg}%! ` : ''
      }${enemy.name} ใช้ [${skill.name}] ใส่ ${currentT.name} ${dmg} ดาเมจ`
    );

    const resDmg = applyDamageToUnit({ ...currentT, aura: nextAura }, dmg, rng, logs, {
      shieldDamageMult: reaction.shieldBreakMult,
      allHeroes: heroes,
    });
    if (resDmg.died) anyDied = true;
    if (resDmg.triggeredDeathsDoor) anyDD = true;
    heroes = heroes.map((h) => (h.id === currentT.id ? resDmg.unit : h));

    if (resDmg.savedBySaintId) {
      heroes = heroes.map((h) => (h.id === resDmg.savedBySaintId ? { ...h, saintWardUsed: true } : h));
    }
    if (resDmg.savedByAegisId) {
      heroes = heroes.map((h) => (h.id === resDmg.savedByAegisId ? { ...h, aegisOathUsed: true } : h));
    }

    // Apply Freeze to hero if enemy triggered Freeze & hero not immune
    if (reaction.reactionId === 'freeze' && !resDmg.unit.isDead && (resDmg.unit.freezeImmuneTurns ?? 0) <= 0) {
      heroes = heroes.map((h) => (h.id === currentT.id ? { ...h, frozenTurns: 1 } : h));
      logs.push(`❄️ ${currentT.name} ถูกแช่แข็งข้าม 1 เทิร์น!`);
    }

    // ================= REACTIVE TANK MECHANICS (Reflect Ice, Molten Thorns, Riposte!) =================
    const currentEnemyObj = enemies.find((e) => e.id === enemy.id);
    if (!resDmg.unit.isDead && currentEnemyObj && !currentEnemyObj.isDead) {
      // 1. Frost Bulwark OR Aegis Warden Permafrost Ward -> apply [ice] aura to attacker!
      const shouldReflectIce =
        resDmg.unit.buffs.some((b) => b.reflectIce) ||
        (entry.wasGuarded && hasAscNode(resDmg.unit, 'aw_permafrost'));
      if (shouldReflectIce) {
        enemies = enemies.map((e) =>
          e.id === enemy.id ? { ...e, aura: { element: 'ice', turns: 2 } } : e
        );
        logs.push(`❄️ โล่เหมันต์สะท้อน! ${enemy.name} ติดสถานะ [หนาวเย็น]`);
      }

      // 2. Vengeance Dreadnought Molten Retaliation (12% Max HP Fire Thorns)
      if (hasAscNode(resDmg.unit, 'vd_molten_thorns')) {
        const thornsDmg = Math.max(3, Math.round(resDmg.unit.maxHp * 0.12));
        const liveE = enemies.find((e) => e.id === enemy.id);
        if (liveE && !liveE.isDead) {
          logs.push(`🔥 หนามเหล็กหลอมสะท้อนใส่ ${liveE.name} ${thornsDmg} ดาเมจไฟ!`);
          const thRes = applyDamageToUnit(liveE, thornsDmg, rng, logs);
          enemies = enemies.map((e) => (e.id === liveE.id ? thRes.unit : e));
        }
      }

      // 3. Tank Riposte Counterattack!
      if ((resDmg.unit.riposteTurns ?? 0) > 0) {
        const ripEff = getUnitEffectiveStats(resDmg.unit);
        const ripMult = 0.85 * (hasAscNode(resDmg.unit, 'vd_unwavering_iron') ? 1.4 : 1.0);
        const isFirePair = hasAscNode(resDmg.unit, 'vd_cinder_spikes');
        const ripTargets = isFirePair
          ? enemies.filter((e) => !e.isDead && e.rank <= 2)
          : enemies.filter((e) => !e.isDead && e.id === enemy.id);

        for (const rt of ripTargets) {
          const rtEff = getUnitEffectiveStats(rt);
          const ripElem: ElementType = isFirePair ? 'fire' : 'physical';
          const ripReact = getElementalReaction(rt.aura?.element ?? null, ripElem, 'hero', ripEff.reactionDmgPct);
          const ripDmg = calculateDamage(
            ripEff.atk,
            ripMult,
            rtEff.prot,
            getElementResForUnit(rtEff, ripElem),
            ripReact.amplifyingMult,
            getElementBonusForUnit(ripEff, ripElem),
            false,
            ripEff.critDmg
          );
          const nextRtAura = isFirePair
            ? ripReact.triggered
              ? null
              : ({ element: 'fire', turns: 2 } as const)
            : rt.aura;
          const nextRtBleed = hasAscNode(resDmg.unit, 'vd_bleed_bastion')
            ? { turns: 2, damage: Math.max(3, Math.round(ripEff.atk * 0.35)), sourceName: resDmg.unit.name }
            : rt.bleed;

          logs.push(
            `⚔️ [Riposte!] ${resDmg.unit.name} ฟาดสวนกลับใส่ ${rt.name} ${ripDmg} ดาเมจ${
              ripReact.triggered ? ` · 💥 ${ripReact.labelTh}!` : ''
            }`
          );
          const rr = applyDamageToUnit(
            { ...rt, aura: nextRtAura, bleed: nextRtBleed },
            ripDmg,
            rng,
            logs,
            { shieldDamageMult: ripReact.shieldBreakMult }
          );
          enemies = enemies.map((e) => (e.id === rt.id ? rr.unit : e));
        }
      }
    }

    if (!resDmg.unit.isDead && skill.push) {
      const pushChance = clamp((skill.pushChance ?? 0.65) * 100, 0, 100);
      if (rng() * 100 < pushChance) {
        heroes = pushUnitBack(heroes, currentT.id, skill.push);
      }
    }
  }

  heroes = compressRanks(heroes);
  const lastFx: CombatEventFX = !hitAny
    ? {
        id: makeId('fx', rng),
        actorId: enemy.id,
        targetIds: targetEntries.map((t) => t.hero.id),
        kind: 'dodge',
        element: skill.element,
        valueText: 'DODGE!',
      }
    : {
        id: makeId('fx', rng),
        actorId: enemy.id,
        targetIds: targetEntries.map((t) => t.hero.id),
        kind: anyDied
          ? 'death'
          : anyDD
            ? 'deaths_door'
            : reacted
              ? 'vaporize'
              : critAny
                ? 'crit'
                : 'hit',
        element: skill.element,
        valueText: reacted
          ? `คอมโบ! -${maxDmg}`
          : critAny
            ? `CRIT! -${maxDmg}`
            : `-${maxDmg}`,
      };

  return advanceTurn(
    {
      ...state,
      heroes,
      enemies: compressRanks(enemies),
      summons,
      logs: logs.slice(-40),
      lastFx,
    },
    rng
  );
}
