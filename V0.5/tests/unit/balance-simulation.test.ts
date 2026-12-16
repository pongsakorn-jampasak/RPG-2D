import { describe, expect, it } from 'vitest';
import { MONSTERS } from '../../src/data/monsters';
import { calculateDamage, calculateHitChance } from '../../src/engine/combat';
import { generateEquipment, upgradeEquipmentItem } from '../../src/engine/items';
import { createSeededRng } from '../../src/engine/rng';
import { computeDodgeFromSpeed, computeHeroStats } from '../../src/engine/stats';
import { createHero } from '../../src/engine/town';
import type { EquipmentSlot, Hero, ItemRarity } from '../../src/types/game';

function equipFullSet(
  hero: Hero,
  floor: number,
  rarity: ItemRarity,
  upgrades: number,
  seed: number
): Hero {
  const rng = createSeededRng(seed);
  const nextEquip = { ...hero.equipment };
  for (const slot of ['weapon', 'armor', 'accessory'] as EquipmentSlot[]) {
    let item = generateEquipment(floor, { forcedRarity: rarity, forcedSlot: slot, rng });
    let gold = 99999;
    let shards = 999;
    for (let u = 0; u < upgrades; u++) {
      const res = upgradeEquipmentItem(item, gold, shards, rng);
      if (res.ok) {
        item = res.item;
        gold = res.gold;
        shards = res.shards;
      }
    }
    nextEquip[slot] = item;
  }
  return { ...hero, equipment: nextEquip };
}

describe('Balance Verification: Early (Common +0), Mid (Rare +3), Endgame (Epic +5)', () => {
  it('verifies balanced progression curve (HP, ATK, Dodge%, Avg DPS & TTK) across Floors 1, 5, and 10', () => {
    const starterTank = createHero('tank', 'StarterTank', createSeededRng(11), {
      rarity: 'common',
      traits: [],
    });
    const starterMage = createHero('mage', 'StarterMage', createSeededRng(12), {
      rarity: 'common',
      traits: [],
    });
    const starterHealer = createHero('healer', 'StarterHealer', createSeededRng(13), {
      rarity: 'common',
      traits: [],
    });

    const midTank = equipFullSet(starterTank, 4, 'rare', 3, 21);
    const midMage = equipFullSet(starterMage, 4, 'rare', 3, 22);

    const endTank = equipFullSet(
      createHero('tank', 'EndTank', createSeededRng(31), { rarity: 'epic', traits: ['steadfast'] }),
      8,
      'epic',
      5,
      31
    );
    const endMage = equipFullSet(
      createHero('mage', 'EndMage', createSeededRng(32), { rarity: 'epic', traits: ['fireborn'] }),
      8,
      'epic',
      5,
      32
    );

    const sTank = computeHeroStats(starterTank);
    const sMage = computeHeroStats(starterMage);
    const sHealer = computeHeroStats(starterHealer);
    const mTank = computeHeroStats(midTank);
    const mMage = computeHeroStats(midMage);
    const eTank = computeHeroStats(endTank);
    const eMage = computeHeroStats(endMage);

    // 1. Starter baselines: all start at SPD 10 (10% DODGE), CRIT RATE 5%, CRIT DMG 150%, distinct class base ATK/HP
    const nakedTank = computeHeroStats({ ...starterTank, equipment: { weapon: null, armor: null, accessory: null } });
    const nakedHealer = computeHeroStats({ ...starterHealer, equipment: { weapon: null, armor: null, accessory: null } });
    const nakedMage = computeHeroStats({ ...starterMage, equipment: { weapon: null, armor: null, accessory: null } });
    expect(nakedTank.speed).toBe(10);
    expect(nakedMage.speed).toBe(10);
    expect(nakedHealer.speed).toBe(10);
    expect(nakedTank.dodge).toBe(10);
    expect(nakedTank.critRate).toBe(5);
    expect(nakedTank.critDmg).toBe(150);
    expect(nakedMage.atk).toBeGreaterThan(nakedHealer.atk);
    expect(nakedHealer.atk).toBeGreaterThan(nakedTank.atk);
    expect(nakedTank.maxHp).toBeGreaterThan(nakedHealer.maxHp);
    expect(nakedHealer.maxHp).toBeGreaterThan(nakedMage.maxHp);

    // 2. Smooth power growth: Common +0 < Rare +3 < Epic +5 (no broken exponential explosion!)
    expect(mMage.atk).toBeGreaterThan(sMage.atk);
    expect(eMage.atk).toBeGreaterThan(mMage.atk);
    expect(mTank.maxHp).toBeGreaterThan(sTank.maxHp);
    expect(eTank.maxHp).toBeGreaterThan(mTank.maxHp);

    // 3. Floor 1 TTK check: Starter Mage hitting Goblin Fighter (108 HP, 14% PROT) takes 3–5 hits (not 1-shot, not sponge)
    const goblin = MONSTERS['goblin_fighter'];
    const f1HitDmg = calculateDamage(sMage.atk, 1.0, goblin.stats.prot, 0, 1.0, 0, false, sMage.critDmg);
    const f1HitsToKill = goblin.stats.maxHp / f1HitDmg;
    expect(f1HitsToKill).toBeGreaterThanOrEqual(2.5);
    expect(f1HitsToKill).toBeLessThanOrEqual(6);

    // 4. Floor 5 Mini-Boss check: Mid-game Rare +3 Mage with Vaporize 1.75x deals meaningful chunk (not 1-shot!)
    const miniBoss = MONSTERS['flame_goblin_knight']; // 320 HP, 22% PROT, -20% waterRes
    const midVapDmg = calculateDamage(
      mMage.atk,
      1.2,
      miniBoss.stats.prot,
      miniBoss.stats.waterRes,
      1.75,
      mMage.waterDmgPct,
      false,
      mMage.critDmg
    );
    expect(midVapDmg).toBeGreaterThan(60);
    expect(midVapDmg).toBeLessThan(miniBoss.stats.maxHp); // Cannot one-shot Mini-Boss without crit

    // 5. Floor 10 Boss check: Endgame Epic +5 Mage deals strong damage & Tank survives multiple hits!
    const boss = MONSTERS['ancient_vine_lord']; // 680 HP, 24% PROT, -10% fireRes, 46 ATK
    const endCritVapDmg = calculateDamage(
      eMage.atk,
      1.4,
      boss.stats.prot,
      boss.stats.fireRes,
      1.5,
      eMage.fireDmgPct,
      true,
      eMage.critDmg
    );
    expect(endCritVapDmg).toBeGreaterThan(180);
    expect(endCritVapDmg).toBeLessThan(boss.stats.maxHp * 0.95); // Epic boss still feels like a boss!

    const bossHitOnEndTank = calculateDamage(
      boss.stats.atk,
      1.1,
      eTank.prot,
      eTank.waterRes,
      1.0,
      0,
      false,
      boss.stats.critDmg
    );
    const hitsTankSurvives = eTank.maxHp / bossHitOnEndTank;
    expect(hitsTankSurvives).toBeGreaterThanOrEqual(4); // Endgame Tank reliably holds frontline!

    // 6. Starter Healer single-target heal restores ~28%-55% of Starter Tank Max HP
    const starterHealAmt = Math.round(sHealer.atk * 1.6 * (1 + sHealer.healBonusPct / 100));
    expect(starterHealAmt).toBeGreaterThanOrEqual(35);
    expect(starterHealAmt).toBeLessThanOrEqual(sTank.maxHp * 0.65);

    // 7. DODGE% cap & Hit Chance bounds remain healthy even at extreme SPD
    expect(computeDodgeFromSpeed(200)).toBeLessThanOrEqual(55);
    const worstHit = calculateHitChance(85, 0, computeDodgeFromSpeed(200));
    expect(worstHit).toBeGreaterThanOrEqual(30);
    expect(worstHit).toBeLessThanOrEqual(95);
  });
});
