import { describe, expect, it } from 'vitest';
import { getMaxUpgradeLevel, SLOT_MAIN_STAT_RULES } from '../../src/data/items';
import { calculateDamage } from '../../src/engine/combat';
import {
  canEquipItem,
  generateEquipment,
  salvageEquipmentItem,
  upgradeEquipmentItem,
} from '../../src/engine/items';
import { createSeededRng } from '../../src/engine/rng';
import {
  applyExpToHero,
  computeDodgeFromSpeed,
  computeGenshinResMultiplier,
  computeHeroStats,
  getEffectiveItemBaseStats,
  getGroupedSubstats,
  getItemTotalStats,
} from '../../src/engine/stats';
import { createHero } from '../../src/engine/town';

describe('Genshin × Darkest Dungeon Equipment & Hero Stats', () => {
  it('enforces slot-specific 2 Main Stats (Weapon locks ATK flat, Armor locks HP flat, Accessory rolls pools) and 0 Substats at +0', () => {
    const rng = createSeededRng(42);
    for (let i = 0; i < 12; i++) {
      const wpn = generateEquipment(3, { forcedSlot: 'weapon', rng });
      const arm = generateEquipment(4, { forcedSlot: 'armor', rng });
      const acc = generateEquipment(8, { forcedSlot: 'accessory', rng });

      expect(Object.keys(wpn.baseStats)).toHaveLength(2);
      expect(wpn.baseStats.atkFlat).toBeGreaterThan(0);
      expect(wpn.affixes).toHaveLength(0);

      expect(Object.keys(arm.baseStats)).toHaveLength(2);
      expect(arm.baseStats.hpFlat).toBeGreaterThan(0);
      expect(arm.affixes).toHaveLength(0);

      const accKeys = Object.keys(acc.baseStats);
      expect(accKeys).toHaveLength(2);
      expect(SLOT_MAIN_STAT_RULES.accessory.main1).toContain(accKeys[0]);
      expect(SLOT_MAIN_STAT_RULES.accessory.main2).toContain(accKeys[1]);
      expect(acc.affixes).toHaveLength(0);

      // Class-agnostic: any hero class can equip any item
      expect(canEquipItem('tank', wpn)).toBe(true);
      expect(canEquipItem('mage', wpn)).toBe(true);
      expect(canEquipItem('healer', arm)).toBe(true);
    }
  });

  it('enforces upgrade caps by rarity: Common +1, Rare +3, Epic +5 and unlocks 1 Substat per upgrade', () => {
    const rng = createSeededRng(7);
    expect(getMaxUpgradeLevel('common')).toBe(1);
    expect(getMaxUpgradeLevel('rare')).toBe(3);
    expect(getMaxUpgradeLevel('epic')).toBe(5);

    for (const rarity of ['common', 'rare', 'epic'] as const) {
      const cap = getMaxUpgradeLevel(rarity);
      let item = generateEquipment(6, { forcedRarity: rarity, forcedSlot: 'weapon', rng });
      let gold = 5000;
      let shards = 200;
      let prevMains = getEffectiveItemBaseStats(item);

      for (let step = 1; step <= cap; step++) {
        const res = upgradeEquipmentItem(item, gold, shards, rng);
        expect(res.ok).toBe(true);
        if (res.ok) {
          item = res.item;
          gold = res.gold;
          shards = res.shards;
          expect(item.upgradeLevel).toBe(step);
          expect(item.affixes).toHaveLength(step);

          const nextMains = getEffectiveItemBaseStats(item);
          for (const [k, prevVal] of Object.entries(prevMains)) {
            expect(nextMains[k as keyof typeof nextMains]).toBeGreaterThan(prevVal!);
          }
          prevMains = nextMains;
        }
      }

      const overflow = upgradeEquipmentItem(item, gold, shards, rng);
      expect(overflow.ok).toBe(false);
    }
  });

  it('allows duplicate Substats to roll on Epic upgrades and sums them cleanly', () => {
    const rng = createSeededRng(100);
    let item = generateEquipment(6, { forcedRarity: 'epic', forcedSlot: 'armor', rng });
    const fixedRng = () => 0.0; // index 0 in SUBSTAT_POOL -> 'atkPct'
    let gold = 5000;
    let shards = 200;

    for (let step = 1; step <= 4; step++) {
      const res = upgradeEquipmentItem(item, gold, shards, fixedRng);
      expect(res.ok).toBe(true);
      if (res.ok) {
        item = res.item;
        gold = res.gold;
        shards = res.shards;
      }
    }

    expect(item.affixes).toHaveLength(4);
    expect(item.affixes.every((a) => a.stat === 'atkPct')).toBe(true);

    const grouped = getGroupedSubstats(item.affixes);
    expect(grouped).toHaveLength(1);
    expect(grouped[0].stat).toBe('atkPct');
    expect(grouped[0].count).toBe(4);

    const totals = getItemTotalStats(item);
    const expectedSub = item.affixes.reduce((s, a) => s + a.value, 0);
    const baseAtkPct = getEffectiveItemBaseStats(item).atkPct ?? 0;
    expect(totals.atkPct).toBe(baseAtkPct + expectedSub);
  });

  it('computes Genshin ATK/HP, SPD->DODGE% diminishing curve, uncapped CRIT DMG%, and piecewise RES', () => {
    const hero = createHero('mage', 'TestMage', createSeededRng(10), {
      backgroundId: 'wall_guard',
      traits: [],
    });
    // Base Mage V1: HP 84, ATK 27, SPD 10, CRIT RATE 5%, CRIT DMG 150%
    hero.equipment.weapon = {
      id: 'w1',
      name: 'Test Blade',
      slot: 'weapon',
      rarity: 'epic',
      itemLevel: 6,
      upgradeLevel: 0,
      baseStats: { atkFlat: 24, atkPct: 20 },
      affixes: [{ stat: 'atkFlat', value: 10, tier: 1 }],
      sellValue: 100,
    };
    hero.equipment.armor = {
      id: 'a1',
      name: 'Test Armor',
      slot: 'armor',
      rarity: 'epic',
      itemLevel: 6,
      upgradeLevel: 0,
      baseStats: { hpFlat: 50, hpPct: 25 },
      affixes: [],
      sellValue: 100,
    };
    hero.equipment.accessory = {
      id: 'acc1',
      name: 'Test Ring',
      slot: 'accessory',
      rarity: 'epic',
      itemLevel: 6,
      upgradeLevel: 0,
      baseStats: { critDmg: 75, fireDmgPct: 20 },
      affixes: [{ stat: 'speed', value: 20, tier: 1 }],
      sellValue: 100,
    };

    const stats = computeHeroStats(hero);
    // MaxHP = 84 * 1.25 + 50 = 155
    expect(stats.maxHp).toBe(155);
    // Total ATK = (27 + 24) * 1.20 + 10 = 71.2 -> 71
    expect(stats.atk).toBe(71);
    // SPD = 10 + 20 = 30 -> DODGE = round(30 / 120 * 100) = 25%
    expect(stats.speed).toBe(30);
    expect(stats.dodge).toBe(computeDodgeFromSpeed(30));
    expect(stats.dodge).toBe(25);
    // CRIT DMG = 150 + 75 = 225% (uncapped!)
    expect(stats.critDmg).toBe(225);
    expect(stats.fireDmgPct).toBe(20);

    // Genshin piecewise RES checks
    expect(computeGenshinResMultiplier(-20)).toBeCloseTo(1.1, 4);
    expect(computeGenshinResMultiplier(30)).toBeCloseTo(0.7, 4);
    expect(computeGenshinResMultiplier(80)).toBeCloseTo(1 / (1 + 3.2), 4);

    // CRIT DMG 225% actually scales crit damage by 2.25x
    const nonCrit = calculateDamage(100, 1.0, 0, 0, 1.0, 0, false, 225);
    const crit = calculateDamage(100, 1.0, 0, 0, 1.0, 0, true, 225);
    expect(crit).toBe(Math.round(nonCrit * 2.25));
  });

  it('salvages items into upgrade shards and partial gold', () => {
    const rng = createSeededRng(12);
    const epic = generateEquipment(6, { forcedRarity: 'epic', rng });
    const out = salvageEquipmentItem(epic);
    expect(out.shards).toBe(4);
    expect(out.gold).toBeGreaterThan(0);
  });

  it('grants skill points on level up without mutating base combat stats directly', () => {
    const rng = createSeededRng(99);
    const hero = createHero('mage', 'Lyra', rng);
    const beforeStats = computeHeroStats(hero);
    const { hero: leveled, leveledUp } = applyExpToHero(hero, 250);

    expect(leveledUp).toBe(2);
    expect(leveled.level).toBe(3);
    expect(leveled.skillPoints).toBe(hero.skillPoints + 2);
    // Odd-level growth in V1.0 increases Max HP & ATK smoothly on LV.3
    const afterStats = computeHeroStats(leveled);
    expect(afterStats.maxHp).toBeGreaterThan(beforeStats.maxHp);
    expect(afterStats.atk).toBeGreaterThan(beforeStats.atk);
  });
});
