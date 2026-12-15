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
      expect(imported.state.roster).toHaveLength(4);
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
      expect(res.state.roster[0].rarity).toBe('common');
      expect(res.state.roster[0].traits).toEqual([]);
      expect(res.state.recruitBoard).toHaveLength(4);
    }
  });
});
