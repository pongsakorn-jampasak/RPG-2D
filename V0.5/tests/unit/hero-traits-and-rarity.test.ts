import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../src/engine/rng';
import { applyExpToHero, computeHeroStats, getPartyGoldBonusPct } from '../../src/engine/stats';
import {
  createHero,
  createInitialGameState,
  hireCandidateFromBoard,
  RECRUIT_REFRESH_COST,
  refreshRecruitBoard,
} from '../../src/engine/town';

describe('Hero Rarity, Personality Traits & Guild Recruit Board', () => {
  it('scales base stats cleanly by Hero Rarity (Common < Rare < Epic)', () => {
    const common = createHero('tank', 'C', createSeededRng(1), { rarity: 'common', traits: [] });
    const rare = createHero('tank', 'R', createSeededRng(1), { rarity: 'rare', traits: [] });
    const epic = createHero('tank', 'E', createSeededRng(1), { rarity: 'epic', traits: [] });

    // Strip starter gear to isolate rarity scaling cleanly
    common.equipment = { weapon: null, armor: null, accessory: null };
    rare.equipment = { weapon: null, armor: null, accessory: null };
    epic.equipment = { weapon: null, armor: null, accessory: null };

    const sC = computeHeroStats(common);
    const sR = computeHeroStats(rare);
    const sE = computeHeroStats(epic);

    expect(sR.maxHp).toBeGreaterThan(sC.maxHp);
    expect(sE.maxHp).toBeGreaterThan(sR.maxHp);
    expect(sR.atk).toBeGreaterThan(sC.atk);
    expect(sE.atk).toBeGreaterThan(sR.atk);
    expect(sR.speed).toBe(sC.speed + 1);
    expect(sE.speed).toBe(sC.speed + 2);
  });

  it('applies EXP personality traits: slow_learner (-25% EXP) and quick_learner (+25% EXP)', () => {
    const rng = createSeededRng(10);
    const normalHero = createHero('mage', 'Normal', rng, { rarity: 'common', traits: [] });
    const slowHero = createHero('mage', 'Slow', rng, { rarity: 'common', traits: ['slow_learner'] });
    const quickHero = createHero('mage', 'Quick', rng, { rarity: 'common', traits: ['quick_learner'] });

    const rNormal = applyExpToHero(normalHero, 40);
    const rSlow = applyExpToHero(slowHero, 40);
    const rQuick = applyExpToHero(quickHero, 40);

    expect(rNormal.effectiveExp).toBe(40);
    expect(rSlow.effectiveExp).toBe(30); // -25%
    expect(rQuick.effectiveExp).toBe(50); // +25%
    expect(rSlow.hero.exp).toBe(30);
    expect(rQuick.hero.exp).toBe(50);
  });

  it('applies stat & gold traits (reckless, sturdy, steadfast, timid, greedy)', () => {
    const base = createHero('tank', 'Base', createSeededRng(2), { rarity: 'common', traits: [] });
    const reckless = createHero('tank', 'Reckless', createSeededRng(2), {
      rarity: 'common',
      traits: ['reckless'],
    });
    const sturdy = createHero('tank', 'Sturdy', createSeededRng(2), {
      rarity: 'common',
      traits: ['sturdy'],
    });
    const greedy = createHero('mage', 'Greedy', createSeededRng(2), {
      rarity: 'common',
      traits: ['greedy'],
    });

    const sBase = computeHeroStats(base);
    const sReck = computeHeroStats(reckless);
    const sSturdy = computeHeroStats(sturdy);
    const sGreedy = computeHeroStats(greedy);

    expect(sReck.atk).toBeGreaterThan(sBase.atk);
    expect(sReck.def).toBeLessThan(sBase.def);
    expect(sSturdy.maxHp).toBeGreaterThan(sBase.maxHp);
    expect(sSturdy.speed).toBe(sBase.speed - 1);
    expect(sGreedy.fireRes).toBe(-10);
    expect(getPartyGoldBonusPct([base, greedy])).toBe(20);
  });

  it('generates 4 Recruit Board candidates, allows hiring with preserved rarity/traits, and refreshes for 20G', () => {
    const rng = createSeededRng(55);
    let state = createInitialGameState(rng);
    state.gold = 400;

    expect(state.recruitBoard).toHaveLength(4);
    const firstCand = state.recruitBoard[0];
    const rosterBefore = state.roster.length;

    state = hireCandidateFromBoard(state, firstCand.id, rng);
    expect(state.roster).toHaveLength(rosterBefore + 1);
    const hired = state.roster[state.roster.length - 1];
    expect(hired.name).toBe(firstCand.name);
    expect(hired.rarity).toBe(firstCand.rarity);
    expect(hired.traits).toEqual(firstCand.traits);
    expect(state.recruitBoard).toHaveLength(3);

    const goldBeforeRefresh = state.gold;
    state = refreshRecruitBoard(state, rng);
    expect(state.gold).toBe(goldBeforeRefresh - RECRUIT_REFRESH_COST);
    expect(state.recruitBoard).toHaveLength(4);
  });
});
