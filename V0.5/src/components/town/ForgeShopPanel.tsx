import React, { useEffect, useMemo, useState } from 'react';
import { EQUIPMENT_SLOTS, getMaxUpgradeLevel, getUpgradeCost } from '../../data/items';
import { FORGE_SHOP_REFRESH_COST, POTION_PRICE } from '../../engine/town';
import { useGame } from '../../state/gameStore';
import type { EquipmentItem, EquipmentSlot } from '../../types/game';
import { ItemInspectorCard } from '../common/ItemInspectorCard';
import { ItemTile } from '../common/ItemTile';

type ForgeMode = 'inventory' | 'shop';
type CategoryFilter = 'all' | EquipmentSlot;

interface InventoryEntry {
  id: string;
  item: EquipmentItem;
  ownerHeroId?: string;
  ownerName?: string;
}

const CATEGORY_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'weapon', label: 'อาวุธ' },
  { id: 'armor', label: 'เกราะ' },
  { id: 'accessory', label: 'ประดับ' },
];

export const ForgeShopPanel: React.FC = () => {
  const { state, dispatch } = useGame();
  const [mode, setMode] = useState<ForgeMode>('inventory');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const inventoryEntries = useMemo<InventoryEntry[]>(() => {
    const equipped = state.roster
      .filter((h) => h.status === 'alive')
      .flatMap((hero) =>
        EQUIPMENT_SLOTS.map((slot) => ({
          hero,
          item: hero.equipment[slot],
        }))
          .filter(
            (e): e is { hero: typeof e.hero; item: NonNullable<typeof e.item> } =>
              Boolean(e.item)
          )
          .map((e) => ({
            id: e.item.id,
            item: e.item,
            ownerHeroId: e.hero.id,
            ownerName: e.hero.name,
          }))
      );
    const stash = state.stash.map((item) => ({
      id: item.id,
      item,
    }));
    return [...equipped, ...stash];
  }, [state.roster, state.stash]);

  const filteredInventory = useMemo(
    () =>
      category === 'all'
        ? inventoryEntries
        : inventoryEntries.filter((e) => e.item.slot === category),
    [inventoryEntries, category]
  );

  const filteredShop = useMemo(
    () =>
      category === 'all'
        ? state.forgeShop
        : state.forgeShop.filter((o) => o.item.slot === category),
    [state.forgeShop, category]
  );

  // Keep selection valid if an item was bought/sold/salvaged
  useEffect(() => {
    if (!selectedId) return;
    if (mode === 'inventory' && !inventoryEntries.some((e) => e.id === selectedId)) {
      setSelectedId(null);
    }
    if (mode === 'shop' && !state.forgeShop.some((o) => o.id === selectedId)) {
      setSelectedId(null);
    }
  }, [mode, selectedId, inventoryEntries, state.forgeShop]);

  const selectedInvEntry =
    mode === 'inventory' ? inventoryEntries.find((e) => e.id === selectedId) ?? null : null;
  const selectedShopOffer =
    mode === 'shop' ? state.forgeShop.find((o) => o.id === selectedId) ?? null : null;

  return (
    <div className="minimal-building-wrap" data-testid="forge-panel">
      <div className="minimal-window pixel-panel forge-genshin-window">
        {/* Clean Minimal Top Bar: Inventory/Upgrade vs Equipment Shop + Quick Potion Buy */}
        <div className="minimal-window-bar">
          <div className="minimal-tab-group">
            <button
              type="button"
              className={`minimal-tab ${mode === 'inventory' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('inventory');
                setSelectedId(null);
              }}
              data-testid="forge-tab-inventory"
            >
              ⚒ ตีบวก &amp; คลัง ({inventoryEntries.length})
            </button>
            <button
              type="button"
              className={`minimal-tab ${mode === 'shop' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('shop');
                setSelectedId(null);
              }}
              data-testid="forge-tab-shop"
            >
              🛒 ร้านค้าอุปกรณ์ ({state.forgeShop.length})
            </button>
          </div>

          <div className="forge-bar-right">
            <button
              type="button"
              className="btn-pixel btn-pixel-primary btn-compact"
              disabled={state.gold < POTION_PRICE}
              onClick={() => dispatch({ type: 'BUY_POTION' })}
              data-testid="btn-buy-potion"
              title="โพชันฟื้นฟู 45% HP และดึงหลุด Death's Door (พกลงดันสูงสุด 3 ขวด)"
            >
              + โพชัน ({POTION_PRICE}G)
            </button>
            {mode === 'shop' && (
              <button
                type="button"
                className="btn-pixel btn-pixel-ghost btn-compact"
                disabled={state.gold < FORGE_SHOP_REFRESH_COST}
                onClick={() => dispatch({ type: 'REFRESH_FORGE_SHOP' })}
                data-testid="btn-refresh-forge-shop"
              >
                รีเฟรช ({FORGE_SHOP_REFRESH_COST}G)
              </button>
            )}
          </div>
        </div>

        {/* Genshin-Style Split: Left Icon Grid + Right Minimal Inspector */}
        <div className="forge-genshin-split">
          <div className="forge-grid-col">
            {/* Category Filter Tabs */}
            <div className="category-pill-bar" role="tablist" aria-label="หมวดหมู่อุปกรณ์">
              {CATEGORY_TABS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={category === cat.id}
                  className={`cat-pill-btn ${category === cat.id ? 'is-active' : ''}`}
                  onClick={() => setCategory(cat.id)}
                  data-testid={`forge-filter-${cat.id}`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {mode === 'inventory' ? (
              filteredInventory.length === 0 ? (
                <div className="minimal-empty-line">ยังไม่มีอุปกรณ์ในหมวดนี้</div>
              ) : (
                <div className="genshin-tile-grid" data-testid="forge-inventory-grid">
                  {filteredInventory.map((entry) => (
                    <ItemTile
                      key={entry.id}
                      item={entry.item}
                      ownerLabel={entry.ownerName}
                      selected={selectedId === entry.id}
                      onClick={() => setSelectedId(entry.id)}
                      testId={`forge-tile-${entry.id}`}
                    />
                  ))}
                </div>
              )
            ) : filteredShop.length === 0 ? (
              <div className="minimal-empty-line">
                ไม่มีสินค้าในหมวดนี้ — กดรีเฟรชเพื่อเติมสินค้าใหม่
              </div>
            ) : (
              <div className="genshin-tile-grid" data-testid="forge-equipment-shop">
                {filteredShop.map((offer) => (
                  <ItemTile
                    key={offer.id}
                    item={offer.item}
                    priceTag={offer.price}
                    selected={selectedId === offer.id}
                    disabled={state.gold < offer.price}
                    onClick={() => setSelectedId(offer.id)}
                    testId={`shop-tile-${offer.id}`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="forge-inspector-col">
            {selectedInvEntry ? (
              (() => {
                const { item, ownerHeroId, ownerName } = selectedInvEntry;
                const cost = getUpgradeCost(item.upgradeLevel);
                const maxUpgrade = getMaxUpgradeLevel(item.rarity);
                const isMax = item.upgradeLevel >= maxUpgrade;
                const canAfford = state.gold >= cost.gold && state.shards >= cost.shards;
                return (
                  <ItemInspectorCard
                    item={item}
                    ownerName={ownerName}
                    showUpgradePreview
                    testId="forge-item-inspector"
                    actions={
                      <div className="forge-inspector-actions">
                        <button
                          type="button"
                          className="btn-pixel btn-pixel-gold"
                          disabled={isMax || !canAfford}
                          onClick={() =>
                            dispatch({
                              type: 'FORGE_UPGRADE',
                              itemId: item.id,
                              ownerHeroId,
                            })
                          }
                          data-testid={`btn-forge-upgrade-${item.id}`}
                        >
                          {isMax
                            ? `ตีบวกเต็ม +${maxUpgrade}`
                            : `ตีบวก +${item.upgradeLevel + 1} (${cost.gold}G · ${cost.shards} หิน)`}
                        </button>

                        {!ownerHeroId && (
                          <div className="forge-secondary-actions">
                            <button
                              type="button"
                              className="btn-pixel btn-pixel-ghost btn-compact"
                              onClick={() => dispatch({ type: 'SALVAGE_ITEM', itemId: item.id })}
                              data-testid={`btn-salvage-${item.id}`}
                            >
                              ย่อยเป็นหิน
                            </button>
                            <button
                              type="button"
                              className="btn-pixel btn-pixel-ghost btn-compact"
                              onClick={() => dispatch({ type: 'SELL_ITEM', itemId: item.id })}
                              data-testid={`btn-sell-${item.id}`}
                            >
                              ขาย (+{item.sellValue}G)
                            </button>
                          </div>
                        )}
                      </div>
                    }
                  />
                );
              })()
            ) : selectedShopOffer ? (
              <ItemInspectorCard
                item={selectedShopOffer.item}
                testId="forge-shop-inspector"
                actions={
                  <button
                    type="button"
                    className="btn-pixel btn-pixel-primary"
                    disabled={state.gold < selectedShopOffer.price}
                    onClick={() =>
                      dispatch({ type: 'BUY_FORGE_ITEM', offerId: selectedShopOffer.id })
                    }
                    data-testid={`btn-buy-forge-item-${selectedShopOffer.id}`}
                  >
                    ซื้อเข้าคลัง ({selectedShopOffer.price} ทอง)
                  </button>
                }
              />
            ) : (
              <div className="inspector-idle-box" data-testid="forge-inspector-idle">
                <span className="drop-slot-icon">⚒</span>
                <span>คลิกเลือกอุปกรณ์ทางซ้ายเพื่อดูรายละเอียดและตีบวก</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
