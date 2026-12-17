import React from 'react';
import type { EquipmentSlot, ItemRarity } from '../../types/game';

interface ItemIconProps {
  slot: EquipmentSlot;
  rarity: ItemRarity;
  size?: number;
}

const RARITY_STROKE: Record<ItemRarity, string> = {
  common: '#cbd5e1',
  rare: '#7dd3fc',
  epic: '#fde047',
  artifact: '#f97316',
};

export const ItemIcon: React.FC<ItemIconProps> = ({ slot, rarity, size = 40 }) => {
  const accent = RARITY_STROKE[rarity] ?? '#cbd5e1';

  if (slot === 'weapon') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <path d="M23 4L28 7L13 23L9 19L23 4Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />
        <path d="M18 9L23 14" stroke={accent} strokeWidth="1.6" opacity="0.85" />
        <path d="M7 17L15 25" stroke={accent} strokeWidth="2.8" strokeLinecap="square" />
        <path d="M10 22L5 27" stroke="#92400e" strokeWidth="3.2" strokeLinecap="square" />
        <circle cx="5" cy="27" r="1.8" fill={accent} />
      </svg>
    );
  }

  if (slot === 'armor') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <path
          d="M8 7L12 5H20L24 7L27 12L23 15V26H9V15L5 12L8 7Z"
          fill="#334155"
          stroke={accent}
          strokeWidth="1.8"
          strokeLinejoin="miter"
        />
        <path d="M12 5L16 10L20 5" fill="#0f172a" />
        <path d="M16 11V24M11 16H21" stroke={accent} strokeWidth="1.4" opacity="0.85" />
      </svg>
    );
  }

  if (slot === 'artifact') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <polygon
          points="16,3 27,11 22,28 10,28 5,11"
          fill="#78350f"
          stroke="#fde047"
          strokeWidth="2"
        />
        <polygon points="16,8 22,14 16,22 10,14" fill="#facc15" stroke="#fef9c3" strokeWidth="1.2" />
        <circle cx="16" cy="14" r="2.2" fill="#ffffff" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="18" r="8" fill="none" stroke="#d8b268" strokeWidth="3" />
      <polygon
        points="16,5 21,10 16,15 11,10"
        fill={accent}
        stroke="#0f172a"
        strokeWidth="1.6"
      />
      <circle cx="16" cy="10" r="1.8" fill="#ffffff" />
    </svg>
  );
};
