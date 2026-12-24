import React from 'react';
import type { ClassId } from '../../types/game';
import { HeroSpriteSheet, type SpriteAnimRow } from './SpriteAnimator';

const PIXEL_MONSTER_IDS = new Set([
  'water_slime',
  'goblin_fighter',
  'ember_imp',
  'goblin_archer',
  'bark_golem',
  'flame_goblin_knight',
  'ancient_vine_lord',
  'frost_skeleton',
  'cryo_wraith',
  'storm_gargoyle',
  'crypt_necromancer',
  'glacier_warden',
  'abyssal_lich',
  'velvet_siren',
  'masked_duelist',
  'crimson_puppeteer',
  'charmed_sentinel',
  'phantom_conductor',
  'sin_asmodeus',
  'plague_swarm',
  'bloat_fiend',
  'bile_spitter',
  'carrion_knight',
  'rot_butcher',
  'sin_beelzebub',
  'gilded_automaton',
  'tax_collector_imp',
  'bullion_golem',
  'avarice_mage',
  'vault_archon',
  'sin_mammon',
  'cinder_berserker',
  'magma_hound',
  'wrath_warden',
  'sin_satan',
  'mirror_stalker',
  'envious_wisp',
  'abyssal_reflector',
  'sin_leviathan',
  'sloth_automaton',
  'dream_weaver',
  'somnus_knight',
  'sin_belphegor',
  'seraph_sentinel',
  'gilded_zealot',
  'fallen_seraph',
  'sin_lucifer',
]);

const SIN_BOSS_IDS = new Set([
  'sin_asmodeus',
  'sin_beelzebub',
  'sin_mammon',
  'sin_satan',
  'sin_leviathan',
  'sin_belphegor',
  'sin_lucifer',
]);
const LARGE_BOSS_IDS = new Set([
  'ancient_vine_lord',
  'abyssal_lich',
  'glacier_warden',
  'flame_goblin_knight',
  'phantom_conductor',
  'rot_butcher',
  'bullion_golem',
  'vault_archon',
  'wrath_warden',
  'abyssal_reflector',
  'somnus_knight',
  'fallen_seraph',
]);

interface UnitSpriteProps {
  kind: 'hero' | 'enemy';
  classId?: ClassId;
  monsterId?: string;
  isDead?: boolean;
  isDeathsDoor?: boolean;
  anim?: SpriteAnimRow;
  animTriggerId?: string;
  size?: number;
  onAnimComplete?: () => void;
}

export const UnitSprite: React.FC<UnitSpriteProps> = ({
  kind,
  classId,
  monsterId,
  isDead,
  isDeathsDoor,
  anim,
  animTriggerId,
  size = 96,
  onAnimComplete,
}) => {
  if (isDead) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className="unit-svg unit-svg-dead">
        <ellipse cx="50" cy="84" rx="28" ry="8" fill="rgba(0,0,0,0.4)" />
        <path d="M35 80V45C35 33 65 33 65 45V80Z" fill="#475569" stroke="#94a3b8" strokeWidth="2.5" />
        <path d="M50 47V67M42 55H58" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  // ALL 6 Hero Classes use real HD-2D Pixel Art Spritesheets from V1/public/assets/characters/
  // Death's Door stays in 'idle' with red danger pulse (NEVER loops 'hit' infinitely!)
  if (kind === 'hero' && classId) {
    const resolvedAnim: SpriteAnimRow = anim ?? 'idle';
    return (
      <HeroSpriteSheet
        classId={classId}
        anim={resolvedAnim}
        animTriggerId={animTriggerId}
        size={size}
        className={isDeathsDoor ? 'dd-pulse' : ''}
        onAnimComplete={onAnimComplete}
      />
    );
  }

  // ALL 31 Monsters & 3 Deadly Sin Bosses use crisp 16-bit Pixel Art PNGs!
  if (kind === 'enemy' && monsterId && PIXEL_MONSTER_IDS.has(monsterId)) {
    const isSinBoss = SIN_BOSS_IDS.has(monsterId);
    const isLargeBoss = LARGE_BOSS_IDS.has(monsterId);
    const drawSize = isSinBoss
      ? Math.round(size * 1.48)
      : isLargeBoss
        ? Math.round(size * 1.18)
        : size;
    const enemyAnim = anim ?? 'idle';

    return (
      <img
        src={`/assets/pixel/monsters/${monsterId}.png`}
        alt={monsterId}
        width={drawSize}
        height={drawSize}
        draggable={false}
        data-anim={enemyAnim}
        data-testid={`monster-sprite-${monsterId}`}
        className={`pixel-monster-sprite ${isSinBoss ? 'is-sin-boss-sprite' : ''} ${
          enemyAnim === 'hit'
            ? 'monster-anim-hit'
            : enemyAnim === 'attack' || enemyAnim === 'skill'
              ? 'monster-anim-attack'
              : 'monster-anim-idle'
        }`}
      />
    );
  }

  // Fallback for any custom/unknown enemy ID
  return (
    <img
      src="/assets/pixel/monsters/goblin_fighter.png"
      alt={monsterId ?? 'enemy'}
      width={size}
      height={size}
      draggable={false}
      className="pixel-monster-sprite monster-anim-idle"
    />
  );
};
