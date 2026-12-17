import React from 'react';
import { AFFIX_LABELS } from '../../data/items';
import { getEffectiveItemBaseStats } from '../../engine/stats';
import type { AffixStat, EquipmentItem } from '../../types/game';
import { ItemIcon } from '../visuals/ItemIcon';

interface ItemTileProps {
  item: EquipmentItem;
  selected?: boolean;
  ownerLabel?: string;
  priceTag?: number;
  disabled?: boolean;
  onClick: () => void;
  testId?: string;
}

export const ItemTile: React.FC<ItemTileProps> = ({
  item,
  selected = false,
  ownerLabel,
  priceTag,
  disabled = false,
  onClick,
  testId,
}) => {
  const effectiveMain = getEffectiveItemBaseStats(item);
  const mainEntries = Object.entries(effectiveMain) as [AffixStat, number][];

  return (
    <button
      type="button"
      className={`item-tile rarity-tile-${item.rarity} ${selected ? 'is-selected' : ''} ${
        disabled ? 'is-dimmed' : ''
      }`}
      onClick={onClick}
      data-testid={testId}
      title={`${item.name} (+${item.upgradeLevel})`}
    >
      <div className="item-tile-top">
        <span className="tile-ilvl">Lv.{item.itemLevel}</span>
        {priceTag !== undefined ? (
          <span className="tile-price">{priceTag}G</span>
        ) : (
          <span className={`tile-plus ${item.upgradeLevel > 0 ? 'has-plus' : ''}`}>
            +{item.upgradeLevel}
          </span>
        )}
      </div>

      <div className="item-tile-icon-wrap">
        <ItemIcon slot={item.slot} rarity={item.rarity} size={36} />
        {ownerLabel && (
          <span className="tile-owner-pip" title={`สวมใส่โดย ${ownerLabel}`}>
            {ownerLabel.slice(0, 2)}
          </span>
        )}
      </div>

      {/* Show ALL Main Stats (both main stats!) cleanly before clicking */}
      <div className="item-tile-foot">
        {mainEntries.length === 0 ? (
          <span className="tile-main-stat">iLv.{item.itemLevel}</span>
        ) : (
          mainEntries.map(([statKey, val]) => {
            const meta = AFFIX_LABELS[statKey];
            return (
              <span key={statKey} className="tile-main-stat">
                {meta.label} +{val}
                {meta.suffix}
              </span>
            );
          })
        )}
      </div>
    </button>
  );
};
