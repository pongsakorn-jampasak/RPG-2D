import React, { useEffect, useRef, useState } from 'react';
import { CLASSES } from '../../data/classes';
import { VFX_CATALOG } from '../../data/vfxManifest';
import type { ClassId } from '../../types/game';

export type SpriteAnimRow = 'idle' | 'attack' | 'skill' | 'ultimate' | 'defend' | 'hit' | 'death';

const ROW_INDEX: Record<SpriteAnimRow, number> = {
  idle: 0,
  attack: 1,
  skill: 2,
  ultimate: 3,
  defend: 4,
  hit: 5,
  death: 6,
};

const ONE_SHOT_ANIMS: ReadonlySet<SpriteAnimRow> = new Set([
  'attack',
  'skill',
  'ultimate',
  'defend',
  'hit',
]);

interface HeroSpriteSheetProps {
  classId: ClassId;
  anim?: SpriteAnimRow;
  /** Unique ID per combat action so consecutive identical actions replay cleanly once */
  animTriggerId?: string;
  size?: number;
  className?: string;
  onAnimComplete?: () => void;
}

/**
 * Renders the real 512×896 (4 cols × 7 rows, 128×128/frame) HD-2D pixel spritesheets
 * from V1/public/assets/characters/<folder>/<base>/spritesheet.png.
 *
 * One-shot animations (attack / skill / ultimate / defend / hit) play EXACTLY ONE 4-frame cycle
 * and automatically return to 'idle' instead of looping endlessly.
 */
export const HeroSpriteSheet: React.FC<HeroSpriteSheetProps> = ({
  classId,
  anim = 'idle',
  animTriggerId,
  size = 96,
  className = '',
  onAnimComplete,
}) => {
  const cls = CLASSES[classId];
  const [displayAnim, setDisplayAnim] = useState<SpriteAnimRow>(anim);
  const [frame, setFrame] = useState(0);
  const onCompleteRef = useRef(onAnimComplete);
  onCompleteRef.current = onAnimComplete;

  // Sync incoming animation trigger (resets one-shot cleanly even if anim row is the same)
  useEffect(() => {
    setDisplayAnim(anim);
    setFrame(0);
  }, [anim, animTriggerId, classId]);

  useEffect(() => {
    const isOneShot = ONE_SHOT_ANIMS.has(displayAnim);
    const isDeath = displayAnim === 'death';
    const stepMs = displayAnim === 'idle' ? 210 : isOneShot ? 105 : 130;

    let currentFrame = 0;
    setFrame(0);

    const timer = window.setInterval(() => {
      currentFrame += 1;
      if (isDeath) {
        if (currentFrame >= 3) {
          setFrame(3);
          window.clearInterval(timer);
        } else {
          setFrame(currentFrame);
        }
        return;
      }

      if (isOneShot) {
        if (currentFrame >= 4) {
          window.clearInterval(timer);
          setDisplayAnim('idle');
          setFrame(0);
          onCompleteRef.current?.();
        } else {
          setFrame(currentFrame);
        }
        return;
      }

      // Idle loops smoothly across 4 frames
      setFrame(currentFrame % 4);
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [displayAnim, animTriggerId, classId]);

  const row = ROW_INDEX[displayAnim] ?? 0;
  const src = `/assets/characters/${cls.spriteFolder}/${cls.spriteBaseName}/spritesheet.png`;

  return (
    <div
      className={`hd2d-sprite-box ${className}`}
      data-anim={displayAnim}
      style={{
        width: size,
        height: size,
        backgroundImage: `url("${src}")`,
        backgroundSize: `${size * 4}px ${size * 7}px`,
        backgroundPosition: `${-frame * size}px ${-row * size}px`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
      }}
      role="img"
      aria-label={`${cls.name} (${cls.nameEn})`}
    />
  );
};

interface SkillVfxOverlayProps {
  vfxKey?: string;
  triggerId?: string;
  size?: number;
}

/** Plays a one-shot rendered pixelfx sprite sheet overlay on top of the battlefield target */
export const SkillVfxOverlay: React.FC<SkillVfxOverlayProps> = ({
  vfxKey,
  triggerId,
  size = 136,
}) => {
  const entry = vfxKey ? VFX_CATALOG[vfxKey] : undefined;
  const [frame, setFrame] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!entry || !triggerId) {
      setVisible(false);
      return;
    }
    setFrame(0);
    setVisible(true);
    let cur = 0;
    const stepMs = Math.max(24, Math.round(1000 / entry.fps));
    const timer = window.setInterval(() => {
      cur += 1;
      if (cur >= entry.frames) {
        window.clearInterval(timer);
        setVisible(false);
      } else {
        setFrame(cur);
      }
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [entry, triggerId]);

  if (!entry || !visible) return null;

  const col = frame % entry.columns;
  const row = Math.floor(frame / entry.columns);
  const scale = size / Math.max(entry.frameWidth, entry.frameHeight);
  const drawW = Math.round(entry.frameWidth * scale);
  const drawH = Math.round(entry.frameHeight * scale);
  const sheetW = Math.round(entry.sheetWidth * scale);
  const sheetH = Math.round(entry.sheetHeight * scale);
  const src = `/assets/characters/${entry.folder}/vfx/${entry.file}`;

  return (
    <div
      className="pixelfx-overlay"
      aria-hidden="true"
      style={{
        width: drawW,
        height: drawH,
        backgroundImage: `url("${src}")`,
        backgroundSize: `${sheetW}px ${sheetH}px`,
        backgroundPosition: `${-col * drawW}px ${-row * drawH}px`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
      }}
    />
  );
};
