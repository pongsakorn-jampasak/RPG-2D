import { describe, expect, it } from 'vitest';
import {
  generateEquipment,
  salvageEquipmentItem,
  upgradeEquipmentItem,
} from '../../src/engine/items';
import { createSeededRng } from '../../src/engine/rng';
import { applyExpToHero, computeHeroStats } from '../../src/engine/stats';
import { createHero } from '../../src/engine/town';

describe('PoE-Lite Equipment & Hero Stats', () => {
  it('generates correct affix counts per rarity with no duplicate stats', () => {
    const rng = createSeededRng(42);
    const normal = generateEquipment(2, { forcedRarity: 'normal', rng });
    const magic = generateEquipment(3, { forcedRarity: 'magic', rng });
    const rare = generateEquipment(8, { forcedRarity: 'rare', rng });

    expect(normal.affixes).toHaveLength(0);
    expect(magic.affixes.length).toBeGreaterThanOrEqual(1);
    expect(magic.affixes.length).toBeLessThanOrEqual(2);
    expect(rare.affixes).toHaveLength(3);
    expect(rare.affixes.every((a) => a.tier === 1)).toBe(true);

    const uniqueStats = new Set(rare.affixes.map((a) => a.stat));
    expect(uniqueStats.size).toBe(3);
  });

  it('upgrades equipment +1 to +5 (+10% base stat per level) and rejects beyond +5', () => {
    const rng = createSeededRng(7);
    let item = generateEquipment(1, { forcedRarity: 'normal', forcedSlot: 'weapon', classHint: 'mage', rng });
    let gold = 2000;
    let shards = 100;

    for (let step = 1; step <= 5; step++) {
      const res = upgradeEquipmentItem(item, gold, shards);
      expect(res.ok).toBe(true);
      if (res.ok) {
        item = res.item;
        gold = res.gold;
        shards = res.shards;
        expect(item.upgradeLevel).toBe(step);
      }
    }

    const overflow = upgradeEquipmentItem(item, gold, shards);
    expect(overflow.ok).toBe(false);
  });

  it('clamps Fire/Water resistance between -50% and +75% when computing hero stats', () => {
    const rng = createSeededRng(10);
    const hero = createHero('tank', 'TestTank', rng);
    hero.equipment.accessory = {
      id: 'res_ring',
      name: 'Overcapped Ring',
      slot: 'accessory',
      rarity: 'rare',
      itemLevel: 10,
      upgradeLevel: 0,
      baseStats: { fireRes: 60, waterRes: -80 },
      affixes: [{ stat: 'fireRes', value: 40, tier: 1 }],
      sellValue: 50,
    };

    const stats = computeHeroStats(hero);
    expect(stats.fireRes).toBe(75);
    expect(stats.waterRes).toBe(-50);
  });

  it('salvages items into upgrade shards and partial gold', () => {
    const rng = createSeededRng(12);
    const rare = generateEquipment(6, { forcedRarity: 'rare', rng });
    const out = salvageEquipmentItem(rare);
    expect(out.shards).toBe(4);
    expect(out.gold).toBeGreaterThan(0);
  });

  it('grants skill points on level up without mutating base combat stats directly', () => {
    const rng = createSeededRng(99);
    const hero = createHero('mage', 'Lyra', rng);
    const beforeStats = computeHeroStats(hero);
    const { hero: leveled, leveledUp } = applyExpToHero(hero, 180);

    expect(leveledUp).toBe(2); // LV.1->2 (60) + LV.2->3 (120)
    expect(leveled.level).toBe(3);
    expect(leveled.skillPoints).toBe(hero.skillPoints + 2);
    expect(computeHeroStats(leveled)).toEqual(beforeStats);
  });
});
