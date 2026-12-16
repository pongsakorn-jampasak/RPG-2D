import React, { useEffect, useMemo, useState } from 'react';
import { CLASSES } from '../../data/classes';
import { getScaledSkill, SKILLS } from '../../data/skills';
import {
  canUseSkill,
  getActiveUnit,
  getCombatEquippedSkills,
  getUnitEffectiveStats,
  getValidTargetIds,
  hasUnlockedUltimate,
  previewSkillOnTarget,
} from '../../engine/combat';
import { useGame } from '../../state/gameStore';
import type { CombatUnit, ElementAura } from '../../types/game';
import { HeroDetailModal } from '../common/HeroDetailModal';
import { RankDots } from '../common/RankDots';
import { ElementIcon, SkullIcon } from '../visuals/Icons';
import { UnitSprite } from '../visuals/UnitSprite';

const AURA_LABELS: Record<ElementAura, string> = {
  fire: 'ติดไฟ',
  water: 'เปียก',
  ice: 'หนาวเย็น',
  lightning: 'ประจุไฟฟ้า',
};

const BattlefieldBackdrop: React.FC = () => (
  <svg
    className="stage-scenery"
    viewBox="0 0 1200 380"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0f1f26" />
        <stop offset="55%" stopColor="#163235" />
        <stop offset="100%" stopColor="#121826" />
      </linearGradient>
      <linearGradient id="sunShaft" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0%" stopColor="rgba(232, 198, 122, 0.24)" />
        <stop offset="100%" stopColor="rgba(232, 198, 122, 0)" />
      </linearGradient>
      <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1c2535" />
        <stop offset="100%" stopColor="#0d111a" />
      </linearGradient>
    </defs>
    <rect width="1200" height="380" fill="url(#skyGrad)" />
    <path
      d="M0 245 L140 165 L270 215 L440 140 L600 198 L770 132 L950 190 L1090 150 L1200 210 L1200 255 L0 255 Z"
      fill="rgba(12, 24, 30, 0.72)"
    />
    <g fill="rgba(16, 40, 38, 0.85)">
      <polygon points="75,255 110,120 145,255" />
      <polygon points="180,255 210,145 240,255" />
      <polygon points="340,255 375,130 410,255" />
      <polygon points="790,255 825,135 860,255" />
      <polygon points="960,255 995,115 1030,255" />
      <polygon points="1075,255 1110,145 1145,255" />
    </g>
    <polygon points="480,0 590,0 710,260 540,260" fill="url(#sunShaft)" />
    <polygon points="620,0 680,0 820,260 740,260" fill="url(#sunShaft)" />
    <rect x="0" y="248" width="1200" height="132" fill="url(#floorGrad)" />
    <line x1="0" y1="248" x2="1200" y2="248" stroke="rgba(216, 178, 104, 0.35)" strokeWidth="1.5" />
    <line x1="600" y1="248" x2="600" y2="380" stroke="rgba(216, 178, 104, 0.25)" strokeDasharray="6 6" />
  </svg>
);

function getLogLineClass(line: string): string {
  if (line.includes("DEATH'S DOOR") || line.includes('DEATHBLOW')) return 'log-line log-danger';
  if (
    line.includes('ระเหย') ||
    line.includes('ละลาย') ||
    line.includes('โอเวอร์โหลด') ||
    line.includes('ชาร์จไฟฟ้า') ||
    line.includes('นำไฟฟ้ายิ่งยวด') ||
    line.includes('CRIT')
  ) {
    return 'log-line log-combo';
  }
  if (line.includes('💚') || line.includes('🧪')) return 'log-line log-heal';
  if (line.includes('DODGE')) return 'log-line log-dodge';
  if (line.startsWith('---')) return 'log-line log-round';
  return 'log-line';
}

export const CombatArena: React.FC = () => {
  const { state, dispatch, combatSpeed, toggleCombatSpeed, openGuide } = useGame();
  const run = state.activeRun;
  const combat = run?.combat;

  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [hoveredTargetId, setHoveredTargetId] = useState<string | null>(null);
  const [potionMode, setPotionMode] = useState(false);
  const [inspectHeroId, setInspectHeroId] = useState<string | null>(null);

  const activeUnit = combat ? getActiveUnit(combat) : undefined;
  const isHeroTurn = Boolean(activeUnit && activeUnit.side === 'hero' && combat?.status === 'ongoing');

  useEffect(() => {
    setSelectedSkillId(null);
    setHoveredTargetId(null);
    setPotionMode(false);
  }, [activeUnit?.id, combat?.round]);

  // Show ONLY equipped 4 Active + 1 Ultimate skills in the battle command bar
  const equippedActorSkills = useMemo(() => {
    if (!activeUnit || activeUnit.side !== 'hero' || !activeUnit.classId) return [];
    return getCombatEquippedSkills(activeUnit);
  }, [activeUnit]);

  const usableSkillCount = useMemo(() => {
    if (!combat || !activeUnit || !isHeroTurn) return 0;
    return equippedActorSkills.filter((s) => canUseSkill(combat, activeUnit, s.id).ok).length;
  }, [combat, activeUnit, isHeroTurn, equippedActorSkills]);

  const effectiveSelectedSkillId = useMemo(() => {
    if (!combat || !activeUnit || !isHeroTurn) return null;
    if (selectedSkillId && canUseSkill(combat, activeUnit, selectedSkillId).ok) {
      return selectedSkillId;
    }
    const firstUsable = equippedActorSkills.find((s) => canUseSkill(combat, activeUnit, s.id).ok);
    return firstUsable?.id ?? null;
  }, [combat, activeUnit, isHeroTurn, selectedSkillId, equippedActorSkills]);

  const selectedSkill = effectiveSelectedSkillId ? SKILLS[effectiveSelectedSkillId] : null;
  const validTargets = useMemo(() => {
    if (!combat || !activeUnit || !selectedSkill || !isHeroTurn) return new Set<string>();
    return new Set(getValidTargetIds(combat, activeUnit, selectedSkill));
  }, [combat, activeUnit, selectedSkill, isHeroTurn]);

  const previewTarget = useMemo(() => {
    if (!combat || !activeUnit || !selectedSkill || !isHeroTurn) return null;
    if (hoveredTargetId && validTargets.has(hoveredTargetId)) {
      return (
        combat.enemies.find((e) => e.id === hoveredTargetId) ??
        combat.heroes.find((h) => h.id === hoveredTargetId) ??
        null
      );
    }
    const firstTargetId = Array.from(validTargets)[0];
    if (!firstTargetId) return null;
    return (
      combat.enemies.find((e) => e.id === firstTargetId) ??
      combat.heroes.find((h) => h.id === firstTargetId) ??
      null
    );
  }, [combat, activeUnit, selectedSkill, isHeroTurn, hoveredTargetId, validTargets]);

  const forecast = useMemo(() => {
    if (!activeUnit || !selectedSkill || !previewTarget || selectedSkill.multiplier === 0) {
      return null;
    }
    return previewSkillOnTarget(
      activeUnit,
      selectedSkill,
      previewTarget,
      Boolean(run && run.elementBuffFloorsLeft > 0)
    );
  }, [activeUnit, selectedSkill, previewTarget, run]);

  if (!run || !combat) return null;

  const livingHeroes = combat.heroes.filter((h) => !h.isDead).sort((a, b) => a.rank - b.rank);
  const livingEnemies = combat.enemies.filter((e) => !e.isDead).sort((a, b) => a.rank - b.rank);
  const activeSummons = (combat.summons ?? []).filter((s) => s.hp > 0);

  const heroSlots = [4, 3, 2, 1].map((rank) => ({
    rank,
    unit: livingHeroes.find((h) => h.rank === rank) ?? null,
  }));

  const outOfRankHint = useMemo(() => {
    if (!isHeroTurn || !activeUnit || usableSkillCount > 0) return null;
    const minNeeded = Math.min(...equippedActorSkills.flatMap((s) => s.launchRanks));
    const maxNeeded = Math.max(...equippedActorSkills.flatMap((s) => s.launchRanks));
    if (activeUnit.rank > maxNeeded && activeUnit.rank > 1) {
      return `อยู่นอกระยะสกิล (Rank ${activeUnit.rank}) — กด 'ขยับหน้า ▶' เพื่อกลับเข้า Rank ${activeUnit.rank - 1}!`;
    }
    if (activeUnit.rank < minNeeded && activeUnit.rank < livingHeroes.length) {
      return `อยู่นอกระยะสกิล (Rank ${activeUnit.rank}) — กด '◀ ถอยหลัง' เพื่อถอยไป Rank ${activeUnit.rank + 1}!`;
    }
    return 'ไม่มีสกิลที่กดใช้ได้ในเทิร์นนี้ — กดขยับแถว หรือกด "ข้ามเทิร์น" เพื่อดำเนินการต่อ';
  }, [isHeroTurn, activeUnit, usableSkillCount, equippedActorSkills, livingHeroes.length]);

  const handleUnitClick = (unit: CombatUnit) => {
    if (!isHeroTurn || !activeUnit) return;

    if (potionMode) {
      if (unit.side === 'hero' && !unit.isDead && run.potionsLeft > 0) {
        dispatch({ type: 'COMBAT_USE_POTION', targetHeroUnitId: unit.id });
        setPotionMode(false);
      }
      return;
    }

    if (!selectedSkill || !validTargets.has(unit.id)) return;

    dispatch({
      type: 'COMBAT_USE_SKILL',
      actorId: activeUnit.id,
      skillId: selectedSkill.id,
      targetId: unit.id,
    });
    setSelectedSkillId(null);
    setHoveredTargetId(null);
  };

  const handleSkillClick = (skillId: string) => {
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
      {/* Turn Order Ribbon + Combat Combo Guide + Speed Toggle */}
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
                {u.name} · R{u.rank}
              </span>
            );
          })}
        </div>

        <div className="turn-ribbon-tools">
          <button
            type="button"
            className="btn btn-xs btn-gold combo-guide-btn"
            onClick={() => openGuide('combos')}
            data-testid="btn-combat-combo-guide"
            title="เปิดตารางคอมโบธาตุ 6 คู่ระหว่างต่อสู้ (ไม่เสียเทิร์น)"
          >
            ⚡ คอมโบธาตุ
          </button>
          <button
            type="button"
            className="btn btn-xs btn-secondary speed-toggle-btn"
            onClick={toggleCombatSpeed}
            data-testid="btn-combat-speed"
            title="สลับความเร็วเทิร์นศัตรู (1× ปกติ / 2× เร็ว)"
          >
            ความเร็ว {combatSpeed}×
          </button>
        </div>
      </div>

      {/* Summon Layer Strip (shown whenever Summoner has active summons!) */}
      {activeSummons.length > 0 && (
        <div className="summon-layer-bar" data-testid="summon-layer-bar">
          <span className="summon-layer-label">🔮 Summon Layer ({activeSummons.length}/2):</span>
          <div className="summon-cards">
            {activeSummons.map((sum) => (
              <div
                key={sum.id}
                className={`summon-chip element-${sum.element}`}
                data-testid={`summon-card-${sum.kind}`}
              >
                <ElementIcon element={sum.element} size={14} />
                <strong>{sum.name}</strong>
                <span>
                  HP {sum.hp}/{sum.maxHp}
                </span>
                {sum.soakFrontlinePct ? (
                  <span className="summon-role-tag">รับดาเมจแนวหน้า 30%</span>
                ) : (
                  <span className="summon-role-tag">แปะ [เปียกชุ่ม] ทุกเทิร์น</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Panoramic 4v4 Battlefield Diorama */}
      <div
        className={`battle-stage ${
          fx?.kind === 'vaporize' ||
          fx?.kind === 'melt' ||
          fx?.kind === 'overload' ||
          fx?.kind === 'crit'
            ? 'stage-shake-strong'
            : fx?.kind === 'hit'
              ? 'stage-shake'
              : ''
        }`}
      >
        <BattlefieldBackdrop />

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
                onMouseEnter={() => unit && isTargeted && setHoveredTargetId(unit.id)}
                onMouseLeave={() => hoveredTargetId === unit?.id && setHoveredTargetId(null)}
                data-testid={unit ? `hero-unit-rank-${rank}` : `hero-empty-${rank}`}
              >
                {unit ? (
                  <>
                    <button
                      type="button"
                      className="pedestal-inspect-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectHeroId(unit.sourceId);
                      }}
                      title={`ดูข้อมูลละเอียดของ ${unit.name}`}
                      data-testid={`btn-combat-inspect-${rank}`}
                    >
                      ℹ
                    </button>

                    <div className="unit-badges-top">
                      {unit.aura && (
                        <span className={`aura-pill aura-${unit.aura.element}`}>
                          <ElementIcon element={unit.aura.element} size={13} />
                          {AURA_LABELS[unit.aura.element]}
                        </span>
                      )}
                      {(unit.riposteTurns ?? 0) > 0 && (
                        <span className="buff-pill status-riposte">
                          ⚔ Riposte ({unit.riposteTurns})
                        </span>
                      )}
                      {(unit.frozenTurns ?? 0) > 0 && (
                        <span className="buff-pill status-frozen">❄ แช่แข็ง</span>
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
                      size={86}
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
                      {hasUnlockedUltimate(unit) ? (
                        <div className="bar-track bar-ult">
                          <div className="bar-fill" style={{ width: `${unit.ultimateGauge}%` }} />
                          <span className="bar-label">ULT {unit.ultimateGauge}%</span>
                        </div>
                      ) : (
                        <div className="ult-locked-tag">Ultimate: ยังไม่ปลดล็อก</div>
                      )}
                      {eff && (
                        <div className="unit-mini-stats">
                          <span>ATK {eff.atk} · SPD {eff.speed}</span>
                          <span>PROT {eff.prot}% · DODGE {eff.dodge}%</span>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="empty-pedestal-mark">ช่องว่าง</div>
                )}
                <div className="floor-stone-rank">Rank {rank}</div>
              </div>
            );
          })}
        </div>

        <div className="stage-divider">
          <span className="vs-diamond">VS</span>
        </div>

        {/* Enemy Side (Rank 1 -> Rank 4) */}
        <div className="battle-side battle-side-enemies">
          {livingEnemies.map((unit) => {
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
                onMouseEnter={() => isTargeted && setHoveredTargetId(unit.id)}
                onMouseLeave={() => hoveredTargetId === unit.id && setHoveredTargetId(null)}
                data-testid={`enemy-unit-rank-${unit.rank}`}
              >
                <div className="unit-badges-top">
                  {unit.aura && (
                    <span
                      className={`aura-pill aura-${unit.aura.element}`}
                      data-testid={`enemy-aura-${unit.rank}`}
                    >
                      <ElementIcon element={unit.aura.element} size={13} />
                      {AURA_LABELS[unit.aura.element]}
                    </span>
                  )}
                  {(unit.frozenTurns ?? 0) > 0 && (
                    <span className="buff-pill status-frozen">❄ แช่แข็ง</span>
                  )}
                  {(unit.exposedTurns ?? 0) > 0 && (
                    <span className="buff-pill status-exposed">เสียหลัก +20%</span>
                  )}
                  {(unit.brandTurns ?? 0) > 0 && (
                    <span className="buff-pill status-brand">✦ ตราพิพากษา</span>
                  )}
                  {unit.burn && <span className="burn-pill">เผา {unit.burn.turns}T</span>}
                  {unit.shock && <span className="buff-pill status-shock">⚡ ช็อต {unit.shock.turns}T</span>}
                  {unit.bleed && <span className="burn-pill">🩸 เลือดไหล {unit.bleed.turns}T</span>}
                  {unit.buffs.map((b) => (
                    <span key={b.id} className="buff-pill">
                      {b.label}
                    </span>
                  ))}
                </div>

                {isFxTarget && fx?.valueText && (
                  <div className={`float-callout callout-${fx.kind}`}>{fx.valueText}</div>
                )}

                <UnitSprite kind="enemy" monsterId={unit.monsterId} size={86} />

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
                      {unit.shield > 0 ? ` (+${unit.shield})` : ''}
                    </span>
                  </div>
                  <div className="unit-mini-stats">
                    <span>ATK {eff.atk} · PROT {eff.prot}%</span>
                    <span>DODGE {eff.dodge}% · 🔥{eff.fireRes}% 💧{eff.waterRes}%</span>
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

      {/* Tactical Command Dock */}
      <div className="command-tray">
        <div className="tray-actor-card">
          {activeUnit ? (
            <>
              <div className="tray-actor-header">
                <span className={`turn-side-tag side-${activeUnit.side}`}>
                  {isHeroTurn ? 'เทิร์นปาร์ตี้' : 'เทิร์นศัตรู'}
                </span>
                <h3>{activeUnit.name}</h3>
                <span className="rank-pill">R{activeUnit.rank}</span>
                {isHeroTurn && (
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost tray-inspect-btn"
                    onClick={() => setInspectHeroId(activeUnit.sourceId)}
                    title="ดูหน้าข้อมูลตัวละคร"
                  >
                    🔍
                  </button>
                )}
              </div>

              {outOfRankHint ? (
                <div className="out-of-rank-alert" data-testid="out-of-rank-alert">
                  ⚠️ {outOfRankHint}
                </div>
              ) : (
                isHeroTurn && (
                  <p className="target-hint">
                    {potionMode
                      ? 'คลิกเลือกเพื่อนในปาร์ตี้เพื่อใช้โพชัน (+45% HP)'
                      : selectedSkill
                        ? `เลือก [${selectedSkill.name}] — คลิกเป้าหมายกรอบทอง`
                        : 'เลือกสกิลหรือคำสั่งยุทธวิธี'}
                  </p>
                )
              )}

              <div className="utility-actions">
                <button
                  type="button"
                  className={`btn btn-xs ${
                    outOfRankHint && activeUnit.rank > 1 ? 'btn-gold pulse-cta' : 'btn-ghost'
                  }`}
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
                  🧪 ยาฮีล ({run.potionsLeft})
                </button>
                <button
                  type="button"
                  className="btn btn-xs btn-secondary"
                  disabled={!isHeroTurn || (run.resistPotionsLeft ?? 0) <= 0}
                  onClick={() => dispatch({ type: 'COMBAT_USE_RESIST_POTION' })}
                  title="เพิ่ม +30% ต้านทั้ง 4 ธาตุให้ทั้งทีม 3 เทิร์น (ไม่เสียเทิร์น)"
                  data-testid="btn-combat-resist-potion"
                >
                  🛡 ต้านธาตุ ({run.resistPotionsLeft ?? 0})
                </button>
                <button
                  type="button"
                  className="btn btn-xs btn-secondary"
                  disabled={!isHeroTurn}
                  onClick={() =>
                    activeUnit && dispatch({ type: 'COMBAT_PASS', actorId: activeUnit.id })
                  }
                  data-testid="btn-combat-pass"
                >
                  ⏭ ข้ามเทิร์น
                </button>
                <button
                  type="button"
                  className="btn btn-xs btn-danger-ghost utility-flee-wide"
                  disabled={!isHeroTurn}
                  onClick={() => dispatch({ type: 'COMBAT_FLEE' })}
                  data-testid="btn-combat-flee"
                >
                  🏳 ถอยกลับเมือง (เก็บของ+EXP ครบ)
                </button>
              </div>
            </>
          ) : (
            <p className="muted-text">กำลังประมวลผล...</p>
          )}
        </div>

        {/* Center: Forecast Ribbon + Equipped 4+1 Skill Deck */}
        <div className="tray-center-column">
          <div className="tactical-forecast-bar" data-testid="tactical-forecast">
            {isHeroTurn && forecast && previewTarget ? (
              forecast.isHeal ? (
                <span>
                  💚 เป้าหมาย: <strong>{previewTarget.name}</strong> · ฟื้นฟูคาดการณ์{' '}
                  <strong className="forecast-good">+{forecast.healAmount} HP</strong>
                </span>
              ) : (
                <div className="forecast-metrics">
                  <span>
                    เป้า: <strong>{previewTarget.name}</strong>
                  </span>
                  <span>
                    HIT <strong>{forecast.hitChance}%</strong>
                  </span>
                  <span>
                    CRIT <strong className="forecast-gold">{forecast.critChance}%</strong>
                  </span>
                  <span>
                    DMG{' '}
                    <strong className="forecast-dmg">
                      {forecast.minDamage}–{forecast.maxDamage}
                    </strong>
                  </span>
                  {forecast.reactionLabel && (
                    <span className="forecast-vap">
                      💥 {forecast.reactionLabel}
                      {forecast.vaporizeMult > 1 ? ` ${forecast.vaporizeMult}×!` : '!'}
                    </span>
                  )}
                </div>
              )
            ) : (
              <span className="muted-tag">
                {isHeroTurn
                  ? 'ชี้เมาส์บนศัตรูเพื่อดูโอกาสโดน (HIT), โอกาสคริ (CRIT) และคอมโบธาตุที่จะเกิด'
                  : 'กำลังรอศัตรูออกแอ็กชัน...'}
              </span>
            )}
          </div>

          <div className="tray-skills-deck" data-testid="battle-command-skills">
            {isHeroTurn && activeUnit ? (
              equippedActorSkills.map((skill) => {
                const check = canUseSkill(combat, activeUnit, skill.id);
                const lv = skill.ascendancyId ? 1 : (activeUnit.skillLevels[skill.id] ?? 1);
                const scaled = getScaledSkill(skill, lv);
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
                    title={check.ok ? scaled.dynamicDescription : check.reason}
                    onClick={() => handleSkillClick(skill.id)}
                    data-testid={`skill-btn-${skill.id}`}
                  >
                    <div className="skill-btn-top">
                      <ElementIcon element={skill.element} size={15} />
                      <strong>{skill.name}</strong>
                      <span className="skill-btn-lv">
                        {skill.ascendancyId ? '★' : `LV.${lv}`}
                      </span>
                    </div>

                    <RankDots skill={skill} compact />

                    <div className="skill-btn-badges">
                      <span className="cmd-pill">ACC {scaled.accuracy}</span>
                      <span
                        className={`cmd-pill ${
                          !check.ok
                            ? 'cmd-pill-cd'
                            : skill.kind === 'ultimate'
                              ? 'cmd-pill-ult'
                              : 'cmd-pill-ready'
                        }`}
                      >
                        {cd > 0
                          ? `⏳ รออีก ${cd} เทิร์น`
                          : !check.ok && skill.kind !== 'ultimate'
                            ? check.reason ?? `ต้องยืน R${skill.launchRanks.join(',')}`
                            : skill.kind === 'ultimate'
                              ? `ULT ${activeUnit.ultimateGauge}%`
                              : scaled.cooldown === 0
                                ? '✓ ใช้ได้ตลอด'
                                : `✓ พร้อมใช้ (CD ${scaled.cooldown})`}
                      </span>
                    </div>

                    <div className="skill-btn-desc">{scaled.dynamicDescription}</div>
                  </button>
                );
              })
            ) : (
              <div className="enemy-turn-banner">กำลังรอศัตรูออกแอ็กชัน...</div>
            )}
          </div>
        </div>

        <div className="tray-log" data-testid="combat-log">
          <h4>บันทึกการต่อสู้</h4>
          <div className="log-entries">
            {[...combat.logs].reverse().map((line, i) => (
              <div key={i} className={getLogLineClass(line)}>
                {line}
              </div>
            ))}
          </div>
        </div>
      </div>

      {inspectHeroId && (
        <HeroDetailModal
          heroId={inspectHeroId}
          onClose={() => setInspectHeroId(null)}
          readOnly
        />
      )}
    </section>
  );
};
