import { describe, expect, it } from 'vitest';
import { getRootSkillId, getSkillsByClass } from '../../src/data/skills';
import { createSeededRng } from '../../src/engine/rng';
import { applyExpToHero, computeHeroStats, getPartyGoldBonusPct } from '../../src/engine/stats';
import {
  createHero,
  createInitialGameState,
  dismissHeroFromGuild,
  hireCandidateFromBoard,
  RECRUIT_REFRESH_COST,
  refreshRecruitBoard,
  renameHeroInTown,
  upgradeHeroSkill,
} from '../../src/engine/town';

describe('Starter Rules, Hero Rarity, Personality Traits, Skill Tree & Recruit Board', () => {
  it('starts a new game with ONLY 1 Tank + 300 Gold, weapon-only gear (no armor), and physical root skill only', () => {
    const rng = createSeededRng(11);
    const state = createInitialGameState(rng);

    expect(state.roster).toHaveLength(1);
    expect(state.partyIds).toHaveLength(1);
    expect(state.roster[0].primaryClassId).toBe('tank');
    expect(state.gold).toBe(300);
    expect(state.stash).toHaveLength(0);
    // Starter board guarantees affordable Common Mage & Common Healer
    expect(
      state.recruitBoard.some((c) => c.classId === 'mage' && c.rarity === 'common' && c.cost === 45)
    ).toBe(true);
    expect(
      state.recruitBoard.some((c) => c.classId === 'healer' && c.rarity === 'common' && c.cost === 45)
    ).toBe(true);

    // Weapon only, NO armor, NO accessory for every class
    for (const cid of ['tank', 'mage', 'healer'] as const) {
      const hero = createHero(cid, undefined, rng);
      expect(hero.equipment.weapon).not.toBeNull();
      expect(hero.equipment.armor).toBeNull();
      expect(hero.equipment.accessory).toBeNull();

      // Only the center physical root skill is unlocked at LV.1
      const unlocked = getSkillsByClass(cid).filter((s) => (hero.skillLevels[s.id] ?? 0) >= 1);
      expect(unlocked).toHaveLength(1);
      expect(unlocked[0].id).toBe(getRootSkillId(cid));
      expect(unlocked[0].element).toBe(cid === 'healer' ? 'water' : 'physical');
    }
  });

  it('enforces center-outward skill tree prerequisites while allowing free dual-element branching', () => {
    const rng = createSeededRng(12);
    let state = createInitialGameState(rng);
    const mage = createHero('mage', 'ไลรา', rng);
    mage.skillPoints = 3;
    state = { ...state, roster: [...state.roster, mage] };

    // Cannot unlock Fire Wall directly before Fire Bolt
    const blocked = upgradeHeroSkill(state, mage.id, 'fire_wall');
    expect(blocked.roster.find((h) => h.id === mage.id)!.skillLevels['fire_wall']).toBe(0);

    // Unlock Fire Bolt (from center arcane_strike) -> Fire Wall -> AND Water Ball (dual-element!)
    state = upgradeHeroSkill(state, mage.id, 'fire_bolt');
    state = upgradeHeroSkill(state, mage.id, 'fire_wall');
    state = upgradeHeroSkill(state, mage.id, 'water_ball');

    const updated = state.roster.find((h) => h.id === mage.id)!;
    expect(updated.skillLevels['arcane_strike']).toBe(1);
    expect(updated.skillLevels['fire_bolt']).toBe(1);
    expect(updated.skillLevels['fire_wall']).toBe(1);
    expect(updated.skillLevels['water_ball']).toBe(1);
    expect(updated.skillPoints).toBe(0);
  });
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
    expect(sReck.critDmg).toBeGreaterThan(sBase.critDmg);
    expect(sReck.prot).toBeLessThan(sBase.prot);
    expect(sSturdy.maxHp).toBeGreaterThan(sBase.maxHp);
    expect(sSturdy.speed).toBe(sBase.speed - 1);
    expect(sGreedy.fireRes).toBe(-10);
    expect(getPartyGoldBonusPct([base, greedy])).toBe(20);
  });

  it('supports renaming and dismissing heroes (returning equipped gear to Town Stash)', () => {
    const rng = createSeededRng(77);
    let state = createInitialGameState(rng);
    const heroId = state.roster[0].id;
    const weaponId = state.roster[0].equipment.weapon!.id;

    state = renameHeroInTown(state, heroId, 'อัศวินแสงอรุณ');
    expect(state.roster[0].name).toBe('อัศวินแสงอรุณ');

    state = dismissHeroFromGuild(state, heroId);
    expect(state.roster).toHaveLength(0);
    expect(state.stash.some((i) => i.id === weaponId)).toBe(true);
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
