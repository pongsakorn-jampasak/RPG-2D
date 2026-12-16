import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../src/engine/rng';
import { validateGameState } from '../../src/engine/storage';
import {
  buyForgeShopItem,
  createInitialGameState,
  FORGE_SHOP_REFRESH_COST,
  generateForgeShop,
  refreshForgeShop,
} from '../../src/engine/town';

describe('Blacksmith Equipment Shop (V0.6)', () => {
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

  it('auto-migrates V0.5 saves missing forgeShop by generating 4 offers', () => {
    const legacyState = createInitialGameState(createSeededRng(55)) as unknown as Record<
      string,
      unknown
    >;
    delete legacyState.forgeShop;

    const validated = validateGameState(legacyState);
    expect(validated.ok).toBe(true);
    if (validated.ok) {
      expect(Array.isArray(validated.state.forgeShop)).toBe(true);
      expect(validated.state.forgeShop).toHaveLength(4);
    }
  });
});
