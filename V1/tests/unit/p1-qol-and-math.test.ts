import { describe, expect, it } from 'vitest';
import { createArtifactEquipmentItem } from '../../src/data/artifacts';
import { buildCombatState, calculateDamage, predictEnemyIntent } from '../../src/engine/combat';
import { createSeededRng } from '../../src/engine/rng';
import {
  getBgmEnabled,
  getSfxMuted,
  mapCombatFxToSfx,
  playSfx,
  setBgmEnabled,
  setBgmMood,
  setSfxMuted,
} from '../../src/engine/sfx';
import { computeProtMitigation } from '../../src/engine/stats';
import { saveStateToLocalStorage } from '../../src/engine/storage';
import { createHero, createInitialGameState } from '../../src/engine/town';
import type { CombatEventFX } from '../../src/types/game';

describe('P1 Quality-of-Life, Math & Safety Improvements (#2, #4, #5, #6)', () => {
  it('P1 #2: maps combat FX to SFX categories and handles mute/headless AudioContext gracefully', () => {
    const baseFx: Omit<CombatEventFX, 'kind'> = {
      id: 'fx_1',
      actorId: 'a',
      targetIds: ['b'],
      element: 'fire',
    };

    expect(mapCombatFxToSfx({ ...baseFx, kind: 'vaporize' })).toBe('reaction');
    expect(mapCombatFxToSfx({ ...baseFx, kind: 'melt' })).toBe('reaction');
    expect(mapCombatFxToSfx({ ...baseFx, kind: 'overload' })).toBe('reaction');
    expect(mapCombatFxToSfx({ ...baseFx, kind: 'crit' })).toBe('crit');
    expect(mapCombatFxToSfx({ ...baseFx, kind: 'heal' })).toBe('heal');
    expect(mapCombatFxToSfx({ ...baseFx, kind: 'buff' })).toBe('buff');
    expect(mapCombatFxToSfx({ ...baseFx, kind: 'dodge' })).toBe('dodge');
    expect(mapCombatFxToSfx({ ...baseFx, kind: 'sin_skill' })).toBe('ultimate');
    expect(mapCombatFxToSfx({ ...baseFx, kind: 'deaths_door' })).toBe('defeat');
    expect(mapCombatFxToSfx({ ...baseFx, kind: 'hit' })).toBe('hit');

    setSfxMuted(true);
    expect(getSfxMuted()).toBe(true);
    expect(() => playSfx('victory')).not.toThrow();

    setSfxMuted(false);
    expect(getSfxMuted()).toBe(false);
    expect(() => playSfx('hit')).not.toThrow();
  });

  it('P1 #4: returns structured error from saveStateToLocalStorage on QuotaExceededError', () => {
    const state = createInitialGameState(createSeededRng(1));
    const okStorage = { setItem: () => {} };
    expect(saveStateToLocalStorage(state, okStorage)).toEqual({ ok: true });

    const quotaStorage = {
      setItem: () => {
        const err = new Error('Storage quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      },
    };
    const res = saveStateToLocalStorage(state, quotaStorage);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('QuotaExceeded');
  });

  it('P1 #5: applies linear PROT up to 50% and smooth diminishing returns above 50% (capped at 82%)', () => {
    expect(computeProtMitigation(-20)).toBe(1);
    expect(computeProtMitigation(0)).toBe(1);
    expect(computeProtMitigation(25)).toBeCloseTo(0.75, 5);
    expect(computeProtMitigation(50)).toBeCloseTo(0.5, 5);
    // Above 50%: 50 / (50 + prot) -> linear effective HP scaling instead of explosive 1 - prot/100
    expect(computeProtMitigation(75)).toBeCloseTo(50 / 125, 5); // 0.40 instead of 0.25
    expect(computeProtMitigation(82)).toBeCloseTo(50 / 132, 5);
    expect(computeProtMitigation(120)).toBeCloseTo(50 / 132, 5); // capped at 82

    // High PROT reduces damage substantially without approaching zero
    const dmgAt50 = calculateDamage(100, 1.0, 50, 0, 1.0);
    const dmgAt75 = calculateDamage(100, 1.0, 75, 0, 1.0);
    expect(dmgAt50).toBe(50);
    expect(dmgAt75).toBe(40);
  });

  it('P1 #6: generates Boss Artifact IDs via engine/rng.ts makeId with seeded RNG suffix and unique counter', () => {
    const itemA = createArtifactEquipmentItem('artifact_f50_mammon_scale', undefined, createSeededRng(999));
    const itemB = createArtifactEquipmentItem('artifact_f50_mammon_scale', undefined, createSeededRng(999));
    expect(itemA).not.toBeNull();
    expect(itemB).not.toBeNull();
    expect(itemA!.id).toMatch(/^relic_artifact_f50_mammon_scale_/);
    expect(itemA!.id).not.toBe(itemB!.id); // unique monotonic counter prevents collisions
    // Seeded RNG suffix (last segment) is deterministic for identical seeds
    const suffixA = itemA!.id.split('_').pop();
    const suffixB = itemB!.id.split('_').pop();
    expect(suffixA).toBe(suffixB);
  });

  it('Phase 2: predicts enemy intent (reaction danger vs normal attack vs frozen) and toggles BGM cleanly', () => {
    const rng = createSeededRng(321);
    const tank = createHero('tank', 'T', rng);
    const combat = buildCombatState(1, [tank], {}, ['goblin_fighter', 'ember_imp'], rng);
    const imp = combat.enemies.find((e) => e.monsterId === 'ember_imp')!;

    // Normal intent (Ember Imp at Rank 2 casts Fireball -> element)
    const normalIntent = predictEnemyIntent(combat, imp);
    expect(normalIntent.kind).toBe('element');

    // When tank has Water aura, Ember Imp intent escalates to reaction danger!
    const reactionCombat = {
      ...combat,
      heroes: combat.heroes.map((h) => ({ ...h, aura: { element: 'water' as const, turns: 2 } })),
    };
    const dangerIntent = predictEnemyIntent(reactionCombat, imp);
    expect(dangerIntent.kind).toBe('danger');
    expect(dangerIntent.label).toContain('ปิดคอมโบ');

    // Frozen enemy telegraphs frozen state
    const frozenIntent = predictEnemyIntent(combat, { ...imp, frozenTurns: 1 });
    expect(frozenIntent.label).toContain('แช่แข็ง');

    // BGM state toggles safely in Node/headless
    setBgmEnabled(true);
    expect(getBgmEnabled()).toBe(true);
    expect(() => setBgmMood('boss')).not.toThrow();
    setBgmEnabled(false);
    expect(getBgmEnabled()).toBe(false);
  });
});
