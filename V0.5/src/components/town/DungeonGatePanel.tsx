import React, { useState } from 'react';
import { CLASSES } from '../../data/classes';
import { HERO_RARITIES } from '../../data/traits';
import { useGame } from '../../state/gameStore';
import { UnitSprite } from '../visuals/UnitSprite';
import type { TownLocation } from './LocationSceneShell';

interface DungeonGatePanelProps {
  draggingHeroId: string | null;
  onSwitchLocation: (loc: Exclude<TownLocation, 'hub'>) => void;
  onInspectHero: (heroId: string) => void;
}

export const DungeonGatePanel: React.FC<DungeonGatePanelProps> = ({
  draggingHeroId,
  onSwitchLocation,
  onInspectHero,
}) => {
  const { state, dispatch } = useGame();
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<1 | 5>(
    state.unlockedCheckpoint >= 5 ? 5 : 1
  );
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);

  const livingRoster = state.roster.filter((h) => h.status === 'alive');
  const deadInTempleCount = state.roster.filter((h) => h.status === 'dead_in_temple').length;
  const partyHeroes = state.partyIds
    .map((id) => livingRoster.find((h) => h.id === id))
    .filter((h): h is NonNullable<typeof h> => Boolean(h));
  const carriedPotions = Math.min(3, state.potionsOwned);

  const draggingHero = draggingHeroId
    ? state.roster.find((h) => h.id === draggingHeroId) ?? null
    : null;
  const isDraggingLiving = draggingHero?.status === 'alive';

  const effectiveCheckpoint: 1 | 5 =
    selectedCheckpoint === 5 && state.unlockedCheckpoint >= 5 ? 5 : 1;

  const handleDropOnRank = (e: React.DragEvent, slotIdx: number) => {
    e.preventDefault();
    setDragOverSlot(null);
    const heroId =
      e.dataTransfer.getData('application/x-radiant-hero') ||
      e.dataTransfer.getData('text/plain') ||
      draggingHeroId;
    if (!heroId) return;
    dispatch({ type: 'ASSIGN_PARTY_SLOT', heroId, slotIndex: slotIdx });
  };

  return (
    <div className="dungeon-gate-minimal" data-testid="dungeon-gate-panel">
      {/* Open upper showcase of the mossy crystal Dungeon Gate */}
      <div className="dungeon-showcase-window" aria-hidden="true" />

      <div className="gate-bottom-bar pixel-panel">
        {/* Left: 4 Minimal Rank Drop Slots (R1 Front -> R4 Back) */}
        <div className="gate-formation-col">
          <div className="minimal-section-head">
            <span>จัดแถวปาร์ตี้ ({partyHeroes.length}/4) — ลากฮีโร่จากแถบขวาลงช่อง R1–R4</span>
          </div>

          <div className="gate-rank-grid" data-testid="gate-party-strip">
            {[0, 1, 2, 3].map((idx) => {
              const hero = partyHeroes[idx];
              const rank = idx + 1;
              const isOver = dragOverSlot === idx;

              return (
                <div
                  key={rank}
                  className={`gate-drop-slot ${hero ? `hero-rarity-border-${hero.rarity ?? 'common'} has-hero` : 'is-empty'} ${
                    isOver ? 'is-drag-over' : ''
                  } ${isDraggingLiving ? 'is-drag-hint' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverSlot(idx);
                  }}
                  onDragLeave={() => setDragOverSlot((cur) => (cur === idx ? null : cur))}
                  onDrop={(e) => handleDropOnRank(e, idx)}
                  onClick={() => hero && onInspectHero(hero.id)}
                  data-testid={hero ? `gate-party-rank-${rank}` : `gate-rank-empty-${rank}`}
                >
                  <span className="rank-pill">R{rank}</span>
                  {hero ? (
                    <>
                      <UnitSprite kind="hero" classId={hero.primaryClassId} size={46} />
                      <strong className="gate-hero-name">{hero.name}</strong>
                      <span
                        className="gate-hero-sub"
                        style={{ color: CLASSES[hero.primaryClassId].accentColor }}
                      >
                        {CLASSES[hero.primaryClassId].name} · LV.{hero.level}
                      </span>
                      <span className={`rail-rarity-dot rarity-${hero.rarity ?? 'common'}`}>
                        {HERO_RARITIES[hero.rarity ?? 'common'].label}
                      </span>
                      <div className="rank-controls">
                        <button
                          type="button"
                          className="btn btn-xs btn-ghost rank-move-btn"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            dispatch({
                              type: 'MOVE_PARTY_RANK',
                              heroId: hero.id,
                              direction: 'front',
                            });
                          }}
                          data-testid={`btn-gate-move-front-${rank}`}
                          title="เลื่อนหน้า"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          className="btn btn-xs btn-danger-ghost rank-move-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            dispatch({ type: 'TOGGLE_PARTY_MEMBER', heroId: hero.id });
                          }}
                          title="นำออกจากปาร์ตี้"
                        >
                          ×
                        </button>
                        <button
                          type="button"
                          className="btn btn-xs btn-ghost rank-move-btn"
                          disabled={idx === partyHeroes.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            dispatch({
                              type: 'MOVE_PARTY_RANK',
                              heroId: hero.id,
                              direction: 'back',
                            });
                          }}
                          data-testid={`btn-gate-move-back-${rank}`}
                          title="เลื่อนหลัง"
                        >
                          ▶
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="gate-empty-hint">
                      <span>◇</span>
                      <small>ลากวาง</small>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {partyHeroes.length === 0 && (
            <div className="gate-warning-banner" data-testid="gate-empty-party-warning">
              <span>ลากฮีโร่เข้าปาร์ตี้อย่างน้อย 1 คนก่อนออกเดินทาง</span>
              <div className="gate-warning-actions">
                <button
                  type="button"
                  className="btn-pixel btn-pixel-primary btn-compact"
                  onClick={() => onSwitchLocation('guild')}
                >
                  ไปกิลด์
                </button>
                {deadInTempleCount > 0 && (
                  <button
                    type="button"
                    className="btn-pixel btn-pixel-gold btn-compact"
                    onClick={() => onSwitchLocation('temple')}
                  >
                    ไปวิหาร ({deadInTempleCount})
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Compact Floor Toggle + Launch */}
        <div className="gate-launch-col">
          <div className="gate-floor-pills">
            <button
              type="button"
              className={`minimal-tab ${effectiveCheckpoint === 1 ? 'is-active' : ''}`}
              onClick={() => setSelectedCheckpoint(1)}
              data-testid="choice-floor-1"
            >
              ชั้น 1 · ป่าแสงอรุณ
            </button>
            <button
              type="button"
              className={`minimal-tab ${effectiveCheckpoint === 5 ? 'is-active' : ''}`}
              disabled={state.unlockedCheckpoint < 5}
              onClick={() => setSelectedCheckpoint(5)}
              data-testid="choice-floor-5"
            >
              ชั้น 5 · Checkpoint {state.unlockedCheckpoint < 5 ? '🔒' : ''}
            </button>
          </div>

          <div className="gate-provision-line">
            <span>เสบียงโพชัน: {carriedPotions} / 3 ขวด</span>
            {state.potionsOwned < 3 && (
              <button
                type="button"
                className="btn-link-mini"
                onClick={() => onSwitchLocation('forge')}
              >
                ซื้อเพิ่ม
              </button>
            )}
          </div>

          <button
            type="button"
            className="btn-pixel-embark btn-launch-full"
            disabled={partyHeroes.length === 0}
            onClick={() => dispatch({ type: 'START_RUN', checkpoint: effectiveCheckpoint })}
            data-testid={effectiveCheckpoint === 5 ? 'btn-start-floor-5' : 'btn-start-floor-1'}
          >
            ⚔ ออกเดินทาง (ชั้น {effectiveCheckpoint})
          </button>

          {state.unlockedCheckpoint >= 5 && effectiveCheckpoint === 1 && (
            <button
              type="button"
              className="btn-pixel btn-pixel-gold btn-launch-secondary"
              disabled={partyHeroes.length === 0}
              onClick={() => dispatch({ type: 'START_RUN', checkpoint: 5 })}
              data-testid="btn-start-floor-5"
            >
              ✦ วาร์ป Checkpoint ชั้น 5
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
