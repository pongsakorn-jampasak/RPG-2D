import React from 'react';
import { AFFIX_LABELS, SLOT_LABELS } from '../../data/items';
import { getItemTotalStats } from '../../engine/stats';
import type { AffixStat, EquipmentItem, Hero } from '../../types/game';
import { ItemCard } from './ItemTooltip';

interface ItemComparePanelProps {
  hero: Hero;
  candidateItem: EquipmentItem;
  onConfirmEquip: () => void;
}

const COMPARE_ORDER: AffixStat[] = [
  'dmg',
  'maxHp',
  'prot',
  'dodge',
  'speed',
  'accMod',
  'crit',
  'fireRes',
  'waterRes',
];

export const ItemComparePanel: React.FC<ItemComparePanelProps> = ({
  hero,
  candidateItem,
  onConfirmEquip,
}) => {
  const currentItem = hero.equipment[candidateItem.slot];
  const newTotals = getItemTotalStats(candidateItem);
  const oldTotals = currentItem
    ? getItemTotalStats(currentItem)
    : {
        dmg: 0,
        maxHp: 0,
        prot: 0,
        dodge: 0,
        speed: 0,
        accMod: 0,
        crit: 0,
        fireRes: 0,
        waterRes: 0,
      };

  const deltas = COMPARE_ORDER.map((stat) => ({
    stat,
    diff: newTotals[stat] - oldTotals[stat],
  })).filter((d) => d.diff !== 0);

  return (
    <div className="item-compare-box" data-testid="item-compare-panel">
      <div className="compare-header">
        <h4>
          เปรียบเทียบอุปกรณ์สำหรับ {hero.name} ({SLOT_LABELS[candidateItem.slot]})
        </h4>
        <button
          type="button"
          className="btn btn-xs btn-gold"
          onClick={onConfirmEquip}
          data-testid={`btn-run-equip-${candidateItem.id}-${hero.id}`}
        >
          สวมใส่ชิ้นใหม่แทนทันที ⇄
        </button>
      </div>

      <div className="compare-columns">
        <div className="compare-side">
          <span className="compare-tag compare-tag-old">ของเดิมที่ใส่อยู่</span>
          {currentItem ? (
            <ItemCard item={currentItem} compact />
          ) : (
            <div className="empty-slot-placeholder">ช่องนี้ยังว่างอยู่</div>
          )}
        </div>

        <div className="compare-arrow">→</div>

        <div className="compare-side">
          <span className="compare-tag compare-tag-new">ของใหม่จากกระเป๋า</span>
          <ItemCard item={candidateItem} compact />
        </div>
      </div>

      <div className="compare-delta-strip" data-testid="compare-delta-strip">
        <span className="muted-tag">ผลต่างค่าพลัง:</span>
        {deltas.length === 0 ? (
          <span className="muted-tag">ค่าพลังเท่าเดิม</span>
        ) : (
          deltas.map(({ stat, diff }) => {
            const meta = AFFIX_LABELS[stat];
            return (
              <span
                key={stat}
                className={`delta-pill ${diff > 0 ? 'delta-up' : 'delta-down'}`}
              >
                {diff > 0 ? `+${diff}` : diff}
                {meta.suffix} {meta.label}
              </span>
            );
          })
        )}
      </div>
    </div>
  );
};
