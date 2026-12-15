import { describe, expect, it } from 'vitest';
import {
  applyMoveAction,
  applySkillAction,
  buildCombatState,
  calculateDamage,
  canUseSkill,
  executeEnemyTurn,
  getVaporizeMultiplier,
} from '../../src/engine/combat';
import { createSeededRng } from '../../src/engine/rng';
import { createHero } from '../../src/engine/town';

describe('4v4 Rank-Based Combat & Vaporize Elemental Combo', () => {
  it('computes Vaporize multipliers accurately (Water+Fire=1.5x, Fire+Water=1.75x)', () => {
    expect(getVaporizeMultiplier('water', 'fire')).toEqual({ triggered: true, multiplier: 1.5 });
    expect(getVaporizeMultiplier('fire', 'water')).toEqual({ triggered: true, multiplier: 1.75 });
    expect(getVaporizeMultiplier('fire', 'fire')).toEqual({ triggered: false, multiplier: 1.0 });
    expect(getVaporizeMultiplier('water', 'physical')).toEqual({ triggered: false, multiplier: 1.0 });

    const normalDmg = calculateDamage(40, 1.0, 10, 0, 1.0);
    const vapDmg = calculateDamage(40, 1.0, 10, 0, 1.75);
    expect(vapDmg).toBeGreaterThan(normalDmg);
  });

  it('enforces Launch Rank restrictions and allows Push / Move rank shifting', () => {
    const rng = createSeededRng(101);
    const tank = createHero('tank', 'Tank1', rng);
    const mage = createHero('mage', 'Mage1', rng);
    const healer = createHero('healer', 'Healer1', rng);
    const combat = buildCombatState(1, [tank, mage, healer], {}, ['goblin_fighter', 'ember_imp'], rng);

    // Healer at Rank 3 can use purifying_stream (Rank 3-4), Tank at Rank 1 cannot use Mage skills
    const tankUnit = combat.heroes.find((h) => h.name === 'Tank1')!;
    const mageUnit = combat.heroes.find((h) => h.name === 'Mage1')!;
    expect(canUseSkill(combat, tankUnit, 'shield_bash').ok).toBe(true);
    expect(canUseSkill(combat, mageUnit, 'water_ball').ok).toBe(true);

    // Move tank back from Rank 1 -> Rank 2
    const moved = applyMoveAction(combat, tankUnit.id, 'back', rng);
    expect(moved.heroes.find((h) => h.name === 'Tank1')!.rank).toBe(2);
    expect(moved.heroes.find((h) => h.name === 'Mage1')!.rank).toBe(1);

    // Mage at Rank 1 cannot launch water_ball (requires Rank 2-4)
    const mageAtRank1 = moved.heroes.find((h) => h.name === 'Mage1')!;
    expect(canUseSkill(moved, mageAtRank1, 'water_ball').ok).toBe(false);
  });

  it('applies Fire Wall (burn + Fire aura) then triggers Vaporize 1.75x with Water Ball and grants +15% Ultimate bonus', () => {
    const rng = createSeededRng(202);
    const tank = createHero('tank', 'Tank', rng);
    const mage = createHero('mage', 'MageMix', rng);
    // Unlock Fire Wall alongside Water Ball (Free Skill Mixing!)
    mage.skillLevels['fire_wall'] = 1;
    mage.skillLevels['water_ball'] = 1;

    let combat = buildCombatState(1, [tank, mage], {}, ['goblin_fighter', 'water_slime'], rng);
    const mageUnit = combat.heroes.find((h) => h.name === 'MageMix')!;
    const goblin = combat.enemies.find((e) => e.monsterId === 'goblin_fighter')!;

    // Force Mage active turn to test Fire Wall
    combat = { ...combat, turnOrder: [mageUnit.id, goblin.id], activeUnitIndex: 0 };
    combat = applySkillAction(combat, mageUnit.id, 'fire_wall', goblin.id, { rng });

    const goblinAfterWall = combat.enemies.find((e) => e.id === goblin.id)!;
    expect(goblinAfterWall.aura?.element).toBe('fire');
    // Goblin's turn started right after Mage's action, firing burn tick #1 (2 -> 1 turn left) & refreshing Fire aura
    expect(goblinAfterWall.burn?.turns).toBe(1);
    expect(combat.logs.some((l) => l.includes('โดนเผาจากกำแพงไฟ'))).toBe(true);
    expect(combat.heroes.find((h) => h.id === mageUnit.id)!.ultimateGauge).toBe(20);

    // Next Mage turn: Water Ball closes Vaporize on burning goblin!
    combat = { ...combat, turnOrder: [mageUnit.id, goblin.id], activeUnitIndex: 0 };
    const hpBefore = goblinAfterWall.hp;
    combat = applySkillAction(combat, mageUnit.id, 'water_ball', goblin.id, { rng });

    const goblinAfterVap = combat.enemies.find((e) => e.id === goblin.id)!;
    const mageAfterVap = combat.heroes.find((h) => h.id === mageUnit.id)!;

    expect(goblinAfterVap.hp).toBeLessThan(hpBefore);
    expect(goblinAfterVap.aura).toBeNull(); // Aura consumed by Vaporize!
    // 20 (from Fire Wall) + 20 (Water Ball) + 15 (Vaporize bonus) = 55%
    expect(mageAfterVap.ultimateGauge).toBe(55);
    expect(combat.logs.some((l) => l.includes('ระเหย (VAPORIZE 1.75×)'))).toBe(true);
  });

  it('scales enemy difficulty sharply on deeper floors and enemy AI prioritizes Vaporize on aura-primed heroes', () => {
    const rng = createSeededRng(808);
    const tank = createHero('tank', 'Tank', rng);
    const mage = createHero('mage', 'Mage', rng);

    const floor1Combat = buildCombatState(1, [tank, mage], {}, ['goblin_fighter'], rng);
    const floor8Combat = buildCombatState(8, [tank, mage], {}, ['goblin_fighter'], rng);
    expect(floor8Combat.enemies[0].maxHp).toBeGreaterThan(
      Math.round(floor1Combat.enemies[0].maxHp * 1.8)
    );
    expect(floor8Combat.enemies[0].atk).toBeGreaterThan(
      Math.round(floor1Combat.enemies[0].atk * 1.6)
    );

    // Put Water aura on Mage (Rank 2) while Tank (Rank 1) has no aura -> Ember Imp at Rank 2 (Fire) should prioritize Mage to trigger Vaporize!
    let aiCombat = buildCombatState(1, [tank, mage], {}, ['goblin_fighter', 'ember_imp'], rng);
    const imp = aiCombat.enemies.find((e) => e.monsterId === 'ember_imp')!;
    const mageUnit = aiCombat.heroes.find((h) => h.name === 'Mage')!;
    aiCombat = {
      ...aiCombat,
      heroes: aiCombat.heroes.map((h) =>
        h.id === mageUnit.id ? { ...h, aura: { element: 'water', turns: 2 } } : h
      ),
      turnOrder: [imp.id, mageUnit.id],
      activeUnitIndex: 0,
    };

    const afterAi = executeEnemyTurn(aiCombat, rng);
    expect(afterAi.logs.some((l) => l.includes('ศัตรูปิดคอมโบระเหย'))).toBe(true);
    expect(afterAi.heroes.find((h) => h.id === mageUnit.id)!.aura).toBeNull();
  });
});
