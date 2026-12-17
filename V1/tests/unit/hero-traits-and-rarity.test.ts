import { describe, expect, it } from 'vitest';
import { CLASS_ORDER } from '../../src/data/classes';
import { getRootSkillId, getSkillsByClass } from '../../src/data/skills';
import { QUIRK_CLEANSE_COST } from '../../src/data/traits';
import { createSeededRng } from '../../src/engine/rng';
import { applyExpToHero, computeHeroStats, getPartyGoldBonusPct } from '../../src/engine/stats';
import {
  cleanseHeroNegativeQuirk,
  createHero,
  createInitialGameState,
  dismissHeroFromGuild,
  hireCandidateFromBoard,
  RECRUIT_BASE_COST,
  RECRUIT_REFRESH_COST,
  refreshRecruitBoard,
  renameHeroInTown,
  upgradeHeroSkill,
} from '../../src/engine/town';

describe('V1.0 Starter Rules, 6 Classes, Backgrounds (No Hero Rarity), Quirks & Recruit Board', () => {
  it('starts a new game with 1 Tank + 350 Gold, weapon-only gear, and a 6-class Recruit Board', () => {
    const rng = createSeededRng(11);
    const state = createInitialGameState(rng);

    expect(state.roster).toHaveLength(1);
    expect(state.partyIds).toHaveLength(1);
    expect(state.roster[0].primaryClassId).toBe('tank');
    expect(state.gold).toBe(350);
    expect(state.stash).toHaveLength(0);

    // 6-slot Recruit Board covers ALL 6 playable classes at flat cost
    expect(state.recruitBoard).toHaveLength(6);
    for (const cid of CLASS_ORDER) {
      expect(state.recruitBoard.some((c) => c.classId === cid && c.cost === RECRUIT_BASE_COST)).toBe(
        true
      );
    }

    // Weapon only, NO armor, NO accessory, NO artifact at start for all 6 classes
    for (const cid of CLASS_ORDER) {
      const hero = createHero(cid, undefined, rng);
      expect(hero.equipment.weapon).not.toBeNull();
      expect(hero.equipment.armor).toBeNull();
      expect(hero.equipment.accessory).toBeNull();
      expect(hero.equipment.artifact).toBeNull();

      const unlocked = getSkillsByClass(cid).filter((s) => (hero.skillLevels[s.id] ?? 0) >= 1);
      expect(unlocked).toHaveLength(1);
      expect(unlocked[0].id).toBe(getRootSkillId(cid));
    }
  });

  it('gives equal base stats to heroes of the same class (No Hero Rarity), differentiated by Background & Quirks', () => {
    const rng = createSeededRng(1);
    const a = createHero('swordsman', 'A', rng, { backgroundId: 'wall_guard', traits: [] });
    const b = createHero('swordsman', 'B', rng, { backgroundId: 'arena_duelist', traits: [] });
    a.equipment = { weapon: null, armor: null, accessory: null, artifact: null };
    b.equipment = { weapon: null, armor: null, accessory: null, artifact: null };

    const sA = computeHeroStats(a);
    const sB = computeHeroStats(b);

    // Equal base ATK (no rarity scaling!)
    expect(sA.atk).toBe(sB.atk);
    // Wall Guard gives +4% PROT, Arena Duelist gives +4% CRIT RATE & +6% Max HP
    expect(sA.prot).toBe(sB.prot + 4);
    expect(sB.critRate).toBe(sA.critRate + 4);
    expect(sB.maxHp).toBeGreaterThan(sA.maxHp);
  });

  it('applies EXP quirks & Background EXP hook (free_wanderer +12%, slow_learner -20%, quick_learner +20%)', () => {
    const rng = createSeededRng(10);
    const normal = createHero('mage', 'Normal', rng, { backgroundId: 'wall_guard', traits: [] });
    const slow = createHero('mage', 'Slow', rng, {
      backgroundId: 'wall_guard',
      traits: ['slow_learner'],
    });
    const quick = createHero('mage', 'Quick', rng, {
      backgroundId: 'wall_guard',
      traits: ['quick_learner'],
    });

    expect(applyExpToHero(normal, 50).effectiveExp).toBe(50);
    expect(applyExpToHero(slow, 50).effectiveExp).toBe(40); // -20%
    expect(applyExpToHero(quick, 50).effectiveExp).toBe(60); // +20%
  });

  it('applies tradeoff/stat/gold traits & supports Negative Quirk Cleansing in Temple', () => {
    const rng = createSeededRng(2);
    let state = createInitialGameState(rng);
    const base = createHero('tank', 'Base', rng, { backgroundId: 'wall_guard', traits: [] });
    const reckless = createHero('tank', 'Reckless', rng, {
      backgroundId: 'wall_guard',
      traits: ['reckless'],
    });
    const greedy = createHero('rogue', 'Greedy', rng, {
      backgroundId: 'alley_raider',
      traits: ['greedy', 'slow_learner'],
    });
    state = { ...state, gold: 200, roster: [...state.roster, greedy] };

    const sBase = computeHeroStats(base);
    const sReck = computeHeroStats(reckless);
    expect(sReck.atk).toBeGreaterThan(sBase.atk);
    expect(sReck.prot).toBeLessThan(sBase.prot);
    expect(getPartyGoldBonusPct([base, greedy])).toBe(30); // +10% alley_raider + 20% greedy

    // Cleanse slow_learner negative quirk in Temple
    state = cleanseHeroNegativeQuirk(state, greedy.id, 'slow_learner');
    expect(state.gold).toBe(200 - QUIRK_CLEANSE_COST);
    const cleansed = state.roster.find((h) => h.id === greedy.id)!;
    expect(cleansed.traits.includes('slow_learner')).toBe(false);
    expect(cleansed.traits.includes('greedy')).toBe(true);
  });

  it('supports skill tree prerequisites, renaming, dismissing, and 6-slot Recruit Board hiring/refresh', () => {
    const rng = createSeededRng(77);
    let state = createInitialGameState(rng);
    const heroId = state.roster[0].id;
    const weaponId = state.roster[0].equipment.weapon!.id;

    state = renameHeroInTown(state, heroId, 'อัศวินแสงอรุณ');
    expect(state.roster[0].name).toBe('อัศวินแสงอรุณ');

    const mageCand = state.recruitBoard.find((c) => c.classId === 'mage')!;
    state = hireCandidateFromBoard(state, mageCand.id, rng);
    const mage = state.roster.find((h) => h.primaryClassId === 'mage')!;
    expect(mage.backgroundId).toBe(mageCand.backgroundId);
    expect(mage.traits).toEqual(mageCand.traits);

    // Skill prerequisite check
    state = {
      ...state,
      roster: state.roster.map((h) => (h.id === mage.id ? { ...h, skillPoints: 2 } : h)),
    };
    const blocked = upgradeHeroSkill(state, mage.id, 'fire_wall');
    expect(blocked.roster.find((h) => h.id === mage.id)!.skillLevels['fire_wall']).toBe(0);
    state = upgradeHeroSkill(state, mage.id, 'fire_bolt');
    state = upgradeHeroSkill(state, mage.id, 'fire_wall');
    expect(state.roster.find((h) => h.id === mage.id)!.skillLevels['fire_wall']).toBe(1);

    const goldBeforeRefresh = state.gold;
    state = refreshRecruitBoard(state, rng);
    expect(state.gold).toBe(goldBeforeRefresh - RECRUIT_REFRESH_COST);
    expect(state.recruitBoard).toHaveLength(6);

    state = dismissHeroFromGuild(state, heroId);
    expect(state.stash.some((i) => i.id === weaponId)).toBe(true);
  });
});
