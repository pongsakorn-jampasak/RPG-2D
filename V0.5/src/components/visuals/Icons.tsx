import React from 'react';
import type { ElementType, EquipmentSlot } from '../../types/game';

export const ElementIcon: React.FC<{ element: ElementType; size?: number }> = ({
  element,
  size = 16,
}) => {
  if (element === 'fire') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-label="ธาตุไฟ" className="icon-svg">
        <path
          d="M12.5 2C12.5 2 18 6.8 18 12.2C18 16.4 15.2 20 11.8 20C8.4 20 6 17.2 6 13.7C6 11 7.6 8.5 9.2 7.2C9.1 9.1 10 10.2 10.8 10.6C10.5 7.4 11.3 4.2 12.5 2Z"
          fill="#f26430"
          stroke="#fde047"
          strokeWidth="1.4"
        />
      </svg>
    );
  }
  if (element === 'water') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-label="ธาตุน้ำ" className="icon-svg">
        <path
          d="M12 2.5C12 2.5 5.5 10.2 5.5 14.5C5.5 18.1 8.4 21 12 21C15.6 21 18.5 18.1 18.5 14.5C18.5 10.2 12 2.5 12 2.5Z"
          fill="#38bdf8"
          stroke="#e0f2fe"
          strokeWidth="1.4"
        />
      </svg>
    );
  }
  if (element === 'ice') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-label="ธาตุน้ำแข็ง" className="icon-svg">
        <path
          d="M12 2.5V21.5M3.8 7.2L20.2 16.8M20.2 7.2L3.8 16.8"
          stroke="#67e8f9"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <polygon points="12,7 16,12 12,17 8,12" fill="#a5f3fc" stroke="#ecfeff" strokeWidth="1.1" />
      </svg>
    );
  }
  if (element === 'lightning') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-label="ธาตุสายฟ้า" className="icon-svg">
        <path
          d="M13.5 2L5.5 13H11.5L10 22L18.5 10.5H12.5L13.5 2Z"
          fill="#c084fc"
          stroke="#f3e8ff"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (element === 'radiant') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-label="ธาตุแสง" className="icon-svg">
        <path
          d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z"
          fill="#fde047"
          stroke="#fef9c3"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label="กายภาพ" className="icon-svg">
      <path
        d="M5 19L10.5 13.5M14.5 4.5L19.5 4.5L19.5 9.5L10.5 18.5L5.5 13.5L14.5 4.5Z"
        fill="#cbd5e1"
        stroke="#f8fafc"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const SlotIcon: React.FC<{ slot: EquipmentSlot; size?: number }> = ({ slot, size = 16 }) => {
  if (slot === 'weapon') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className="icon-svg">
        <path d="M4 20L9 15M15 4L20 4L20 9L10 19L5 14L15 4Z" fill="#e5b95c" stroke="#fef3c7" strokeWidth="1.2" />
      </svg>
    );
  }
  if (slot === 'armor') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className="icon-svg">
        <path
          d="M12 3L4 6.5V12.5C4 17 7.4 20.4 12 21.5C16.6 20.4 20 17 20 12.5V6.5L12 3Z"
          fill="#60a5fa"
          stroke="#dbeafe"
          strokeWidth="1.3"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="icon-svg">
      <circle cx="12" cy="14" r="6" fill="none" stroke="#f59e0b" strokeWidth="2.4" />
      <path d="M12 4L15 8L12 10L9 8L12 4Z" fill="#38bdf8" />
    </svg>
  );
};

export const SkullIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className="icon-svg">
    <path
      d="M12 3C7.6 3 4.5 6 4.5 10C4.5 12.6 5.9 14.5 7.5 15.6V19H16.5V15.6C18.1 14.5 19.5 12.6 19.5 10C19.5 6 16.4 3 12 3Z"
      fill="#ef4444"
      stroke="#fee2e2"
      strokeWidth="1.2"
    />
    <circle cx="9.2" cy="10.2" r="1.6" fill="#18181b" />
    <circle cx="14.8" cy="10.2" r="1.6" fill="#18181b" />
  </svg>
);
