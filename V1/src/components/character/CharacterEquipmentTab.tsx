import React, { useEffect, useMemo, useState } from 'react';
import {
  EQUIPMENT_SLOTS,
  getMaxUpgradeLevel,
  getUpgradeCost,
  RARITY_LABELS,
  SLOT_LABELS,
} from '../../data/items';
import { canEquipItem } from '../../engine/items';
import { useGame } from '../../state/gameStore';
import type { EquipmentSlot, Hero } from '../../types/game';
import { ItemInspectorCard } from '../common/ItemInspectorCard';
import { ItemTile } from '../common/ItemTile';
import { ItemIcon } from '../visuals/ItemIcon';
import { CharacterModelStage } from './CharacterModelStage';

interface CharacterEquipmentTabProps {
  hero: Hero;
  canEditInTown: boolean;
}

const SHORT_SLOT_LABELS: Record<EquipmentSlot, string> = {
  weapon: 'อาวุธ',
  armor: 'เกราะ',
  accessory: 'เครื่องประดับ',
  artifact: 'อาร์ติแฟกต์',
};

export const CharacterEquipmentTab: React.FC<CharacterEquipmentTabProps> = ({
  hero,
  canEditInTown,
}) => {
  const { state, dispatch } = useGame();
  const [activeSlot, setActiveSlot] = useState<EquipmentSlot>('weapon');
  const [selectedStashId, setSelectedStashId] = useState<string | null>(null);

  // Clear stash selection when switching hero or slot
  useEffect(() => {
    setSelectedStashId(null);
  }, [hero.id, activeSlot]);

  const equippedItem = hero.equipment[activeSlot];

  const stashForSlot = useMemo(
    () =>
      state.stash.filter(
        (item) => item.slot === activeSlot && canEquipItem(hero.primaryClassId, item)
      ),
    [state.stash, activeSlot, hero.primaryClassId]
  );

  // Keep selected stash item valid if equipped/salvaged/sold
  useEffect(() => {
    if (selectedStashId && !stashForSlot.some((i) => i.id === selectedStashId)) {
      setSelectedStashId(null);
    }
  }, [selectedStashId, stashForSlot]);

  const focusedStashItem = selectedStashId
    ? stashForSlot.find((i) => i.id === selectedStashId) ?? null
    : null;

  const inspectedItem = focusedStashItem ?? equippedItem;
  const isInspectingEquipped = Boolean(!focusedStashItem && equippedItem);

  return (
    <div className="sanctum-equip-layout" data-testid="char-page-equipment">
      {/* Center-Left: Reserved Model Stage + 3 Equipped Gear Slot Anchors */}
      <div className="sanctum-equip-stage-col">
        <CharacterModelStage hero={hero} layout="side" />

        <div className="equip-slot-rail" data-testid="hero-gear-section">
          {EQUIPMENT_SLOTS.map((slot) => {
            const item = hero.equipment[slot];
            const isSelected = activeSlot === slot;
            const compatCount = state.stash.filter(
              (i) => i.slot === slot && canEquipItem(hero.primaryClassId, i)
            ).length;

            return (
              <button
                key={slot}
                type="button"
                className={`equip-slot-card ${isSelected ? 'is-selected' : ''} ${
                  item ? `rarity-slot-${item.rarity}` : 'is-empty'
                }`}
                onClick={() => {
                  setActiveSlot(slot);
                  setSelectedStashId(null);
                }}
                data-testid={`equip-slot-card-${slot}`}
              >
                <div className={`equip-slot-icon-frame ${item ? `rarity-tile-${item.rarity}` : ''}`}>
                  {item ? (
                    <ItemIcon slot={slot} rarity={item.rarity} size={34} />
                  ) : (
                    <span className="equip-slot-empty-glyph" aria-hidden="true">
                      ◇
                    </span>
                  )}
                </div>

                <div className="equip-slot-copy">
                  <div className="equip-slot-head-line">
                    <span className="equip-slot-type">{SHORT_SLOT_LABELS[slot]}</span>
                    {item ? (
                      <span className={`equip-slot-plus ${item.upgradeLevel > 0 ? 'has-plus' : ''}`}>
                        +{item.upgradeLevel}
                      </span>
                    ) : (
                      compatCount > 0 && (
                        <span className="equip-slot-compat-pill">ในคลัง {compatCount}</span>
                      )
                    )}
                  </div>
                  {item ? (
                    <strong className={`equip-slot-name rarity-text-${item.rarity}`}>
                      {item.name}
                    </strong>
                  ) : (
                    <span className="empty-slot-placeholder">ยังไม่ได้สวมใส่</span>
                  )}
                  {item && (
                    <span className="equip-slot-submeta">
                      {RARITY_LABELS[item.rarity]} · iLv.{item.itemLevel}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Equipment Inspector, Direct Upgrade & Stash Swap */}
      <div className="sanctum-equip-inspector-col">
        {inspectedItem ? (
          (() => {
            const cost = getUpgradeCost(inspectedItem.upgradeLevel);
            const maxUpgrade = getMaxUpgradeLevel(inspectedItem.rarity);
            const isMax = inspectedItem.upgradeLevel >= maxUpgrade;
            const canAfford = state.gold >= cost.gold && state.shards >= cost.shards;

            return (
              <div className="equip-inspector-wrap">
                {focusedStashItem && (
                  <div className="equip-viewing-banner">
                    <span>กำลังดูอุปกรณ์ในคลัง ({SHORT_SLOT_LABELS[activeSlot]})</span>
                    {equippedItem && (
                      <button
                        type="button"
                        className="btn btn-xs btn-ghost"
                        onClick={() => setSelectedStashId(null)}
                      >
                        กลับไปดูชิ้นที่สวมใส่
                      </button>
                    )}
                  </div>
                )}

                <ItemInspectorCard
                  item={inspectedItem}
                  ownerName={isInspectingEquipped ? hero.name : undefined}
                  showUpgradePreview={canEditInTown}
                  testId="char-equip-inspector"
                  actions={
                    canEditInTown ? (
                      <div className="char-equip-actions">
                        {/* Primary Action: Equip (if viewing stash) OR Upgrade (if viewing equipped) */}
                        {focusedStashItem ? (
                          <button
                            type="button"
                            className="btn-pixel btn-pixel-primary"
                            onClick={() => {
                              dispatch({
                                type: 'EQUIP_ITEM',
                                heroId: hero.id,
                                itemId: focusedStashItem.id,
                              });
                              setSelectedStashId(null);
                            }}
                            data-testid={`btn-equip-${focusedStashItem.id}`}
                          >
                            {equippedItem ? 'สวมใส่แทนที่ชิ้นเดิม' : 'สวมใส่อุปกรณ์นี้'}
                          </button>
                        ) : null}

                        {/* Direct Equipment Upgrade right inside Character Screen */}
                        <button
                          type="button"
                          className="btn-pixel btn-pixel-gold"
                          disabled={isMax || !canAfford}
                          onClick={() =>
                            dispatch({
                              type: 'FORGE_UPGRADE',
                              itemId: inspectedItem.id,
                              ownerHeroId: isInspectingEquipped ? hero.id : undefined,
                            })
                          }
                          data-testid={`btn-char-upgrade-${inspectedItem.id}`}
                        >
                          {isMax
                            ? `ตีบวกเต็มระดับ +${maxUpgrade} แล้ว`
                            : `⚒ ตีบวก +${inspectedItem.upgradeLevel + 1} (${cost.gold}G · ${cost.shards} หิน)`}
                        </button>

                        {!isMax && !canAfford && (
                          <span className="equip-cost-warning">
                            ทรัพยากรไม่พอ (มี {state.gold}G · {state.shards} หินตีบวก — ซื้อเพิ่มได้ที่ร้านค้า)
                          </span>
                        )}

                        {/* Secondary Actions: Unequip OR Salvage/Sell */}
                        <div className="char-equip-secondary-row">
                          {isInspectingEquipped ? (
                            <button
                              type="button"
                              className="btn-pixel btn-pixel-ghost btn-compact"
                              onClick={() =>
                                dispatch({
                                  type: 'UNEQUIP_ITEM',
                                  heroId: hero.id,
                                  slot: activeSlot,
                                })
                              }
                              data-testid={`btn-char-unequip-${activeSlot}`}
                            >
                              ถอดเก็บเข้าคลัง
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="btn-pixel btn-pixel-ghost btn-compact"
                                onClick={() =>
                                  dispatch({ type: 'SALVAGE_ITEM', itemId: inspectedItem.id })
                                }
                                data-testid={`btn-salvage-${inspectedItem.id}`}
                              >
                                ย่อยเป็นหินตีบวก
                              </button>
                              <button
                                type="button"
                                className="btn-pixel btn-pixel-ghost btn-compact"
                                onClick={() =>
                                  dispatch({ type: 'SELL_ITEM', itemId: inspectedItem.id })
                                }
                                data-testid={`btn-sell-${inspectedItem.id}`}
                              >
                                ขาย (+{inspectedItem.sellValue}G)
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ) : undefined
                  }
                />
              </div>
            );
          })()
        ) : (
          <div className="equip-empty-inspector" data-testid="equip-empty-inspector">
            <div className="equip-empty-crest" aria-hidden="true">
              ◇
            </div>
            <h3>ช่อง{SLOT_LABELS[activeSlot]} ยังว่างอยู่</h3>
            <p>
              {stashForSlot.length > 0
                ? 'เลือกอุปกรณ์จากคลังด้านล่างเพื่อดูค่าสถานะและกดสวมใส่ได้ทันที'
                : 'ยังไม่มีอุปกรณ์สำหรับช่องนี้ในคลังเมือง — ซื้อเพิ่มได้ที่ร้านค้าหรือหาดรอปจากดันเจี้ยน'}
            </p>
          </div>
        )}

        {/* Compatible Stash Drawer for the active slot */}
        {canEditInTown && (
          <section className="equip-stash-drawer" data-testid={`char-stash-${activeSlot}`}>
            <div className="equip-stash-head">
              <h4>
                คลังอุปกรณ์ · {SHORT_SLOT_LABELS[activeSlot]} ({stashForSlot.length})
              </h4>
              <span className="muted-tag">คลิกเลือกเพื่อดูค่า สวมใส่ หรือย่อยเป็นหิน</span>
            </div>

            {stashForSlot.length === 0 ? (
              <div className="equip-stash-empty">
                ไม่มี{SHORT_SLOT_LABELS[activeSlot]}สำรองในคลังเมือง
              </div>
            ) : (
              <div className="equip-stash-grid">
                {stashForSlot.map((stItem) => (
                  <ItemTile
                    key={stItem.id}
                    item={stItem}
                    selected={selectedStashId === stItem.id}
                    onClick={() =>
                      setSelectedStashId((prev) => (prev === stItem.id ? null : stItem.id))
                    }
                    testId={`stash-tile-${stItem.id}`}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
