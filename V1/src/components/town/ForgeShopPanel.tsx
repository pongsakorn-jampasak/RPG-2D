import React, { useEffect, useMemo, useState } from 'react';
import { BOSS_ARTIFACT_LIST } from '../../data/artifacts';
import {
  FORGE_SHOP_REFRESH_COST,
  POTION_PRICE,
  RESIST_POTION_PRICE,
  SHARD_PRICE,
} from '../../engine/town';
import { useGame } from '../../state/gameStore';
import type { EquipmentSlot } from '../../types/game';
import { ItemInspectorCard } from '../common/ItemInspectorCard';
import { ItemTile } from '../common/ItemTile';

type ShopTab = 'equipment' | 'supplies' | 'relics';
type CategoryFilter = 'all' | EquipmentSlot;

const CATEGORY_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'weapon', label: 'อาวุธ' },
  { id: 'armor', label: 'เกราะ' },
  { id: 'accessory', label: 'ประดับ' },
];

export const ForgeShopPanel: React.FC = () => {
  const { state, dispatch } = useGame();
  const [shopTab, setShopTab] = useState<ShopTab>('equipment');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);

  const filteredShop = useMemo(
    () =>
      category === 'all'
        ? state.forgeShop
        : state.forgeShop.filter((o) => o.item.slot === category),
    [state.forgeShop, category]
  );

  // Keep selection valid after buying or refreshing
  useEffect(() => {
    if (selectedOfferId && !state.forgeShop.some((o) => o.id === selectedOfferId)) {
      setSelectedOfferId(null);
    }
  }, [selectedOfferId, state.forgeShop]);

  const selectedShopOffer =
    state.forgeShop.find((o) => o.id === selectedOfferId) ?? null;

  return (
    <div className="minimal-building-wrap" data-testid="forge-panel">
      <div className="minimal-window pixel-panel forge-genshin-window">
        {/* Pure Buy-Only Shop Bar: Equipment vs Supplies (Shards, Heal Potion, Resist Potion) */}
        <div className="minimal-window-bar">
          <div className="minimal-tab-group">
            <button
              type="button"
              className={`minimal-tab ${shopTab === 'equipment' ? 'is-active' : ''}`}
              onClick={() => {
                setShopTab('equipment');
                setSelectedOfferId(null);
              }}
              data-testid="forge-tab-shop"
            >
              🛒 ซื้ออุปกรณ์ ({state.forgeShop.length})
            </button>
            <button
              type="button"
              className={`minimal-tab ${shopTab === 'supplies' ? 'is-active' : ''}`}
              onClick={() => setShopTab('supplies')}
              data-testid="forge-tab-supplies"
            >
              🧪 หินตีบวก &amp; ยา (3)
            </button>
            <button
              type="button"
              className={`minimal-tab ${shopTab === 'relics' ? 'is-active' : ''}`}
              onClick={() => setShopTab('relics')}
              data-testid="forge-tab-relics"
            >
              🏆 คลังอาร์ติแฟกต์ ({(state.relicVault ?? []).length}/10)
            </button>
          </div>

          <div className="forge-bar-right">
            {shopTab === 'equipment' ? (
              <button
                type="button"
                className="btn-pixel btn-pixel-ghost btn-compact"
                disabled={state.gold < FORGE_SHOP_REFRESH_COST}
                onClick={() => dispatch({ type: 'REFRESH_FORGE_SHOP' })}
                data-testid="btn-refresh-forge-shop"
              >
                รีเฟรชสินค้า ({FORGE_SHOP_REFRESH_COST}G)
              </button>
            ) : (
              <span className="shop-hint-chip">ตีบวกอุปกรณ์ได้ที่หน้าตัวละคร (คลิกฮีโร่ด้านขวา)</span>
            )}
          </div>
        </div>

        {shopTab === 'equipment' ? (
          <div className="forge-genshin-split">
            <div className="forge-grid-col">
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

              {filteredShop.length === 0 ? (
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
                      selected={selectedOfferId === offer.id}
                      disabled={state.gold < offer.price}
                      onClick={() => setSelectedOfferId(offer.id)}
                      testId={`shop-tile-${offer.id}`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="forge-inspector-col">
              {selectedShopOffer ? (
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
                  <span className="drop-slot-icon">🛒</span>
                  <span>คลิกเลือกอุปกรณ์ทางซ้ายเพื่อตรวจสอบสเตตัสก่อนซื้อ</span>
                </div>
              )}
            </div>
          </div>
        ) : shopTab === 'relics' ? (
          <div className="relic-vault-grid" data-testid="forge-relic-vault">
            {BOSS_ARTIFACT_LIST.map((art) => {
              const registered = (state.relicVault ?? []).includes(art.id);
              const currentlyHeld =
                state.stash.some((i) => i.artifactId === art.id) ||
                state.roster.some((h) => h.equipment.artifact?.artifactId === art.id);
              const canReforge =
                registered &&
                !currentlyHeld &&
                state.gold >= art.reforgeGoldCost &&
                state.shards >= art.reforgeShardCost;
              return (
                <div
                  key={art.id}
                  className={`relic-vault-card ${registered ? 'is-unlocked' : 'is-locked'}`}
                  data-testid={`vault-relic-${art.id}`}
                >
                  <div className="relic-vault-head">
                    <strong>{art.name}</strong>
                    <span className="relic-floor-tag">
                      ชั้น {art.floor} {art.sinLabel ? `· ${art.sinLabel}` : ''}
                    </span>
                  </div>
                  <p className="relic-vault-effect">{art.uniqueEffectSummary}</p>
                  <div className="relic-vault-foot">
                    {!registered ? (
                      <span className="muted-tag">🔒 ปราบบอสชั้น {art.floor} เพื่อปลดล็อก</span>
                    ) : currentlyHeld ? (
                      <span className="relic-owned-tag">✦ อยู่ในครอบครองแล้ว</span>
                    ) : (
                      <button
                        type="button"
                        className="btn-pixel btn-pixel-gold btn-compact"
                        disabled={!canReforge}
                        onClick={() => dispatch({ type: 'REFORGE_ARTIFACT', artifactId: art.id })}
                        data-testid={`btn-reforge-${art.id}`}
                      >
                        หลอมคืน ({art.reforgeGoldCost}G + {art.reforgeShardCost} หิน)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Supplies Counter: Upgrade Shards, Healing Potion, Elemental Resist Potion */
          <div className="shop-supplies-stage" data-testid="shop-supplies-grid">
            <article className="supply-card supply-shard" data-testid="supply-card-shard">
              <div className="supply-card-head">
                <div className="supply-icon-crest" aria-hidden="true">
                  ◆
                </div>
                <div>
                  <h3>หินตีบวก</h3>
                  <span className="supply-owned-tag">
                    มีอยู่ในคลัง: <strong>{state.shards}</strong> ชิ้น
                  </span>
                </div>
              </div>
              <p className="supply-desc">
                วัตถุดิบหลักสำหรับตีบวกอาวุธ เกราะ และเครื่องประดับในหน้าอุปกรณ์ของตัวละคร เพื่อเพิ่ม
                Main Stat และปลดล็อกช่อง Substat
              </p>
              <button
                type="button"
                className="btn-pixel btn-pixel-gold"
                disabled={state.gold < SHARD_PRICE}
                onClick={() => dispatch({ type: 'BUY_SHARD' })}
                data-testid="btn-buy-shard"
              >
                ซื้อ +1 หินตีบวก ({SHARD_PRICE} ทอง)
              </button>
            </article>

            <article className="supply-card supply-heal" data-testid="supply-card-potion">
              <div className="supply-card-head">
                <div className="supply-icon-crest" aria-hidden="true">
                  🧪
                </div>
                <div>
                  <h3>ยาฮีล (โพชันฟื้นฟู)</h3>
                  <span className="supply-owned-tag">
                    มีอยู่ในคลัง: <strong>{state.potionsOwned}</strong> ขวด
                  </span>
                </div>
              </div>
              <p className="supply-desc">
                ฟื้นฟูพลังชีวิต 45% Max HP ให้เพื่อน 1 คนในสนามรบ และดึงออกจากสถานะ Death&apos;s Door
                ทันทีโดยไม่เสียเทิร์น (พกลงดันสูงสุด 3 ขวด)
              </p>
              <button
                type="button"
                className="btn-pixel btn-pixel-primary"
                disabled={state.gold < POTION_PRICE}
                onClick={() => dispatch({ type: 'BUY_POTION' })}
                data-testid="btn-buy-potion"
              >
                ซื้อยาฮีล ({POTION_PRICE} ทอง)
              </button>
            </article>

            <article className="supply-card supply-resist" data-testid="supply-card-resist-potion">
              <div className="supply-card-head">
                <div className="supply-icon-crest" aria-hidden="true">
                  🛡
                </div>
                <div>
                  <h3>ยาต้านธาตุ</h3>
                  <span className="supply-owned-tag">
                    มีอยู่ในคลัง: <strong>{state.resistPotionsOwned ?? 0}</strong> ขวด
                  </span>
                </div>
              </div>
              <p className="supply-desc">
                มอบบัฟ +30% ต้านธาตุไฟและต้านธาตุน้ำให้ทั้งปาร์ตี้นาน 3 เทิร์นโดยไม่เสียเทิร์น
                ช่วยลดดาเมจเวทธาตุและบอสคอมโบระเหย (พกลงดันสูงสุด 3 ขวด)
              </p>
              <button
                type="button"
                className="btn-pixel btn-pixel-primary"
                disabled={state.gold < RESIST_POTION_PRICE}
                onClick={() => dispatch({ type: 'BUY_RESIST_POTION' })}
                data-testid="btn-buy-resist-potion"
              >
                ซื้อยาต้านธาตุ ({RESIST_POTION_PRICE} ทอง)
              </button>
            </article>
          </div>
        )}
      </div>
    </div>
  );
};
