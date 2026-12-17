import { describe, expect, it } from 'vitest';
import {
  applyMoveAction,
  applyPassAction,
  applySkillAction,
  buildCombatState,
  canUseSkill,
  executeEnemyTurn,
} from '../../src/engine/combat';
import {
  finalizePartyWipe,
  resolveCombatAftermath,
  retreatFromDungeon,
  startDungeonRun,
} from '../../src/engine/dungeon';
import { createSeededRng } from '../../src/engine/rng';
import {
  createHero,
  createInitialGameState,
  getRecruitCost,
  recruitHero,
  resurrectHeroInTemple,
} from '../../src/engine/town';

describe('Death\'s Door, Voluntary Retreat, Party Wipe & Anti Soft-Lock', () => {
  it('triggers Death\'s Door at 0 HP first, decays Deathblow Res on survive, and rescues via Healing Tide', () => {
    const rng = createSeededRng(303);
    const tank = createHero('tank', 'Tank', rng);
    const mage1 = createHero('mage', 'Mage1', rng);
    const mage2 = createHero('mage', 'Mage2', rng);
    const healer = createHero('healer', 'Healer', rng);
    healer.skillLevels['healing_tide'] = 1;
    let combat = buildCombatState(1, [tank, mage1, mage2, healer], {}, ['goblin_fighter'], rng);

    // Put Tank at 5 HP and make enemy super strong to drop him to 0 HP
    const tankId = combat.heroes[0].id;
    const healerId = combat.heroes[3].id;
    const enemyId = combat.enemies[0].id;
    combat = {
      ...combat,
      heroes: combat.heroes.map((h) =>
        h.id === tankId
          ? {
              ...h,
              hp: 5,
              dodge: 0,
              moveRes: 85,
              buffs: [{ id: 't', label: 'ยั่วยุ', turns: 2, taunt: true }],
            }
          : h
      ),
      enemies: combat.enemies.map((e) => ({ ...e, dmgMin: 400, dmgMax: 500, atk: 450, accMod: 100 })),
      turnOrder: [enemyId, healerId],
      activeUnitIndex: 0,
    };

    // Hit 1: Enters Death's Door instead of dying immediately
    combat = executeEnemyTurn(combat, () => 0.1);
    const tankDD = combat.heroes.find((h) => h.id === tankId)!;
    expect(tankDD.hp).toBe(0);
    expect(tankDD.isDeathsDoor).toBe(true);
    expect(tankDD.isDead).toBe(false);

    // Regression test for Bug #5: Hero in Death's Door CAN still use in-rank skills & advance turn!
    const ddAtRank1 = {
      ...combat,
      heroes: combat.heroes.map((h) =>
        h.id === tankId ? { ...h, rank: 1 } : h.rank === 1 ? { ...h, rank: 2 } : h
      ),
      turnOrder: [tankId, enemyId],
      activeUnitIndex: 0,
    };
    expect(canUseSkill(ddAtRank1, ddAtRank1.heroes.find((h) => h.id === tankId)!, 'shield_bash').ok).toBe(true);
    const afterDdCast = applySkillAction(ddAtRank1, tankId, 'shield_bash', enemyId, {
      rng,
      guaranteedHit: true,
    });
    expect(afterDdCast.activeUnitIndex).toBe(1);

    // Even if Death's Door Tank is pushed out of skill range (Rank 3), he can Move Forward or Pass without freezing!
    const ddAtRank3 = {
      ...combat,
      heroes: combat.heroes.map((h) =>
        h.id === tankId ? { ...h, rank: 3 } : h.rank === 3 ? { ...h, rank: 1 } : h
      ),
      turnOrder: [tankId, enemyId],
      activeUnitIndex: 0,
    };
    const afterMove = applyMoveAction(ddAtRank3, tankId, 'forward', rng);
    expect(afterMove.heroes.find((h) => h.id === tankId)!.rank).toBe(2);
    const afterPass = applyPassAction(ddAtRank3, tankId, rng);
    expect(afterPass.activeUnitIndex).toBe(1);

    // Hit 2 while at Death's Door with roll 0.1 (< 65% Deathblow Res): survives, penalty increases +10
    combat = {
      ...combat,
      heroes: combat.heroes.map((h) =>
        h.id === tankId
          ? {
              ...h,
              rank: 1,
              dodge: 0,
              buffs: [{ id: 't_hit2', label: 'ยั่วยุ', turns: 2, taunt: true }],
            }
          : h.rank === 1
            ? { ...h, rank: 2 }
            : h
      ),
      turnOrder: [enemyId, healerId],
      activeUnitIndex: 0,
    };
    combat = executeEnemyTurn(combat, () => 0.1);
    const tankSurvived = combat.heroes.find((h) => h.id === tankId)!;
    expect(tankSurvived.isDead).toBe(false);
    expect(tankSurvived.deathblowResPenalty).toBe(10);

    // Healer heals Tank with Healing Tide -> rescues from Death's Door!
    combat = { ...combat, turnOrder: [healerId, enemyId], activeUnitIndex: 0 };
    combat = applySkillAction(combat, healerId, 'healing_tide', tankId, { rng });
    const tankRescued = combat.heroes.find((h) => h.id === tankId)!;
    expect(tankRescued.hp).toBeGreaterThan(0);
    expect(tankRescued.isDeathsDoor).toBe(false);

    // Hit with roll 0.99 on deathblow check while Tank is at Rank 1 in Death's Door -> Deathblow kills Tank!
    let rollIdx = 0;
    const riggedRng = () => {
      // 1st call: hitRoll (0.05 -> hits), 2nd call: critRoll (0.9 -> no crit), 3rd call: dmgRoll (0.5), 4th call: deathblowRoll (0.99 -> DIES!)
      const seq = [0.05, 0.9, 0.5, 0.99];
      return seq[Math.min(rollIdx++, seq.length - 1)];
    };
    combat = {
      ...combat,
      heroes: combat.heroes.map((h) =>
        h.id === tankId
          ? {
              ...h,
              rank: 1,
              hp: 0,
              dodge: 0,
              isDeathsDoor: true,
              buffs: [{ id: 't2', label: 'ยั่วยุ', turns: 2, taunt: true }],
            }
          : h.rank === 1
            ? { ...h, rank: 2 }
            : h
      ),
      turnOrder: [enemyId],
      activeUnitIndex: 0,
    };
    combat = executeEnemyTurn(combat, riggedRng);
    expect(combat.heroes.find((h) => h.id === tankId)!.isDead).toBe(true);
  });

  it('on 1-3 dead + Voluntary Retreat: preserves ALL gear & EXP, resets floor, and resurrects in Temple at exact same LV./EXP', () => {
    const rng = createSeededRng(404);
    let state = createInitialGameState(rng);
    // Level up hero 0 to LV.3 with EXP 25 to verify preservation
    state.roster[0] = { ...state.roster[0], level: 3, exp: 25, skillPoints: 2 };
    const deadHeroId = state.roster[0].id;
    const deadHeroWeaponId = state.roster[0].equipment.weapon!.id;

    state = startDungeonRun(state, 1, rng);
    const run = state.activeRun!;

    // Simulate hero 0 died mid-run on floor 3 with loot in bag
    state = {
      ...state,
      activeRun: {
        ...run,
        currentFloor: 3,
        bag: { ...run.bag, gold: 88, shards: 3 },
        heroSnapshots: {
          ...run.heroSnapshots,
          [deadHeroId]: { ...run.heroSnapshots[deadHeroId], hp: 0, isDead: true },
        },
      },
    };

    const afterRetreat = retreatFromDungeon(state);
    expect(afterRetreat.activeRun).toBeNull();
    expect(afterRetreat.unlockedCheckpoint).toBe(1); // Floor reset to checkpoint 1
    expect(afterRetreat.gold).toBe(state.gold + 88); // Kept run bag gold
    expect(afterRetreat.shards).toBe(state.shards + 3);

    const heroInTemple = afterRetreat.roster.find((h) => h.id === deadHeroId)!;
    expect(heroInTemple.status).toBe('dead_in_temple');
    expect(heroInTemple.equipment.weapon?.id).toBe(deadHeroWeaponId); // Kept equipped weapon!

    // Resurrect in Temple -> exact same LV.3 & EXP 25!
    const afterRes = resurrectHeroInTemple(afterRetreat, deadHeroId);
    const revived = afterRes.roster.find((h) => h.id === deadHeroId)!;
    expect(revived.status).toBe('alive');
    expect(revived.level).toBe(3);
    expect(revived.exp).toBe(25);
    expect(revived.deathCount).toBe(1);
    expect(afterRes.phoenixTears).toBe(afterRetreat.phoenixTears - 1);
  });

  it('on Party Wipe (all 4 dead): permanently deletes heroes + all run/equipped gear, keeps Stash & Checkpoint, enables FREE novice recruit', () => {
    const rng = createSeededRng(505);
    let state = createInitialGameState(rng);
    const extraMage = createHero('mage', 'ExtraMage', rng);
    state = {
      ...state,
      unlockedCheckpoint: 5,
      roster: [...state.roster, extraMage],
      partyIds: [...state.partyIds, extraMage.id],
      stash: [createHero('tank', 'Temp', rng).equipment.weapon!],
    };
    const stashCountBefore = state.stash.length;
    const townGoldBefore = state.gold;

    state = startDungeonRun(state, 5, rng);
    const run = state.activeRun!;
    const wipedCombat = {
      ...run.combat!,
      status: 'defeat' as const,
      heroes: run.combat!.heroes.map((h) => ({ ...h, hp: 0, isDead: true })),
    };

    state = resolveCombatAftermath({
      ...state,
      activeRun: {
        ...run,
        bag: { ...run.bag, gold: 500, shards: 10 },
        combat: wipedCombat,
      },
    });

    expect(state.activeRun?.phase).toBe('party_wipe');

    const afterWipe = finalizePartyWipe(state);
    expect(afterWipe.activeRun).toBeNull();
    expect(afterWipe.roster).toHaveLength(0); // All 4 permanently gone (not in temple!)
    expect(afterWipe.gold).toBe(townGoldBefore); // Lost 500 run bag gold
    expect(afterWipe.stash).toHaveLength(stashCountBefore); // Town stash survived
    expect(afterWipe.unlockedCheckpoint).toBe(5); // Checkpoint 5 survived

    // Anti Soft-lock: recruiting is FREE (0 gold) when living roster < 4!
    expect(getRecruitCost(afterWipe)).toBe(0);
    const recruited = recruitHero(afterWipe, 'tank', rng);
    expect(recruited.roster).toHaveLength(1);
    expect(recruited.gold).toBe(townGoldBefore);
  });
});
