import { MONSTERS } from '../../data/monsters';
import type { CombatState, CombatUnit } from '../../types/game';
import { getElementalReaction } from './math';

export interface EnemyIntent {
  icon: string;
  label: string;
  kind: 'attack' | 'element' | 'buff' | 'danger' | 'move';
  detail: string;
  skillName?: string;
}

function unitMatchesRankLocal(unit: CombatUnit, ranks: number[]): boolean {
  if (unit.isDead) return false;
  return ranks.some((r) => r >= unit.rank && r < unit.rank + unit.size);
}

/**
 * Predicts an enemy's likely next action for turn-based telegraphing (Intent badge).
 */
export function predictEnemyIntent(state: CombatState, enemy: CombatUnit): EnemyIntent {
  if (enemy.frozenTurns && enemy.frozenTurns > 0) {
    return {
      icon: '❄',
      label: 'ถูกแช่แข็ง',
      kind: 'buff',
      detail: 'เป้าหมายถูกแช่แข็ง จะเสียจังหวะในเทิร์นถัดไป',
    };
  }

  const def = enemy.monsterId ? MONSTERS[enemy.monsterId] : undefined;
  const usableSkills = (def?.skills ?? []).filter((s) =>
    unitMatchesRankLocal(enemy, s.launchRanks)
  );
  if (usableSkills.length === 0) {
    return {
      icon: '👣',
      label: 'จัดตำแหน่ง',
      kind: 'move',
      detail: 'อยู่นอกระยะสกิล จะขยับแถวเข้าหาตำแหน่งโจมตี',
    };
  }

  const livingHeroes = state.heroes.filter((h) => !h.isDead);
  const phaseFiltered = usableSkills.filter(
    (s) => s.sinPhaseOnly === undefined || s.sinPhaseOnly === (enemy.sinPhase ?? 0)
  );
  const candidates = phaseFiltered.length > 0 ? phaseFiltered : usableSkills;

  const reactionSkill = candidates.find((s) => {
    if (s.targetScope === 'self' || s.element === 'physical') return false;
    const allowed = s.targetRanks ?? [1, 2, 3, 4];
    const inRange = livingHeroes.filter((h) => unitMatchesRankLocal(h, allowed));
    const pool = inRange.length > 0 ? inRange : livingHeroes;
    return pool.some(
      (h) => getElementalReaction(h.aura?.element ?? null, s.element, 'enemy').triggered
    );
  });

  const chosen =
    reactionSkill ??
    candidates.find((s) => s.sinPhaseOnly !== undefined) ??
    [...candidates].sort((a, b) => (b.multiplier ?? 0) - (a.multiplier ?? 0))[0];

  if (reactionSkill) {
    return {
      icon: '💥',
      label: `ปิดคอมโบ: ${chosen.name}`,
      kind: 'danger',
      skillName: chosen.name,
      detail: `ระวัง! ศัตรูเล็งใช้ [${chosen.name}] ปิดคอมโบธาตุใส่สมาชิกที่ติดออร่า`,
    };
  }

  if (chosen.targetScope === 'self') {
    return {
      icon: '🛡',
      label: chosen.name,
      kind: 'buff',
      skillName: chosen.name,
      detail: `เตรียมเสริมเกราะ/บัฟด้วย [${chosen.name}]`,
    };
  }

  const isHeavy =
    chosen.sinPhaseOnly !== undefined ||
    chosen.targetScope === 'enemy_all' ||
    (chosen.multiplier ?? 1) >= 1.25;
  if (isHeavy) {
    return {
      icon: '⚠️',
      label: chosen.name,
      kind: 'danger',
      skillName: chosen.name,
      detail: `ท่าอันตราย! [${chosen.name}] (${chosen.targetScope === 'enemy_all' ? 'โจมตีทั้งทีม' : 'ดาเมจหนัก'}) — แนะนำกด Taunt / Guard / ยาต้านธาตุ`,
    };
  }

  if (chosen.element !== 'physical') {
    const elIcons: Record<string, string> = {
      fire: '🔥',
      water: '💧',
      ice: '❄️',
      lightning: '⚡',
      poison: '☠️',
      radiant: '✨',
    };
    return {
      icon: elIcons[chosen.element] ?? '✦',
      label: chosen.name,
      kind: 'element',
      skillName: chosen.name,
      detail: `เตรียมโจมตีธาตุด้วย [${chosen.name}]`,
    };
  }

  return {
    icon: '⚔️',
    label: chosen.name,
    kind: 'attack',
    skillName: chosen.name,
    detail: `เตรียมโจมตีกายภาพด้วย [${chosen.name}]`,
  };
}
