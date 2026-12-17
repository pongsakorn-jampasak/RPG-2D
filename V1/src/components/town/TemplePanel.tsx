import React, { useEffect, useState } from 'react';
import { CLASSES } from '../../data/classes';
import { HERO_TRAITS, QUIRK_CLEANSE_COST } from '../../data/traits';
import { getResurrectionCost } from '../../engine/town';
import { useGame } from '../../state/gameStore';
import { UnitSprite } from '../visuals/UnitSprite';

interface TemplePanelProps {
  draggingHeroId: string | null;
}

export const TemplePanel: React.FC<TemplePanelProps> = ({ draggingHeroId }) => {
  const { state, dispatch } = useGame();
  const [slottedHeroId, setSlottedHeroId] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [dropWarning, setDropWarning] = useState<string | null>(null);

  const deadHeroes = state.roster.filter((h) => h.status === 'dead_in_temple');
  const heroesWithNegQuirks = state.roster
    .filter((h) => h.status === 'alive')
    .map((h) => ({
      hero: h,
      negTraits: h.traits.filter((t) => HERO_TRAITS[t]?.polarity === 'negative'),
    }))
    .filter((entry) => entry.negTraits.length > 0);
  const slottedHero = deadHeroes.find((h) => h.id === slottedHeroId) ?? null;

  // Clear slot automatically if the hero was resurrected or removed
  useEffect(() => {
    if (slottedHeroId && !deadHeroes.some((h) => h.id === slottedHeroId)) {
      setSlottedHeroId(null);
    }
  }, [slottedHeroId, deadHeroes]);

  const draggingHero = draggingHeroId
    ? state.roster.find((h) => h.id === draggingHeroId) ?? null
    : null;
  const isDraggingDead = draggingHero?.status === 'dead_in_temple';

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const heroId =
      e.dataTransfer.getData('application/x-radiant-hero') ||
      e.dataTransfer.getData('text/plain') ||
      draggingHeroId;
    if (!heroId) return;
    const hero = state.roster.find((h) => h.id === heroId);
    if (!hero) return;
    if (hero.status !== 'dead_in_temple') {
      setDropWarning(`${hero.name} ยังมีชีวิตอยู่ — ลากเฉพาะฮีโร่สีเทาที่เสียชีวิตมาวางที่นี่`);
      return;
    }
    setDropWarning(null);
    setSlottedHeroId(hero.id);
  };

  return (
    <div className="temple-minimal-layout" data-testid="temple-panel">
      {/* Open clear view of the Golden Angel Statue */}
      <div
        className="temple-statue-window"
        data-testid="temple-statue-showcase"
        aria-label="รูปปั้นเทวทูตแห่งแสง"
      />

      {/* Minimal Darkest-Dungeon-style Altar Drop Box */}
      <div className="temple-altar-box pixel-panel">
        <div className="temple-altar-main">
          <div
            className={`hero-drop-slot temple-drop-slot ${isDragOver ? 'is-drag-over' : ''} ${
              isDraggingDead ? 'is-drag-hint' : ''
            } ${slottedHero ? 'has-hero' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            data-testid="temple-drop-slot"
          >
            {slottedHero ? (
              <div className="slotted-hero-chip">
                <UnitSprite kind="hero" classId={slottedHero.primaryClassId} isDead size={54} />
                <div className="slotted-hero-text">
                  <strong>{slottedHero.name}</strong>
                  <span style={{ color: CLASSES[slottedHero.primaryClassId].accentColor }}>
                    {CLASSES[slottedHero.primaryClassId].name} · LV.{slottedHero.level}
                  </span>
                </div>
                <button
                  type="button"
                  className="slot-clear-btn"
                  onClick={() => setSlottedHeroId(null)}
                  aria-label="นำออกจากแท่นพิธี"
                >
                  ×
                </button>
              </div>
            ) : (
              <div className="drop-slot-placeholder">
                <span className="drop-slot-icon">☀</span>
                <span>ลากฮีโร่สีเทาจากแถบขวามาวางที่นี่</span>
              </div>
            )}
          </div>

          <div className="temple-altar-action">
            {slottedHero ? (
              (() => {
                const cost = getResurrectionCost(slottedHero);
                const canAfford =
                  state.phoenixTears >= cost.phoenixTears && state.gold >= cost.gold;
                return (
                  <>
                    <div className="altar-cost-line">
                      <span>ค่าพิธี:</span>
                      <strong>
                        {cost.phoenixTears} น้ำตาฟีนิกซ์ + {cost.gold} ทอง
                      </strong>
                    </div>
                    <button
                      type="button"
                      className="btn-pixel btn-pixel-gold"
                      disabled={!canAfford}
                      onClick={() => {
                        dispatch({ type: 'RESURRECT_HERO', heroId: slottedHero.id });
                        setSlottedHeroId(null);
                      }}
                      data-testid={`btn-resurrect-${slottedHero.id}`}
                    >
                      ✨ ชุบชีวิต ({slottedHero.name})
                    </button>
                  </>
                );
              })()
            ) : deadHeroes.length === 0 ? (
              <div className="temple-serene-status" data-testid="temple-empty">
                <strong>ไม่มีฮีโร่รอการชุบชีวิต</strong>
                <span>ปาร์ตี้ของคุณปลอดภัยดี · น้ำตาฟีนิกซ์ที่มี: {state.phoenixTears}</span>
              </div>
            ) : (
              <div className="temple-serene-status">
                <strong>รอชุบชีวิต {deadHeroes.length} คน</strong>
                <span>ลากฮีโร่สีเทาจากแถบขวาลงช่องแท่น · คง LV. และสกิลเดิม 100%</span>
              </div>
            )}
          </div>
        </div>

        {dropWarning && <div className="inline-drop-warning">{dropWarning}</div>}

        {heroesWithNegQuirks.length > 0 && (
          <div className="temple-cleanse-bar" data-testid="temple-quirk-cleanse">
            <span className="temple-cleanse-title">
              ✨ บำบัดนิสัยเสีย ({QUIRK_CLEANSE_COST} ทอง/ครั้ง):
            </span>
            <div className="temple-cleanse-list">
              {heroesWithNegQuirks.map(({ hero, negTraits }) =>
                negTraits.map((tId) => (
                  <button
                    key={`${hero.id}_${tId}`}
                    type="button"
                    className="btn-pixel btn-pixel-ghost btn-compact"
                    disabled={state.gold < QUIRK_CLEANSE_COST}
                    onClick={() =>
                      dispatch({ type: 'CLEANSE_QUIRK', heroId: hero.id, traitId: tId })
                    }
                    data-testid={`btn-cleanse-${hero.id}-${tId}`}
                  >
                    บำบัด [{HERO_TRAITS[tId].name}] — {hero.name} ({QUIRK_CLEANSE_COST}G)
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
