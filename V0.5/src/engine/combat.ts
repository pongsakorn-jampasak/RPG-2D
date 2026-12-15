import { MONSTERS } from '../data/monsters';
import { SKILLS } from '../data/skills';
import type {
  CombatEventFX,
  CombatState,
  CombatUnit,
  ElementType,
  Hero,
  MonsterDef,
  MonsterSkillDef,
  SkillDef,
} from '../types/game';
import { defaultRng, makeId, pickRandom, randInt, type RngFn } from './rng';
import { clamp, computeHeroStats, getSkillLevelMultiplier } from './stats';

export interface HeroRunSnapshot {
  hp: number;
  ultimateGauge: number;
  isDead: boolean;
  isDeathsDoor: boolean;
}

export function getUnitEffectiveStats(unit: CombatUnit): {
  atk: number;
  def: number;
  speed: number;
  fireRes: number;
  waterRes: number;
  deathblowRes: number;
} {
  let atkPct = 0;
  let defPct = 0;
  let speedFlat = 0;
  let allResFlat = 0;
  let deathblowResFlat = 0;

  for (const buff of unit.buffs) {
    atkPct += buff.atkPct ?? 0;
    defPct += buff.defPct ?? 0;
    speedFlat += buff.speedFlat ?? 0;
    allResFlat += buff.allResFlat ?? 0;
    deathblowResFlat += buff.deathblowResFlat ?? 0;
  }

  if (unit.isDeathsDoor) {
    atkPct -= 15;
    speedFlat -= 2;
  }

  return {
    atk: Math.max(1, Math.round(unit.atk * (1 + atkPct / 100))),
    def: Math.max(0, Math.round(unit.def * (1 + defPct / 100))),
    speed: Math.max(1, unit.speed + speedFlat),
    fireRes: clamp(unit.fireRes + allResFlat, -50, 75),
    waterRes: clamp(unit.waterRes + allResFlat, -50, 75),
    deathblowRes: clamp(
      unit.baseDeathblowRes + deathblowResFlat - unit.deathblowResPenalty,
      15,
      85
    ),
  };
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
      initiative: eff.speed + randInt(1, 6, rng),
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

    heroes.push({
      id: `hero_${hero.id}`,
      sourceId: hero.id,
      name: hero.name,
      side: 'hero',
      classId: hero.primaryClassId,
      rank: isDead ? 4 : rank,
      size: 1,
      hp: isDead ? 0 : hp,
      maxHp: stats.maxHp,
      shield: 0,
      atk: stats.atk,
      def: stats.def,
      speed: stats.speed,
      fireRes: stats.fireRes,
      waterRes: stats.waterRes,
      baseDeathblowRes: stats.deathblowRes,
      deathblowResPenalty: 0,
      isDeathsDoor,
      isDead,
      ultimateGauge: snap ? clamp(snap.ultimateGauge, 0, 100) : 0,
      cooldowns: {},
      aura: null,
      burn: null,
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
    const isFixedBoss = def.isBoss || def.isMiniBoss;
    const hpScale = isFixedBoss ? 1 : hpFloorScale;
    const statScale = isFixedBoss ? 1 : statFloorScale;
    const maxHp = Math.round(def.stats.maxHp * hpScale);

    enemies.push({
      id: makeId(`enemy_${mId}`, rng),
      sourceId: mId,
      name: def.name,
      side: 'enemy',
      monsterId: mId,
      rank: enemyRank,
      size: def.size,
      hp: maxHp,
      maxHp,
      shield: 0,
      atk: Math.round(def.stats.atk * statScale),
      def: Math.round(def.stats.def * statScale),
      speed: def.stats.speed,
      fireRes: def.stats.fireRes,
      waterRes: def.stats.waterRes,
      baseDeathblowRes: 0,
      deathblowResPenalty: 0,
      isDeathsDoor: false,
      isDead: false,
      ultimateGauge: 0,
      cooldowns: {},
      aura: null,
      burn: null,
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

export function calculateDamage(
  atk: number,
  skillMult: number,
  def: number,
  elemRes: number,
  vaporizeMult: number,
  extraElemBonusPct = 0
): number {
  const defMitigation = 100 / (100 + Math.max(0, def));
  const clampedRes = clamp(elemRes, -50, 75) / 100;
  const elemMultiplier = 1 - clampedRes;
  const buffMultiplier = 1 + extraElemBonusPct / 100;
  const raw = atk * skillMult * defMitigation * elemMultiplier * vaporizeMult * buffMultiplier;
  return Math.max(1, Math.round(raw));
}

export function getVaporizeMultiplier(
  existingAura: 'fire' | 'water' | null,
  attackElement: ElementType
): { triggered: boolean; multiplier: number } {
  if (!existingAura || attackElement === 'physical') {
    return { triggered: false, multiplier: 1.0 };
  }
  if (existingAura === 'water' && attackElement === 'fire') {
    return { triggered: true, multiplier: 1.5 };
  }
  if (existingAura === 'fire' && attackElement === 'water') {
    return { triggered: true, multiplier: 1.75 };
  }
  return { triggered: false, multiplier: 1.0 };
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
      if (skill.guardAllyTurns) {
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
  const skill = SKILLS[skillId];
  if (!skill) return { ok: false, reason: 'ไม่พบสกิล' };
  const lv = actor.skillLevels[skillId] ?? 0;
  if (lv <= 0) return { ok: false, reason: 'ยังไม่ปลดล็อกสกิลนี้' };
  if (!unitMatchesAnyRank(actor, skill.launchRanks)) {
    return { ok: false, reason: `ต้องยืน Rank ${skill.launchRanks.join(', ')}` };
  }
  const cd = actor.cooldowns[skillId] ?? 0;
  if (cd > 0) return { ok: false, reason: `ติด Cooldown ${cd} เทิร์น` };
  if (skill.kind === 'ultimate' && actor.ultimateGauge < 100) {
    return { ok: false, reason: `เกจ Ultimate ยังไม่ครบ 100% (${actor.ultimateGauge}%)` };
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
  logs: string[]
): { unit: CombatUnit; triggeredDeathsDoor: boolean; died: boolean } {
  let remaining = damage;
  let shield = target.shield;
  if (shield > 0) {
    const absorbed = Math.min(shield, remaining);
    shield -= absorbed;
    remaining -= absorbed;
  }

  let hp = target.hp;
  let isDeathsDoor = target.isDeathsDoor;
  let isDead = target.isDead;
  let deathblowResPenalty = target.deathblowResPenalty;
  let ultimateGauge = target.ultimateGauge;
  let triggeredDeathsDoor = false;
  let died = false;

  if (remaining > 0) {
    if (target.side === 'hero') {
      ultimateGauge = clamp(ultimateGauge + 15, 0, 100);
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
        hp = 0;
        isDeathsDoor = true;
        triggeredDeathsDoor = true;
        logs.push(`⚠️ ${target.name} เข้าสู่สถานะ DEATH'S DOOR! (โดนตีซ้ำเสี่ยงตายจริง)`);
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
    },
    triggeredDeathsDoor,
    died,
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

function checkCombatOutcome(
  heroes: CombatUnit[],
  enemies: CombatUnit[]
): 'ongoing' | 'victory' | 'defeat' {
  if (enemies.every((e) => e.isDead)) return 'victory';
  if (heroes.every((h) => h.isDead)) return 'defeat';
  return 'ongoing';
}

function processTurnStartForActiveUnit(state: CombatState, rng: RngFn): CombatState {
  if (state.status !== 'ongoing') return state;

  let heroes = state.heroes;
  let enemies = state.enemies;
  let turnOrder = state.turnOrder;
  let activeUnitIndex = state.activeUnitIndex;
  let round = state.round;
  const logs = [...state.logs];

  // Find next living unit (starting new round if needed)
  let safety = 0;
  while (safety < 20) {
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

    // Tick cooldowns (-1), buffs (-1), aura (-1)
    const nextCooldowns: Record<string, number> = {};
    for (const [k, v] of Object.entries(current.cooldowns)) {
      nextCooldowns[k] = Math.max(0, v - 1);
    }

    const nextBuffs = current.buffs
      .map((b) => ({ ...b, turns: b.turns - 1 }))
      .filter((b) => b.turns > 0);

    let nextAura = current.aura
      ? current.aura.turns - 1 > 0
        ? { ...current.aura, turns: current.aura.turns - 1 }
        : null
      : null;

    let updatedUnit: CombatUnit = {
      ...current,
      cooldowns: nextCooldowns,
      buffs: nextBuffs,
      aura: nextAura,
    };

    // Process Fire Wall burn DoT at start of unit's turn & refresh Fire aura
    if (updatedUnit.burn) {
      const burnDmg = updatedUnit.burn.damage;
      const burnRemaining = updatedUnit.burn.turns - 1;
      updatedUnit = {
        ...updatedUnit,
        aura: { element: 'fire', turns: 2 },
        burn: burnRemaining > 0 ? { ...updatedUnit.burn, turns: burnRemaining } : null,
      };
      logs.push(`🔥 ${updatedUnit.name} โดนเผาจากกำแพงไฟ ${burnDmg} ดาเมจ (คงสถานะ [ติดไฟ])`);
      const dmgRes = applyDamageToUnit(updatedUnit, burnDmg, rng, logs);
      updatedUnit = dmgRes.unit;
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
  options: { rng?: RngFn; elementBuffActive?: boolean } = {}
): CombatState {
  const rng = options.rng ?? defaultRng;
  const actor = findUnit(state, actorId);
  const skill = SKILLS[skillId];
  if (!actor || !skill || state.status !== 'ongoing') return state;

  const check = canUseSkill(state, actor, skillId);
  if (!check.ok) return state;

  let heroes = [...state.heroes];
  let enemies = [...state.enemies];
  const logs = [...state.logs];

  const actorEff = getUnitEffectiveStats(actor);
  const skillLv = actor.skillLevels[skillId] ?? 1;
  const scaledMult = getSkillLevelMultiplier(skill.multiplier, skillLv);
  const extraElemBonus =
    options.elementBuffActive && skill.element !== 'physical' ? 20 : 0;

  let ultGain = skill.kind === 'ultimate' ? 0 : 20;
  const nextUlt = skill.kind === 'ultimate' ? 0 : clamp(actor.ultimateGauge + ultGain, 0, 100);
  const nextCooldowns = { ...actor.cooldowns };
  if (skill.cooldown > 0) {
    nextCooldowns[skill.id] = skill.cooldown + 1; // decrements on next own turn
  }

  let updatedActor: CombatUnit = {
    ...actor,
    ultimateGauge: nextUlt,
    cooldowns: nextCooldowns,
  };

  let lists = updateUnitInLists(heroes, enemies, updatedActor);
  heroes = lists.heroes;
  enemies = lists.enemies;

  // Determine actual target list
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

  let lastFx: CombatEventFX = {
    id: makeId('fx', rng),
    actorId: actor.id,
    targetIds,
    kind: skill.isHeal ? 'heal' : skill.multiplier > 0 ? 'hit' : 'buff',
    element: skill.element,
  };

  // Non-damage utility/heal skills
  if (skill.isHeal) {
    const healAmount = Math.max(1, Math.round(actorEff.atk * scaledMult));
    for (const tId of targetIds) {
      const target = heroes.find((h) => h.id === tId);
      if (!target || target.isDead) continue;
      const wasDD = target.isDeathsDoor;
      const nextHp = clamp(target.hp + healAmount, 0, target.maxHp);
      const nextBuffs = skill.buff
        ? [
            ...target.buffs,
            {
              id: makeId('buff', rng),
              label: skill.name,
              turns: skill.buff.turns,
              allResFlat: skill.buff.allResFlat,
              atkPct: skill.buff.atkPct,
              speedFlat: skill.buff.speedFlat,
            },
          ]
        : target.buffs;

      const healed: CombatUnit = {
        ...target,
        hp: nextHp,
        isDeathsDoor: nextHp > 0 ? false : target.isDeathsDoor,
        aura: skill.cleanse ? null : target.aura,
        burn: skill.cleanse ? null : target.burn,
        buffs: nextBuffs,
      };
      heroes = heroes.map((h) => (h.id === tId ? healed : h));
      logs.push(
        `💚 ${actor.name} ใช้ [${skill.name}] ฟื้นฟู ${target.name} +${healAmount} HP${
          wasDD && nextHp > 0 ? " (หลุดจาก Death's Door!)" : ''
        }`
      );
    }
    lastFx = { ...lastFx, kind: 'heal', valueText: `+${healAmount}` };
  } else if (skill.multiplier === 0) {
    // Pure buff / taunt / guard / shield
    if (skill.shieldAllRatio) {
      const shieldVal = Math.round(actor.maxHp * skill.shieldAllRatio);
      heroes = heroes.map((h) => (h.isDead ? h : { ...h, shield: h.shield + shieldVal }));
      logs.push(`🛡️ ${actor.name} ใช้ [${skill.name}] มอบเกราะ +${shieldVal} ให้เพื่อนทั้งทีม!`);
      lastFx = { ...lastFx, kind: 'buff', valueText: `เกราะ +${shieldVal}` };
    } else if (skill.tauntTurns) {
      const self = heroes.find((h) => h.id === actor.id);
      if (self) {
        const buffed: CombatUnit = {
          ...self,
          buffs: [
            ...self.buffs,
            {
              id: makeId('buff', rng),
              label: 'ยั่วยุ',
              turns: skill.tauntTurns,
              taunt: true,
              defPct: skill.buff?.defPct,
              deathblowResFlat: skill.buff?.deathblowResFlat,
            },
          ],
        };
        heroes = heroes.map((h) => (h.id === actor.id ? buffed : h));
        logs.push(`🛡️ ${actor.name} ใช้ [${skill.name}] ยั่วยุศัตรู +30% DEF!`);
      }
      lastFx = { ...lastFx, kind: 'buff', valueText: 'Taunt +DEF' };
    } else if (skill.guardAllyTurns && targetIds[0]) {
      const tId = targetIds[0];
      heroes = heroes.map((h) =>
        h.id === tId
          ? {
              ...h,
              buffs: [
                ...h.buffs,
                {
                  id: makeId('guard', rng),
                  label: `คุ้มครองโดย ${actor.name}`,
                  turns: skill.guardAllyTurns!,
                  guardedByHeroId: actor.id,
                },
              ],
            }
          : h
      );
      if (skill.selfForward) {
        heroes = moveUnitForward(heroes, actor.id, skill.selfForward);
      }
      const guarded = heroes.find((h) => h.id === tId);
      logs.push(`🛡️ ${actor.name} เข้าคุ้มครอง ${guarded?.name ?? 'เพื่อน'} และขยับขึ้นแนวหน้า!`);
      lastFx = { ...lastFx, kind: 'buff', valueText: 'Guard' };
    } else if (skill.buff) {
      for (const tId of targetIds) {
        heroes = heroes.map((h) =>
          h.id === tId
            ? {
                ...h,
                buffs: [
                  ...h.buffs,
                  {
                    id: makeId('buff', rng),
                    label: skill.name,
                    turns: skill.buff!.turns,
                    atkPct: skill.buff!.atkPct,
                    defPct: skill.buff!.defPct,
                    speedFlat: skill.buff!.speedFlat,
                    allResFlat: skill.buff!.allResFlat,
                  },
                ],
              }
            : h
        );
      }
      const targetName = heroes.find((h) => h.id === targetIds[0])?.name ?? 'เพื่อน';
      logs.push(`✨ ${actor.name} ใช้ [${skill.name}] เสริมพลังให้ ${targetName}!`);
      lastFx = { ...lastFx, kind: 'buff', valueText: '+ATK +SPD' };
    }
  } else {
    // Offensive skill
    let vaporizeTriggeredAny = false;
    let maxDmgShown = 0;

    for (const tId of targetIds) {
      const target = enemies.find((e) => e.id === tId);
      if (!target || target.isDead) continue;

      const tEff = getUnitEffectiveStats(target);
      const res =
        skill.element === 'fire'
          ? tEff.fireRes
          : skill.element === 'water'
            ? tEff.waterRes
            : 0;

      const vaporize = getVaporizeMultiplier(target.aura?.element ?? null, skill.element);
      const dmg = calculateDamage(
        actorEff.atk,
        scaledMult,
        tEff.def,
        res,
        vaporize.multiplier,
        extraElemBonus
      );
      maxDmgShown = Math.max(maxDmgShown, dmg);

      let nextAura = target.aura;
      if (vaporize.triggered) {
        nextAura = null; // consume aura on reaction
        vaporizeTriggeredAny = true;
      } else if (skill.applyAura) {
        nextAura = { element: skill.applyAura, turns: 2 };
      }

      let nextBurn = target.burn;
      if (skill.burnDotTurns && skill.burnDotMultiplier) {
        const dotDmg = Math.max(2, Math.round(actorEff.atk * skill.burnDotMultiplier));
        nextBurn = { turns: skill.burnDotTurns, damage: dotDmg, sourceName: skill.name };
      }

      let targetAfter: CombatUnit = {
        ...target,
        aura: nextAura,
        burn: nextBurn,
      };

      logs.push(
        `${vaporize.triggered ? '💥 ระเหย (VAPORIZE ' + vaporize.multiplier + '×)! ' : ''}${
          actor.name
        } ใช้ [${skill.name}] โจมตี ${target.name} ${dmg} ดาเมจ`
      );

      const dmgRes = applyDamageToUnit(targetAfter, dmg, rng, logs);
      targetAfter = dmgRes.unit;
      enemies = enemies.map((e) => (e.id === tId ? targetAfter : e));

      // Push check
      if (!targetAfter.isDead && skill.push) {
        const chance = skill.pushChance ?? 1.0;
        if (rng() < chance) {
          const beforeRank = targetAfter.rank;
          enemies = pushUnitBack(enemies, tId, skill.push);
          const afterRank = enemies.find((e) => e.id === tId)?.rank ?? beforeRank;
          if (afterRank !== beforeRank) {
            logs.push(`↔️ ${targetAfter.name} ถูกผลักถอยไปอยู่ Rank ${afterRank}!`);
          }
        }
      }
    }

    // Bonus Ultimate +15% if Vaporize triggered
    if (vaporizeTriggeredAny && skill.kind !== 'ultimate') {
      heroes = heroes.map((h) =>
        h.id === actor.id
          ? { ...h, ultimateGauge: clamp(h.ultimateGauge + 15, 0, 100) }
          : h
      );
      logs.push(`⚡ ${actor.name} ได้รับโบนัส Ultimate +15% จากการปิดคอมโบระเหย!`);
    }

    enemies = compressRanks(enemies);
    lastFx = {
      ...lastFx,
      kind: vaporizeTriggeredAny ? 'vaporize' : 'hit',
      valueText: vaporizeTriggeredAny ? `ระเหย! -${maxDmgShown}` : `-${maxDmgShown}`,
    };
  }

  const nextState: CombatState = {
    ...state,
    heroes: compressRanks(heroes),
    enemies: compressRanks(enemies),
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
  const logs = [
    ...state.logs,
    `👣 ${actor.name} ขยับตำแหน่งไปยัง Rank ${newRank}`,
  ].slice(-40);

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

export function executeEnemyTurn(state: CombatState, rng: RngFn = defaultRng): CombatState {
  if (state.status !== 'ongoing') return state;
  const enemy = getActiveUnit(state);
  if (!enemy || enemy.side !== 'enemy' || enemy.isDead) return state;

  const def = enemy.monsterId ? MONSTERS[enemy.monsterId] : undefined;
  const logs = [...state.logs];
  let heroes = [...state.heroes];
  let enemies = [...state.enemies];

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
    // Lone out-of-rank enemy performs a desperation attack so combat never stalls
    const eEff = getUnitEffectiveStats(enemy);
    const target = livingHeroes[0];
    const tEff = getUnitEffectiveStats(target);
    const dmg = calculateDamage(eEff.atk, 0.75, tEff.def, 0, 1.0);
    logs.push(`⚔️ ${enemy.name} ใช้ [โจมตีฉุกเฉิน] ใส่ ${target.name} ${dmg} ดาเมจ`);
    const resDmg = applyDamageToUnit(target, dmg, rng, logs);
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

  // Smarter AI: prefer a skill that can trigger Vaporize on a living hero in range
  let skill: MonsterSkillDef | undefined = usableSkills.find((s) => {
    if (s.targetScope === 'self' || s.element === 'physical') return false;
    const allowed = s.targetRanks ?? [1, 2, 3, 4];
    const inRange = livingHeroes.filter((h) => unitMatchesAnyRank(h, allowed));
    const pool = inRange.length > 0 ? inRange : livingHeroes;
    return pool.some((h) => getVaporizeMultiplier(h.aura?.element ?? null, s.element).triggered);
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
                label: skill.name,
                turns: skill.tauntTurns ?? 2,
                taunt: Boolean(skill.tauntTurns),
                defPct: skill.defPct,
              },
            ],
          }
        : e
    );
    logs.push(`🛡️ ${enemy.name} ใช้ [${skill.name}] เสริมเกราะและยั่วยุ!`);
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
          valueText: 'DEF+',
        },
      },
      rng
    );
  }

  let targetHeroes: CombatUnit[] = [];
  if (skill.targetScope === 'enemy_all') {
    targetHeroes = livingHeroes;
  } else if (skill.targetScope === 'enemy_pair') {
    const allowed = skill.targetRanks ?? [1, 2];
    const inRange = livingHeroes.filter((h) => unitMatchesAnyRank(h, allowed));
    targetHeroes = (inRange.length > 0 ? inRange : livingHeroes).slice(0, 2);
  } else {
    const allowed = skill.targetRanks ?? [1, 2, 3, 4];
    const inRange = livingHeroes.filter((h) => unitMatchesAnyRank(h, allowed));
    const pool = inRange.length > 0 ? inRange : livingHeroes;
    const taunters = pool.filter((h) => h.buffs.some((b) => b.taunt));

    let chosen: CombatUnit;
    if (taunters.length > 0) {
      chosen = pickRandom(taunters, rng);
    } else {
      // Prioritize triggering Vaporize on an aura-primed hero first
      const vapTargets = pool.filter(
        (h) => getVaporizeMultiplier(h.aura?.element ?? null, skill.element).triggered
      );
      if (vapTargets.length > 0) {
        chosen = vapTargets[0];
      } else if (rng() < 0.65) {
        // Focus-fire lower-HP / vulnerable heroes if Tank is not taunting
        chosen = [...pool].sort((a, b) => a.hp - b.hp)[0];
      } else {
        chosen = pickRandom(pool, rng);
      }
    }

    // Redirect if guarded by a living Tank
    const guardBuff = chosen.buffs.find((b) => b.guardedByHeroId);
    if (guardBuff?.guardedByHeroId) {
      const guardian = livingHeroes.find((h) => h.id === guardBuff.guardedByHeroId);
      if (guardian) {
        logs.push(`🛡️ ${guardian.name} พุ่งมารับดาเมจแทน ${chosen.name}!`);
        chosen = guardian;
      }
    }
    targetHeroes = [chosen];
  }

  let maxDmg = 0;
  let vaporized = false;
  let anyDied = false;
  let anyDD = false;

  for (const t of targetHeroes) {
    const currentT = heroes.find((h) => h.id === t.id);
    if (!currentT || currentT.isDead) continue;

    const tEff = getUnitEffectiveStats(currentT);
    const res =
      skill.element === 'fire'
        ? tEff.fireRes
        : skill.element === 'water'
          ? tEff.waterRes
          : 0;
    const vap = getVaporizeMultiplier(currentT.aura?.element ?? null, skill.element);
    const dmg = calculateDamage(eEff.atk, skill.multiplier, tEff.def, res, vap.multiplier);
    maxDmg = Math.max(maxDmg, dmg);

    let nextAura = currentT.aura;
    if (vap.triggered) {
      nextAura = null;
      vaporized = true;
    } else if (skill.applyAura) {
      nextAura = { element: skill.applyAura, turns: 2 };
    }

    logs.push(
      `${vap.triggered ? '💥 ศัตรูปิดคอมโบระเหย! ' : ''}${enemy.name} ใช้ [${skill.name}] ใส่ ${
        currentT.name
      } ${dmg} ดาเมจ`
    );

    const resDmg = applyDamageToUnit({ ...currentT, aura: nextAura }, dmg, rng, logs);
    if (resDmg.died) anyDied = true;
    if (resDmg.triggeredDeathsDoor) anyDD = true;
    heroes = heroes.map((h) => (h.id === currentT.id ? resDmg.unit : h));

    if (!resDmg.unit.isDead && skill.push) {
      heroes = pushUnitBack(heroes, currentT.id, skill.push);
    }
  }

  heroes = compressRanks(heroes);
  const lastFx: CombatEventFX = {
    id: makeId('fx', rng),
    actorId: enemy.id,
    targetIds: targetHeroes.map((t) => t.id),
    kind: anyDied ? 'death' : anyDD ? 'deaths_door' : vaporized ? 'vaporize' : 'hit',
    element: skill.element,
    valueText: vaporized ? `ระเหย! -${maxDmg}` : `-${maxDmg}`,
  };

  return advanceTurn(
    {
      ...state,
      heroes,
      enemies: compressRanks(enemies),
      logs: logs.slice(-40),
      lastFx,
    },
    rng
  );
}
