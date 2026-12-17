import React from 'react';
import { CLASSES } from '../../data/classes';
import { HERO_BACKGROUNDS } from '../../data/traits';
import type { Hero } from '../../types/game';
import { UnitSprite } from '../visuals/UnitSprite';

export interface CharacterModelStageProps {
  hero: Hero;
  /**
   * 'center'  -> Expansive Genshin-style centerpiece for Stats page
   * 'side'    -> Dedicated full-height standing stage beside Equipment slots
   * 'compact' -> Reserved side showcase pillar beside Skill Tree constellation
   */
  layout?: 'center' | 'side' | 'compact';
  /** Future hook: pass full-body 2D/PNG/Live2D artwork URL when character models are ready */
  modelArtUrl?: string | null;
  caption?: string;
}

export const CharacterModelStage: React.FC<CharacterModelStageProps> = ({
  hero,
  layout = 'center',
  modelArtUrl = null,
  caption,
}) => {
  const cls = CLASSES[hero.primaryClassId];
  const bgDef = HERO_BACKGROUNDS[hero.backgroundId] ?? HERO_BACKGROUNDS.wall_guard;
  const spriteSize = layout === 'center' ? 196 : layout === 'side' ? 164 : 128;

  return (
    <div
      className={`char-model-stage layout-${layout} class-aura-${hero.primaryClassId}`}
      data-testid="character-model-stage"
      data-stage-layout={layout}
    >
      {/* Atmospheric astral vertical beam & subtle runic floor pedestal */}
      <div className="model-stage-backdrop" aria-hidden="true">
        <div className="model-light-pillar" />
        <svg className="model-rune-pedestal" viewBox="0 0 320 96" fill="none">
          <defs>
            <radialGradient id={`pedestalGlow_${hero.primaryClassId}_${layout}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={cls.accentColor} stopOpacity="0.34" />
              <stop offset="62%" stopColor={cls.accentColor} stopOpacity="0.08" />
              <stop offset="100%" stopColor={cls.accentColor} stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse
            cx="160"
            cy="52"
            rx="148"
            ry="34"
            fill={`url(#pedestalGlow_${hero.primaryClassId}_${layout})`}
          />
          <ellipse
            cx="160"
            cy="52"
            rx="116"
            ry="22"
            stroke="rgba(216, 178, 104, 0.32)"
            strokeWidth="1.2"
          />
          <ellipse
            cx="160"
            cy="52"
            rx="84"
            ry="14"
            stroke="rgba(216, 178, 104, 0.2)"
            strokeWidth="1"
            strokeDasharray="6 6"
          />
          <polygon
            points="160,34 176,52 160,70 144,52"
            stroke="rgba(240, 210, 139, 0.35)"
            strokeWidth="1"
            fill="none"
          />
        </svg>
      </div>

      {/* Reserved Character Model Figure Slot */}
      <div className="model-figure-slot">
        {modelArtUrl ? (
          <img
            src={modelArtUrl}
            alt={hero.name}
            className="model-fullbody-art"
          />
        ) : (
          <div className="model-sprite-standin">
            <UnitSprite
              kind="hero"
              classId={hero.primaryClassId}
              isDead={hero.status === 'dead_in_temple'}
              size={spriteSize}
            />
          </div>
        )}
      </div>

      {/* Quiet Stage Footer Metadata */}
      {layout !== 'compact' ? (
        <div className="model-stage-foot">
          <span className="model-role-line">{caption ?? cls.role}</span>
          <span className="model-slot-note">
            ปูมหลัง: {bgDef.name} · {cls.name} ({cls.nameEn})
          </span>
        </div>
      ) : (
        <div className="model-stage-foot is-compact">
          <span className="model-compact-name">{hero.name}</span>
          <span className="model-slot-note">พื้นที่โมเดลตัวละคร</span>
        </div>
      )}
    </div>
  );
};
