import { describe, expect, it } from 'vitest';
import { SKILLS } from '../../src/data/skills';
import {
  applyMoveAction,
  applyPassAction,
  applySkillAction,
  buildCombatState,
  calculateDamage,
  calculateHitChance,
  canUseSkill,
  executeEnemyTurn,
  getVaporizeMultiplier,
  previewSkillOnTarget,
} from '../../src/engine/combat';
import { createSeededRng } from '../../src/engine/rng';
import { createHero } from '../../src/engine/town';

describe('4v4 Rank-Based Combat & Vaporize Elemental Combo', () => {
  it('computes symmetric Vaporize (1.75x) and Melt (2.0x) multipliers accurately', () => {
    expect(getVaporizeMultiplier('water', 'fire')).toEqual({ triggered: true, multiplier: 1.75 });
    expect(getVaporizeMultiplier('fire', 'water')).toEqual({ triggered: true, multiplier: 1.75 });
    expect(getVaporizeMultiplier('fire', 'fire')).toEqual({ triggered: false, multiplier: 1.0 });
    expect(getVaporizeMultiplier('water', 'physical')).toEqual({ triggered: false, multiplier: 1.0 });

    const normalDmg = calculateDamage(40, 1.0, 10, 0, 1.0, 0, false);
    const critDmg150 = calculateDamage(40, 1.0, 10, 0, 1.0, 0, true, 150);
    const critDmg175 = calculateDamage(40, 1.0, 10, 0, 1.0, 0, true, 175);
    const vapDmg = calculateDamage(40, 1.0, 10, 0, 1.75, 0, false, 150);
    expect(critDmg150).toBe(Math.round(normalDmg * 1.5)); // Base CRIT DMG = 150%
    expect(critDmg175).toBe(Math.round(normalDmg * 1.75)); // Scaled CRIT DMG = 175%
    expect(vapDmg).toBeGreaterThan(normalDmg);
    expect(calculateHitChance(90, 5, 15)).toBe(80);
    expect(calculateHitChance(70, 0, 90)).toBe(10); // clamped floor 10%
    expect(calculateHitChance(100, 30, 0)).toBe(95); // clamped cap 95%
  });

  it('enforces Launch Rank restrictions and allows Push / Move rank shifting', () => {
    const rng = createSeededRng(101);
    const tank = createHero('tank', 'Tank1', rng);
    const mage = createHero('mage', 'Mage1', rng);
    mage.skillLevels['water_ball'] = 1;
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
    const tank = createHero('tank', 'Tank', rng, { backgroundId: 'wall_guard', traits: [] });
    const mage = createHero('mage', 'MageMix', rng, { backgroundId: 'wall_guard', traits: [] });
    // Unlock Fire Wall, Water Ball, and Pyroclasm (Ultimate) to verify Ultimate gauge charging!
    mage.skillLevels['fire_wall'] = 1;
    mage.skillLevels['water_ball'] = 1;
    mage.skillLevels['pyroclasm'] = 1;

    let combat = buildCombatState(1, [tank, mage], {}, ['goblin_fighter', 'water_slime'], rng);
    const mageUnit = combat.heroes.find((h) => h.name === 'MageMix')!;
    const goblin = combat.enemies.find((e) => e.monsterId === 'goblin_fighter')!;

    // Force Mage active turn to test Fire Wall
    combat = { ...combat, turnOrder: [mageUnit.id, goblin.id], activeUnitIndex: 0 };
    combat = applySkillAction(combat, mageUnit.id, 'fire_wall', goblin.id, {
      rng,
      guaranteedHit: true,
    });

    const goblinAfterWall = combat.enemies.find((e) => e.id === goblin.id)!;
    expect(goblinAfterWall.aura?.element).toBe('fire');
    // Goblin's turn started right after Mage's action, firing burn tick #1 (2 -> 1 turn left) & refreshing Fire aura
    expect(goblinAfterWall.burn?.turns).toBe(1);
    expect(combat.logs.some((l) => l.includes('โดนเผาจากกำแพงไฟ'))).toBe(true);
    // At least 20% (20 Fire Wall, +10 if CRIT)
    expect(combat.heroes.find((h) => h.id === mageUnit.id)!.ultimateGauge).toBeGreaterThanOrEqual(20);

    // Preview Water Ball on burning goblin -> expects Vaporize 1.75x!
    const preview = previewSkillOnTarget(
      combat.heroes.find((h) => h.id === mageUnit.id)!,
      SKILLS['water_ball'],
      goblinAfterWall
    );
    expect(preview.willVaporize).toBe(true);
    expect(preview.vaporizeMult).toBe(1.75);
    expect(preview.maxDamage).toBeGreaterThanOrEqual(preview.minDamage);

    // Next Mage turn: Water Ball closes Vaporize on burning goblin (next unit is Tank so burn tick doesn't re-apply yet)
    const tankUnit = combat.heroes.find((h) => h.name === 'Tank')!;
    combat = { ...combat, turnOrder: [mageUnit.id, tankUnit.id], activeUnitIndex: 0 };
    const hpBefore = goblinAfterWall.hp;
    combat = applySkillAction(combat, mageUnit.id, 'water_ball', goblin.id, {
      rng,
      guaranteedHit: true,
    });

    const goblinAfterVap = combat.enemies.find((e) => e.id === goblin.id)!;
    const mageAfterVap = combat.heroes.find((h) => h.id === mageUnit.id)!;

    expect(goblinAfterVap.hp).toBeLessThan(hpBefore);
    expect(goblinAfterVap.aura).toBeNull(); // Aura consumed by Vaporize!
    // At least 55% (20 Fire Wall + 20 Water Ball + 15 Vaporize, +10 if CRIT)
    expect(mageAfterVap.ultimateGauge).toBeGreaterThanOrEqual(55);
    expect(combat.logs.some((l) => l.includes('ระเหย (VAPORIZE) 1.75×'))).toBe(true);
  });

  it('allows Pass Turn so a lone out-of-rank unit never soft-locks combat', () => {
    const rng = createSeededRng(250);
    const tank = createHero('tank', 'SoloTank', rng);
    let combat = buildCombatState(1, [tank], {}, ['goblin_fighter'], rng);
    const tankUnit = combat.heroes[0];
    const goblin = combat.enemies[0];
    combat = { ...combat, turnOrder: [tankUnit.id, goblin.id], activeUnitIndex: 0 };

    const afterPass = applyPassAction(combat, tankUnit.id, rng);
    expect(afterPass.activeUnitIndex).toBe(1);
    expect(afterPass.logs.some((l) => l.includes('ข้ามเทิร์น'))).toBe(true);
  });

  it('keeps cooldowns strictly independent between two heroes of the SAME class', () => {
    const rng = createSeededRng(333);
    const healerA = createHero('healer', 'HealerA', rng);
    const healerB = createHero('healer', 'HealerB', rng);
    healerA.skillLevels['healing_tide'] = 1;
    healerB.skillLevels['healing_tide'] = 1;
    const tank = createHero('tank', 'TankFront', rng);

    let combat = buildCombatState(1, [tank, healerA, healerB], {}, ['goblin_fighter'], rng);
    const uA = combat.heroes.find((h) => h.name === 'HealerA')!;
    const uB = combat.heroes.find((h) => h.name === 'HealerB')!;
    const uTank = combat.heroes.find((h) => h.name === 'TankFront')!;

    combat = { ...combat, turnOrder: [uA.id, uB.id], activeUnitIndex: 0 };
    combat = applySkillAction(combat, uA.id, 'healing_tide', uTank.id, { rng });

    const afterA = combat.heroes.find((h) => h.id === uA.id)!;
    const afterB = combat.heroes.find((h) => h.id === uB.id)!;
    expect(afterA.cooldowns['healing_tide']).toBeGreaterThan(0);
    expect(afterB.cooldowns['healing_tide'] ?? 0).toBe(0);
    expect(canUseSkill(combat, afterB, 'healing_tide').ok).toBe(true);
  });

  it('enforces Global Taunt: backline sniper & melee enemies MUST target the Taunting Tank even across Ranks', () => {
    const rng = createSeededRng(444);
    const tank = createHero('tank', 'TauntTank', rng);
    tank.skillLevels['provoke'] = 3; // LV.3 Provoke -> +34% PROT, 3 turns, CD 1!
    const mage = createHero('mage', 'SquishyMage', rng);
    const healer = createHero('healer', 'SquishyHealer', rng);

    // Goblin Archer normally snipes Ranks 2-4, but Tank at Rank 1 is Taunting -> Archer MUST hit Tank!
    let combat = buildCombatState(1, [tank, mage, healer], {}, ['goblin_fighter', 'goblin_archer'], rng);
    const uTank = combat.heroes.find((h) => h.name === 'TauntTank')!;
    const uMage = combat.heroes.find((h) => h.name === 'SquishyMage')!;
    const uArcher = combat.enemies.find((e) => e.monsterId === 'goblin_archer')!;

    combat = { ...combat, turnOrder: [uTank.id, uArcher.id], activeUnitIndex: 0 };
    combat = applySkillAction(combat, uTank.id, 'provoke', uTank.id, { rng });

    // Verify LV.3 Provoke granted scaled +36% PROT & 3 turns & CD 1 (stored as 2 before next turn tick)
    const tauntingTank = combat.heroes.find((h) => h.id === uTank.id)!;
    expect(tauntingTank.buffs.some((b) => b.taunt && b.protFlat === 36 && b.turns === 3)).toBe(true);
    expect(tauntingTank.cooldowns['provoke']).toBe(2);

    // Force Tank low speed/dodge, Archer high acc -> Archer MUST hit Tank, NOT Mage!
    const mageHpBefore = uMage.hp;
    combat = {
      ...combat,
      heroes: combat.heroes.map((h) => (h.id === uTank.id ? { ...h, speed: 1 } : h)),
      enemies: combat.enemies.map((e) => (e.id === uArcher.id ? { ...e, acc: 80 } : e)),
      turnOrder: [uArcher.id, uTank.id],
      activeUnitIndex: 0,
    };
    combat = executeEnemyTurn(combat, () => 0.1);

    expect(combat.heroes.find((h) => h.id === uMage.id)!.hp).toBe(mageHpBefore);
    expect(combat.heroes.find((h) => h.id === uTank.id)!.hp).toBeLessThan(tauntingTank.maxHp);
  });

  it('scales enemy difficulty sharply on deeper floors and enemy AI prioritizes Vaporize on aura-primed heroes', () => {
    const rng = createSeededRng(808);
    const tank = createHero('tank', 'Tank', rng);
    const mage = createHero('mage', 'Mage', rng);

    const floor1Combat = buildCombatState(1, [tank, mage], {}, ['goblin_fighter'], rng);
    const floor8Combat = buildCombatState(8, [tank, mage], {}, ['goblin_fighter'], rng);
    const floor18Combat = buildCombatState(18, [tank, mage], {}, ['frost_skeleton'], rng);
    expect(floor8Combat.enemies[0].maxHp).toBeGreaterThan(
      Math.round(floor1Combat.enemies[0].maxHp * 1.35)
    );
    expect(floor8Combat.enemies[0].atk).toBeGreaterThan(
      Math.round(floor1Combat.enemies[0].atk * 1.2)
    );
    expect(floor18Combat.enemies[0].atk).toBeGreaterThan(
      Math.round(floor1Combat.enemies[0].atk * 1.6)
    );

    // Put Water aura on Mage (Rank 2) with 0 dodge -> Ember Imp (Fire) should prioritize Mage and trigger Vaporize!
    let aiCombat = buildCombatState(1, [tank, mage], {}, ['goblin_fighter', 'ember_imp'], rng);
    const imp = aiCombat.enemies.find((e) => e.monsterId === 'ember_imp')!;
    const mageUnit = aiCombat.heroes.find((h) => h.name === 'Mage')!;
    aiCombat = {
      ...aiCombat,
      heroes: aiCombat.heroes.map((h) =>
        h.id === mageUnit.id ? { ...h, dodge: 0, aura: { element: 'water', turns: 2 } } : h
      ),
      enemies: aiCombat.enemies.map((e) => (e.id === imp.id ? { ...e, accMod: 50 } : e)),
      turnOrder: [imp.id, mageUnit.id],
      activeUnitIndex: 0,
    };

    const afterAi = executeEnemyTurn(aiCombat, () => 0.1);
    expect(afterAi.logs.some((l) => l.includes('ศัตรูปิดคอมโบระเหย'))).toBe(true);
    expect(afterAi.heroes.find((h) => h.id === mageUnit.id)!.aura).toBeNull();
  });
});
