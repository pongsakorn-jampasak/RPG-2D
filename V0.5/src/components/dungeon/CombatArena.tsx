import React, { useMemo, useState } from 'react';
import { CLASSES } from '../../data/classes';
import { getSkillsByClass, SKILLS } from '../../data/skills';
import {
  canUseSkill,
  getActiveUnit,
  getUnitEffectiveStats,
  getValidTargetIds,
} from '../../engine/combat';
import { useGame } from '../../state/gameStore';
import type { CombatUnit } from '../../types/game';
import { ElementIcon, SkullIcon } from '../visuals/Icons';
import { UnitSprite } from '../visuals/UnitSprite';

export const CombatArena: React.FC = () => {
  const { state, dispatch } = useGame();
  const run = state.activeRun;
  const combat = run?.combat;

  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [potionMode, setPotionMode] = useState(false);

  const activeUnit = combat ? getActiveUnit(combat) : undefined;
  const isHeroTurn = Boolean(activeUnit && activeUnit.side === 'hero' && combat?.status === 'ongoing');

  const actorSkills = useMemo(() => {
    if (!activeUnit || activeUnit.side !== 'hero' || !activeUnit.classId) return [];
    return getSkillsByClass(activeUnit.classId);
  }, [activeUnit]);

  const effectiveSelectedSkillId = useMemo(() => {
    if (!combat || !activeUnit || !isHeroTurn) return null;
    if (selectedSkillId && canUseSkill(combat, activeUnit, selectedSkillId).ok) {
      return selectedSkillId;
    }
    const firstUsable = actorSkills.find((s) => canUseSkill(combat, activeUnit, s.id).ok);
    return firstUsable?.id ?? null;
  }, [combat, activeUnit, isHeroTurn, selectedSkillId, actorSkills]);

  const selectedSkill = effectiveSelectedSkillId ? SKILLS[effectiveSelectedSkillId] : null;
  const validTargets = useMemo(() => {
    if (!combat || !activeUnit || !selectedSkill || !isHeroTurn) return new Set<string>();
    return new Set(getValidTargetIds(combat, activeUnit, selectedSkill));
  }, [combat, activeUnit, selectedSkill, isHeroTurn]);

  if (!run || !combat) return null;

  const livingHeroes = combat.heroes.filter((h) => !h.isDead).sort((a, b) => a.rank - b.rank);
  const livingEnemies = combat.enemies.filter((e) => !e.isDead).sort((a, b) => a.rank - b.rank);

  // Heroes displayed left-to-right: Rank 4, 3, 2, 1 (frontline closest to center)
  const heroSlots = [4, 3, 2, 1].map((rank) => ({
    rank,
    unit: livingHeroes.find((h) => h.rank === rank) ?? null,
  }));

  // Enemies displayed left-to-right: Rank 1, 2, 3, 4 (frontline closest to center)
  const enemyDisplayUnits = livingEnemies;

  const handleUnitClick = (unit: CombatUnit) => {
    if (!isHeroTurn || !activeUnit) return;

    if (potionMode) {
      if (unit.side === 'hero' && !unit.isDead && run.potionsLeft > 0) {
        dispatch({ type: 'COMBAT_USE_POTION', targetHeroUnitId: unit.id });
        setPotionMode(false);
      }
      return;
    }

    if (!selectedSkill) return;
    if (!validTargets.has(unit.id)) return;

    dispatch({
      type: 'COMBAT_USE_SKILL',
      actorId: activeUnit.id,
      skillId: selectedSkill.id,
      targetId: unit.id,
    });
    setSelectedSkillId(null);
  };

  const handleInstantSkill = (skillId: string) => {
    if (!activeUnit || !isHeroTurn) return;
    const sk = SKILLS[skillId];
    if (!sk) return;
    setPotionMode(false);

    if (
      sk.targetScope === 'self' ||
      sk.targetScope === 'ally_all' ||
      sk.targetScope === 'enemy_all' ||
      sk.targetScope === 'enemy_back3'
    ) {
      dispatch({
        type: 'COMBAT_USE_SKILL',
        actorId: activeUnit.id,
        skillId: sk.id,
      });
      setSelectedSkillId(null);
    } else {
      setSelectedSkillId(skillId);
    }
  };

  const fx = combat.lastFx;

  return (
    <section className="combat-arena" data-testid="combat-arena">
      {/* Turn Order Ribbon */}
      <div className="turn-ribbon">
        <span className="round-pill">รอบที่ {combat.round}</span>
        <div className="turn-order-list">
          {combat.turnOrder.map((uId, idx) => {
            const u =
              combat.heroes.find((h) => h.id === uId) ??
              combat.enemies.find((e) => e.id === uId);
            if (!u || u.isDead) return null;
            const isCurrent = idx === combat.activeUnitIndex;
            const isPast = idx < combat.activeUnitIndex;
            return (
              <span
                key={`${uId}_${idx}`}
                className={`turn-chip side-${u.side} ${isCurrent ? 'is-active' : ''} ${
                  isPast ? 'is-past' : ''
                }`}
              >
                {u.name} (R{u.rank})
              </span>
            );
          })}
        </div>
      </div>

      {/* Panoramic 4v4 Battlefield Stage */}
      <div
        className={`battle-stage ${fx?.kind === 'vaporize' ? 'stage-shake-strong' : fx?.kind === 'hit' ? 'stage-shake' : ''}`}
      >
        {/* Hero Side (Rank 4 -> Rank 1) */}
        <div className="battle-side battle-side-heroes">
          {heroSlots.map(({ rank, unit }) => {
            const isTargeted =
              unit &&
              ((potionMode && !unit.isDead) || (!potionMode && validTargets.has(unit.id)));
            const isActing = unit && activeUnit?.id === unit.id;
            const isFxActor = unit && fx?.actorId === unit.id;
            const isFxTarget = unit && fx?.targetIds.includes(unit.id);
            const eff = unit ? getUnitEffectiveStats(unit) : null;

            return (
              <div
                key={`hero_slot_${rank}`}
                className={`pedestal ${unit ? 'has-unit' : 'is-empty'} ${
                  isActing ? 'is-acting' : ''
                } ${isTargeted ? 'is-valid-target' : ''} ${
                  isFxActor ? 'anim-lunge-right' : ''
                } ${isFxTarget ? `anim-fx-${fx?.kind}` : ''}`}
                onClick={() => unit && handleUnitClick(unit)}
                data-testid={unit ? `hero-unit-rank-${rank}` : `hero-empty-${rank}`}
              >
                {unit ? (
                  <>
                    <div className="unit-badges-top">
                      {unit.aura && (
                        <span className={`aura-pill aura-${unit.aura.element}`}>
                          <ElementIcon element={unit.aura.element} size={13} />
                          {unit.aura.element === 'fire' ? 'ติดไฟ' : 'เปียก'}
                        </span>
                      )}
                      {unit.isDeathsDoor && (
                        <span className="dd-badge">
                          <SkullIcon size={13} /> Death's Door
                        </span>
                      )}
                      {unit.buffs.map((b) => (
                        <span key={b.id} className="buff-pill">
                          {b.label} ({b.turns})
                        </span>
                      ))}
                    </div>

                    {isFxTarget && fx?.valueText && (
                      <div className={`float-callout callout-${fx.kind}`}>{fx.valueText}</div>
                    )}

                    <UnitSprite
                      kind="hero"
                      classId={unit.classId}
                      isDeathsDoor={unit.isDeathsDoor}
                      size={88}
                    />

                    <div className="unit-plate">
                      <div className="unit-plate-name">
                        <strong>{unit.name}</strong>
                        <span>{unit.classId ? CLASSES[unit.classId].name : ''}</span>
                      </div>
                      <div className="bar-track bar-hp">
                        <div
                          className="bar-fill"
                          style={{ width: `${Math.round((unit.hp / unit.maxHp) * 100)}%` }}
                        />
                        <span className="bar-label">
                          HP {unit.hp}/{unit.maxHp}
                          {unit.shield > 0 ? ` (+${unit.shield})` : ''}
                        </span>
                      </div>
                      <div className="bar-track bar-ult">
                        <div className="bar-fill" style={{ width: `${unit.ultimateGauge}%` }} />
                        <span className="bar-label">ULT {unit.ultimateGauge}%</span>
                      </div>
                      {eff && (
                        <div className="unit-mini-stats">
                          ATK {eff.atk} · SPD {eff.speed} · 🔥{eff.fireRes}% 💧{eff.waterRes}%
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="empty-pedestal-mark">ว่าง</div>
                )}
                <div className="floor-stone-rank">Rank {rank}</div>
              </div>
            );
          })}
        </div>

        <div className="stage-divider">VS</div>

        {/* Enemy Side (Rank 1 -> Rank 4) */}
        <div className="battle-side battle-side-enemies">
          {enemyDisplayUnits.map((unit) => {
            const isTargeted = !potionMode && validTargets.has(unit.id);
            const isActing = activeUnit?.id === unit.id;
            const isFxActor = fx?.actorId === unit.id;
            const isFxTarget = fx?.targetIds.includes(unit.id);
            const eff = getUnitEffectiveStats(unit);

            return (
              <div
                key={unit.id}
                className={`pedestal has-unit ${unit.size === 2 ? 'pedestal-boss' : ''} ${
                  isActing ? 'is-acting' : ''
                } ${isTargeted ? 'is-valid-target' : ''} ${
                  isFxActor ? 'anim-lunge-left' : ''
                } ${isFxTarget ? `anim-fx-${fx?.kind}` : ''}`}
                onClick={() => handleUnitClick(unit)}
                data-testid={`enemy-unit-rank-${unit.rank}`}
              >
                <div className="unit-badges-top">
                  {unit.aura && (
                    <span
                      className={`aura-pill aura-${unit.aura.element}`}
                      data-testid={`enemy-aura-${unit.rank}`}
                    >
                      <ElementIcon element={unit.aura.element} size={13} />
                      {unit.aura.element === 'fire' ? 'ติดไฟ' : 'เปียก'}
                    </span>
                  )}
                  {unit.burn && <span className="burn-pill">เผา {unit.burn.turns}T</span>}
                  {unit.buffs.map((b) => (
                    <span key={b.id} className="buff-pill">
                      {b.label}
                    </span>
                  ))}
                </div>

                {isFxTarget && fx?.valueText && (
                  <div className={`float-callout callout-${fx.kind}`}>{fx.valueText}</div>
                )}

                <UnitSprite kind="enemy" monsterId={unit.monsterId} size={88} />

                <div className="unit-plate">
                  <div className="unit-plate-name">
                    <strong>{unit.name}</strong>
                  </div>
                  <div className="bar-track bar-hp bar-hp-enemy">
                    <div
                      className="bar-fill"
                      style={{ width: `${Math.round((unit.hp / unit.maxHp) * 100)}%` }}
                    />
                    <span className="bar-label">
                      HP {unit.hp}/{unit.maxHp}
                    </span>
                  </div>
                  <div className="unit-mini-stats">
                    ATK {eff.atk} · DEF {eff.def} · 🔥{eff.fireRes}% 💧{eff.waterRes}%
                  </div>
                </div>
                <div className="floor-stone-rank">
                  Rank {unit.size === 2 ? `${unit.rank}-${unit.rank + 1}` : unit.rank}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Command Tray */}
      <div className="command-tray">
        <div className="tray-actor-card">
          {activeUnit ? (
            <>
              <div className="tray-actor-header">
                <span className={`turn-side-tag side-${activeUnit.side}`}>
                  {isHeroTurn ? 'เทิร์นปาร์ตี้' : 'เทิร์นศัตรู...'}
                </span>
                <h3>{activeUnit.name}</h3>
                <span className="muted-tag">Rank {activeUnit.rank}</span>
              </div>
              {isHeroTurn && (
                <p className="target-hint">
                  {potionMode
                    ? 'เลือกเพื่อนในปาร์ตี้เพื่อใช้โพชันฟื้นฟู (+45% HP)'
                    : selectedSkill
                      ? `สกิลที่เลือก: [${selectedSkill.name}] — คลิกเป้าหมายที่ไฮไลต์สีทอง`
                      : 'เลือกสกิลหรือคำสั่งขยับแถว'}
                </p>
              )}
              <div className="utility-actions">
                <button
                  type="button"
                  className="btn btn-xs btn-ghost"
                  disabled={!isHeroTurn || activeUnit.rank <= 1}
                  onClick={() =>
                    activeUnit &&
                    dispatch({ type: 'COMBAT_MOVE', actorId: activeUnit.id, direction: 'forward' })
                  }
                  data-testid="btn-combat-move-forward"
                >
                  ขยับหน้า ▶
                </button>
                <button
                  type="button"
                  className="btn btn-xs btn-ghost"
                  disabled={!isHeroTurn || activeUnit.rank >= livingHeroes.length}
                  onClick={() =>
                    activeUnit &&
                    dispatch({ type: 'COMBAT_MOVE', actorId: activeUnit.id, direction: 'back' })
                  }
                  data-testid="btn-combat-move-back"
                >
                  ◀ ถอยหลัง
                </button>
                <button
                  type="button"
                  className={`btn btn-xs ${potionMode ? 'btn-gold' : 'btn-secondary'}`}
                  disabled={!isHeroTurn || run.potionsLeft <= 0}
                  onClick={() => setPotionMode((v) => !v)}
                  data-testid="btn-combat-potion"
                >
                  ใช้โพชัน ({run.potionsLeft})
                </button>
                <button
                  type="button"
                  className="btn btn-xs btn-danger-ghost"
                  disabled={!isHeroTurn}
                  onClick={() => dispatch({ type: 'COMBAT_FLEE' })}
                  data-testid="btn-combat-flee"
                >
                  ถอยกลับเมือง
                </button>
              </div>
            </>
          ) : (
            <p className="muted-text">กำลังประมวลผล...</p>
          )}
        </div>

        <div className="tray-skills-grid">
          {isHeroTurn && activeUnit ? (
            actorSkills.map((skill) => {
              const check = canUseSkill(combat, activeUnit, skill.id);
              const lv = activeUnit.skillLevels[skill.id] ?? 0;
              const cd = activeUnit.cooldowns[skill.id] ?? 0;
              const isSelected = !potionMode && effectiveSelectedSkillId === skill.id;
              return (
                <button
                  key={skill.id}
                  type="button"
                  className={`skill-btn element-${skill.element} ${
                    skill.kind === 'ultimate' ? 'skill-btn-ult' : ''
                  } ${isSelected ? 'is-selected' : ''}`}
                  disabled={!check.ok}
                  title={check.ok ? skill.description : check.reason}
                  onClick={() => handleInstantSkill(skill.id)}
                  data-testid={`skill-btn-${skill.id}`}
                >
                  <div className="skill-btn-top">
                    <ElementIcon element={skill.element} size={15} />
                    <strong>{skill.name}</strong>
                    {lv > 0 && <span className="skill-btn-lv">LV.{lv}</span>}
                  </div>
                  <div className="skill-btn-meta">
                    <span>Rank {skill.launchRanks.join(',')}</span>
                    <span>
                      {lv === 0
                        ? 'ล็อก'
                        : skill.kind === 'ultimate'
                          ? `ULT ${activeUnit.ultimateGauge}%`
                          : cd > 0
                            ? `CD ${cd}`
                            : skill.cooldown === 0
                              ? 'ใช้ได้ตลอด'
                              : `CD ${skill.cooldown}`}
                    </span>
                  </div>
                  <div className="skill-btn-desc">{skill.description}</div>
                </button>
              );
            })
          ) : (
            <div className="enemy-turn-banner">กำลังรอศัตรูออกแอ็กชัน...</div>
          )}
        </div>

        <div className="tray-log" data-testid="combat-log">
          <h4>บันทึกการต่อสู้</h4>
          <div className="log-entries">
            {[...combat.logs].reverse().map((line, i) => (
              <div key={i} className="log-line">
                {line}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
