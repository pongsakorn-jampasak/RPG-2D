import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../src/engine/rng';
import {
  exportSaveJson,
  importSaveJson,
  loadStateFromLocalStorage,
  saveStateToLocalStorage,
} from '../../src/engine/storage';
import { createInitialGameState } from '../../src/engine/town';

describe('Save Storage & JSON Export/Import Validation', () => {
  it('exports and re-imports a valid GameState cleanly', () => {
    const rng = createSeededRng(777);
    const state = createInitialGameState(rng);
    state.gold = 999;

    const json = exportSaveJson(state);
    const imported = importSaveJson(json);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.state.gold).toBe(999);
      expect(imported.state.roster).toHaveLength(1);
    }
  });

  it('rejects malformed JSON and invalid schema safely without throwing', () => {
    expect(importSaveJson('{bad json').ok).toBe(false);
    expect(importSaveJson('{"version": 99}').ok).toBe(false);
    expect(importSaveJson('{"version": 1, "gold": "nope"}').ok).toBe(false);
  });

  it('persists and loads via Storage interface', () => {
    const store = new Map<string, string>();
    const mockStorage = {
      setItem: (k: string, v: string) => store.set(k, v),
      getItem: (k: string) => store.get(k) ?? null,
    };
    const state = createInitialGameState(createSeededRng(88));
    saveStateToLocalStorage(state, mockStorage);
    const loaded = loadStateFromLocalStorage(mockStorage);
    expect(loaded).not.toBeNull();
    expect(loaded?.gold).toBe(state.gold);
  });

  it('migrates legacy V0.5.0 saves missing rarity, traits, and recruitBoard safely', () => {
    const legacySave = {
      version: 1,
      gold: 200,
      shards: 5,
      phoenixTears: 1,
      potionsOwned: 2,
      unlockedCheckpoint: 1,
      highestFloorCleared: 2,
      demoCleared: false,
      roster: [
        {
          id: 'legacy_h1',
          name: 'อาร์เธอร์',
          primaryClassId: 'tank',
          secondaryClassId: null,
          level: 2,
          exp: 10,
          skillPoints: 1,
          skillLevels: { shield_bash: 1 },
          equipment: { weapon: null, armor: null, accessory: null },
          status: 'alive',
          deathCount: 0,
        },
      ],
      partyIds: ['legacy_h1'],
      stash: [],
      activeRun: null,
      townNotice: null,
    };

    const res = importSaveJson(JSON.stringify(legacySave));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.roster[0].backgroundId).toBeDefined();
      expect(res.state.roster[0].traits).toEqual([]);
      expect(res.state.recruitBoard).toHaveLength(6);
    }
  });

  it('migrates legacy in-progress activeRun.combat units missing dmgMin/prot/dodge so damage never becomes NaN', () => {
    const legacyCombatSave = {
      version: 1,
      gold: 100,
      shards: 2,
      phoenixTears: 1,
      potionsOwned: 1,
      unlockedCheckpoint: 1,
      highestFloorCleared: 2,
      demoCleared: false,
      roster: [
        {
          id: 'h1',
          name: 'อาร์เธอร์',
          primaryClassId: 'tank',
          secondaryClassId: null,
          rarity: 'common',
          traits: [],
          level: 1,
          exp: 0,
          skillPoints: 0,
          skillLevels: { shield_bash: 1 },
          equipment: { weapon: null, armor: null, accessory: null },
          status: 'alive',
          deathCount: 0,
        },
      ],
      partyIds: ['h1'],
      recruitBoard: [],
      stash: [],
      activeRun: {
        startCheckpoint: 1,
        currentFloor: 3,
        phase: 'combat',
        partyHeroIds: ['h1'],
        heroSnapshots: {
          h1: { hp: 100, ultimateGauge: 0, isDead: false, isDeathsDoor: false, expGained: 0 },
        },
        potionsLeft: 1,
        elementBuffFloorsLeft: 0,
        bag: { gold: 0, shards: 0, phoenixTears: 0, items: [], expEarned: 0 },
        combat: {
          floor: 3,
          round: 1,
          heroes: [
            {
              id: 'hero_h1',
              sourceId: 'h1',
              name: 'อาร์เธอร์',
              side: 'hero',
              classId: 'tank',
              rank: 1,
              size: 1,
              hp: 100,
              maxHp: 130,
              shield: 0,
              atk: 24,
              def: 15,
              speed: 5,
              fireRes: 0,
              waterRes: 0,
              baseDeathblowRes: 65,
              deathblowResPenalty: 0,
              isDeathsDoor: false,
              isDead: false,
              ultimateGauge: 0,
              cooldowns: {},
              aura: null,
              burn: null,
              buffs: [],
              skillLevels: { shield_bash: 1 },
            },
          ],
          enemies: [
            {
              id: 'enemy_gob1',
              sourceId: 'goblin_fighter',
              monsterId: 'goblin_fighter',
              name: 'กอบลินนักรบ',
              side: 'enemy',
              rank: 1,
              size: 1,
              hp: 100,
              maxHp: 100,
              shield: 0,
              atk: 26,
              def: 16,
              speed: 7,
              fireRes: 0,
              waterRes: 0,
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
            },
          ],
          turnOrder: ['hero_h1', 'enemy_gob1'],
          activeUnitIndex: 0,
          logs: [],
          status: 'ongoing',
          lastFx: null,
        },
        currentEvent: null,
        lastEventResult: null,
        lastRoomSummary: null,
        recentDrops: [],
      },
      townNotice: null,
    };

    const res = importSaveJson(JSON.stringify(legacyCombatSave));
    expect(res.ok).toBe(true);
    if (res.ok) {
      const heroUnit = res.state.activeRun!.combat!.heroes[0];
      const enemyUnit = res.state.activeRun!.combat!.enemies[0];
      expect(Number.isFinite(heroUnit.atk)).toBe(true);
      expect(Number.isFinite(heroUnit.prot)).toBe(true);
      expect(Number.isFinite(heroUnit.speed)).toBe(true);
      expect(Number.isFinite(heroUnit.critDmg)).toBe(true);
      expect(Number.isFinite(enemyUnit.atk)).toBe(true);
      expect(Number.isFinite(enemyUnit.prot)).toBe(true);
      expect(Number.isFinite(enemyUnit.speed)).toBe(true);
    }
  });
});
