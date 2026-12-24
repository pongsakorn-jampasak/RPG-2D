import { describe, expect, it } from 'vitest';
import { getItemTierForFloor } from '../../src/data/items';
import { CHECKPOINT_FLOORS, getBiomeForFloor, MAX_DUNGEON_FLOOR } from '../../src/data/monsters';
import { ROOM_EVENTS } from '../../src/data/events';
import {
  enterFloor,
  resolveCombatAftermath,
  resolveRoomEventChoice,
  startDungeonRun,
} from '../../src/engine/dungeon';
import { generateEquipment } from '../../src/engine/items';
import { createSeededRng } from '../../src/engine/rng';
import { importSaveJson } from '../../src/engine/storage';
import { createHero, createInitialGameState } from '../../src/engine/town';

describe('V2.0 100-Floor Cap, 9 Biomes, 9 Item Tiers, Rogue Event & V0.8 Save Migration', () => {
  it('enforces 100-floor cap across 9 biomes and 20 checkpoints (1..95), with 9 scaling Item Tiers', () => {
    expect(MAX_DUNGEON_FLOOR).toBe(100);
    expect(CHECKPOINT_FLOORS).toEqual([
      1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95,
    ]);

    expect(getBiomeForFloor(1)).toBe(1);
    expect(getBiomeForFloor(15)).toBe(2);
    expect(getBiomeForFloor(30)).toBe(3);
    expect(getBiomeForFloor(40)).toBe(4);
    expect(getBiomeForFloor(50)).toBe(5);
    expect(getBiomeForFloor(60)).toBe(6);
    expect(getBiomeForFloor(75)).toBe(7);
    expect(getBiomeForFloor(85)).toBe(8);
    expect(getBiomeForFloor(100)).toBe(9);

    expect(getItemTierForFloor(1)).toBe(1);
    expect(getItemTierForFloor(15)).toBe(2);
    expect(getItemTierForFloor(25)).toBe(3);
    expect(getItemTierForFloor(35)).toBe(4);
    expect(getItemTierForFloor(50)).toBe(5);
    expect(getItemTierForFloor(60)).toBe(6);
    expect(getItemTierForFloor(75)).toBe(7);
    expect(getItemTierForFloor(85)).toBe(8);
    expect(getItemTierForFloor(100)).toBe(9);

    const rng = createSeededRng(88);
    const wT1 = generateEquipment(1, { forcedSlot: 'weapon', forcedRarity: 'epic', rng });
    const wT5 = generateEquipment(50, { forcedSlot: 'weapon', forcedRarity: 'epic', rng });
    const wT9 = generateEquipment(100, { forcedSlot: 'weapon', forcedRarity: 'epic', rng });
    expect(wT5.baseStats.atkFlat!).toBeGreaterThan(wT1.baseStats.atkFlat! * 2);
    expect(wT9.baseStats.atkFlat!).toBeGreaterThan(wT5.baseStats.atkFlat! * 1.4);

    // Entering floor 120 clamps to MAX_DUNGEON_FLOOR (100)
    let state = createInitialGameState(rng);
    state = { ...state, unlockedCheckpoint: 95 };
    state = startDungeonRun(state, 95, rng);
    state = enterFloor(state, 120, { rng });
    expect(state.activeRun!.currentFloor).toBe(100);

    // Clearing Floor 50 still awards victory_v1 and unlocks Checkpoint 50 for Floors 51-100
    state = enterFloor(state, 50, { rng });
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
    expect(state.activeRun!.phase).toBe('victory_v1');

    // Clearing Floor 100 awards victory_v2 and v2Cleared
    state = enterFloor(state, 100, { rng });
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
    expect(state.v2Cleared).toBe(true);
    expect(state.highestFloorCleared).toBe(100);
    expect(state.activeRun!.phase).toBe('victory_v2');
  });

  it('supports Rogue 100% trap disarm on Mysterious Chest event', () => {
    const rng = createSeededRng(99);
    let state = createInitialGameState(rng);
    const rogue = createHero('rogue', 'น็อกซ์', rng);
    state = { ...state, roster: [...state.roster, rogue], partyIds: [...state.partyIds, rogue.id] };
    state = startDungeonRun(state, 1, rng);

    const chestEvent = ROOM_EVENTS.find((e) => e.id === 'mysterious_chest')!;
    state = {
      ...state,
      activeRun: {
        ...state.activeRun!,
        currentFloor: 14,
        phase: 'event',
        combat: null,
        currentEvent: chestEvent,
      },
    };
    state = resolveRoomEventChoice(state, 'disarm', rng);
    expect(state.activeRun!.phase).toBe('post_room');
    expect(state.activeRun!.bag.items.length).toBe(1);
    expect(state.activeRun!.lastEventResult).toContain('ปลดกับดัก');
  });

  it('auto-migrates legacy V0.8 version 1 saves into V1.0 version 2 cleanly', () => {
    const legacyV08 = {
      version: 1,
      gold: 250,
      shards: 5,
      phoenixTears: 1,
      potionsOwned: 2,
      unlockedCheckpoint: 5,
      highestFloorCleared: 7,
      demoCleared: false,
      roster: [
        {
          id: 'h_legacy',
          name: 'อาร์เธอร์',
          primaryClassId: 'tank',
          secondaryClassId: null,
          rarity: 'rare',
          traits: ['steadfast'],
          level: 5,
          exp: 10,
          skillPoints: 2,
          skillLevels: { shield_bash: 1 },
          equipment: { weapon: null, armor: null, accessory: null },
          status: 'alive',
          deathCount: 0,
        },
      ],
      partyIds: ['h_legacy'],
      stash: [],
      activeRun: null,
      townNotice: null,
    };

    const res = importSaveJson(JSON.stringify(legacyV08));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.version).toBe(2);
      expect(res.state.roster[0].backgroundId).toBeDefined();
      expect(res.state.roster[0].equipment.artifact).toBeNull();
      expect(res.state.claimedBossArtifacts).toEqual({});
      expect(res.state.relicVault).toEqual([]);
    }
  });
});
