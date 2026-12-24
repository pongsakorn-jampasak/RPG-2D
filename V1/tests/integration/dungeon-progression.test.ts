import { describe, expect, it } from 'vitest';
import { ROOM_EVENTS } from '../../src/data/events';
import {
  enterFloor,
  equipRunBagItem,
  resolveCombatAftermath,
  resolveRoomEventChoice,
  retreatFromDungeon,
  startDungeonRun,
} from '../../src/engine/dungeon';
import { generateEquipment } from '../../src/engine/items';
import { createSeededRng } from '../../src/engine/rng';
import { computeHeroStats } from '../../src/engine/stats';
import { createHero, createInitialGameState, upgradeHeroSkill } from '../../src/engine/town';

describe('Integration: V0.5 10-Floor Progression, Events, Checkpoint 5 & Boss Floor 10', () => {
  it('supports free skill mixing, resolves all 3 room events, unlocks Checkpoint 5, and clears Boss Floor 10', () => {
    const rng = createSeededRng(12345);
    let state = createInitialGameState(rng);

    // Add Mage (with 3 SP) and Healer to test full party progression & healer event
    const mage = createHero('mage', 'ไลรา', rng);
    mage.skillPoints = 3;
    const healer = createHero('healer', 'ไอริส', rng);
    state = {
      ...state,
      roster: [...state.roster, mage, healer],
      partyIds: [...state.partyIds, mage.id, healer.id],
    };

    // 1. Mage unlocks Fire Bolt -> Fire Wall AND Water Ball outward from physical center
    state = upgradeHeroSkill(state, mage.id, 'fire_bolt');
    state = upgradeHeroSkill(state, mage.id, 'fire_wall');
    state = upgradeHeroSkill(state, mage.id, 'water_ball');
    const updatedMage = state.roster.find((h) => h.id === mage.id)!;
    expect(updatedMage.skillLevels['fire_wall']).toBe(1);
    expect(updatedMage.skillLevels['water_ball']).toBe(1);

    // 2. Start Run at Floor 1
    state = startDungeonRun(state, 1, rng);
    expect(state.activeRun?.currentFloor).toBe(1);
    expect(state.activeRun?.phase).toBe('combat');

    // 3. Test Healing Spring [Healer] special choice
    state = {
      ...state,
      activeRun: {
        ...state.activeRun!,
        currentFloor: 2,
        phase: 'event',
        combat: null,
        currentEvent: ROOM_EVENTS[0], // healing_spring
      },
    };
    state = resolveRoomEventChoice(state, 'bless', rng);
    expect(state.activeRun?.phase).toBe('post_room');
    const snaps = Object.values(state.activeRun!.heroSnapshots);
    expect(snaps.every((s) => s.ultimateGauge === 30)).toBe(true);

    // 4. Test Elemental Shrine offer_blood choice (+25% elem buff for 4 floors)
    state = {
      ...state,
      activeRun: {
        ...state.activeRun!,
        currentFloor: 3,
        phase: 'event',
        currentEvent: ROOM_EVENTS[2], // elemental_shrine
      },
    };
    state = resolveRoomEventChoice(state, 'offer_blood', rng);
    expect(state.activeRun?.elementBuffFloorsLeft).toBe(4);

    // 5. Enter Floor 5 (Mini-Boss) and simulate victory -> unlocks Checkpoint 5 + Rare item + Phoenix Tear
    state = enterFloor(state, 5, { rng });
    expect(state.activeRun?.combat?.enemies.some((e) => e.monsterId === 'flame_goblin_knight')).toBe(true);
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
    expect(state.unlockedCheckpoint).toBe(5);
    expect(state.activeRun?.phase).toBe('checkpoint_choice');
    expect(state.activeRun?.bag.phoenixTears).toBeGreaterThanOrEqual(1);
    expect(state.activeRun?.bag.items.some((i) => i.rarity === 'epic')).toBe(true);

    // 6. Return safely from Checkpoint 5, then warp back to Floor 5 and clear Boss Floor 10
    state = retreatFromDungeon(state, { isSafeReturn: true });
    expect(state.activeRun).toBeNull();
    expect(state.unlockedCheckpoint).toBe(5);

    state = startDungeonRun(state, 5, rng);
    state = enterFloor(state, 10, { rng });
    expect(state.activeRun?.combat?.enemies.some((e) => e.monsterId === 'ancient_vine_lord')).toBe(true);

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
    expect(state.unlockedCheckpoint).toBe(10);
    expect(state.activeRun?.phase).toBe('checkpoint_choice');
    expect(state.claimedBossArtifacts['ancient_vine_lord']).toBe(true);
    expect(state.activeRun?.bag.items.some((i) => i.artifactId === 'artifact_f10_vine_heart')).toBe(
      true
    );

    // 7. Jump to Floor 50 (Sin Boss #3: Mammon) and verify V1.0 Victory Milestone!
    state = enterFloor(state, 50, { rng });
    expect(state.activeRun?.combat?.enemies.some((e) => e.monsterId === 'sin_mammon')).toBe(true);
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
    expect(state.v1Cleared).toBe(true);
    expect(state.highestFloorCleared).toBe(50);
    expect(state.activeRun?.phase).toBe('victory_v1');
    expect(state.claimedBossArtifacts['sin_mammon']).toBe(true);
  });

  it('allows instant equipping dropped loot in post_room, swaps old item to run bag, and updates hero stats immediately', () => {
    const rng = createSeededRng(65432);
    let state = createInitialGameState(rng);
    const tank = state.roster[0];
    // Starter hero has NO armor initially
    expect(tank.equipment.armor).toBeNull();
    const oldMaxHp = computeHeroStats(tank).maxHp;

    state = startDungeonRun(state, 1, rng);
    const armor1 = generateEquipment(4, { forcedRarity: 'rare', forcedSlot: 'armor', rng });
    const armor2 = {
      ...generateEquipment(8, { forcedRarity: 'epic', forcedSlot: 'armor', rng }),
      baseStats: { hpFlat: 56, prot: 14 },
    };

    // Put run in post_room with dropped armors in bag & recentDrops
    state = {
      ...state,
      activeRun: {
        ...state.activeRun!,
        phase: 'post_room',
        combat: null,
        bag: { ...state.activeRun!.bag, items: [armor1, armor2] },
        recentDrops: [armor1, armor2],
      },
    };

    // First equip fills empty armor slot
    state = equipRunBagItem(state, tank.id, armor1.id);
    expect(state.roster.find((h) => h.id === tank.id)!.equipment.armor?.id).toBe(armor1.id);

    // Second equip swaps armor1 back to run bag and equips armor2!
    state = equipRunBagItem(state, tank.id, armor2.id);
    const updatedTank = state.roster.find((h) => h.id === tank.id)!;
    expect(updatedTank.equipment.armor?.id).toBe(armor2.id);
    expect(state.activeRun!.bag.items.some((i) => i.id === armor1.id)).toBe(true);
    expect(state.activeRun!.bag.items.some((i) => i.id === armor2.id)).toBe(false);
    expect(computeHeroStats(updatedTank).maxHp).toBeGreaterThan(oldMaxHp);
    expect(state.activeRun!.heroSnapshots[tank.id].hp).toBe(oldMaxHp);
  });

  it('prevents free infinite healing when swapping +HP armor repeatedly and preserves Death\'s Door at 0 HP', () => {
    const rng = createSeededRng(77777);
    let state = createInitialGameState(rng);
    const tank = state.roster[0];
    const baseMaxHp = computeHeroStats(tank).maxHp;

    state = startDungeonRun(state, 1, rng);

    const lowArmor = {
      ...generateEquipment(2, { forcedRarity: 'common', forcedSlot: 'armor', rng }),
      id: 'armor_low_hp',
      baseStats: { hpFlat: 10, prot: 4 },
      affixes: [],
    };
    const highArmor = {
      ...generateEquipment(8, { forcedRarity: 'epic', forcedSlot: 'armor', rng }),
      id: 'armor_high_hp',
      baseStats: { hpFlat: 80, prot: 14 },
      affixes: [],
    };

    // Put injured tank (30 HP) in post_room with both armors
    state = {
      ...state,
      activeRun: {
        ...state.activeRun!,
        phase: 'post_room',
        combat: null,
        heroSnapshots: {
          ...state.activeRun!.heroSnapshots,
          [tank.id]: {
            ...state.activeRun!.heroSnapshots[tank.id],
            hp: 30,
            isDeathsDoor: false,
          },
        },
        bag: { ...state.activeRun!.bag, items: [lowArmor, highArmor] },
        recentDrops: [lowArmor, highArmor],
      },
    };

    // Equip lowArmor -> highArmor -> lowArmor -> highArmor repeatedly
    state = equipRunBagItem(state, tank.id, lowArmor.id);
    expect(state.activeRun!.heroSnapshots[tank.id].hp).toBe(30);

    for (let i = 0; i < 4; i++) {
      state = equipRunBagItem(state, tank.id, highArmor.id);
      expect(state.activeRun!.heroSnapshots[tank.id].hp).toBe(30);
      state = equipRunBagItem(state, tank.id, lowArmor.id);
      expect(state.activeRun!.heroSnapshots[tank.id].hp).toBe(30);
    }

    // Clamps current HP down when dropping maxHp, and swapping back does not heal
    state = equipRunBagItem(state, tank.id, highArmor.id);
    const highMaxHp = computeHeroStats(state.roster.find((h) => h.id === tank.id)!).maxHp;
    expect(highMaxHp).toBe(baseMaxHp + 80);

    state = {
      ...state,
      activeRun: {
        ...state.activeRun!,
        heroSnapshots: {
          ...state.activeRun!.heroSnapshots,
          [tank.id]: { ...state.activeRun!.heroSnapshots[tank.id], hp: highMaxHp },
        },
      },
    };
    state = equipRunBagItem(state, tank.id, lowArmor.id);
    const lowMaxHp = computeHeroStats(state.roster.find((h) => h.id === tank.id)!).maxHp;
    expect(state.activeRun!.heroSnapshots[tank.id].hp).toBe(lowMaxHp);

    state = equipRunBagItem(state, tank.id, highArmor.id);
    expect(state.activeRun!.heroSnapshots[tank.id].hp).toBe(lowMaxHp);

    // Death's Door (0 HP) must stay at 0 HP on gear swap
    state = {
      ...state,
      activeRun: {
        ...state.activeRun!,
        heroSnapshots: {
          ...state.activeRun!.heroSnapshots,
          [tank.id]: {
            ...state.activeRun!.heroSnapshots[tank.id],
            hp: 0,
            isDeathsDoor: true,
          },
        },
      },
    };
    state = equipRunBagItem(state, tank.id, lowArmor.id);
    expect(state.activeRun!.heroSnapshots[tank.id].hp).toBe(0);
    expect(state.activeRun!.heroSnapshots[tank.id].isDeathsDoor).toBe(true);
  });
});
