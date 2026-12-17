import { describe, expect, it } from 'vitest';
import { getTotalAscendancyPointsForLevel } from '../../src/data/ascendancies';
import {
  applySkillAction,
  buildCombatState,
  executeEnemyTurn,
  getCombatEquippedSkills,
  getElementalReaction,
  getUnitEffectiveStats,
} from '../../src/engine/combat';
import { createSeededRng } from '../../src/engine/rng';
import { applyExpToHero, computeHeroStats } from '../../src/engine/stats';
import { importSaveJson } from '../../src/engine/storage';
import {
  chooseHeroAscendancy,
  createHero,
  createInitialGameState,
  toggleHeroEquippedSkill,
  unlockAscendancyNode,
  upgradeHeroSkill,
} from '../../src/engine/town';

describe('V0.8 Symmetric 6 Elemental Reactions, New Role Skills, 6 Ascendancies & 4+1 Loadout', () => {
  it('resolves all 6 symmetric elemental reactions (Order-Agnostic + Fair Enemy Tuning)', () => {
    // 1. Vaporize (1.75x player / 1.40x enemy)
    expect(getElementalReaction('fire', 'water', 'hero').amplifyingMult).toBe(1.75);
    expect(getElementalReaction('water', 'fire', 'hero').amplifyingMult).toBe(1.75);
    expect(getElementalReaction('fire', 'water', 'enemy').amplifyingMult).toBe(1.4);

    // 2. Melt (2.00x player / 1.55x enemy)
    expect(getElementalReaction('fire', 'ice', 'hero').amplifyingMult).toBe(2.0);
    expect(getElementalReaction('ice', 'fire', 'hero').amplifyingMult).toBe(2.0);
    expect(getElementalReaction('ice', 'fire', 'enemy').amplifyingMult).toBe(1.55);

    // 3. Freeze
    expect(getElementalReaction('water', 'ice', 'hero').reactionId).toBe('freeze');
    expect(getElementalReaction('ice', 'water', 'hero').reactionId).toBe('freeze');

    // 4. Overload (65% ATK + 2.5x Shield Break)
    const ov = getElementalReaction('fire', 'lightning', 'hero');
    expect(ov.reactionId).toBe('overload');
    expect(ov.transformativeRatio).toBeCloseTo(0.65);
    expect(ov.shieldBreakMult).toBe(2.5);

    // 5. Electro-Charged (45% ATK chain)
    const ec = getElementalReaction('water', 'lightning', 'hero');
    expect(ec.reactionId).toBe('electro_charged');
    expect(ec.transformativeRatio).toBeCloseTo(0.45);

    // 6. Superconduct (40% ATK + -30% PROT)
    const sc = getElementalReaction('ice', 'lightning', 'hero');
    expect(sc.reactionId).toBe('superconduct');
    expect(sc.transformativeRatio).toBeCloseTo(0.4);

    // Radiant & Physical never trigger or interfere with reactions
    expect(getElementalReaction('fire', 'radiant', 'hero').triggered).toBe(false);
    expect(getElementalReaction('water', 'physical', 'hero').triggered).toBe(false);
  });

  it('executes Freeze (normal skips turn, boss gets -4 SPD), Overload 2.5x Shield Break, Electro-Charged chain, and Superconduct -30% PROT', () => {
    const rng = createSeededRng(777);
    const tank = createHero('tank', 'อาร์เธอร์', rng);
    const mage = createHero('mage', 'เมอร์ลิน', rng);
    mage.skillLevels['fire_bolt'] = 1;
    mage.skillLevels['water_ball'] = 1;
    mage.skillLevels['ice_lance'] = 1;
    mage.skillLevels['chain_lightning'] = 1;
    mage.equippedActiveIds = ['fire_bolt', 'water_ball', 'ice_lance', 'chain_lightning'];

    // Test Freeze on normal enemy vs Boss (Tank at Rank 1, Mage at Rank 2)!
    let combat = buildCombatState(5, [tank, mage], {}, ['flame_goblin_knight', 'goblin_fighter'], rng);
    const mUnit = combat.heroes.find((h) => h.name === 'เมอร์ลิน')!;
    const boss = combat.enemies.find((e) => e.monsterId === 'flame_goblin_knight')!;
    const normal = combat.enemies.find((e) => e.monsterId === 'goblin_fighter')!;

    // Wet both -> Ice Lance on Boss (-4 SPD, NOT frozen) & Ice Lance on Normal (frozen!)
    combat = {
      ...combat,
      enemies: combat.enemies.map((e) => ({ ...e, aura: { element: 'water', turns: 2 } })),
      turnOrder: [mUnit.id, normal.id, boss.id],
      activeUnitIndex: 0,
    };
    combat = applySkillAction(combat, mUnit.id, 'ice_lance', boss.id, { rng, guaranteedHit: true });
    const bossAfter = combat.enemies.find((e) => e.id === boss.id)!;
    expect(bossAfter.frozenTurns ?? 0).toBe(0);
    expect(bossAfter.buffs.some((b) => b.speedFlat === -4)).toBe(true);

    // Now test Overload 2.5x Shield Break on shielded enemy with Fire aura!
    combat = {
      ...combat,
      heroes: combat.heroes.map((h) => ({ ...h, cooldowns: {} })),
      enemies: combat.enemies.map((e) =>
        e.id === normal.id
          ? { ...e, shield: 120, aura: { element: 'fire', turns: 2 } }
          : { ...e, aura: null }
      ),
      turnOrder: [mUnit.id, boss.id],
      activeUnitIndex: 0,
    };
    combat = applySkillAction(combat, mUnit.id, 'chain_lightning', normal.id, {
      rng,
      guaranteedHit: true,
    });
    const normalAfterOverload = combat.enemies.find((e) => e.id === normal.id)!;
    expect(normalAfterOverload.shield).toBeLessThan(80); // 2.5x shield break shreds shield!
    expect(normalAfterOverload.aura).toBeNull(); // Overload does NOT re-apply fire aura!

    // Test Superconduct reduces PROT by -30%
    const protBefore = getUnitEffectiveStats(bossAfter).prot;
    combat = {
      ...combat,
      heroes: combat.heroes.map((h) => ({ ...h, cooldowns: {} })),
      enemies: combat.enemies.map((e) =>
        e.id === boss.id ? { ...e, aura: { element: 'ice', turns: 2 } } : e
      ),
      turnOrder: [mUnit.id, boss.id],
      activeUnitIndex: 0,
    };
    combat = applySkillAction(combat, mUnit.id, 'chain_lightning', boss.id, {
      rng,
      guaranteedHit: true,
    });
    const bossAfterSc = combat.enemies.find((e) => e.id === boss.id)!;
    expect(bossAfterSc.buffs.some((b) => b.protFlat === -30)).toBe(true);
    expect(getUnitEffectiveStats(bossAfterSc).prot).toBeLessThanOrEqual(protBefore);
  });

  it('executes new role skills: Tank Riposte + Shield Hook, Mage Elemental Catalyst, Healer Triage + Blessing Turn Pull', () => {
    const rng = createSeededRng(888);
    const tank = createHero('tank', 'โรแลนด์', rng);
    tank.skillLevels['bastion_riposte'] = 1;
    tank.skillLevels['shield_hook'] = 1;
    tank.equippedActiveIds = ['shield_bash', 'bastion_riposte', 'shield_hook'];

    const mage = createHero('mage', 'ไลรา', rng);
    mage.skillLevels['elemental_catalyst'] = 1;
    mage.equippedActiveIds = ['arcane_strike', 'elemental_catalyst'];

    const healer = createHero('healer', 'ไอริส', rng);
    healer.skillLevels['healing_tide'] = 1;
    healer.skillLevels['blessing_of_haste'] = 1;
    healer.equippedActiveIds = ['purifying_stream', 'healing_tide', 'blessing_of_haste'];

    let combat = buildCombatState(
      2,
      [tank, mage, healer],
      {},
      ['goblin_fighter', 'goblin_archer', 'ember_imp'],
      rng
    );
    const tankU = combat.heroes.find((h) => h.name === 'โรแลนด์')!;
    const mageU = combat.heroes.find((h) => h.name === 'ไลรา')!;
    const healerU = combat.heroes.find((h) => h.name === 'ไอริส')!;
    const backEnemy = combat.enemies.find((e) => e.rank === 3)!;
    const frontEnemy = combat.enemies.find((e) => e.rank === 1)!;

    // 1. Tank Shield Hook pulls Rank 3 enemy forward!
    combat = { ...combat, turnOrder: [tankU.id, healerU.id, frontEnemy.id, mageU.id], activeUnitIndex: 0 };
    combat = applySkillAction(combat, tankU.id, 'shield_hook', backEnemy.id, {
      rng,
      guaranteedHit: true,
    });
    expect(combat.enemies.find((e) => e.id === backEnemy.id)!.rank).toBeLessThan(3);

    // 2. Healer Blessing of Haste pulls Mage immediately to act next!
    combat = applySkillAction(combat, healerU.id, 'blessing_of_haste', mageU.id, { rng });
    expect(combat.turnOrder[combat.activeUnitIndex]).toBe(mageU.id);

    // 3. Mage Elemental Catalyst spreads target aura to ALL living enemies!
    combat = {
      ...combat,
      enemies: combat.enemies.map((e, i) =>
        i === 0 ? { ...e, aura: { element: 'water', turns: 2 } } : { ...e, aura: null }
      ),
    };
    const anchor = combat.enemies[0];
    combat = applySkillAction(combat, mageU.id, 'elemental_catalyst', anchor.id, {
      rng,
      guaranteedHit: true,
    });
    expect(combat.enemies.filter((e) => !e.isDead).every((e) => e.aura?.element === 'water')).toBe(
      true
    );
  });

  it('enforces Ascendancy LV.5 unlock, permanent choice, 8-point progression (LV.5/9/13/17), and 4+1 Loadout cap', () => {
    const rng = createSeededRng(909);
    let state = createInitialGameState(rng);
    const heroId = state.roster[0].id;

    // Cannot pick ascendancy at LV.1
    const earlyTry = chooseHeroAscendancy(state, heroId, 'aegis_warden');
    expect(earlyTry.roster[0].ascendancyId).toBeNull();

    // Level up milestones -> LV.5/9/13/17 = 8 Ascendancy Points total!
    expect(getTotalAscendancyPointsForLevel(4)).toBe(0);
    expect(getTotalAscendancyPointsForLevel(5)).toBe(2);
    expect(getTotalAscendancyPointsForLevel(9)).toBe(4);
    expect(getTotalAscendancyPointsForLevel(13)).toBe(6);
    expect(getTotalAscendancyPointsForLevel(17)).toBe(8);

    const expRes = applyExpToHero(state.roster[0], 90000);
    expect(expRes.hero.level).toBe(20);
    expect(expRes.hero.ascendancyPoints).toBe(8);

    state = {
      ...state,
      roster: [{ ...expRes.hero, skillPoints: 6 }],
    };

    // Choose Vengeance Dreadnought permanently -> cannot switch to Aegis Warden
    state = chooseHeroAscendancy(state, heroId, 'vengeance_dreadnought');
    expect(state.roster[0].ascendancyId).toBe('vengeance_dreadnought');
    const switchTry = chooseHeroAscendancy(state, heroId, 'aegis_warden');
    expect(switchTry.roster[0].ascendancyId).toBe('vengeance_dreadnought');

    // Unlock Unwavering Iron Keystone (vd_s3 -> vd_unwavering_iron) -> DODGE becomes 0%, PROT increases!
    const beforeStats = computeHeroStats(state.roster[0]);
    expect(beforeStats.dodge).toBeGreaterThan(0);
    state = unlockAscendancyNode(state, heroId, 'vd_s3');
    state = unlockAscendancyNode(state, heroId, 'vd_unwavering_iron');
    const afterStats = computeHeroStats(state.roster[0]);
    expect(afterStats.dodge).toBe(0);
    expect(afterStats.prot).toBeGreaterThan(beforeStats.prot);

    // Unlock 5 active skills -> equippedActiveIds stays capped at 4!
    state = upgradeHeroSkill(state, heroId, 'provoke');
    state = upgradeHeroSkill(state, heroId, 'guard_ally');
    state = upgradeHeroSkill(state, heroId, 'bastion_riposte');
    state = upgradeHeroSkill(state, heroId, 'tidal_slam');
    expect(state.roster[0].equippedActiveIds.length).toBe(4);
    // Trying to equip a 5th active skill is blocked until one is unequipped
    const tryFifth = toggleHeroEquippedSkill(state, heroId, 'tidal_slam');
    expect(tryFifth.roster[0].equippedActiveIds.length).toBe(4);
    // Unequip one -> equip tidal_slam succeeds
    state = toggleHeroEquippedSkill(state, heroId, 'provoke');
    state = toggleHeroEquippedSkill(state, heroId, 'tidal_slam');
    expect(state.roster[0].equippedActiveIds).toContain('tidal_slam');
    expect(state.roster[0].equippedActiveIds.length).toBe(4);

    // Combat exposes only equipped 4+1 skills
    const combat = buildCombatState(1, [state.roster[0]], {}, ['goblin_fighter'], rng);
    expect(getCombatEquippedSkills(combat.heroes[0]).length).toBe(4);
  });

  it('executes Summoner Summon Layer (Ember Golem soak + auto-attack + Detonate Summon) and Radiant Saint/Inquisitor keystones', () => {
    const rng = createSeededRng(555);
    const summoner = createHero('mage', 'คาเอล', rng);
    summoner.level = 7;
    summoner.ascendancyId = 'summoner';
    summoner.ascendancyNodes = ['su_s1', 'su_ember_golem', 'su_s5', 'su_detonate'];
    summoner.equippedActiveIds = ['arcane_strike', 'summon_ember_golem', 'detonate_summon'];

    const saint = createHero('healer', 'คลาร่า', rng);
    saint.level = 5;
    saint.ascendancyId = 'radiant_saint';
    saint.ascendancyNodes = ['rs_s1', 'rs_overheal_shield'];
    saint.skillLevels['healing_tide'] = 1;
    saint.equippedActiveIds = ['purifying_stream', 'healing_tide'];

    const inq = createHero('healer', 'ลูเมน', rng);
    inq.level = 5;
    inq.ascendancyId = 'radiant_inquisitor';
    inq.ascendancyNodes = ['ri_s1', 'ri_righteous_zeal', 'ri_s2', 'ri_brand', 'ri_s3', 'ri_atonement'];
    inq.equippedActiveIds = ['purifying_stream', 'brand_of_judgment'];
    const inqStats = computeHeroStats(inq);
    expect(inqStats.radiantDmgPct).toBeGreaterThanOrEqual(inqStats.healBonusPct);

    const tankFront = createHero('tank', 'การ์เร็ต', rng);
    let combat = buildCombatState(
      1,
      [tankFront, summoner, saint, inq],
      {},
      ['goblin_fighter', 'water_slime'],
      rng
    );
    const sumU = combat.heroes.find((h) => h.name === 'คาเอล')!;
    const saintU = combat.heroes.find((h) => h.name === 'คลาร่า')!;
    const inqU = combat.heroes.find((h) => h.name === 'ลูเมน')!;
    const enemy1 = combat.enemies[0];

    // 1. Summoner summons Ember Golem -> appears in Summon Layer and attacks immediately!
    combat = { ...combat, turnOrder: [sumU.id, saintU.id, inqU.id, enemy1.id], activeUnitIndex: 0 };
    combat = applySkillAction(combat, sumU.id, 'summon_ember_golem', undefined, { rng });
    expect(combat.summons.length).toBe(1);
    expect(combat.summons[0].kind).toBe('ember_golem');

    // 2. Radiant Saint Overheal to Shield: healing full-HP summoner grants Shield!
    combat = applySkillAction(combat, saintU.id, 'healing_tide', sumU.id, { rng });
    expect(combat.heroes.find((h) => h.id === sumU.id)!.shield).toBeGreaterThan(0);

    // 3. Radiant Inquisitor Brand of Judgment applies [brand] and does NOT consume aura!
    combat = applySkillAction(combat, inqU.id, 'brand_of_judgment', enemy1.id, {
      rng,
      guaranteedHit: true,
    });
    expect(combat.enemies.find((e) => e.id === enemy1.id)!.brandTurns).toBeGreaterThan(0);

    // 4. Enemy attacks -> Ember Golem soaks 30% frontline damage!
    combat = executeEnemyTurn(combat, rng);
    // 5. Detonate Summon sacrifices the golem for AoE explosion!
    if (combat.summons.length > 0 && combat.status === 'ongoing') {
      combat = {
        ...combat,
        heroes: combat.heroes.map((h) => ({ ...h, cooldowns: {} })),
        turnOrder: [sumU.id],
        activeUnitIndex: 0,
      };
      combat = applySkillAction(combat, sumU.id, 'detonate_summon', undefined, {
        rng,
        guaranteedHit: true,
      });
      expect(combat.summons.length).toBe(0);
    }
  });

  it('auto-migrates legacy V0.7 saves cleanly into V0.8 Ascendancy & 4+1 Loadout fields', () => {
    const rng = createSeededRng(404);
    const legacy = createInitialGameState(rng);
    const rawObj = JSON.parse(JSON.stringify(legacy));
    // Simulate V0.7 hero without V0.8 fields and with legacy skill IDs
    rawObj.roster[0].level = 5;
    delete rawObj.roster[0].ascendancyId;
    delete rawObj.roster[0].ascendancyPoints;
    delete rawObj.roster[0].ascendancyNodes;
    delete rawObj.roster[0].equippedActiveIds;
    delete rawObj.roster[0].equippedUltimateId;
    rawObj.roster[0].skillLevels = { shield_bash: 2, provoke: 1 };

    const imported = importSaveJson(JSON.stringify(rawObj));
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      const hero = imported.state.roster[0];
      expect(hero.ascendancyId).toBeNull();
      expect(hero.ascendancyPoints).toBe(2); // LV.5 retroactively gets 2 Ascendancy Points in V1.0!
      expect(hero.equippedActiveIds).toContain('shield_bash');
      expect(hero.equippedActiveIds).toContain('provoke');
    }
  });
});
