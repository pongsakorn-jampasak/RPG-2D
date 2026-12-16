import React, { useEffect, useState } from 'react';
import {
  canUnlockOrUpgradeSkill,
  getAllUnlockedHeroSkills,
  getRootSkillId,
  getScaledSkill,
  getSkillsByClass,
  MAX_EQUIPPED_ACTIVES,
  SKILLS,
} from '../../data/skills';
import { MAX_SKILL_LEVEL } from '../../engine/town';
import type { Hero, SkillDef } from '../../types/game';
import { RankDots } from '../common/RankDots';
import { ElementIcon } from '../visuals/Icons';
import { CharacterModelStage } from './CharacterModelStage';

interface CharacterSkillTreeTabProps {
  hero: Hero;
  canEditInTown: boolean;
  onUpgradeSkill: (skillId: string) => void;
  onToggleEquipSkill: (skillId: string) => void;
}

function getSanctumNodeCoords(skill: SkillDef): { xPct: number; yPct: number } {
  const xMap: Record<number, number> = {
    [-2]: 11,
    [-1]: 30.5,
    [0]: 50,
    [1]: 69.5,
    [2]: 89,
  };
  const yMap: Record<number, number> = {
    [0]: 30,
    [1]: 72,
  };
  return {
    xPct: xMap[skill.treePos.x] ?? 50,
    yPct: yMap[skill.treePos.y] ?? 30,
  };
}

export const CharacterSkillTreeTab: React.FC<CharacterSkillTreeTabProps> = ({
  hero,
  canEditInTown,
  onUpgradeSkill,
  onToggleEquipSkill,
}) => {
  const classSkills = getSkillsByClass(hero.primaryClassId, false);
  const allUnlockedSkills = getAllUnlockedHeroSkills(hero);
  const rootId = getRootSkillId(hero.primaryClassId);
  const [selectedSkillId, setSelectedSkillId] = useState<string>(rootId);

  useEffect(() => {
    setSelectedSkillId(getRootSkillId(hero.primaryClassId));
  }, [hero.id, hero.primaryClassId]);

  const selectedSkill =
    SKILLS[selectedSkillId] ??
    classSkills.find((s) => s.id === selectedSkillId) ??
    classSkills[0];
  const isAscSkill = Boolean(selectedSkill.ascendancyId);
  const selectedLv = isAscSkill
    ? hero.ascendancyNodes?.includes(selectedSkill.ascendancyNodeId ?? '')
      ? 1
      : 0
    : hero.skillLevels[selectedSkill.id] ?? 0;
  const scaledInfo = getScaledSkill(selectedSkill, Math.max(1, selectedLv));
  const upgradeCheck = canUnlockOrUpgradeSkill(
    hero.skillLevels,
    hero.skillPoints,
    selectedSkill.id,
    MAX_SKILL_LEVEL
  );
  const parentName = selectedSkill.parentSkillId
    ? SKILLS[selectedSkill.parentSkillId]?.name
    : null;

  const equippedActives = hero.equippedActiveIds ?? [];
  const equippedUlt = hero.equippedUltimateId ?? null;
  const isSelectedEquipped =
    selectedSkill.kind === 'ultimate'
      ? equippedUlt === selectedSkill.id
      : equippedActives.includes(selectedSkill.id);

  const leftBranchTitle =
    hero.primaryClassId === 'mage'
      ? 'สาย A · อัคคี'
      : hero.primaryClassId === 'healer'
        ? 'สาย A · กู้วิกฤต'
        : 'สาย A · พิทักษ์';
  const centerBranchTitle =
    hero.primaryClassId === 'mage'
      ? 'สาย C · อัสนี-แพร่ธาตุ'
      : hero.primaryClassId === 'healer'
        ? 'สาย B · คุมจังหวะ'
        : 'สาย B · สวนกลับ-ดึงแถว';
  const rightBranchTitle =
    hero.primaryClassId === 'mage'
      ? 'สาย B · วารี-เหมันต์'
      : hero.primaryClassId === 'healer'
        ? 'สาย C · อัสนี-วารี'
        : 'สาย C · วารี-เหมันต์';

  return (
    <div className="sanctum-skills-layout" data-testid="char-page-skills">
      <div className="sanctum-tree-stage">
        <div className="sanctum-tree-top-bar">
          <div className="sanctum-tree-branch-legend">
            <span className={`branch-pill branch-${hero.primaryClassId}`}>
              ◀ {leftBranchTitle}
            </span>
            <span className="branch-pill branch-core">◆ {centerBranchTitle}</span>
            <span className="branch-pill branch-water">{rightBranchTitle} ▶</span>
          </div>

          <div className="sanctum-sp-badge">
            <span>แต้มสกิลคงเหลือ</span>
            <strong data-testid="selected-hero-sp">{hero.skillPoints}</strong>
          </div>
        </div>

        {/* Equipped Loadout Bar: 4 Active + 1 Ultimate */}
        <div className="loadout-strip" data-testid="skill-loadout-bar">
          <div className="loadout-head">
            <strong>
              ชุดสกิลลงสนาม ({equippedActives.length}/{MAX_EQUIPPED_ACTIVES} Active ·{' '}
              {equippedUlt ? '1/1' : '0/1'} Ultimate)
            </strong>
            <span className="muted-tag">คลิกสกิลที่ปลดแล้วเพื่อดูหรือสลับติดตั้ง</span>
          </div>
          <div className="loadout-chips">
            {allUnlockedSkills.map((sk) => {
              const isEq =
                sk.kind === 'ultimate'
                  ? equippedUlt === sk.id
                  : equippedActives.includes(sk.id);
              return (
                <button
                  key={`ld_${sk.id}`}
                  type="button"
                  className={`loadout-chip element-${sk.element} ${isEq ? 'is-equipped' : 'is-benched'} ${
                    sk.kind === 'ultimate' ? 'is-ult' : ''
                  }`}
                  onClick={() => {
                    setSelectedSkillId(sk.id);
                    if (canEditInTown) onToggleEquipSkill(sk.id);
                  }}
                  title={isEq ? 'ติดตั้งอยู่ (คลิกเพื่อถอด)' : 'ยังไม่ได้ติดตั้ง (คลิกเพื่อใส่ลงสนาม)'}
                  data-testid={`loadout-toggle-${sk.id}`}
                >
                  <ElementIcon element={sk.element} size={13} />
                  <span>{sk.name}</span>
                  <span className="loadout-state-dot">{isEq ? '✓' : '+'}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="sanctum-constellation-wrap" data-testid="skill-tree-view">
          <div className="sanctum-constellation-board">
            <svg
              className="sanctum-orbital-bg"
              viewBox="0 0 600 340"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <circle
                cx="300"
                cy="108"
                r="102"
                stroke="rgba(216, 178, 104, 0.1)"
                strokeWidth="1"
                fill="none"
              />
              <circle
                cx="300"
                cy="108"
                r="192"
                stroke="rgba(216, 178, 104, 0.07)"
                strokeWidth="1"
                strokeDasharray="4 6"
                fill="none"
              />
            </svg>

            <svg
              className="sanctum-tree-lines"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {classSkills.map((skill) => {
                if (!skill.parentSkillId) return null;
                const parent = SKILLS[skill.parentSkillId];
                if (!parent) return null;
                const from = getSanctumNodeCoords(parent);
                const to = getSanctumNodeCoords(skill);
                const parentUnlocked = (hero.skillLevels[parent.id] ?? 0) >= 1;
                const childUnlocked = (hero.skillLevels[skill.id] ?? 0) >= 1;
                const lineClass = childUnlocked
                  ? `sanctum-edge is-unlocked edge-${skill.element}`
                  : parentUnlocked
                    ? 'sanctum-edge is-available'
                    : 'sanctum-edge is-locked';
                return (
                  <line
                    key={`${parent.id}_${skill.id}`}
                    x1={from.xPct}
                    y1={from.yPct}
                    x2={to.xPct}
                    y2={to.yPct}
                    className={lineClass}
                  />
                );
              })}
            </svg>

            {classSkills.map((skill) => {
              const { xPct, yPct } = getSanctumNodeCoords(skill);
              const lv = hero.skillLevels[skill.id] ?? 0;
              const parentUnlocked =
                !skill.parentSkillId || (hero.skillLevels[skill.parentSkillId] ?? 0) >= 1;
              const isUnlocked = lv >= 1;
              const isUnlockable =
                canEditInTown && !isUnlocked && parentUnlocked && hero.skillPoints > 0;
              const canLevelUp =
                canEditInTown && isUnlocked && lv < MAX_SKILL_LEVEL && hero.skillPoints > 0;
              const isSelected = selectedSkill.id === skill.id;
              const isRoot = Boolean(skill.unlockedAtStart);
              const isEquipped =
                skill.kind === 'ultimate'
                  ? equippedUlt === skill.id
                  : equippedActives.includes(skill.id);

              return (
                <div
                  key={skill.id}
                  className="sanctum-node-anchor"
                  style={{ left: `${xPct}%`, top: `${yPct}%` }}
                >
                  <button
                    type="button"
                    className={`sanctum-diamond element-${skill.element} ${
                      skill.kind === 'ultimate' ? 'is-ultimate' : ''
                    } ${isRoot ? 'is-root' : ''} ${
                      isUnlocked ? 'is-unlocked' : isUnlockable ? 'is-available' : 'is-locked'
                    } ${isSelected ? 'is-selected' : ''} ${isEquipped ? 'is-equipped-node' : ''}`}
                    onClick={() => setSelectedSkillId(skill.id)}
                    title={`${skill.name} (${isUnlocked ? `LV.${lv}` : 'ยังไม่ปลดล็อก'})`}
                    data-testid={`skill-node-${skill.id}`}
                  >
                    <span className="sanctum-diamond-inner">
                      <ElementIcon element={skill.element} size={20} />
                      {isUnlocked ? (
                        <span className="sanctum-diamond-lv">LV.{lv}</span>
                      ) : parentUnlocked ? (
                        <span className="sanctum-diamond-cost">1 SP</span>
                      ) : (
                        <span className="sanctum-diamond-lock" aria-label="ล็อก">
                          🔒
                        </span>
                      )}
                    </span>
                    {(isUnlockable || canLevelUp) && (
                      <span className="sanctum-node-upgrade-pip" aria-hidden="true">
                        ▲
                      </span>
                    )}
                  </button>

                  <div className="sanctum-node-meta">
                    <span className={`sanctum-node-name ${isSelected ? 'is-selected' : ''}`}>
                      {skill.name}
                    </span>
                    {isUnlocked && (
                      <span className="sanctum-node-pips">
                        {[1, 2, 3].map((step) => (
                          <span
                            key={step}
                            className={`node-lv-pip ${step <= lv ? 'is-filled' : ''}`}
                          />
                        ))}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="sanctum-tree-model-pillar">
            <CharacterModelStage hero={hero} layout="compact" />
          </div>
        </div>
      </div>

      {/* Right: Skill Detail Inspector & Upgrade/Equip CTA */}
      <aside
        className={`sanctum-skill-inspector element-accent-${selectedSkill.element}`}
        data-testid="sanctum-skill-inspector"
      >
        <div className="skill-insp-header">
          <div className="skill-insp-icon-wrap">
            <ElementIcon element={selectedSkill.element} size={24} />
          </div>
          <div>
            <h3>{selectedSkill.name}</h3>
            <span className="skill-insp-sub">
              {selectedSkill.nameEn} · {selectedSkill.branchLabel}
            </span>
          </div>
        </div>

        <div className="skill-insp-level-strip">
          <span className="skill-lv-pill">
            {isAscSkill
              ? 'สกิลเฉพาะคลาสย่อย'
              : selectedLv === 0
                ? 'ยังไม่ปลดล็อก'
                : `LV.${selectedLv} / ${MAX_SKILL_LEVEL}`}
          </span>
          <span className="skill-meta-chip">ACC {scaledInfo.accuracy}</span>
          <span className="skill-meta-chip">
            {selectedSkill.kind === 'ultimate'
              ? 'Ultimate 100%'
              : scaledInfo.cooldown === 0
                ? 'CD 0'
                : `CD ${scaledInfo.cooldown} เทิร์น`}
          </span>
        </div>

        <div className="skill-insp-ranks">
          <RankDots skill={selectedSkill} />
        </div>

        <div className="skill-insp-body">
          <p className="skill-insp-desc" data-testid="skill-detail-desc">
            {scaledInfo.dynamicDescription}
          </p>

          {scaledInfo.nextLevelPreview && (
            <div className="skill-insp-next" data-testid="skill-upgrade-preview">
              <span className="skill-next-title">ขั้นถัดไป</span>
              <p>{scaledInfo.nextLevelPreview}</p>
            </div>
          )}

          <p className="skill-insp-prereq">
            {isAscSkill
              ? 'ปลดล็อกได้จากแท็บ [คลาสย่อย] ของฮีโร่'
              : parentName
                ? `เงื่อนไขสายสกิล: ต้องปลดล็อก [${parentName}] ก่อน`
                : 'สกิลแกนกลางเริ่มต้น (ปลดล็อกแล้วตั้งแต่ LV.1)'}
          </p>
        </div>

        {canEditInTown && (
          <div className="skill-insp-footer">
            {selectedLv > 0 && (
              <button
                type="button"
                className={`btn-pixel ${isSelectedEquipped ? 'btn-pixel-ghost' : 'btn-pixel-gold'}`}
                onClick={() => onToggleEquipSkill(selectedSkill.id)}
                data-testid={`btn-equip-skill-${selectedSkill.id}`}
              >
                {isSelectedEquipped ? '✓ ติดตั้งลงสนามแล้ว (คลิกเพื่อถอด)' : '+ ติดตั้งลงสนาม'}
              </button>
            )}

            {!isAscSkill &&
              (selectedLv >= MAX_SKILL_LEVEL ? (
                <div className="skill-max-banner">อัปเกรดเต็ม LV.{MAX_SKILL_LEVEL} แล้ว</div>
              ) : upgradeCheck.ok ? (
                <button
                  type="button"
                  className="btn-pixel btn-pixel-gold"
                  onClick={() => onUpgradeSkill(selectedSkill.id)}
                  data-testid={`btn-upgrade-skill-${selectedSkill.id}`}
                >
                  {selectedLv === 0
                    ? '✦ ปลดล็อกสกิล (-1 SP)'
                    : `▲ อัปเกรดเป็น LV.${selectedLv + 1} (-1 SP)`}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-pixel btn-pixel-ghost"
                  disabled
                  data-testid={`btn-upgrade-skill-${selectedSkill.id}`}
                >
                  {upgradeCheck.reason ?? 'ไม่สามารถอัปเกรดได้'}
                </button>
              ))}
          </div>
        )}
      </aside>
    </div>
  );
};
