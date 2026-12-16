import React from 'react';
import { CLASSES } from '../../data/classes';
import { HERO_RARITIES } from '../../data/traits';
import { useGame } from '../../state/gameStore';
import { UnitSprite } from '../visuals/UnitSprite';
import type { TownLocation } from './LocationSceneShell';

interface PersistentRosterRailProps {
  activeLocation: TownLocation;
  draggingHeroId: string | null;
  onDragStartHero: (heroId: string) => void;
  onDragEndHero: () => void;
  onClickHero: (heroId: string, isDead: boolean) => void;
  onOpenGuildRecruit: () => void;
}

export const PersistentRosterRail: React.FC<PersistentRosterRailProps> = ({
  activeLocation,
  draggingHeroId,
  onDragStartHero,
  onDragEndHero,
  onClickHero,
  onOpenGuildRecruit,
}) => {
  const { state } = useGame();

  const livingHeroes = state.roster.filter((h) => h.status === 'alive');
  const fallenHeroes = state.roster.filter((h) => h.status === 'dead_in_temple');

  // Order: active party (R1..R4) -> standby living -> fallen (grayed out)
  const orderedRoster = [
    ...state.partyIds
      .map((id) => livingHeroes.find((h) => h.id === id))
      .filter((h): h is NonNullable<typeof h> => Boolean(h)),
    ...livingHeroes.filter((h) => !state.partyIds.includes(h.id)),
    ...fallenHeroes,
  ];

  const dragHint =
    activeLocation === 'temple'
      ? 'ลากฮีโร่สีเทาลงแท่นวิหาร · คลิกเปิดหน้าตัวละคร'
      : activeLocation === 'dungeon_gate'
        ? 'ลากฮีโร่ลงช่อง R1–R4 · คลิกเปิดหน้าตัวละคร'
        : 'คลิกฮีโร่เพื่อดูสถานะ ตีบวกอุปกรณ์ และอัปสกิล';

  return (
    <aside
      className="persistent-roster-rail pixel-panel"
      aria-label="รายชื่อฮีโร่ในเมือง"
      data-testid="persistent-roster-rail"
    >
      <div className="rail-head">
        <h3>รายชื่อฮีโร่ ({state.roster.length})</h3>
        {fallenHeroes.length > 0 && (
          <span className="rail-fallen-count">ตาย {fallenHeroes.length}</span>
        )}
      </div>

      <div className="rail-hero-list" data-testid="hub-roster-list">
        {orderedRoster.length === 0 ? (
          <div className="rail-empty">
            <p>ยังไม่มีฮีโร่</p>
            <button
              type="button"
              className="btn-pixel btn-pixel-primary"
              onClick={onOpenGuildRecruit}
            >
              รับสมัครที่กิลด์
            </button>
          </div>
        ) : (
          orderedRoster.map((hero) => {
            const cls = CLASSES[hero.primaryClassId];
            const rarityCfg = HERO_RARITIES[hero.rarity ?? 'common'];
            const isDead = hero.status === 'dead_in_temple';
            const isDragging = draggingHeroId === hero.id;
            const hasSkillPoint = !isDead && hero.skillPoints > 0;

            return (
              <div
                key={hero.id}
                role="button"
                tabIndex={0}
                draggable
                className={`rail-minimal-card hero-rarity-border-${hero.rarity ?? 'common'} ${
                  isDead ? 'is-fallen-gray' : ''
                } ${isDragging ? 'is-dragging' : ''}`}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', hero.id);
                  e.dataTransfer.setData('application/x-radiant-hero', hero.id);
                  e.dataTransfer.effectAllowed = 'move';
                  onDragStartHero(hero.id);
                }}
                onDragEnd={() => onDragEndHero()}
                onClick={() => onClickHero(hero.id, isDead)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onClickHero(hero.id, isDead);
                  }
                }}
                data-testid={`hub-hero-card-${hero.id}`}
                data-hero-dead={isDead ? 'true' : 'false'}
                title={
                  isDead
                    ? `${hero.name} (เสียชีวิต) — ลากไปวางในวิหารเพื่อชุบชีวิต`
                    : hasSkillPoint
                      ? `${hero.name} (มี ${hero.skillPoints} แต้มสกิล!) — คลิกเพื่ออัปสกิลและดูข้อมูล`
                      : `${hero.name} — คลิกเพื่อดูข้อมูล/สกิล หรือลากจัดทีม`
                }
              >
                <div className="rail-avatar-frame">
                  <UnitSprite
                    kind="hero"
                    classId={hero.primaryClassId}
                    isDead={isDead}
                    size={38}
                  />
                  {hasSkillPoint && (
                    <span
                      className="rail-sp-alert-pip"
                      data-testid={`rail-sp-alert-${hero.id}`}
                      title={`มีแต้มอัปสกิล +${hero.skillPoints}`}
                    >
                      ▲
                    </span>
                  )}
                </div>
                <div className="rail-minimal-info">
                  <div className="rail-minimal-top">
                    <strong className="rail-hero-name">{hero.name}</strong>
                    <span className="rail-lv-badge">LV.{hero.level}</span>
                  </div>
                  <div className="rail-minimal-bottom">
                    <span
                      className="rail-class-label"
                      style={{ color: isDead ? '#94a3b8' : cls.accentColor }}
                    >
                      {cls.name}
                    </span>
                    <span className={`rail-rarity-dot rarity-${hero.rarity ?? 'common'}`}>
                      {isDead ? 'เสียชีวิต' : rarityCfg.label}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="rail-foot-hint">{dragHint}</div>
    </aside>
  );
};
