import React from 'react';
import type { ClassId } from '../../types/game';

/**
 * Sprite Registry architecture:
 * Currently renders crisp High-Fantasy SVG vector figures.
 * To swap to real PNG sprites later, return <img src={SPRITE_MAP[key]} /> here!
 */
interface UnitSpriteProps {
  kind: 'hero' | 'enemy';
  classId?: ClassId;
  monsterId?: string;
  isDead?: boolean;
  isDeathsDoor?: boolean;
  size?: number;
}

export const UnitSprite: React.FC<UnitSpriteProps> = ({
  kind,
  classId,
  monsterId,
  isDead,
  isDeathsDoor,
  size = 92,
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

  if (kind === 'hero') {
    if (classId === 'tank') {
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" className={`unit-svg ${isDeathsDoor ? 'dd-pulse' : ''}`}>
          <ellipse cx="50" cy="88" rx="28" ry="7" fill="rgba(0,0,0,0.38)" />
          {/* Cape */}
          <path d="M32 42L18 82H46Z" fill="#1d4ed8" />
          {/* Armor torso */}
          <rect x="36" y="40" width="28" height="36" rx="6" fill="#64748b" stroke="#cbd5e1" strokeWidth="2" />
          {/* Helmet */}
          <path d="M38 25C38 15 62 15 62 25V40H38Z" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="2" />
          <rect x="44" y="26" width="16" height="5" rx="2" fill="#0f172a" />
          {/* Plume */}
          <path d="M46 15C42 7 58 6 56 15" fill="#e5b95c" />
          {/* Tower Shield */}
          <path d="M62 36L82 42V66C82 76 72 82 62 84V36Z" fill="#2563eb" stroke="#e5b95c" strokeWidth="3" />
          <path d="M72 46V72M65 57H79" stroke="#fef08a" strokeWidth="2.5" />
          {/* Sword */}
          <path d="M22 46L34 22L38 25L26 49Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
        </svg>
      );
    }
    if (classId === 'mage') {
      return (
        <svg width={size} height={size} viewBox="0 0 100 100" className={`unit-svg ${isDeathsDoor ? 'dd-pulse' : ''}`}>
          <ellipse cx="50" cy="88" rx="26" ry="7" fill="rgba(0,0,0,0.38)" />
          {/* Robe */}
          <path d="M34 42L26 84H68L60 42Z" fill="#7c2d12" stroke="#f97316" strokeWidth="2" />
          <path d="M44 42L41 84H53L50 42Z" fill="#0284c7" />
          {/* Head */}
          <circle cx="47" cy="30" r="10" fill="#fde68a" />
          {/* Wizard Hat */}
          <path d="M26 25H68L49 5Z" fill="#1e3a8a" stroke="#e5b95c" strokeWidth="2" />
          {/* Dual Fire/Water Staff */}
          <line x1="74" y1="20" x2="70" y2="85" stroke="#d97706" strokeWidth="4" strokeLinecap="round" />
          <circle cx="74" cy="18" r="8" fill="#f97316" />
          <circle cx="78" cy="22" r="5" fill="#38bdf8" />
        </svg>
      );
    }
    // Healer
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className={`unit-svg ${isDeathsDoor ? 'dd-pulse' : ''}`}>
        <ellipse cx="50" cy="88" rx="26" ry="7" fill="rgba(0,0,0,0.38)" />
        {/* Cleric Vestment */}
        <path d="M35 40L28 84H68L61 40Z" fill="#ecfdf5" stroke="#10b981" strokeWidth="2.2" />
        <path d="M46 44V76M38 56H58" stroke="#10b981" strokeWidth="3.2" strokeLinecap="round" />
        {/* Hood & Face */}
        <circle cx="48" cy="28" r="11" fill="#fef3c7" stroke="#34d399" strokeWidth="2.5" />
        <circle cx="48" cy="14" r="5" fill="none" stroke="#fde047" strokeWidth="2" />
        {/* Water Staff */}
        <line x1="74" y1="24" x2="72" y2="84" stroke="#e5b95c" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M74 12C74 12 67 20 67 24C67 28 70 30 74 30C78 30 81 28 81 24C81 20 74 12 74 12Z" fill="#38bdf8" />
      </svg>
    );
  }

  // ENEMIES
  if (monsterId === 'water_slime') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className="unit-svg">
        <ellipse cx="50" cy="86" rx="30" ry="8" fill="rgba(0,0,0,0.38)" />
        <path d="M20 76C20 46 34 32 50 32C66 32 80 46 80 76C80 84 20 84 20 76Z" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="2.5" />
        <circle cx="40" cy="60" r="4" fill="#0f172a" />
        <circle cx="56" cy="60" r="4" fill="#0f172a" />
        <ellipse cx="62" cy="46" rx="6" ry="3.5" fill="rgba(255,255,255,0.45)" />
      </svg>
    );
  }
  if (monsterId === 'ember_imp') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className="unit-svg">
        <ellipse cx="50" cy="88" rx="22" ry="6" fill="rgba(0,0,0,0.35)" />
        {/* Wings */}
        <path d="M36 44L14 26L22 54Z" fill="#991b1b" />
        <path d="M64 44L86 26L78 54Z" fill="#991b1b" />
        {/* Body */}
        <circle cx="50" cy="48" r="19" fill="#ea580c" stroke="#fde047" strokeWidth="2" />
        <path d="M38 32L32 16L44 28Z" fill="#7c2d12" />
        <path d="M62 32L68 16L56 28Z" fill="#7c2d12" />
        <circle cx="43" cy="46" r="3.5" fill="#fef08a" />
        <circle cx="57" cy="46" r="3.5" fill="#fef08a" />
      </svg>
    );
  }
  if (monsterId === 'bark_golem') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className="unit-svg">
        <ellipse cx="50" cy="89" rx="34" ry="8" fill="rgba(0,0,0,0.42)" />
        <rect x="24" y="22" width="52" height="60" rx="10" fill="#713f12" stroke="#65a30d" strokeWidth="3" />
        <rect x="14" y="34" width="14" height="36" rx="5" fill="#5c330c" />
        <rect x="72" y="34" width="14" height="36" rx="5" fill="#5c330c" />
        <circle cx="40" cy="42" r="4.5" fill="#a3e635" />
        <circle cx="60" cy="42" r="4.5" fill="#a3e635" />
      </svg>
    );
  }
  if (monsterId === 'flame_goblin_knight') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" className="unit-svg">
        <ellipse cx="50" cy="89" rx="32" ry="8" fill="rgba(0,0,0,0.45)" />
        <rect x="30" y="34" width="40" height="46" rx="7" fill="#7f1d1d" stroke="#f97316" strokeWidth="3" />
        <path d="M34 34L50 12L66 34Z" fill="#b91c1c" stroke="#fde047" strokeWidth="2.5" />
        <rect x="38" y="28" width="24" height="5" fill="#fef08a" />
        <path d="M12 66L28 24L34 28L18 70Z" fill="#fb923c" stroke="#fef08a" strokeWidth="2" />
      </svg>
    );
  }
  if (monsterId === 'ancient_vine_lord') {
    return (
      <svg width={size * 1.35} height={size * 1.1} viewBox="0 0 140 110" className="unit-svg">
        <ellipse cx="70" cy="98" rx="54" ry="10" fill="rgba(0,0,0,0.5)" />
        <path d="M22 92C26 42 46 18 70 18C94 18 114 42 118 92Z" fill="#14532d" stroke="#e5b95c" strokeWidth="3.5" />
        {/* Fire & Water Crown Orbs */}
        <circle cx="44" cy="24" r="10" fill="#f97316" stroke="#fde047" strokeWidth="2" />
        <circle cx="96" cy="24" r="10" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2" />
        {/* Glowing Boss Eyes */}
        <polygon points="50,52 64,56 54,62" fill="#fde047" />
        <polygon points="90,52 76,56 86,62" fill="#fde047" />
        <path d="M46 74Q70 86 94 74" fill="none" stroke="#86efac" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  // Default Goblin Fighter / Archer
  const isArcher = monsterId === 'goblin_archer';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="unit-svg">
      <ellipse cx="50" cy="88" rx="24" ry="6" fill="rgba(0,0,0,0.38)" />
      <rect x="36" y="44" width="28" height="36" rx="6" fill={isArcher ? '#3f6212' : '#4d7c0f'} stroke="#bef264" strokeWidth="2" />
      <circle cx="50" cy="30" r="12" fill="#65a30d" stroke="#d9f99d" strokeWidth="1.8" />
      {/* Pointed ears */}
      <polygon points="38,28 24,22 36,34" fill="#65a30d" />
      <polygon points="62,28 76,22 64,34" fill="#65a30d" />
      <circle cx="45" cy="29" r="2.5" fill="#ef4444" />
      <circle cx="55" cy="29" r="2.5" fill="#ef4444" />
      {isArcher ? (
        <path d="M26 24Q14 50 26 76" fill="none" stroke="#d97706" strokeWidth="3.5" />
      ) : (
        <path d="M22 44L34 26L38 30L26 48Z" fill="#cbd5e1" />
      )}
    </svg>
  );
};
