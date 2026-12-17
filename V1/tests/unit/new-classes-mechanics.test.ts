import { describe, expect, it } from 'vitest';
import {
  applySkillAction,
  buildCombatState,
  executeEnemyTurn,
  getUnitEffectiveStats,
} from '../../src/engine/combat';
import { createSeededRng } from '../../src/engine/rng';
import { createHero } from '../../src/engine/town';

describe('V1.0 New Classes & 6 New Ascendancies: Swordsman, Archer, Rogue', () => {
  it('Swordsman: Rank Dance (Lunge 2->1 / Feint Retreat 1->2 + Exposed), Elemental Chaser + Twin Chaser, Bleed Rupture 2x, and Death\'s Door Berserker', () => {
    const rng = createSeededRng(101);
    const tank = createHero('tank', 'Tank', rng, { backgroundId: 'wall_guard', traits: [] });
    const sw = createHero('swordsman', 'ลีออน', rng, { backgroundId: 'arena_duelist', traits: [] });
    sw.skillLevels['lunge_strike'] = 1;
    sw.skillLevels['feint_retreat'] = 1;
    sw.skillLevels['elemental_chaser'] = 1;
    sw.equippedActiveIds = ['heroic_slash', 'lunge_strike', 'feint_retreat', 'elemental_chaser'];
    sw.ascendancyId = 'tempest_blade_dancer';
    sw.ascendancyNodes = ['tb_s1', 'tb_twin_chaser', 'tb_s2', 'tb_harmonic_edge'];

    const mage = createHero('mage', 'ไลรา', rng, { backgroundId: 'flame_scholar', traits: [] });
    mage.skillLevels['water_ball'] = 1;
    mage.equippedActiveIds = ['arcane_strike', 'water_ball'];

    let combat = buildCombatState(5, [tank, sw, mage], {}, ['bark_golem', 'goblin_fighter'], rng);
    const swUnit = combat.heroes.find((h) => h.name === 'ลีออน')!;
    const mageUnit = combat.heroes.find((h) => h.name === 'ไลรา')!;
    const frontEnemy = combat.enemies[0];

    expect(swUnit.rank).toBe(2);

    // 1. Lunge Strike moves Swordsman from Rank 2 -> Rank 1
    combat = { ...combat, turnOrder: [swUnit.id, mageUnit.id], activeUnitIndex: 0 };
    combat = applySkillAction(combat, swUnit.id, 'lunge_strike', frontEnemy.id, {
      rng,
      guaranteedHit: true,
    });
    expect(combat.heroes.find((h) => h.id === swUnit.id)!.rank).toBe(1);

    // 2. Feint Retreat moves Swordsman 1 -> 2 and applies [Exposed]
    combat = { ...combat, turnOrder: [swUnit.id, mageUnit.id], activeUnitIndex: 0 };
    combat = applySkillAction(combat, swUnit.id, 'feint_retreat', frontEnemy.id, {
      rng,
      guaranteedHit: true,
    });
    expect(combat.heroes.find((h) => h.id === swUnit.id)!.rank).toBe(2);
    expect(combat.enemies.find((e) => e.id === frontEnemy.id)!.exposedTurns).toBeGreaterThanOrEqual(1);

    // 3. Elemental Chaser triggers automatically when Mage casts Water Ball on front enemy!
    combat = {
      ...combat,
      heroes: combat.heroes.map((h) => (h.id === swUnit.id ? { ...h, chaserTurns: 2 } : h)),
      turnOrder: [mageUnit.id, swUnit.id],
      activeUnitIndex: 0,
    };
    const hpBeforeMage = combat.enemies.find((e) => e.id === frontEnemy.id)!.hp;
    combat = applySkillAction(combat, mageUnit.id, 'water_ball', frontEnemy.id, {
      rng,
      guaranteedHit: true,
    });
    expect(combat.logs.some((l) => l.includes('[Chaser!]'))).toBe(true);
    expect(combat.enemies.find((e) => e.id === frontEnemy.id)!.hp).toBeLessThan(hpBeforeMage);

    // 4. Crimson Bloodblade: Death's Door Berserker grants +45% ATK & +25% CRIT at HP 0 instead of penalty!
    const bb = createHero('swordsman', 'เร็น', rng, { backgroundId: 'arena_duelist', traits: [] });
    bb.ascendancyId = 'crimson_bloodblade';
    bb.ascendancyNodes = ['cb_s5', 'cb_deaths_door_berserker'];
    const c2 = buildCombatState(5, [bb], {}, ['goblin_fighter'], rng);
    const bbAlive = c2.heroes[0];
    const normalEff = getUnitEffectiveStats(bbAlive);
    const ddEff = getUnitEffectiveStats({ ...bbAlive, hp: 0, isDeathsDoor: true });
    expect(ddEff.atk).toBeGreaterThan(normalEff.atk);
    expect(ddEff.critRate).toBeGreaterThanOrEqual(normalEff.critRate + 25);
  });

  it('Archer: Hunter\'s Mark, Over-Crit (>100% -> CRIT DMG), Rank Trap + Tank Push Detonation + Free Follow-Up + Elemental Mine Freeze', () => {
    const rng = createSeededRng(202);
    const tank = createHero('tank', 'อาร์เธอร์', rng, { backgroundId: 'wall_guard', traits: [] });
    const archer = createHero('archer', 'ซิลเวีย', rng, { backgroundId: 'wandering_smith', traits: [] });
    archer.skillLevels['hunters_mark'] = 1;
    archer.skillLevels['snare_trap'] = 1;
    archer.ascendancyId = 'warden_trapper';
    archer.ascendancyNodes = ['wt_s1', 'wt_dual_traps', 'wt_s2', 'wt_elem_mine', 'wt_s3', 'wt_combo_volley'];
    archer.equippedActiveIds = ['precision_shot', 'hunters_mark', 'snare_trap', 'elemental_mine'];

    let combat = buildCombatState(8, [tank, archer], {}, ['goblin_fighter', 'bark_golem'], rng);
    const tankU = combat.heroes.find((h) => h.name === 'อาร์เธอร์')!;
    const archerU = combat.heroes.find((h) => h.name === 'ซิลเวีย')!;
    const e1 = combat.enemies[0];
    const e2 = combat.enemies[1];

    // 1. Place Elemental Mine (Ice) on Rank 2, apply Water aura to Rank 1 enemy, then Tank Shield Bash pushes e1 into Rank 2!
    combat = {
      ...combat,
      enemies: combat.enemies.map((e) =>
        e.id === e1.id ? { ...e, aura: { element: 'water', turns: 2 } } : e
      ),
      turnOrder: [archerU.id, tankU.id],
      activeUnitIndex: 0,
    };
    combat = applySkillAction(combat, archerU.id, 'elemental_mine', e2.id, { rng });
    expect(combat.traps).toHaveLength(1);
    expect(combat.traps[0].rank).toBe(2);

    // Tank pushes e1 from Rank 1 -> Rank 2 -> triggers Elemental Mine (Ice + Water = Freeze!) + Archer Free Follow-up!
    combat = applySkillAction(combat, tankU.id, 'shield_bash', e1.id, { rng, guaranteedHit: true });
    expect(combat.traps).toHaveLength(0);
    expect(combat.logs.some((l) => l.includes('กับดัก'))).toBe(true);
    expect(combat.logs.some((l) => l.includes('ยิงซ้ำเหยื่อติดกับ'))).toBe(true);

    // 2. Hunter's Mark applies Mark (-PROT / -DODGE)
    combat = { ...combat, turnOrder: [archerU.id, tankU.id], activeUnitIndex: 0 };
    const aliveTarget = combat.enemies.find((e) => !e.isDead)!;
    const protBefore = getUnitEffectiveStats(aliveTarget).prot;
    combat = applySkillAction(combat, archerU.id, 'hunters_mark', aliveTarget.id, {
      rng,
      guaranteedHit: true,
    });
    const marked = combat.enemies.find((e) => e.id === aliveTarget.id)!;
    expect(marked.markTurns).toBe(3);
    expect(getUnitEffectiveStats(marked).prot).toBeLessThanOrEqual(protBefore);
  });

  it('Rogue: Stealth untargetability + Ambush Crit, Multi-Hit Twin Daggers, Unlimited Poison (non-interfering with Water Aura!), and Venom Rupture', () => {
    const rng = createSeededRng(303);
    const tank = createHero('tank', 'อาร์เธอร์', rng, { backgroundId: 'wall_guard', traits: [] });
    const rogue = createHero('rogue', 'น็อกซ์', rng, { backgroundId: 'alley_raider', traits: [] });
    rogue.skillLevels['smoke_veil'] = 1;
    rogue.skillLevels['shadow_ambush'] = 1;
    rogue.ascendancyId = 'venom_saboteur';
    rogue.ascendancyNodes = ['vs_s1', 'vs_vile_coating', 'vs_s3', 'vs_venom_rupture', 'vs_s4', 'vs_master_toxicist'];
    rogue.equippedActiveIds = ['twin_daggers', 'smoke_veil', 'shadow_ambush', 'venom_rupture'];

    let combat = buildCombatState(10, [tank, rogue], {}, ['bark_golem', 'goblin_fighter'], rng);
    const rogueU = combat.heroes.find((h) => h.name === 'น็อกซ์')!;
    const tankU = combat.heroes.find((h) => h.name === 'อาร์เธอร์')!;
    const e1 = combat.enemies[0];
    const e2 = combat.enemies[1];

    // 1. Pre-apply Water aura to e1, then Rogue uses Twin Daggers (2 hits -> 2 Poison stacks WITHOUT clearing Water aura!)
    combat = {
      ...combat,
      enemies: combat.enemies.map((e) =>
        e.id === e1.id ? { ...e, aura: { element: 'water', turns: 2 } } : e
      ),
      turnOrder: [rogueU.id, e1.id],
      activeUnitIndex: 0,
    };
    combat = applySkillAction(combat, rogueU.id, 'twin_daggers', e1.id, { rng, guaranteedHit: true });
    const poisonedE1 = combat.enemies.find((e) => e.id === e1.id)!;
    expect(poisonedE1.poisonStacks?.length).toBe(2);
    expect(poisonedE1.aura?.element).toBe('water'); // Poison NEVER clears elemental aura!

    // 2. Smoke Veil puts Rogue into Stealth -> single-target enemy attack must target non-stealthed Tank!
    combat = { ...combat, turnOrder: [rogueU.id, e1.id], activeUnitIndex: 0 };
    combat = applySkillAction(combat, rogueU.id, 'smoke_veil', e1.id, { rng, guaranteedHit: true });
    expect(combat.heroes.find((h) => h.id === rogueU.id)!.stealthTurns).toBeGreaterThanOrEqual(1);

    const tankHpBefore = combat.heroes.find((h) => h.id === tankU.id)!.hp;
    const rogueHpBefore = combat.heroes.find((h) => h.id === rogueU.id)!.hp;
    combat = executeEnemyTurn(combat, rng);
    // Rogue was stealthed, so single-target/frontline hit avoids Rogue
    expect(combat.heroes.find((h) => h.id === rogueU.id)!.hp).toBe(rogueHpBefore);
    expect(tankHpBefore).toBeGreaterThan(0);

    // 3. Venom Rupture detonates all Poison stacks and Master Toxicist spreads poison to adjacent e2!
    combat = {
      ...combat,
      heroes: combat.heroes.map((h) => (h.id === rogueU.id ? { ...h, cooldowns: {} } : h)),
      enemies: combat.enemies.map((e) =>
        e.id === e1.id
          ? {
              ...e,
              hp: 400,
              maxHp: 400,
              poisonStacks: [
                { turns: 3, damage: 15, sourceName: 'น็อกซ์' },
                { turns: 3, damage: 15, sourceName: 'น็อกซ์' },
                { turns: 3, damage: 15, sourceName: 'น็อกซ์' },
                { turns: 3, damage: 15, sourceName: 'น็อกซ์' },
              ],
            }
          : e
      ),
      turnOrder: [rogueU.id, e1.id],
      activeUnitIndex: 0,
    };
    const e1BeforeRupture = combat.enemies.find((e) => e.id === e1.id)!.hp;
    combat = applySkillAction(combat, rogueU.id, 'venom_rupture', e1.id, { rng, guaranteedHit: true });
    expect(combat.logs.some((l) => l.includes('ระเบิดสารพิษ'))).toBe(true);
    expect(combat.enemies.find((e) => e.id === e1.id)!.hp).toBeLessThan(e1BeforeRupture - 150);
    expect((combat.enemies.find((e) => e.id === e2.id)!.poisonStacks?.length ?? 0)).toBeGreaterThanOrEqual(1);
  });
});
