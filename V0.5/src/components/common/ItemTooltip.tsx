import React from 'react';
import { AFFIX_LABELS, RARITY_LABELS, SLOT_LABELS } from '../../data/items';
import { getEffectiveItemBaseStats, getGroupedSubstats } from '../../engine/stats';
import type { AffixStat, EquipmentItem } from '../../types/game';
import { SlotIcon } from '../visuals/Icons';

interface ItemCardProps {
  item: EquipmentItem;
  actions?: React.ReactNode;
  compact?: boolean;
}

export const ItemCard: React.FC<ItemCardProps> = ({ item, actions, compact }) => {
  const scaledBase = getEffectiveItemBaseStats(item);

  return (
    <div className={`item-card rarity-${item.rarity} ${compact ? 'item-card-compact' : ''}`}>
      <div className="item-card-head">
        <div className="item-card-title-row">
          <SlotIcon slot={item.slot} size={15} />
          <span className="item-name">
            {item.name}
            {item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : ''}
          </span>
        </div>
        <span className={`rarity-badge rarity-${item.rarity}`}>
          {RARITY_LABELS[item.rarity]} · iLvl {item.itemLevel}
        </span>
      </div>

      <div className="item-meta">
        <span>{SLOT_LABELS[item.slot]}</span>
        <span>ใส่ได้ทุกอาชีพ</span>
      </div>

      <div className="item-stats-list">
        {Object.entries(scaledBase).map(([statKey, val]) => {
          const meta = AFFIX_LABELS[statKey as AffixStat];
          return (
            <div key={statKey} className="item-stat-base">
              +{val}
              {meta.suffix} {meta.label}
            </div>
          );
        })}
        {getGroupedSubstats(item.affixes).map((sub) => {
          const meta = AFFIX_LABELS[sub.stat];
          return (
            <div key={sub.stat} className="item-stat-affix">
              +{sub.total}
              {meta.suffix} {meta.label}{' '}
              {sub.count > 1 && <span className="affix-tier">×{sub.count}</span>}
            </div>
          );
        })}
      </div>

      {actions && <div className="item-actions">{actions}</div>}
    </div>
  );
};
