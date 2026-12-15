import React, { useState } from 'react';
import { CLASSES } from '../../data/classes';
import { EQUIPMENT_SLOTS, SLOT_LABELS } from '../../data/items';
import { getScaledSkill, getSkillsByClass } from '../../data/skills';
import { HERO_RARITIES, HERO_TRAITS } from '../../data/traits';
import { computeHeroStats, getExpToNextLevel, MAX_HERO_LEVEL } from '../../engine/stats';
import { useGame } from '../../state/gameStore';
import type { Hero } from '../../types/game';
import { ElementIcon } from '../visuals/Icons';
import { UnitSprite } from '../visuals/UnitSprite';
import { ItemCard } from './ItemTooltip';
import { RankDots } from './RankDots';

interface HeroDetailModalProps {
  heroId: string;
  onClose: () => void;
  readOnly?: boolean; // true during dungeon combat (no dismiss)
}

export const HeroDetailModal: React.FC<HeroDetailModalProps> = ({
  heroId,
  onClose,
  readOnly = false,
}) => {
  const { state, dispatch } = useGame();
  const hero: Hero | undefined = state.roster.find((h) => h.id === heroId);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(hero?.name ?? '');
  const [confirmDismiss, setConfirmDismiss] = useState(false);

  const classSkills = hero ? getSkillsByClass(hero.primaryClassId) : [];
  const [focusedSkillId, setFocusedSkillId] = useState<string>(
    () => classSkills.find((s) => (hero?.skillLevels[s.id] ?? 0) >= 1)?.id ?? classSkills[0]?.id ?? ''
  );

  if (!hero) return null;

  const stats = computeHeroStats(hero);
  const cls = CLASSES[hero.primaryClassId];
  const rarityCfg = HERO_RARITIES[hero.rarity ?? 'common'];

  const positiveTraits = hero.traits
    .map((id) => HERO_TRAITS[id])
    .filter((t) => t && t.polarity === 'positive');
  const negativeOrTradeoffTraits = hero.traits
    .map((id) => HERO_TRAITS[id])
    .filter((t) => t && t.polarity !== 'positive');

  const focusedSkill =
    classSkills.find((s) => s.id === focusedSkillId) ?? classSkills[0];

  const handleSaveName = () => {
    if (nameDraft.trim()) {
      dispatch({ type: 'RENAME_HERO', heroId: hero.id, newName: nameDraft });
    }
    setEditingName(false);
  };

  const handleDismiss = () => {
    dispatch({ type: 'DISMISS_HERO', heroId: hero.id });
    onClose();
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`รายละเอียดตัวละคร ${hero.name}`}
      onClick={onClose}
      data-testid="hero-detail-modal"
    >
      <div className="hero-sheet-modal" onClick={(e) => e.stopPropagation()}>
        {/* Sheet Header */}
        <div className="sheet-header">
          <div className="sheet-title-group">
            {editingName ? (
              <div className="rename-inline">
                <input
                  type="text"
                  value={nameDraft}
                  maxLength={20}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                  className="rename-input"
                  data-testid="input-rename-hero"
                  autoFocus
                />
                <button
                  type="button"
                  className="btn btn-xs btn-gold"
                  onClick={handleSaveName}
                  data-testid="btn-save-rename"
                >
                  บันทึก
                </button>
                <button
                  type="button"
                  className="btn btn-xs btn-ghost"
                  onClick={() => setEditingName(false)}
                >
                  ยกเลิก
                </button>
              </div>
            ) : (
              <div className="sheet-name-line">
                <h2 data-testid="sheet-hero-name">{hero.name}</h2>
                {!readOnly && (
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    onClick={() => {
                      setNameDraft(hero.name);
                      setEditingName(true);
                    }}
                    title="เปลี่ยนชื่อตัวละคร"
                    data-testid="btn-start-rename"
                  >
                    ✏️ เปลี่ยนชื่อ
                  </button>
                )}
              </div>
            )}
            <div className="sheet-subtitle">
              <span className={`hero-rarity-badge hero-rarity-${hero.rarity ?? 'common'}`}>
                {rarityCfg.label}
              </span>
              <span style={{ color: cls.accentColor, fontWeight: 700 }}>{cls.name}</span>
              <span className="muted-tag">
                LV.{hero.level}
                {hero.level < MAX_HERO_LEVEL
                  ? ` (EXP ${hero.exp}/${getExpToNextLevel(hero.level)})`
                  : ' (MAX)'}
              </span>
              {hero.deathCount > 0 && (
                <span className="muted-tag">เคยฟื้นคืนชีพ {hero.deathCount} ครั้ง</span>
              )}
            </div>
          </div>

          <div className="sheet-header-actions">
            {!readOnly && !state.activeRun && (
              confirmDismiss ? (
                <div className="dismiss-confirm-row">
                  <span className="muted-tag">ยืนยันไล่ออก? (ของคืนคลัง)</span>
                  <button
                    type="button"
                    className="btn btn-xs btn-danger"
                    onClick={handleDismiss}
                    data-testid="btn-confirm-dismiss"
                  >
                    ยืนยัน
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    onClick={() => setConfirmDismiss(false)}
                  >
                    ยกเลิก
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-xs btn-danger-ghost"
                  onClick={() => setConfirmDismiss(true)}
                  data-testid="btn-dismiss-hero"
                >
                  ไล่ออกจากกิลด์
                </button>
              )
            )}
            <button
              type="button"
              className="sheet-close-btn"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              data-testid="btn-close-hero-sheet"
            >
              ×
            </button>
          </div>
        </div>

        {/* 3-Column Darkest Dungeon Character Sheet Body */}
        <div className="sheet-body-grid">
          {/* Left Column: Portrait + Equipment */}
          <div className="sheet-col sheet-col-left">
            <div className="sheet-portrait-stage">
              <UnitSprite
                kind="hero"
                classId={hero.primaryClassId}
                isDead={hero.status === 'dead_in_temple'}
                size={120}
              />
              <p className="sheet-role-caption">{cls.role}</p>
            </div>

            <div className="sheet-section">
              <h3>อุปกรณ์สวมใส่ (Equipment)</h3>
              <div className="sheet-equip-stack">
                {EQUIPMENT_SLOTS.map((slot) => {
                  const item = hero.equipment[slot];
                  return (
                    <div key={slot} className="sheet-equip-row">
                      <span className="equip-slot-label">{SLOT_LABELS[slot]}</span>
                      {item ? (
                        <ItemCard item={item} compact />
                      ) : (
                        <div className="empty-slot-placeholder">ยังไม่ได้สวมใส่</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Center Column: Quirks (Positive vs Negative) + 7 Base Stats */}
          <div className="sheet-col sheet-col-center">
            <div className="sheet-section">
              <h3>พฤติกรรมและนิสัย (Quirks)</h3>
              <div className="quirks-split-box">
                <div className="quirks-col quirks-positive">
                  <div className="quirks-col-title">ด้านดี (Positive)</div>
                  {positiveTraits.length === 0 ? (
                    <span className="muted-tag">— ไม่มี —</span>
                  ) : (
                    positiveTraits.map((t) => (
                      <div key={t.id} className="quirk-entry quirk-good">
                        <strong>{t.name}</strong>
                        <span>{t.summary}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="quirks-divider-crest" aria-hidden="true">
                  🎭
                </div>

                <div className="quirks-col quirks-negative">
                  <div className="quirks-col-title">ด้านลบ / แลกเปลี่ยน</div>
                  {negativeOrTradeoffTraits.length === 0 ? (
                    <span className="muted-tag">— ไม่มี —</span>
                  ) : (
                    negativeOrTradeoffTraits.map((t) => (
                      <div
                        key={t.id}
                        className={`quirk-entry ${
                          t.polarity === 'negative' ? 'quirk-bad' : 'quirk-trade'
                        }`}
                      >
                        <strong>{t.name}</strong>
                        <span>{t.summary}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="sheet-section" data-testid="sheet-base-stats">
              <h3>ค่าสถานะทั่วไป (Base Stats)</h3>
              <div className="dd-stats-table">
                <div className="dd-stat-row">
                  <span>MAX HP</span>
                  <strong>{stats.maxHp}</strong>
                </div>
                <div className="dd-stat-row">
                  <span>ACC MOD</span>
                  <strong>{stats.accMod >= 0 ? `+${stats.accMod}` : stats.accMod}</strong>
                </div>
                <div className="dd-stat-row">
                  <span>DODGE</span>
                  <strong>{stats.dodge}</strong>
                </div>
                <div className="dd-stat-row">
                  <span>CRIT (2×)</span>
                  <strong>{stats.crit}%</strong>
                </div>
                <div className="dd-stat-row">
                  <span>PROT</span>
                  <strong>{stats.prot}%</strong>
                </div>
                <div className="dd-stat-row">
                  <span>DMG</span>
                  <strong>
                    {stats.dmgMin}–{stats.dmgMax}
                  </strong>
                </div>
                <div className="dd-stat-row">
                  <span>SPD</span>
                  <strong>{stats.speed}</strong>
                </div>
                <div className="dd-stat-row">
                  <span>แต้มสกิล (SP)</span>
                  <strong>{hero.skillPoints}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Combat Skills + Visual Position/Target Dots + Resistances */}
          <div className="sheet-col sheet-col-right">
            <div className="sheet-section">
              <h3>สกิลตัวละคร (Combat Skills)</h3>
              {focusedSkill && (
                <div className="sheet-rank-header">
                  <RankDots skill={focusedSkill} />
                </div>
              )}
              <div className="sheet-skills-grid">
                {classSkills.map((sk) => {
                  const lv = hero.skillLevels[sk.id] ?? 0;
                  const unlocked = lv >= 1;
                  const isFocused = focusedSkill?.id === sk.id;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      className={`sheet-skill-tile element-${sk.element} ${
                        unlocked ? 'is-unlocked' : 'is-locked'
                      } ${isFocused ? 'is-focused' : ''}`}
                      onClick={() => setFocusedSkillId(sk.id)}
                      onMouseEnter={() => setFocusedSkillId(sk.id)}
                    >
                      <ElementIcon element={sk.element} size={18} />
                      <span className="sheet-skill-name">{sk.name}</span>
                      <span className="sheet-skill-lv">{unlocked ? `LV.${lv}` : '🔒'}</span>
                    </button>
                  );
                })}
              </div>
              {focusedSkill && (() => {
                const lv = Math.max(1, hero.skillLevels[focusedSkill.id] ?? 0);
                const scaled = getScaledSkill(focusedSkill, lv);
                return (
                  <div className="sheet-skill-readout">
                    <div className="sheet-skill-readout-top">
                      <strong>{focusedSkill.name}</strong>
                      <span className="muted-tag">
                        ACC {scaled.accuracy} ·{' '}
                        {focusedSkill.kind === 'ultimate'
                          ? 'Ultimate 100%'
                          : `CD ${scaled.cooldown}`}
                      </span>
                    </div>
                    <p>{scaled.dynamicDescription}</p>
                  </div>
                );
              })()}
            </div>

            <div className="sheet-section">
              <h3>ค่าสถานะการต้านทาน (Resistances)</h3>
              <div className="resistances-grid">
                <div className="res-row">
                  <span>🔥 ต้านไฟ (Fire Res)</span>
                  <strong className={stats.fireRes < 0 ? 'stat-loss' : ''}>{stats.fireRes}%</strong>
                </div>
                <div className="res-row">
                  <span>💧 ต้านน้ำ (Water Res)</span>
                  <strong className={stats.waterRes < 0 ? 'stat-loss' : ''}>{stats.waterRes}%</strong>
                </div>
                <div className="res-row">
                  <span>💀 ต้าน Deathblow</span>
                  <strong>{stats.deathblowRes}%</strong>
                </div>
                <div className="res-row">
                  <span>↔️ ต้านการผลัก (Move Res)</span>
                  <strong>{stats.moveRes}%</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
