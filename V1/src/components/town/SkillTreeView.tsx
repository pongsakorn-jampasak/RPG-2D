import React, { useEffect, useState } from 'react';
import {
  canUnlockOrUpgradeSkill,
  getRootSkillId,
  getScaledSkill,
  getSkillsByClass,
  SKILLS,
} from '../../data/skills';
import { MAX_SKILL_LEVEL } from '../../engine/town';
import type { Hero, SkillDef } from '../../types/game';
import { ElementIcon } from '../visuals/Icons';

interface SkillTreeViewProps {
  hero: Hero;
  onUpgradeSkill: (skillId: string) => void;
}

function getNodeCoords(skill: SkillDef): { xPct: number; yPct: number } {
  const xMap: Record<number, number> = {
    [-2]: 11,
    [-1]: 30.5,
    [0]: 50,
    [1]: 69.5,
    [2]: 89,
  };
  const yMap: Record<number, number> = {
    [0]: 30,
    [1]: 74,
  };
  return {
    xPct: xMap[skill.treePos.x] ?? 50,
    yPct: yMap[skill.treePos.y] ?? 34,
  };
}

export const SkillTreeView: React.FC<SkillTreeViewProps> = ({ hero, onUpgradeSkill }) => {
  const classSkills = getSkillsByClass(hero.primaryClassId);
  const rootId = getRootSkillId(hero.primaryClassId);
  const [selectedSkillId, setSelectedSkillId] = useState<string>(rootId);

  // Reset selected node when switching hero
  useEffect(() => {
    setSelectedSkillId(getRootSkillId(hero.primaryClassId));
  }, [hero.id, hero.primaryClassId]);

  const selectedSkill =
    classSkills.find((s) => s.id === selectedSkillId) ?? classSkills[0];
  const selectedLv = hero.skillLevels[selectedSkill.id] ?? 0;
  const scaledInfo = getScaledSkill(selectedSkill, Math.max(1, selectedLv));
  const upgradeCheck = canUnlockOrUpgradeSkill(
    hero.skillLevels,
    hero.skillPoints,
    selectedSkill.id,
    MAX_SKILL_LEVEL
  );

  const leftBranchTitle =
    hero.primaryClassId === 'mage'
      ? '◀ สายธาตุไฟ'
      : hero.primaryClassId === 'healer'
        ? '◀ สายฟื้นฟู'
        : '◀ สายพิทักษ์';
  const rightBranchTitle =
    hero.primaryClassId === 'mage'
      ? 'สายธาตุน้ำ ▶'
      : hero.primaryClassId === 'healer'
        ? 'สายน้ำ & เสริมพลัง ▶'
        : 'สายธาตุน้ำ ▶';

  return (
    <div className="skill-tree-shell" data-testid="skill-tree-view">
      <div className="skill-tree-header">
        <div>
          <h3>ผังสกิลประจำอาชีพ (Skill Constellation)</h3>
          <span className="muted-tag">
            เริ่มจากสกิลกายภาพแกนกลาง แล้วเลือกแตกกิ่งปลดล็อกตามธาตุได้อย่างอิสระ
          </span>
        </div>
        <div className="sp-crest" data-testid="selected-hero-sp">
          <span>แต้มสกิลคงเหลือ</span>
          <strong>{hero.skillPoints}</strong>
        </div>
      </div>

      {/* Constellation Canvas */}
      <div className="constellation-canvas">
        <div className="branch-axis-labels">
          <span className={`branch-label-left branch-${hero.primaryClassId}`}>
            {leftBranchTitle}
          </span>
          <span className="branch-label-center">แกนกลาง · กายภาพ</span>
          <span className="branch-label-right">{rightBranchTitle}</span>
        </div>

        {/* SVG Connection Lines */}
        <svg className="constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
          {classSkills.map((skill) => {
            if (!skill.parentSkillId) return null;
            const parent = SKILLS[skill.parentSkillId];
            if (!parent) return null;
            const from = getNodeCoords(parent);
            const to = getNodeCoords(skill);
            const parentUnlocked = (hero.skillLevels[parent.id] ?? 0) >= 1;
            const childUnlocked = (hero.skillLevels[skill.id] ?? 0) >= 1;
            const lineClass = childUnlocked
              ? `const-line is-unlocked line-${skill.element}`
              : parentUnlocked
                ? 'const-line is-available'
                : 'const-line is-locked';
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

        {/* Diamond Skill Nodes */}
        {classSkills.map((skill) => {
          const { xPct, yPct } = getNodeCoords(skill);
          const lv = hero.skillLevels[skill.id] ?? 0;
          const parentUnlocked =
            !skill.parentSkillId || (hero.skillLevels[skill.parentSkillId] ?? 0) >= 1;
          const isUnlocked = lv >= 1;
          const isUnlockable = !isUnlocked && parentUnlocked && hero.skillPoints > 0;
          const isSelected = selectedSkill.id === skill.id;
          const isRoot = Boolean(skill.unlockedAtStart);

          return (
            <div
              key={skill.id}
              className="const-node-anchor"
              style={{ left: `${xPct}%`, top: `${yPct}%` }}
            >
              <button
                type="button"
                className={`skill-diamond element-${skill.element} ${
                  skill.kind === 'ultimate' ? 'is-ultimate' : ''
                } ${isRoot ? 'is-root' : ''} ${
                  isUnlocked ? 'is-unlocked' : isUnlockable ? 'is-available' : 'is-locked'
                } ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setSelectedSkillId(skill.id)}
                title={`${skill.name} (${isUnlocked ? `LV.${lv}` : 'ยังไม่ปลดล็อก'})`}
                data-testid={`skill-node-${skill.id}`}
              >
                <span className="diamond-inner">
                  <ElementIcon element={skill.element} size={20} />
                  {isUnlocked ? (
                    <span className="diamond-lv">LV.{lv}</span>
                  ) : parentUnlocked ? (
                    <span className="diamond-cost">1 SP</span>
                  ) : (
                    <span className="diamond-lock">🔒</span>
                  )}
                </span>
              </button>
              <span className={`const-node-caption ${isSelected ? 'is-selected' : ''}`}>
                {skill.name}
              </span>
            </div>
          );
        })}
      </div>

      {/* Ornate Skill Detail Inspector */}
      <div className={`skill-detail-card element-accent-${selectedSkill.element}`}>
        <div className="skill-detail-top">
          <div className="skill-detail-title">
            <ElementIcon element={selectedSkill.element} size={18} />
            <div>
              <h4>{selectedSkill.name}</h4>
              <span className="skill-detail-sub">
                {selectedSkill.nameEn} · {selectedSkill.branchLabel}
              </span>
            </div>
          </div>

          <div className="skill-detail-pills">
            <span className="meta-pill">ยืน Rank {selectedSkill.launchRanks.join(', ')}</span>
            <span className="meta-pill">ACC {scaledInfo.accuracy}</span>
            <span className="meta-pill">
              {selectedSkill.kind === 'ultimate'
                ? 'Ultimate 100%'
                : scaledInfo.cooldown === 0
                  ? 'CD 0 · ใช้ได้ตลอด'
                  : `CD ${scaledInfo.cooldown} เทิร์น`}
            </span>
            <span className="meta-pill meta-pill-gold">
              {selectedLv === 0 ? 'ยังไม่ปลดล็อก' : `LV.${selectedLv} / ${MAX_SKILL_LEVEL}`}
            </span>
          </div>
        </div>

        <p className="skill-detail-desc" data-testid="skill-detail-desc">
          {scaledInfo.dynamicDescription}
        </p>

        {scaledInfo.nextLevelPreview && (
          <div className="skill-upgrade-preview" data-testid="skill-upgrade-preview">
            ✦ {scaledInfo.nextLevelPreview}
          </div>
        )}

        <div className="skill-detail-footer">
          <span className="prereq-note">
            {selectedSkill.parentSkillId
              ? `เงื่อนไขสายสกิล: ปลดล็อก [${SKILLS[selectedSkill.parentSkillId]?.name}] ก่อน`
              : 'สกิลแกนกลางเริ่มต้น (ปลดล็อกแล้วตั้งแต่ LV.1)'}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-gold"
            disabled={!upgradeCheck.ok}
            onClick={() => onUpgradeSkill(selectedSkill.id)}
            data-testid={`btn-upgrade-skill-${selectedSkill.id}`}
          >
            {selectedLv === 0
              ? 'ปลดล็อกสกิล (ใช้ 1 แต้ม)'
              : selectedLv >= MAX_SKILL_LEVEL
                ? 'ระดับสูงสุดแล้ว'
                : `อัปเกรดเป็น LV.${selectedLv + 1} (ใช้ 1 แต้ม)`}
          </button>
        </div>
      </div>
    </div>
  );
};
