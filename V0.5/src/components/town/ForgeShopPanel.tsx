import React from 'react';
import { EQUIPMENT_SLOTS, getUpgradeCost, MAX_UPGRADE_LEVEL } from '../../data/items';
import { POTION_PRICE } from '../../engine/town';
import { useGame } from '../../state/gameStore';
import { ItemCard } from '../common/ItemTooltip';

export const ForgeShopPanel: React.FC = () => {
  const { state, dispatch } = useGame();

  const equippedEntries = state.roster
    .filter((h) => h.status === 'alive')
    .flatMap((hero) =>
      EQUIPMENT_SLOTS.map((slot) => ({ hero, item: hero.equipment[slot] })).filter(
        (entry): entry is { hero: typeof entry.hero; item: NonNullable<typeof entry.item> } =>
          Boolean(entry.item)
      )
    );

  return (
    <div className="forge-grid">
      {/* Left: Shop + Equipped Item Upgrading */}
      <div className="panel-column">
        <div className="panel-block">
          <div className="panel-head">
            <h2>ร้านค้าเสบียง (Town Shop)</h2>
            <span className="muted-tag">พกลงดันได้สูงสุด 3 ขวด / รอบ</span>
          </div>
          <div className="shop-card">
            <div>
              <strong>โพชันฟื้นฟูฉุกเฉิน (Healing Potion)</strong>
              <p className="muted-text">
                ใช้ระหว่างต่อสู้เพื่อฟื้นฟู 45% Max HP และดึงเพื่อนหลุดจาก Death's Door ทันที
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={state.gold < POTION_PRICE}
              onClick={() => dispatch({ type: 'BUY_POTION' })}
              data-testid="btn-buy-potion"
            >
              ซื้อโพชัน ({POTION_PRICE} ทอง)
            </button>
          </div>
        </div>

        <div className="panel-block">
          <div className="panel-head">
            <h2>ตีบวกอุปกรณ์ที่สวมใส่อยู่ (+1 ถึง +{MAX_UPGRADE_LEVEL})</h2>
            <span className="muted-tag">สำเร็จ 100% ทุกขั้น (+10% Base Stat/ขั้น)</span>
          </div>
          <div className="items-grid">
            {equippedEntries.map(({ hero, item }) => {
              const cost = getUpgradeCost(item.upgradeLevel);
              const isMax = item.upgradeLevel >= MAX_UPGRADE_LEVEL;
              const canAfford = state.gold >= cost.gold && state.shards >= cost.shards;
              return (
                <ItemCard
                  key={item.id}
                  item={item}
                  compact
                  actions={
                    <div className="forge-action-row">
                      <span className="owner-tag">ผู้ใส่: {hero.name}</span>
                      <button
                        type="button"
                        className="btn btn-xs btn-gold"
                        disabled={isMax || !canAfford}
                        onClick={() =>
                          dispatch({
                            type: 'FORGE_UPGRADE',
                            itemId: item.id,
                            ownerHeroId: hero.id,
                          })
                        }
                        data-testid={`btn-forge-upgrade-${item.id}`}
                      >
                        {isMax
                          ? `เต็ม +${MAX_UPGRADE_LEVEL}`
                          : `ตีบวก +${item.upgradeLevel + 1} (${cost.gold}G / ${cost.shards} หิน)`}
                      </button>
                    </div>
                  }
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Town Stash (Upgrade / Salvage / Sell) */}
      <div className="panel-column">
        <div className="panel-block">
          <div className="panel-head">
            <h2>คลังเก็บของเมือง (Town Stash — ปลอดภัยจาก Party Wipe)</h2>
            <span className="muted-tag">{state.stash.length} ชิ้น</span>
          </div>

          {state.stash.length === 0 ? (
            <div className="empty-state">
              <p>คลังเมืองยังว่างอยู่ ลงดันเจี้ยนเพื่อฟาร์มอุปกรณ์ระดับ Magic และ Rare!</p>
            </div>
          ) : (
            <div className="items-grid">
              {state.stash.map((item) => {
                const cost = getUpgradeCost(item.upgradeLevel);
                const isMax = item.upgradeLevel >= MAX_UPGRADE_LEVEL;
                const canAfford = state.gold >= cost.gold && state.shards >= cost.shards;
                return (
                  <ItemCard
                    key={item.id}
                    item={item}
                    compact
                    actions={
                      <div className="stash-actions-row">
                        <button
                          type="button"
                          className="btn btn-xs btn-gold"
                          disabled={isMax || !canAfford}
                          onClick={() =>
                            dispatch({ type: 'FORGE_UPGRADE', itemId: item.id })
                          }
                          data-testid={`btn-forge-stash-${item.id}`}
                        >
                          {isMax ? 'เต็ม' : `+${item.upgradeLevel + 1} (${cost.gold}G/${cost.shards}หิน)`}
                        </button>
                        <button
                          type="button"
                          className="btn btn-xs btn-secondary"
                          onClick={() => dispatch({ type: 'SALVAGE_ITEM', itemId: item.id })}
                        >
                          ย่อยเป็นหิน
                        </button>
                        <button
                          type="button"
                          className="btn btn-xs btn-ghost"
                          onClick={() => dispatch({ type: 'SELL_ITEM', itemId: item.id })}
                        >
                          ขาย (+{item.sellValue}G)
                        </button>
                      </div>
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
