import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CLASSES } from '../../data/classes';
import { getBiomeForFloor } from '../../data/monsters';
import { getScaledSkill, SKILLS } from '../../data/skills';
import { MAMMON_TOLL_GOLD_COST } from '../../engine/dungeon';
import {
  canUseSkill,
  getActiveUnit,
  getCombatEquippedSkills,
  getUnitEffectiveStats,
  getValidTargetIds,
  hasUnlockedUltimate,
  predictEnemyIntent,
  previewSkillOnTarget,
} from '../../engine/combat';
import { playCombatEventSfx, playSfx } from '../../engine/sfx';
import { useGame } from '../../state/gameStore';
import type { BiomeId, CombatEventFX, CombatUnit, ElementAura } from '../../types/game';
import { HeroDetailModal } from '../common/HeroDetailModal';
import { RankDots } from '../common/RankDots';
import { BiomeAtmosphereCanvas } from '../visuals/BiomeAtmosphereCanvas';
import { ElementIcon, SkullIcon } from '../visuals/Icons';
import { SkillVfxOverlay, type SpriteAnimRow } from '../visuals/SpriteAnimator';
import { UnitSprite } from '../visuals/UnitSprite';

const AURA_LABELS: Record<ElementAura, string> = {
  fire: 'ติดไฟ',
  water: 'เปียก',
  ice: 'หนาวเย็น',
  lightning: 'ประจุไฟฟ้า',
};

const BattlefieldBackdrop: React.FC<{ biomeId: BiomeId }> = ({ biomeId }) => {
  return (
    <div className={`stage-scenery-wrap biome-scenery-${biomeId}`} aria-hidden="true">
      <img
        src={`/assets/pixel/battle-biome-${biomeId}.png`}
        alt=""
        className="stage-scenery-pixel"
        data-testid={`battle-bg-biome-${biomeId}`}
        draggable={false}
      />
      <div className="stage-scenery-vignette" />
    </div>
  );
};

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
  const { state, dispatch, combatSpeed, toggleCombatSpeed, openGuide, guideCategory } = useGame();
  const run = state.activeRun;
  const combat = run?.combat;

  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [hoveredTargetId, setHoveredTargetId] = useState<string | null>(null);
  const [potionMode, setPotionMode] = useState(false);
  const [inspectHeroId, setInspectHeroId] = useState<string | null>(null);
  const [activeAnimFx, setActiveAnimFx] = useState<CombatEventFX | null>(null);
  const [activeCalloutFx, setActiveCalloutFx] = useState<CombatEventFX | null>(null);
  const [cutInBanner, setCutInBanner] = useState<{ id: string; actor: string; title: string; tone: string } | null>(null);
  const lastSeenFxIdRef = useRef<string | null>(combat?.lastFx?.id ?? null);
  const lastSkillByHeroRef = useRef<Record<string, string>>({});

  // Reset one-shot FX state when entering a new floor/encounter
  useEffect(() => {
    lastSeenFxIdRef.current = combat?.lastFx?.id ?? null;
    setActiveAnimFx(null);
    setActiveCalloutFx(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [combat?.floor]);

  // Play EVERY combat action animation & damage callout EXACTLY ONCE and return to 'idle'
  useEffect(() => {
    const incoming = combat?.lastFx ?? null;
    if (!incoming || incoming.id === lastSeenFxIdRef.current) return;
    lastSeenFxIdRef.current = incoming.id;

    setActiveAnimFx(incoming);
    setActiveCalloutFx(incoming);
    playCombatEventSfx(incoming);

    // Dramatic Cut-In Banner for Sin Boss skills or major Elemental Reactions
    const actorUnit =
      combat?.heroes.find((h) => h.id === incoming.actorId) ??
      combat?.enemies.find((e) => e.id === incoming.actorId);
    const cutInMap: Partial<Record<CombatEventFX['kind'], { title: string; tone: string }>> = {
      sin_skill: { title: '👑 ท่าไม้ตายบาปมหันต์!', tone: 'sin' },
      vaporize: { title: '💧🔥 VAPORIZE · ระเหย 1.75×!', tone: 'reaction' },
      melt: { title: '🔥❄️ MELT · ละลาย 2.00×!', tone: 'reaction' },
      overload: { title: '🔥⚡ OVERLOAD · โอเวอร์โหลด!', tone: 'reaction' },
    };
    const cutInSpec = cutInMap[incoming.kind];
    let cutInTimer: number | null = null;
    if (cutInSpec && actorUnit) {
      setCutInBanner({
        id: incoming.id,
        actor: actorUnit.name,
        title: cutInSpec.title,
        tone: cutInSpec.tone,
      });
      cutInTimer = window.setTimeout(() => {
        setCutInBanner((cur) => (cur?.id === incoming.id ? null : cur));
      }, 620);
    }

    // 4-frame action cycle (~460ms) -> auto-return all units cleanly to 'idle'
    const animTimer = window.setTimeout(() => {
      setActiveAnimFx((cur) => (cur?.id === incoming.id ? null : cur));
    }, 460);

    // Floating damage / combo callout -> floats upward once and clears at 860ms
    const calloutTimer = window.setTimeout(() => {
      setActiveCalloutFx((cur) => (cur?.id === incoming.id ? null : cur));
    }, 860);

    return () => {
      window.clearTimeout(animTimer);
      window.clearTimeout(calloutTimer);
      if (cutInTimer !== null) window.clearTimeout(cutInTimer);
    };
  }, [combat?.lastFx]);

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
    // Cursor memory: restore this hero's last chosen skill if still usable
    const remembered = lastSkillByHeroRef.current[activeUnit.id];
    if (remembered && canUseSkill(combat, activeUnit, remembered).ok) {
      return remembered;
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

  // Play victory / defeat SFX once when encounter concludes
  const lastStatusRef = useRef<string | undefined>(combat?.status);
  useEffect(() => {
    const status = combat?.status;
    if (status && status !== lastStatusRef.current) {
      if (status === 'victory') playSfx('victory');
      else if (status === 'defeat') playSfx('defeat');
    }
    lastStatusRef.current = status;
  }, [combat?.status]);

  // Combat keyboard shortcuts (quick-commands):
  // 1-4 = active skills, U/5 = ultimate, Enter/Space = cast on preview target,
  // P = pass turn, H = toggle heal potion, Esc = cancel potion/selection
  useEffect(() => {
    if (!run || !combat || !isHeroTurn || !activeUnit || inspectHeroId || guideCategory) {
      return;
    }

    const activeSkillsOnly = equippedActorSkills.filter((s) => s.kind !== 'ultimate');
    const ultimateSkill = equippedActorSkills.find((s) => s.kind === 'ultimate') ?? null;

    const triggerSkillById = (skillId: string) => {
      const sk = SKILLS[skillId];
      if (!sk || !canUseSkill(combat, activeUnit, skillId).ok) return;
      setPotionMode(false);
      if (
        sk.targetScope === 'self' ||
        sk.targetScope === 'ally_all' ||
        sk.targetScope === 'enemy_all' ||
        sk.targetScope === 'enemy_back3'
      ) {
        dispatch({ type: 'COMBAT_USE_SKILL', actorId: activeUnit.id, skillId: sk.id });
        setSelectedSkillId(null);
      } else {
        setSelectedSkillId(skillId);
        playSfx('ui_click');
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT' ||
          targetEl.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key >= '1' && key <= '4') {
        const idx = Number(key) - 1;
        const skill = activeSkillsOnly[idx];
        if (skill) {
          e.preventDefault();
          triggerSkillById(skill.id);
        }
        return;
      }
      if ((key === 'u' || key === '5') && ultimateSkill) {
        e.preventDefault();
        triggerSkillById(ultimateSkill.id);
        return;
      }
      if (key === 'p') {
        e.preventDefault();
        dispatch({ type: 'COMBAT_PASS', actorId: activeUnit.id });
        return;
      }
      if (key === 'h' && run.potionsLeft > 0) {
        e.preventDefault();
        setPotionMode((v) => !v);
        playSfx('ui_click');
        return;
      }
      if (key === 'escape') {
        if (potionMode || selectedSkillId) {
          e.preventDefault();
          setPotionMode(false);
          setSelectedSkillId(null);
          setHoveredTargetId(null);
        }
        return;
      }
      if ((key === 'arrowleft' || key === 'arrowright' || key === 'tab') && !potionMode) {
        const targetList = Array.from(validTargets);
        if (targetList.length > 1) {
          e.preventDefault();
          const currentId = previewTarget?.id ?? targetList[0];
          const curIdx = Math.max(0, targetList.indexOf(currentId));
          const delta = key === 'arrowleft' || (key === 'tab' && e.shiftKey) ? -1 : 1;
          const nextIdx = (curIdx + delta + targetList.length) % targetList.length;
          setHoveredTargetId(targetList[nextIdx]);
          playSfx('ui_click');
        }
        return;
      }
      if ((key === 'enter' || key === ' ') && !potionMode && selectedSkill && previewTarget) {
        if (validTargets.has(previewTarget.id)) {
          e.preventDefault();
          lastSkillByHeroRef.current[activeUnit.id] = selectedSkill.id;
          dispatch({
            type: 'COMBAT_USE_SKILL',
            actorId: activeUnit.id,
            skillId: selectedSkill.id,
            targetId: previewTarget.id,
          });
          setSelectedSkillId(null);
          setHoveredTargetId(null);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    run,
    combat,
    isHeroTurn,
    activeUnit,
    inspectHeroId,
    guideCategory,
    equippedActorSkills,
    potionMode,
    selectedSkillId,
    selectedSkill,
    previewTarget,
    validTargets,
    dispatch,
  ]);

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

    lastSkillByHeroRef.current[activeUnit.id] = selectedSkill.id;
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

  const fx = activeAnimFx;
  const calloutFx = activeCalloutFx;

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

      {/* Sin Boss Mechanics Banner (Asmodeus F30 / Beelzebub F40 / Mammon F50) */}
      {(() => {
        const sinBoss = livingEnemies.find((e) => e.sinBossId);
        if (!sinBoss) return null;
        const asmodeusHeads = ['เศียรมนุษย์ · ดึงแนวหลัง+โซ่ลุ่มหลง', 'เศียรวัว · พุ่งชนแนวหน้า', 'เศียรแพะ · เพลิงสาปทั้งสนาม'];
        return (
          <div className={`sin-boss-banner sin-${sinBoss.sinBossId}`} data-testid="sin-boss-banner">
            <strong>👑 {sinBoss.name}</strong>
            {sinBoss.sinBossId === 'asmodeus' && (
              <span>เฟสปัจจุบัน: {asmodeusHeads[sinBoss.sinPhase ?? 0]}</span>
            )}
            {sinBoss.sinBossId === 'beelzebub' && (
              <span>
                เขมือบบัฟ: {sinBoss.gluttonyStacks ?? 0} ขั้น · ระวังบัฟ/เกราะถูกกลืน และใช้พิษตัดฮีลบอส!
              </span>
            )}
            {sinBoss.sinBossId === 'mammon' && (
              <span>
                เกราะทองคำ (แพ้ทาง Overload 2.5×!) ·{' '}
                {combat.mammonTollPaidRound === combat.round
                  ? '✓ จ่ายภาษีรอบนี้แล้ว (-40% แรงท่าใหญ่)'
                  : `ทองในกระเป๋า Run: ${run.bag.gold}G (กดจ่ายภาษีลดแรงท่าใหญ่ได้)`}
              </span>
            )}
            {sinBoss.sinBossId === 'satan' && (
              <span>บาปที่ 4 (โทสะ): แพ้ธาตุน้ำ/น้ำแข็ง · ระวังคอมโบไฟ-สายฟ้า (Overload) และการฟันคริหนัก!</span>
            )}
            {sinBoss.sinBossId === 'leviathan' && (
              <span>บาปที่ 5 (ริษยา): แพ้สายฟ้า/ไฟ · ระวังน้ำท่วมทั้งทีม + โล่น้ำแข็ง และสกิลลด ATK/PROT!</span>
            )}
            {sinBoss.sinBossId === 'belphegor' && (
              <span>บาปที่ 6 (เกียจคร้าน): แพ้ไฟ/สายฟ้า · เกราะหนาและลดฮีล แนะนำใช้ Overload ทลายเกราะ!</span>
            )}
            {sinBoss.sinBossId === 'lucifer' && (
              <span>บาปที่ 7 (อัตตา · Final Boss): ราชันย์ยอดหอคอยชั้น 100 · แพ้น้ำ/น้ำแข็ง ระวัง Morningstar ทั้งสนาม!</span>
            )}
          </div>
        );
      })()}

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
        <BattlefieldBackdrop biomeId={combat.biome ?? getBiomeForFloor(combat.floor)} />
        <BiomeAtmosphereCanvas biomeId={combat.biome ?? getBiomeForFloor(combat.floor)} />

        {cutInBanner && (
          <div
            key={cutInBanner.id}
            className={`combat-cutin-banner cutin-${cutInBanner.tone}`}
            data-testid="combat-cutin-banner"
          >
            <span className="cutin-actor">{cutInBanner.actor}</span>
            <strong className="cutin-title">{cutInBanner.title}</strong>
          </div>
        )}

        {/* Hero Side (Rank 4 -> Rank 1) */}
        <div className="battle-side battle-side-heroes">
          {heroSlots.map(({ rank, unit }) => {
            const isTargeted =
              unit &&
              ((potionMode && !unit.isDead) || (!potionMode && validTargets.has(unit.id)));
            const isActing = unit && activeUnit?.id === unit.id;
            const isFxActor = Boolean(unit && fx?.actorId === unit.id);
            const isFxTarget = Boolean(unit && fx?.targetIds.includes(unit.id));
            const isCalloutTarget = Boolean(unit && calloutFx?.targetIds.includes(unit.id));
            const eff = unit ? getUnitEffectiveStats(unit) : null;

            const heroAnim: SpriteAnimRow = isFxActor
              ? fx?.kind === 'buff' || fx?.kind === 'heal'
                ? 'skill'
                : fx?.kind === 'vaporize' || fx?.kind === 'melt' || fx?.kind === 'overload'
                  ? 'ultimate'
                  : 'attack'
              : isFxTarget
                ? fx?.kind === 'dodge'
                  ? 'defend'
                  : fx?.kind !== 'heal' && fx?.kind !== 'buff' && fx?.kind !== 'push'
                    ? 'hit'
                    : 'idle'
                : 'idle';

            const statsTooltip =
              unit && eff
                ? `${unit.name} · ATK ${eff.atk} · SPD ${eff.speed} · PROT ${eff.prot}% · DODGE ${eff.dodge}% · CRIT ${eff.critRate}%`
                : undefined;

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
                title={statsTooltip}
                data-testid={unit ? `hero-unit-rank-${rank}` : `hero-empty-${rank}`}
              >
                {unit ? (
                  <>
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
                      {(unit.chaserTurns ?? 0) > 0 && (
                        <span className="buff-pill status-chaser">
                          ⚔ Chaser ({unit.chaserTurns})
                        </span>
                      )}
                      {(unit.stealthTurns ?? 0) > 0 && (
                        <span className="buff-pill status-stealth">
                          👤 พรางตัว ({unit.stealthTurns})
                        </span>
                      )}
                      {(unit.soulLinkTurns ?? 0) > 0 && (
                        <span className="buff-pill status-sin">🎭 โซ่ลุ่มหลง</span>
                      )}
                      {(unit.shackleTurns ?? 0) > 0 && (
                        <span className="buff-pill status-sin">⛓ ยึดทรัพย์</span>
                      )}
                      {(unit.healCutTurns ?? 0) > 0 && (
                        <span className="buff-pill status-sin">🩹 ลดฮีล -{unit.healCutPct ?? 40}%</span>
                      )}
                      {(unit.poisonStacks?.length ?? 0) > 0 && (
                        <span className="buff-pill status-poison">☠ พิษ ×{unit.poisonStacks!.length}</span>
                      )}
                      {(unit.frozenTurns ?? 0) > 0 && (
                        <span className="buff-pill status-frozen">❄ แช่แข็ง</span>
                      )}
                      {unit.isDeathsDoor && (
                        <span className="dd-badge">
                          <SkullIcon size={13} /> Death&apos;s Door
                        </span>
                      )}
                      {unit.buffs.map((b) => (
                        <span key={b.id} className="buff-pill">
                          {b.label} ({b.turns})
                        </span>
                      ))}
                    </div>

                    <div className="unit-sprite-stage">
                      {isCalloutTarget && calloutFx?.valueText && (
                        <div
                          key={calloutFx.id}
                          className={`float-callout callout-${calloutFx.kind}`}
                          data-testid={`callout-hero-rank-${rank}`}
                        >
                          {calloutFx.valueText}
                        </div>
                      )}

                      {isCalloutTarget && calloutFx?.vfxKey && (
                        <SkillVfxOverlay vfxKey={calloutFx.vfxKey} triggerId={calloutFx.id} size={128} />
                      )}

                      <UnitSprite
                        kind="hero"
                        classId={unit.classId}
                        isDeathsDoor={unit.isDeathsDoor}
                        anim={heroAnim}
                        animTriggerId={fx?.id}
                        size={104}
                      />
                      <div
                        className={`unit-floor-shadow ${unit.aura ? `shadow-aura-${unit.aura.element}` : ''}`}
                        aria-hidden="true"
                      />
                    </div>

                    <div className="unit-plate">
                      <div className="unit-plate-name">
                        <strong>{unit.name}</strong>
                        <div className="unit-plate-meta">
                          <span>{unit.classId ? CLASSES[unit.classId].name : ''}</span>
                          <button
                            type="button"
                            className="plate-inspect-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInspectHeroId(unit.sourceId);
                            }}
                            title={`ดูข้อมูลละเอียดของ ${unit.name}`}
                            data-testid={`btn-combat-inspect-${rank}`}
                          >
                            i
                          </button>
                        </div>
                      </div>
                      <div className="bar-track bar-hp">
                        <div
                          className="bar-ghost"
                          style={{ width: `${Math.round((unit.hp / unit.maxHp) * 100)}%` }}
                        />
                        <div
                          className="bar-fill"
                          style={{ width: `${Math.round((unit.hp / unit.maxHp) * 100)}%` }}
                        />
                        <span className="bar-label">
                          {unit.hp}/{unit.maxHp}
                          {unit.shield > 0 ? ` (+${unit.shield})` : ''}
                        </span>
                      </div>
                      {hasUnlockedUltimate(unit) && (
                        <div className="bar-track bar-ult">
                          <div className="bar-fill" style={{ width: `${unit.ultimateGauge}%` }} />
                          <span className="bar-label">ULT {unit.ultimateGauge}%</span>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="empty-pedestal-mark">ช่องว่าง</div>
                )}
                <div className="floor-stone-rank">R{rank}</div>
              </div>
            );
          })}
        </div>

        <div className="stage-divider">
          <img
            src="/assets/pixel/ui-vs-crest.png"
            alt="VS"
            className="vs-pixel-crest"
            data-testid="battle-vs-crest"
            draggable={false}
          />
        </div>

        {/* Enemy Side (Rank 1 -> Rank 4) */}
        <div className="battle-side battle-side-enemies">
          {livingEnemies.map((unit) => {
            const isTargeted = !potionMode && validTargets.has(unit.id);
            const isActing = activeUnit?.id === unit.id;
            const isFxActor = Boolean(fx?.actorId === unit.id);
            const isFxTarget = Boolean(fx?.targetIds.includes(unit.id));
            const isCalloutTarget = Boolean(calloutFx?.targetIds.includes(unit.id));
            const eff = getUnitEffectiveStats(unit);
            const enemyAnim: SpriteAnimRow = isFxActor
              ? 'attack'
              : isFxTarget && fx?.kind !== 'heal' && fx?.kind !== 'buff'
                ? 'hit'
                : 'idle';

            const enemyTooltip = `${unit.name} · ATK ${eff.atk} · PROT ${eff.prot}% · DODGE ${eff.dodge}% · 🔥${eff.fireRes}% 💧${eff.waterRes}% ❄${eff.iceRes}% ⚡${eff.lightningRes}%`;
            const intent = predictEnemyIntent(combat, unit);
            const isKbdFocused = Boolean(isTargeted && previewTarget?.id === unit.id);

            return (
              <div
                key={unit.id}
                className={`pedestal has-unit ${unit.size === 2 ? 'pedestal-boss' : ''} ${
                  isActing ? 'is-acting' : ''
                } ${isTargeted ? 'is-valid-target' : ''} ${
                  isKbdFocused ? 'is-kbd-focused' : ''
                } ${
                  isFxActor ? 'anim-lunge-left' : ''
                } ${isFxTarget ? `anim-fx-${fx?.kind}` : ''}`}
                onClick={() => handleUnitClick(unit)}
                onMouseEnter={() => isTargeted && setHoveredTargetId(unit.id)}
                onMouseLeave={() => hoveredTargetId === unit.id && setHoveredTargetId(null)}
                title={enemyTooltip}
                data-testid={`enemy-unit-rank-${unit.rank}`}
              >
                <div className="unit-badges-top">
                  <span
                    className={`enemy-intent-badge intent-${intent.kind}`}
                    title={intent.detail}
                    data-testid={`enemy-intent-rank-${unit.rank}`}
                  >
                    {intent.icon} {intent.label}
                  </span>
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
                  {(unit.markTurns ?? 0) > 0 && (
                    <span className="buff-pill status-mark" data-testid={`enemy-mark-${unit.rank}`}>
                      🎯 Mark ({unit.markTurns})
                    </span>
                  )}
                  {(unit.brandTurns ?? 0) > 0 && (
                    <span className="buff-pill status-brand">✦ ตราพิพากษา</span>
                  )}
                  {(unit.curseTurns ?? 0) > 0 && (
                    <span className="buff-pill status-curse">🕯 คำสาป ({unit.curseTurns})</span>
                  )}
                  {(unit.poisonStacks?.length ?? 0) > 0 && (
                    <span className="buff-pill status-poison" data-testid={`enemy-poison-${unit.rank}`}>
                      ☠ พิษ ×{unit.poisonStacks!.length}
                    </span>
                  )}
                  {unit.burn && <span className="burn-pill">เผา {unit.burn.turns}T</span>}
                  {unit.shock && <span className="buff-pill status-shock">⚡ ช็อต {unit.shock.turns}T</span>}
                  {unit.bleed && <span className="burn-pill">🩸 เลือดไหล {unit.bleed.turns}T</span>}
                  {(combat.traps ?? [])
                    .filter((tr) => tr.rank === unit.rank || (unit.size === 2 && tr.rank === unit.rank + 1))
                    .map((tr) => (
                      <span
                        key={tr.id}
                        className="buff-pill trap-floor-chip"
                        data-testid={`trap-badge-rank-${tr.rank}`}
                      >
                        🪤 กับดัก {tr.kind === 'snare' ? 'เหล็ก' : tr.kind} R{tr.rank}
                      </span>
                    ))}
                  {unit.buffs.map((b) => (
                    <span key={b.id} className="buff-pill">
                      {b.label}
                    </span>
                  ))}
                </div>

                <div className="unit-sprite-stage">
                  {isCalloutTarget && calloutFx?.valueText && (
                    <div
                      key={calloutFx.id}
                      className={`float-callout callout-${calloutFx.kind}`}
                      data-testid={`callout-enemy-rank-${unit.rank}`}
                    >
                      {calloutFx.valueText}
                    </div>
                  )}

                  {isCalloutTarget && calloutFx?.vfxKey && (
                    <SkillVfxOverlay vfxKey={calloutFx.vfxKey} triggerId={calloutFx.id} size={142} />
                  )}

                  <UnitSprite
                    kind="enemy"
                    monsterId={unit.monsterId}
                    anim={enemyAnim}
                    animTriggerId={fx?.id}
                    size={96}
                  />
                  <div
                    className={`unit-floor-shadow ${unit.aura ? `shadow-aura-${unit.aura.element}` : ''}`}
                    aria-hidden="true"
                  />
                </div>

                <div className="unit-plate unit-plate-enemy">
                  <div className="unit-plate-name">
                    <strong>{unit.name}</strong>
                  </div>
                  <div className="bar-track bar-hp bar-hp-enemy">
                    <div
                      className="bar-ghost"
                      style={{ width: `${Math.round((unit.hp / unit.maxHp) * 100)}%` }}
                    />
                    <div
                      className="bar-fill"
                      style={{ width: `${Math.round((unit.hp / unit.maxHp) * 100)}%` }}
                    />
                    <span className="bar-label">
                      {unit.hp}/{unit.maxHp}
                      {unit.shield > 0 ? ` (+${unit.shield})` : ''}
                    </span>
                  </div>
                  <div className="unit-res-strip">
                    <span>ATK {eff.atk}</span>
                    <span>PROT {eff.prot}%</span>
                    {eff.fireRes !== 0 && (
                      <span className={eff.fireRes < 0 ? 'res-weak' : 'res-strong'}>
                        🔥{eff.fireRes > 0 ? `+${eff.fireRes}` : eff.fireRes}%
                      </span>
                    )}
                    {eff.waterRes !== 0 && (
                      <span className={eff.waterRes < 0 ? 'res-weak' : 'res-strong'}>
                        💧{eff.waterRes > 0 ? `+${eff.waterRes}` : eff.waterRes}%
                      </span>
                    )}
                  </div>
                </div>
                <div className="floor-stone-rank">
                  R{unit.size === 2 ? `${unit.rank}-${unit.rank + 1}` : unit.rank}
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
                {livingEnemies.some((e) => e.sinBossId === 'mammon') && (
                  <button
                    type="button"
                    className="btn btn-xs btn-gold"
                    disabled={
                      !isHeroTurn ||
                      combat.mammonTollPaidRound === combat.round ||
                      run.bag.gold + state.gold < MAMMON_TOLL_GOLD_COST
                    }
                    onClick={() => dispatch({ type: 'COMBAT_PAY_MAMMON_TOLL' })}
                    data-testid="btn-pay-mammon-toll"
                    title="ยอมจ่าย 100 ทองให้แมมมอน ลดความรุนแรงของ Golden Toll ลง 40% ในรอบนี้"
                  >
                    💰 จ่ายภาษี ({MAMMON_TOLL_GOLD_COST}G)
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-xs btn-secondary"
                  disabled={!isHeroTurn}
                  onClick={() =>
                    activeUnit && dispatch({ type: 'COMBAT_PASS', actorId: activeUnit.id })
                  }
                  title="ข้ามเทิร์น (คีย์ลัด: P)"
                  data-testid="btn-combat-pass"
                >
                  ⏭ ข้ามเทิร์น <span className="hotkey-badge">P</span>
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
                const activeSlotIdx =
                  skill.kind === 'ultimate'
                    ? -1
                    : equippedActorSkills
                        .filter((s) => s.kind !== 'ultimate')
                        .findIndex((s) => s.id === skill.id);
                const hotkeyLabel =
                  skill.kind === 'ultimate'
                    ? 'U'
                    : activeSlotIdx >= 0 && activeSlotIdx < 4
                      ? String(activeSlotIdx + 1)
                      : null;
                return (
                  <button
                    key={skill.id}
                    type="button"
                    className={`skill-btn element-${skill.element} ${
                      skill.kind === 'ultimate' ? 'skill-btn-ult' : ''
                    } ${isSelected ? 'is-selected' : ''}`}
                    disabled={!check.ok}
                    title={
                      check.ok
                        ? `${scaled.dynamicDescription}${hotkeyLabel ? ` [คีย์ลัด: ${hotkeyLabel}]` : ''}`
                        : check.reason
                    }
                    onClick={() => handleSkillClick(skill.id)}
                    data-testid={`skill-btn-${skill.id}`}
                  >
                    <div className="skill-btn-top">
                      {hotkeyLabel && <span className="hotkey-badge">{hotkeyLabel}</span>}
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
