import React from 'react';
import {
  AFFIX_LABELS,
  getMaxUpgradeLevel,
  RARITY_LABELS,
  SLOT_LABELS,
} from '../../data/items';
import { getEffectiveItemBaseStats, getGroupedSubstats } from '../../engine/stats';
import type { AffixStat, EquipmentItem } from '../../types/game';
import { ItemIcon } from '../visuals/ItemIcon';

interface ItemInspectorCardProps {
  item: EquipmentItem;
  ownerName?: string;
  showUpgradePreview?: boolean;
  actions?: React.ReactNode;
  testId?: string;
}

export const ItemInspectorCard: React.FC<ItemInspectorCardProps> = ({
  item,
  ownerName,
  showUpgradePreview = false,
  actions,
  testId,
}) => {
  const maxUpgrade = getMaxUpgradeLevel(item.rarity);
  const currentMains = getEffectiveItemBaseStats(item);
  const nextMains =
    showUpgradePreview && item.upgradeLevel < maxUpgrade
      ? getEffectiveItemBaseStats(item, item.upgradeLevel + 1)
      : null;

  const groupedSubstats = getGroupedSubstats(item.affixes);
  const unlockedCount = item.affixes.length;
  const remainingSlots = Math.max(0, maxUpgrade - item.upgradeLevel);

  return (
    <div
      className={`item-inspector-card rarity-border-${item.rarity}`}
      data-testid={testId ?? 'item-inspector-card'}
    >
      <div className="inspector-item-head">
        <div className={`inspector-icon-box rarity-tile-${item.rarity}`}>
          <ItemIcon slot={item.slot} rarity={item.rarity} size={46} />
        </div>
        <div className="inspector-item-title-col">
          <div className="inspector-title-line">
            <h3 className={`rarity-text-${item.rarity}`}>
              {item.name}
              {item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : ''}
            </h3>
            <span className={`rarity-pill rarity-pill-${item.rarity}`}>
              {RARITY_LABELS[item.rarity]}
            </span>
          </div>
          <div className="inspector-meta-line">
            <span>{SLOT_LABELS[item.slot]}</span>
            <span>·</span>
            <span>iLv.{item.itemLevel}</span>
            <span>·</span>
            <span>ทุกอาชีพ</span>
            {ownerName && (
              <>
                <span>·</span>
                <span className="owner-inline-tag">ผู้ใส่: {ownerName}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2 Main Stats */}
      <div className="inspector-section" data-testid="inspector-main-stats">
        <div className="inspector-section-label">
          <span>Main Stat (2 ค่า · เพิ่มทุกขั้นตีบวก)</span>
          <span>
            +{item.upgradeLevel} / +{maxUpgrade}
          </span>
        </div>
        <div className="inspector-main-list">
          {Object.entries(currentMains).map(([key, val]) => {
            const statKey = key as AffixStat;
            const meta = AFFIX_LABELS[statKey];
            const nextVal = nextMains?.[statKey];
            return (
              <div key={key} className="inspector-main-row">
                <span className="main-stat-name">{meta.label}</span>
                <div className="main-stat-vals">
                  <strong>
                    +{val}
                    {meta.suffix}
                  </strong>
                  {nextVal !== undefined && nextVal > (val ?? 0) && (
                    <span className="upgrade-arrow-val">
                      → +{nextVal}
                      {meta.suffix}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Boss Artifact Unique Effect */}
      {item.uniqueEffectSummary && (
        <div className="inspector-section artifact-unique-box" data-testid="inspector-artifact-effect">
          <div className="inspector-section-label">
            <span>✦ พลังพิเศษประจำอาร์ติแฟกต์ (Unique Relic)</span>
            {item.bossFloor && <span>บอสชั้น {item.bossFloor}</span>}
          </div>
          <p className="artifact-unique-desc">{item.uniqueEffectSummary}</p>
        </div>
      )}

      {/* Substats (unlock 1 per upgrade up to Common +1 / Rare +3 / Epic +5, duplicates allowed) */}
      {item.slot !== 'artifact' && (
        <div className="inspector-section" data-testid="inspector-substats">
          <div className="inspector-section-label">
            <span>Substat (เปิดทีละ 1 ช่อง · ออกซ้ำได้)</span>
            <span>
              {unlockedCount} / {maxUpgrade}
            </span>
          </div>

          <div className="inspector-substat-list">
            {groupedSubstats.length === 0 ? (
              <div className="substat-empty-hint">
                ยังไม่มี Substat — ตีบวก +1 เพื่อปลดล็อกช่องแรก
              </div>
          ) : (
            groupedSubstats.map((sub) => {
              const meta = AFFIX_LABELS[sub.stat];
              return (
                <div key={sub.stat} className="inspector-substat-row">
                  <span>{meta.label}</span>
                  <div className="substat-val-group">
                    <strong>
                      +{sub.total}
                      {meta.suffix}
                    </strong>
                    {sub.count > 1 && (
                      <span
                        className="substat-dup-badge"
                        title={`สุ่มซ้ำ ${sub.count} ครั้ง (${sub.rolls.map((r) => `+${r}`).join(', ')})`}
                      >
                        ×{sub.count}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {remainingSlots > 0 && (
            <div className="locked-substat-pills">
              {Array.from({ length: remainingSlots }, (_, idx) => {
                const unlockLv = item.upgradeLevel + idx + 1;
                return (
                  <span key={unlockLv} className="locked-slot-chip">
                    🔒 +{unlockLv}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>
      )}

      {actions && <div className="inspector-actions-bar">{actions}</div>}
    </div>
  );
};
