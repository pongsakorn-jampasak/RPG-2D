import { describe, expect, it } from 'vitest';
import { BOSS_ARTIFACT_LIST } from '../../src/data/artifacts';
import {
  applySkillAction,
  buildCombatState,
  executeEnemyTurn,
  getUnitEffectiveStats,
} from '../../src/engine/combat';
import {
  enterFloor,
  MAMMON_TOLL_GOLD_COST,
  payMammonTollInCombat,
  resolveCombatAftermath,
  retreatFromDungeon,
  startDungeonRun,
} from '../../src/engine/dungeon';
import { createSeededRng } from '../../src/engine/rng';
import {
  createHero,
  createInitialGameState,
  reforgeVaultArtifact,
} from '../../src/engine/town';

describe('V1.0 First 3 Deadly Sin Bosses (F30 Asmodeus · F40 Beelzebub · F50 Mammon) & 10 One-Time Boss Artifacts', () => {
  it('Asmodeus (F30 Lust): pulls backline Rank 3-4 forward, applies Soul Link splash, and cycles 3 Heads', () => {
    const rng = createSeededRng(3030);
    const party = [
      createHero('tank', 'T', rng),
      createHero('swordsman', 'S', rng),
      createHero('mage', 'M', rng),
      createHero('healer', 'H', rng),
    ];
    let combat = buildCombatState(30, party, {}, ['sin_asmodeus'], rng);
    const boss = combat.enemies[0];
    expect(boss.sinBossId).toBe('asmodeus');
    expect(boss.sinPhase).toBe(0);

    // Phase 0 (Human Head): Curtain Pull targets backline Rank 3-4, pulls them forward + applies Soul Link!
    combat = { ...combat, turnOrder: [boss.id, combat.heroes[0].id], activeUnitIndex: 0 };
    combat = executeEnemyTurn(combat, rng);
    expect(combat.logs.some((l) => l.includes('ม่านละครลวงตา'))).toBe(true);
    expect(combat.heroes.some((h) => (h.soulLinkTurns ?? 0) > 0)).toBe(true);
  });

  it('Beelzebub (F40 Gluttony): Devour strips hero buffs/shields to heal & stack Gluttony, while Poison cuts Beelzebub healing', () => {
    const rng = createSeededRng(4040);
    const party = [
      createHero('tank', 'T', rng),
      createHero('healer', 'H', rng),
    ];
    let combat = buildCombatState(40, party, {}, ['sin_beelzebub'], rng);
    const boss = combat.enemies[0];
    expect(boss.sinBossId).toBe('beelzebub');

    // Give Tank a shield & buff, hurt Beelzebub slightly, and poison Beelzebub 5 stacks (-40% heal cut!)
    combat = {
      ...combat,
      heroes: combat.heroes.map((h) => ({
        ...h,
        shield: 120,
        buffs: [{ id: 'b1', label: 'บัฟเกราะ', turns: 2, protFlat: 15 }],
      })),
      enemies: combat.enemies.map((e) => ({
        ...e,
        hp: e.maxHp - 1000,
        poisonStacks: Array.from({ length: 5 }, () => ({ turns: 3, damage: 20, sourceName: 'Rogue' })),
      })),
      turnOrder: [boss.id, combat.heroes[0].id],
      activeUnitIndex: 0,
    };

    // Force Devour by running enemy turns until Devour log appears or testing directly
    let sawDevour = false;
    for (let i = 0; i < 6 && !sawDevour; i++) {
      const bNow = combat.enemies[0];
      combat = {
        ...combat,
        heroes: combat.heroes.map((h) => ({
          ...h,
          hp: h.maxHp,
          isDead: false,
          isDeathsDoor: false,
          shield: 100,
          buffs: [{ id: `b_${i}`, label: 'บัฟเกราะ', turns: 2, protFlat: 15 }],
        })),
        turnOrder: [bNow.id, combat.heroes[0].id],
        activeUnitIndex: 0,
      };
      combat = executeEnemyTurn(combat, rng);
      if (combat.logs.some((l) => l.includes('เขมือบบัฟ'))) {
        sawDevour = true;
      }
    }
    expect(sawDevour).toBe(true);
    expect((combat.enemies[0].gluttonyStacks ?? 0)).toBeGreaterThanOrEqual(1);
    expect(combat.logs.some((l) => l.includes('ถูกพิษตัดฮีล'))).toBe(true);
  });

  it('Mammon (F50 Greed): Golden Toll Shield broken 2.5x by Overload, and Pay Mammon Toll mitigates damage', () => {
    const rng = createSeededRng(5050);
    let state = createInitialGameState(rng);
    const mage = createHero('mage', 'ไลรา', rng);
    mage.skillLevels['chain_lightning'] = 1;
    mage.equippedActiveIds = ['arcane_strike', 'chain_lightning'];
    state = {
      ...state,
      gold: 500,
      unlockedCheckpoint: 45,
      roster: [...state.roster, mage],
      partyIds: [...state.partyIds, mage.id],
    };

    state = startDungeonRun(state, 45, rng);
    state = enterFloor(state, 50, { rng });
    const mammon = state.activeRun!.combat!.enemies.find((e) => e.sinBossId === 'mammon')!;
    expect(mammon).toBeDefined();

    // Pay Mammon Toll (-100G) marks round as mitigated!
    const goldBefore = state.gold + state.activeRun!.bag.gold;
    state = payMammonTollInCombat(state);
    expect(state.gold + state.activeRun!.bag.gold).toBe(goldBefore - MAMMON_TOLL_GOLD_COST);
    expect(state.activeRun!.combat!.mammonTollPaidRound).toBe(state.activeRun!.combat!.round);

    // Overload (Fire + Lightning) shreds Mammon's Golden Shield at 2.5x!
    const mageU = state.activeRun!.combat!.heroes.find((h) => h.name === 'ไลรา')!;
    let combat = {
      ...state.activeRun!.combat!,
      enemies: state.activeRun!.combat!.enemies.map((e) =>
        e.id === mammon.id ? { ...e, shield: 300, aura: { element: 'fire' as const, turns: 2 } } : e
      ),
      turnOrder: [mageU.id, mammon.id],
      activeUnitIndex: 0,
    };
    combat = applySkillAction(combat, mageU.id, 'chain_lightning', mammon.id, {
      rng,
      guaranteedHit: true,
    });
    expect(combat.logs.some((l) => l.includes('โอเวอร์โหลด'))).toBe(true);
    expect(combat.enemies.find((e) => e.id === mammon.id)!.shield).toBeLessThan(300);

    // Verify Shackle reduces ATK/PROT when active
    const heroUnit = combat.heroes[0];
    const normalEff = getUnitEffectiveStats(heroUnit);
    const shackledEff = getUnitEffectiveStats({
      ...heroUnit,
      shackleTurns: 2,
      shackleAtkPenalty: 20,
      shackleProtPenalty: 12,
    });
    expect(shackledEff.atk).toBeLessThan(normalEff.atk);
    expect(shackledEff.prot).toBeLessThanOrEqual(normalEff.prot);
  });

  it('drops each of the 14 Boss Artifacts ONLY ONCE per save, registers into Relic Vault, and allows Reforge if lost', () => {
    expect(BOSS_ARTIFACT_LIST).toHaveLength(14);
    const rng = createSeededRng(7070);
    let state = createInitialGameState(rng);
    state = { ...state, gold: 2000, shards: 50, unlockedCheckpoint: 30 };

    // First kill of Asmodeus (F30) drops Asmodeus's Masque!
    state = startDungeonRun(state, 30, rng);
    state = resolveCombatAftermath(
      {
        ...state,
        activeRun: {
          ...state.activeRun!,
          combat: {
            ...state.activeRun!.combat!,
            status: 'victory',
            enemies: state.activeRun!.combat!.enemies.map((e) => ({ ...e, hp: 0, isDead: true })),
          },
        },
      },
      rng
    );
    expect(state.claimedBossArtifacts['sin_asmodeus']).toBe(true);
    expect(
      state.activeRun!.bag.items.some((i) => i.artifactId === 'artifact_f30_asmodeus_masque')
    ).toBe(true);

    // Return safely to town -> registers into Relic Vault!
    state = retreatFromDungeon(state, { isSafeReturn: true });
    expect(state.relicVault).toContain('artifact_f30_asmodeus_masque');

    // Second kill of Asmodeus does NOT drop a duplicate Artifact!
    state = startDungeonRun(state, 30, rng);
    state = resolveCombatAftermath(
      {
        ...state,
        activeRun: {
          ...state.activeRun!,
          combat: {
            ...state.activeRun!.combat!,
            status: 'victory',
            enemies: state.activeRun!.combat!.enemies.map((e) => ({ ...e, hp: 0, isDead: true })),
          },
        },
      },
      rng
    );
    expect(
      state.activeRun!.bag.items.some((i) => i.artifactId === 'artifact_f30_asmodeus_masque')
    ).toBe(false);

    // Simulate losing the Masque from stash -> Reforge from Relic Vault succeeds!
    state = retreatFromDungeon(state, { isSafeReturn: true });
    state = {
      ...state,
      stash: state.stash.filter((i) => i.artifactId !== 'artifact_f30_asmodeus_masque'),
    };
    state = reforgeVaultArtifact(state, 'artifact_f30_asmodeus_masque');
    expect(state.stash.some((i) => i.artifactId === 'artifact_f30_asmodeus_masque')).toBe(true);
  });
});
