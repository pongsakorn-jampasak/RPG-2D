import React from 'react';
import { needsEmergencyFreeRecruit } from '../../engine/town';
import { useGame } from '../../state/gameStore';
import type { TownLocation } from './LocationSceneShell';

interface TownHubViewProps {
  onSelectLocation: (loc: Exclude<TownLocation, 'hub'>) => void;
}

export const TownHubView: React.FC<TownHubViewProps> = ({ onSelectLocation }) => {
  const { state, dispatch } = useGame();

  const livingHeroes = state.roster.filter((h) => h.status === 'alive');
  const deadInTempleCount = state.roster.filter((h) => h.status === 'dead_in_temple').length;
  const partyLivingCount = state.partyIds.filter((id) =>
    livingHeroes.some((h) => h.id === id)
  ).length;
  const isEmergency = needsEmergencyFreeRecruit(state);

  return (
    <section className="town-hub-screen" data-testid="town-hub">
      <div className="town-hub-canvas">
        <img
          src="./assets/pixel/town-hub.png"
          alt="ทิวทัศน์เมืองเรเดียนต์ (Radiant City Pixel Art)"
          className="town-hub-bg pixel-art-img"
          data-testid="scene-bg-hub"
        />
        <div className="town-hub-vignette" aria-hidden="true" />

        {/* Minimal City Crest */}
        <div className="city-crest-banner pixel-panel">
          <div className="city-crest-emblem" aria-hidden="true">
            ✦
          </div>
          <div className="city-crest-copy">
            <h2>เมืองเรเดียนต์</h2>
            <span>Checkpoint ชั้น {state.unlockedCheckpoint}</span>
          </div>
        </div>

        {/* Floating Notice Toast */}
        {state.townNotice && (
          <div className="hub-notice pixel-notice" role="status" data-testid="town-notice">
            <span>{state.townNotice}</span>
            <button
              type="button"
              className="notice-close"
              onClick={() => dispatch({ type: 'CLEAR_NOTICE' })}
              aria-label="ปิดข้อความแจ้งเตือน"
            >
              ×
            </button>
          </div>
        )}

        {/* 4 Minimal Landmark Pins */}
        <div className="hub-landmarks-layer" aria-label="สถานที่สำคัญในเมืองเรเดียนต์">
          <button
            type="button"
            className="hub-landmark landmark-forge"
            onClick={() => onSelectLocation('forge')}
            data-testid="hub-landmark-forge"
          >
            <span className="landmark-icon" aria-hidden="true">
              🛒
            </span>
            <span className="landmark-text">
              <strong>ร้านค้า</strong>
            </span>
            {state.forgeShop.length > 0 && (
              <span className="landmark-badge tone-info">{state.forgeShop.length}</span>
            )}
          </button>

          <button
            type="button"
            className={`hub-landmark landmark-temple ${
              deadInTempleCount > 0 ? 'has-alert' : ''
            }`}
            onClick={() => onSelectLocation('temple')}
            data-testid="hub-landmark-temple"
          >
            <span className="landmark-icon" aria-hidden="true">
              ☀
            </span>
            <span className="landmark-text">
              <strong>วิหาร</strong>
            </span>
            {deadInTempleCount > 0 && (
              <span className="landmark-badge tone-danger">{deadInTempleCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`hub-landmark landmark-guild ${isEmergency ? 'has-alert' : ''}`}
            onClick={() => onSelectLocation('guild')}
            data-testid="hub-landmark-guild"
          >
            <span className="landmark-icon" aria-hidden="true">
              ⚑
            </span>
            <span className="landmark-text">
              <strong>กิลด์นักผจญภัย</strong>
            </span>
            {isEmergency && <span className="landmark-badge tone-gold">ฟรี</span>}
          </button>

          <button
            type="button"
            className="hub-landmark landmark-dungeon"
            onClick={() => onSelectLocation('dungeon_gate')}
            data-testid="hub-landmark-dungeon"
          >
            <span className="landmark-icon" aria-hidden="true">
              ⛩
            </span>
            <span className="landmark-text">
              <strong>ทางเข้าดันเจี้ยน</strong>
            </span>
            <span className="landmark-badge tone-info">{partyLivingCount}/4</span>
          </button>
        </div>
      </div>

      {/* Minimal Bottom Bar (Darkest Dungeon style: clean Embark centerpiece) */}
      <footer className="town-hub-dock pixel-panel">
        <div className="hub-dock-summary">
          <span className="dock-mini-stat">ทีม {partyLivingCount}/4</span>
          <span className="dock-mini-stat">ยาฮีล {Math.min(3, state.potionsOwned)}/3</span>
          <span className="dock-mini-stat">
            ต้านธาตุ {Math.min(3, state.resistPotionsOwned ?? 0)}/3
          </span>
          <span className="dock-mini-stat">คลัง {state.stash.length}</span>
        </div>

        <button
          type="button"
          className="btn-pixel-embark"
          onClick={() => onSelectLocation('dungeon_gate')}
          data-testid="btn-hub-embark"
        >
          <span className="embark-diamond" aria-hidden="true">
            ◆
          </span>
          <span>ออกเดินทาง</span>
          <span className="embark-diamond" aria-hidden="true">
            ◆
          </span>
        </button>

        <div className="hub-dock-spacer" />
      </footer>
    </section>
  );
};
