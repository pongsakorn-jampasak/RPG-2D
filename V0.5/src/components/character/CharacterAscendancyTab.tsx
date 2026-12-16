import React, { useEffect, useState } from 'react';
import {
  ASCENDANCIES,
  ASCENDANCY_MILESTONE_LEVELS,
  ASCENDANCY_UNLOCK_LEVEL,
  canUnlockAscendancyNode,
  getAscendanciesByClass,
} from '../../data/ascendancies';
import { SKILLS } from '../../data/skills';
import type { AscendancyId, AscendancyNodeDef, Hero } from '../../types/game';
import { ElementIcon } from '../visuals/Icons';
import { CharacterModelStage } from './CharacterModelStage';

interface CharacterAscendancyTabProps {
  hero: Hero;
  canEditInTown: boolean;
  onChooseAscendancy: (ascendancyId: AscendancyId) => void;
  onUnlockNode: (nodeId: string) => void;
}

function getAscNodeCoords(node: AscendancyNodeDef): { xPct: number; yPct: number } {
  const xMap: Record<number, number> = {
    [-2]: 13,
    [-1]: 31,
    [0]: 50,
    [1]: 69,
    [2]: 87,
  };
  const yMap: Record<number, number> = {
    [0]: 22,
    [1]: 54,
    [2]: 84,
  };
  return {
    xPct: xMap[node.treePos.x] ?? 50,
    yPct: yMap[node.treePos.y] ?? 50,
  };
}

export const CharacterAscendancyTab: React.FC<CharacterAscendancyTabProps> = ({
  hero,
  canEditInTown,
  onChooseAscendancy,
  onUnlockNode,
}) => {
  const options = getAscendanciesByClass(hero.primaryClassId);
  const chosenAsc = hero.ascendancyId ? ASCENDANCIES[hero.ascendancyId] : null;
  const [confirmPickId, setConfirmPickId] = useState<AscendancyId | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    chosenAsc?.nodes[0]?.id ?? ''
  );

  useEffect(() => {
    setConfirmPickId(null);
    if (hero.ascendancyId && ASCENDANCIES[hero.ascendancyId]) {
      setSelectedNodeId(ASCENDANCIES[hero.ascendancyId].nodes[0]?.id ?? '');
    } else {
      setSelectedNodeId('');
    }
  }, [hero.id, hero.ascendancyId]);

  const isEligible = hero.level >= ASCENDANCY_UNLOCK_LEVEL;

  // STATE 1: Not yet chosen an Ascendancy (preview or choose 1 of 2 permanently!)
  if (!chosenAsc) {
    return (
      <div className="asc-choose-layout" data-testid="char-page-ascendancy">
        <div className="asc-choose-header">
          <div>
            <h3>เลื่อนขั้นคลาสย่อย (Ascendancy · สไตล์ PoE)</h3>
            <p className="asc-choose-sub">
              {isEligible
                ? `✦ ${hero.name} ถึง LV.${hero.level} แล้ว! เลือก 1 จาก 2 คลาสย่อยถาวร (มี ${hero.ascendancyPoints} แต้มคลาสย่อยพร้อมใช้งาน)`
                : `ปลดล็อกเมื่อถึง LV.${ASCENDANCY_UNLOCK_LEVEL} (ตอนนี้ LV.${hero.level}) · รับแต้มทีละ +2 ที่ LV.${ASCENDANCY_MILESTONE_LEVELS.join(' / ')} รวมสูงสุด 8 แต้ม`}
            </p>
          </div>
          <div className="sanctum-sp-badge">
            <span>แต้มคลาสย่อย</span>
            <strong data-testid="hero-asc-points">{hero.ascendancyPoints ?? 0}</strong>
          </div>
        </div>

        <div className="asc-option-grid">
          {options.map((asc) => {
            const majorNodes = asc.nodes.filter((n) => n.kind !== 'small');
            const isConfirming = confirmPickId === asc.id;
            return (
              <section
                key={asc.id}
                className="asc-option-card"
                style={{ borderColor: asc.accentColor }}
                data-testid={`asc-option-${asc.id}`}
              >
                <div className="asc-option-top">
                  <span className="asc-option-crest" style={{ color: asc.accentColor }}>
                    ✦
                  </span>
                  <div>
                    <h4 style={{ color: asc.accentColor }}>{asc.name}</h4>
                    <span className="asc-option-en">{asc.nameEn}</span>
                  </div>
                </div>

                <p className="asc-option-tagline">{asc.tagline}</p>
                <p className="asc-option-summary">{asc.summary}</p>

                <div className="asc-preview-notables">
                  <span className="asc-preview-label">โหนดเปลี่ยนเกมสำคัญ (เลือกได้สูงสุด 4 จาก 6):</span>
                  <ul>
                    {majorNodes.map((n) => (
                      <li key={n.id}>
                        <strong>
                          {n.kind === 'keystone'
                            ? '◆ [Keystone] '
                            : n.kind === 'unique_skill'
                              ? '★ [สกิลเฉพาะ] '
                              : '◇ '}
                          {n.name}:
                        </strong>{' '}
                        {n.description}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="asc-option-footer">
                  {!isEligible ? (
                    <button type="button" className="btn-pixel btn-pixel-ghost" disabled>
                      🔒 ปลดล็อกที่ LV.{ASCENDANCY_UNLOCK_LEVEL}
                    </button>
                  ) : !canEditInTown ? (
                    <button type="button" className="btn-pixel btn-pixel-ghost" disabled>
                      เลือกได้เฉพาะในเมือง
                    </button>
                  ) : isConfirming ? (
                    <div className="asc-confirm-row">
                      <button
                        type="button"
                        className="btn-pixel btn-pixel-gold"
                        onClick={() => onChooseAscendancy(asc.id)}
                        data-testid={`btn-confirm-asc-${asc.id}`}
                      >
                        ✓ ยืนยันเลือกถาวร
                      </button>
                      <button
                        type="button"
                        className="btn-pixel btn-pixel-ghost"
                        onClick={() => setConfirmPickId(null)}
                      >
                        ยกเลิก
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn-pixel btn-pixel-gold"
                      onClick={() => setConfirmPickId(asc.id)}
                      data-testid={`btn-pick-asc-${asc.id}`}
                    >
                      ✦ เลือกสาย {asc.name}
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // STATE 2: Ascendancy chosen — render PoE-style 12-Node Ascendancy Tree!
  const unlockedNodes = hero.ascendancyNodes ?? [];
  const selectedNode =
    chosenAsc.nodes.find((n) => n.id === selectedNodeId) ?? chosenAsc.nodes[0];
  const isSelectedUnlocked = selectedNode ? unlockedNodes.includes(selectedNode.id) : false;
  const unlockCheck = selectedNode
    ? canUnlockAscendancyNode(
        hero.ascendancyId,
        unlockedNodes,
        hero.ascendancyPoints ?? 0,
        selectedNode.id
      )
    : { ok: false, reason: '' };
  const grantedSkill = selectedNode?.grantsSkillId
    ? SKILLS[selectedNode.grantsSkillId]
    : null;

  return (
    <div className="sanctum-skills-layout" data-testid="char-page-ascendancy">
      <div className="sanctum-tree-stage">
        <div className="sanctum-tree-top-bar">
          <div className="sanctum-tree-branch-legend">
            <span
              className="branch-pill"
              style={{ borderColor: chosenAsc.accentColor, color: chosenAsc.accentColor }}
              data-testid="active-ascendancy-badge"
            >
              ✦ {chosenAsc.name} ({chosenAsc.nameEn})
            </span>
            <span className="branch-pill branch-core">
              ปลดแล้ว {unlockedNodes.length} / {chosenAsc.nodes.length} โหนด
            </span>
          </div>

          <div className="sanctum-sp-badge">
            <span>แต้มคลาสย่อย</span>
            <strong data-testid="hero-asc-points">{hero.ascendancyPoints ?? 0}</strong>
          </div>
        </div>

        <div className="sanctum-constellation-wrap" data-testid="ascendancy-tree-view">
          <div className="sanctum-constellation-board asc-board">
            {/* Connecting Lines */}
            <svg
              className="sanctum-tree-lines"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {chosenAsc.nodes.map((node) => {
                const to = getAscNodeCoords(node);
                const parent = node.parentNodeId
                  ? chosenAsc.nodes.find((n) => n.id === node.parentNodeId)
                  : null;
                const from = parent ? getAscNodeCoords(parent) : { xPct: 50, yPct: 12 };
                const isChildUnlocked = unlockedNodes.includes(node.id);
                const isParentUnlocked = !parent || unlockedNodes.includes(parent.id);
                const lineClass = isChildUnlocked
                  ? 'sanctum-edge is-unlocked edge-gold'
                  : isParentUnlocked
                    ? 'sanctum-edge is-available'
                    : 'sanctum-edge is-locked';
                return (
                  <line
                    key={`edge_${node.id}`}
                    x1={from.xPct}
                    y1={from.yPct}
                    x2={to.xPct}
                    y2={to.yPct}
                    className={lineClass}
                  />
                );
              })}
            </svg>

            {/* Center Origin Crest */}
            <div className="asc-origin-crest" style={{ left: '50%', top: '12%' }}>
              <span style={{ color: chosenAsc.accentColor }}>✦</span>
            </div>

            {/* 12 PoE Ascendancy Nodes */}
            {chosenAsc.nodes.map((node) => {
              const { xPct, yPct } = getAscNodeCoords(node);
              const unlocked = unlockedNodes.includes(node.id);
              const parentOk = !node.parentNodeId || unlockedNodes.includes(node.parentNodeId);
              const available =
                canEditInTown && !unlocked && parentOk && (hero.ascendancyPoints ?? 0) > 0;
              const isSelected = selectedNode?.id === node.id;
              const isMajor = node.kind !== 'small';

              return (
                <div
                  key={node.id}
                  className="sanctum-node-anchor"
                  style={{ left: `${xPct}%`, top: `${yPct}%` }}
                >
                  <button
                    type="button"
                    className={`asc-node-btn kind-${node.kind} ${
                      unlocked ? 'is-unlocked' : available ? 'is-available' : 'is-locked'
                    } ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => setSelectedNodeId(node.id)}
                    title={node.name}
                    data-testid={`asc-node-${node.id}`}
                  >
                    <span className="asc-node-symbol">
                      {node.kind === 'keystone'
                        ? '◆'
                        : node.kind === 'unique_skill'
                          ? '★'
                          : node.kind === 'notable'
                            ? '✦'
                            : '·'}
                    </span>
                    {available && (
                      <span className="sanctum-node-upgrade-pip" aria-hidden="true">
                        ▲
                      </span>
                    )}
                  </button>
                  <div className="sanctum-node-meta">
                    <span
                      className={`sanctum-node-name ${isMajor ? 'is-major-label' : ''} ${
                        isSelected ? 'is-selected' : ''
                      }`}
                    >
                      {node.name}
                    </span>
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

      {/* Right Inspector */}
      {selectedNode && (
        <aside className="sanctum-skill-inspector" data-testid="asc-node-inspector">
          <div className="skill-insp-header">
            <div className="skill-insp-icon-wrap">
              {grantedSkill ? (
                <ElementIcon element={grantedSkill.element} size={24} />
              ) : (
                <span style={{ color: chosenAsc.accentColor, fontSize: 20 }}>
                  {selectedNode.kind === 'keystone' ? '◆' : selectedNode.kind === 'small' ? '◇' : '✦'}
                </span>
              )}
            </div>
            <div>
              <h3>{selectedNode.name}</h3>
              <span className="skill-insp-sub">
                {selectedNode.nameEn} ·{' '}
                {selectedNode.kind === 'keystone'
                  ? 'Keystone เปลี่ยนกฎ'
                  : selectedNode.kind === 'unique_skill'
                    ? 'สกิลเฉพาะคลาสย่อย'
                    : selectedNode.kind === 'notable'
                      ? 'Major Notable'
                      : 'Small Travel Node'}
              </span>
            </div>
          </div>

          <div className="skill-insp-level-strip">
            <span className="skill-lv-pill">
              {isSelectedUnlocked ? '✓ ปลดล็อกแล้ว' : 'ยังไม่ปลดล็อก (1 แต้ม)'}
            </span>
          </div>

          <div className="skill-insp-body">
            <p className="skill-insp-desc">{selectedNode.description}</p>
            {grantedSkill && (
              <div className="skill-insp-next">
                <span className="skill-next-title">
                  สกิลที่ได้รับ: {grantedSkill.name} ({grantedSkill.kind === 'ultimate' ? 'Ultimate' : `CD ${grantedSkill.cooldown}`})
                </span>
                <p>
                  เมื่อปลดล็อกแล้ว สามารถจัดติดตั้งลงสนามในแท็บ [แผงสกิล] ช่อง 4 Active + 1 Ultimate ได้ทันที
                </p>
              </div>
            )}
          </div>

          {canEditInTown && (
            <div className="skill-insp-footer">
              {isSelectedUnlocked ? (
                <div className="skill-max-banner">ปลดล็อกโหนดนี้แล้ว</div>
              ) : unlockCheck.ok ? (
                <button
                  type="button"
                  className="btn-pixel btn-pixel-gold"
                  onClick={() => onUnlockNode(selectedNode.id)}
                  data-testid={`btn-unlock-asc-node-${selectedNode.id}`}
                >
                  ✦ ปลดล็อกโหนด (-1 แต้มคลาสย่อย)
                </button>
              ) : (
                <button type="button" className="btn-pixel btn-pixel-ghost" disabled>
                  {unlockCheck.reason}
                </button>
              )}
            </div>
          )}
        </aside>
      )}
    </div>
  );
};
