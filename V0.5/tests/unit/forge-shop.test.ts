import { describe, expect, it } from 'vitest';
import { getUnitEffectiveStats } from '../../src/engine/combat';
import {
  retreatFromDungeon,
  startDungeonRun,
  useResistPotionDuringCombat,
} from '../../src/engine/dungeon';
import { createSeededRng } from '../../src/engine/rng';
import { validateGameState } from '../../src/engine/storage';
import {
  buyForgeShopItem,
  buyResistPotionInTown,
  buyShardInTown,
  createInitialGameState,
  FORGE_SHOP_REFRESH_COST,
  generateForgeShop,
  refreshForgeShop,
  RESIST_POTION_PRICE,
  SHARD_PRICE,
} from '../../src/engine/town';

describe('Town Shop & Supplies (V0.7 Buy-Only Shop)', () => {
  it('generates 4 diverse equipment offers covering weapon, armor, accessory with positive prices', () => {
    const rng = createSeededRng(2026);
    const offers = generateForgeShop(3, rng);
    expect(offers).toHaveLength(4);
    const slots = offers.map((o) => o.item.slot);
    expect(slots).toContain('weapon');
    expect(slots).toContain('armor');
    expect(slots).toContain('accessory');
    for (const offer of offers) {
      expect(offer.price).toBeGreaterThanOrEqual(35);
    }
  });

  it('buys an equipment offer: deducts gold, moves item into stash, and removes offer from shop', () => {
    const rng = createSeededRng(99);
    const state = createInitialGameState(rng);
    expect(state.forgeShop.length).toBe(4);
    const firstOffer = state.forgeShop[0];
    const goldBefore = state.gold;

    const afterBuy = buyForgeShopItem(state, firstOffer.id);
    expect(afterBuy.gold).toBe(goldBefore - firstOffer.price);
    expect(afterBuy.stash.some((i) => i.id === firstOffer.item.id)).toBe(true);
    expect(afterBuy.forgeShop.some((o) => o.id === firstOffer.id)).toBe(false);
    expect(afterBuy.forgeShop).toHaveLength(3);
    expect(afterBuy.townNotice).toContain(firstOffer.item.name);
  });

  it('rejects buying when gold is insufficient without mutating gold or stash', () => {
    const rng = createSeededRng(77);
    const state = { ...createInitialGameState(rng), gold: 10 };
    const offer = state.forgeShop[0];

    const res = buyForgeShopItem(state, offer.id);
    expect(res.gold).toBe(10);
    expect(res.stash).toHaveLength(0);
    expect(res.forgeShop).toHaveLength(4);
    expect(res.townNotice).toContain('ทองไม่พอซื้อ');
  });

  it('refreshes forge shop stock for 25G and rejects refresh when broke', () => {
    const rng = createSeededRng(123);
    const state = createInitialGameState(rng);
    const oldIds = state.forgeShop.map((o) => o.id);

    const refreshed = refreshForgeShop(state, rng);
    expect(refreshed.gold).toBe(state.gold - FORGE_SHOP_REFRESH_COST);
    expect(refreshed.forgeShop).toHaveLength(4);
    expect(refreshed.forgeShop.map((o) => o.id)).not.toEqual(oldIds);

    const broke = refreshForgeShop({ ...refreshed, gold: 5 }, rng);
    expect(broke.gold).toBe(5);
    expect(broke.townNotice).toContain('ทองไม่พอรีเฟรช');
  });

  it('buys upgrade shards and elemental resist potions and rejects when broke', () => {
    const rng = createSeededRng(321);
    const state = createInitialGameState(rng);

    const afterShard = buyShardInTown(state);
    expect(afterShard.gold).toBe(state.gold - SHARD_PRICE);
    expect(afterShard.shards).toBe(state.shards + 1);
    expect(afterShard.townNotice).toContain('หินตีบวก');

    const afterResist = buyResistPotionInTown(afterShard);
    expect(afterResist.gold).toBe(afterShard.gold - RESIST_POTION_PRICE);
    expect(afterResist.resistPotionsOwned).toBe(state.resistPotionsOwned + 1);
    expect(afterResist.townNotice).toContain('ยาต้านธาตุ');

    const brokeShard = buyShardInTown({ ...state, gold: 5 });
    expect(brokeShard.shards).toBe(state.shards);
    expect(brokeShard.townNotice).toContain('ทองไม่พอซื้อหินตีบวก');

    const brokeResist = buyResistPotionInTown({ ...state, gold: 5 });
    expect(brokeResist.resistPotionsOwned).toBe(state.resistPotionsOwned);
    expect(brokeResist.townNotice).toContain('ทองไม่พอซื้อยาต้านธาตุ');
  });

  it('carries resist potions into dungeon, grants +30% fire/water res in combat, and returns unused ones on retreat', () => {
    const rng = createSeededRng(404);
    const base = { ...createInitialGameState(rng), resistPotionsOwned: 4 };
    const inRun = startDungeonRun(base, 1, rng);

    expect(inRun.resistPotionsOwned).toBe(1);
    expect(inRun.activeRun?.resistPotionsLeft).toBe(3);

    const heroBefore = inRun.activeRun!.combat!.heroes[0];
    const effBefore = getUnitEffectiveStats(heroBefore);

    const afterUse = useResistPotionDuringCombat(inRun, rng);
    expect(afterUse.activeRun?.resistPotionsLeft).toBe(2);
    const heroAfter = afterUse.activeRun!.combat!.heroes[0];
    const effAfter = getUnitEffectiveStats(heroAfter);
    expect(effAfter.fireRes).toBe(effBefore.fireRes + 30);
    expect(effAfter.waterRes).toBe(effBefore.waterRes + 30);

    // Using again refreshes duration without stacking +60%
    const afterSecondUse = useResistPotionDuringCombat(afterUse, rng);
    expect(afterSecondUse.activeRun?.resistPotionsLeft).toBe(1);
    const effSecond = getUnitEffectiveStats(afterSecondUse.activeRun!.combat!.heroes[0]);
    expect(effSecond.fireRes).toBe(effBefore.fireRes + 30);

    // Retreat returns remaining 1 resist potion to town inventory
    const backTown = retreatFromDungeon(afterSecondUse, { rng });
    expect(backTown.resistPotionsOwned).toBe(2);
  });

  it('auto-migrates legacy saves missing forgeShop and resistPotionsOwned', () => {
    const legacyState = createInitialGameState(createSeededRng(55)) as unknown as Record<
      string,
      unknown
    >;
    delete legacyState.forgeShop;
    delete legacyState.resistPotionsOwned;

    const validated = validateGameState(legacyState);
    expect(validated.ok).toBe(true);
    if (validated.ok) {
      expect(Array.isArray(validated.state.forgeShop)).toBe(true);
      expect(validated.state.forgeShop).toHaveLength(4);
      expect(validated.state.resistPotionsOwned).toBe(0);
    }
  });
});
