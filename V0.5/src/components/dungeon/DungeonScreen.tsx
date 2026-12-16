import React from 'react';
import { useGame } from '../../state/gameStore';
import { CombatArena } from './CombatArena';
import { EventModal } from './EventModal';
import { RunModals } from './RunModals';

export const DungeonScreen: React.FC = () => {
  const { state } = useGame();
  const run = state.activeRun;
  if (!run) return null;

  const deadCount = Object.values(run.heroSnapshots).filter((s) => s.isDead).length;

  return (
    <main className="dungeon-screen" data-testid="dungeon-screen">
      <div className="dungeon-progress-bar">
        <div className="floor-indicator">
          <span className="biome-badge">ป่าแสงอรุณ (Sunlit Woods)</span>
          <strong data-testid="current-floor-label">ชั้นที่ {run.currentFloor} / 10</strong>
          {run.elementBuffFloorsLeft > 0 && (
            <span className="shrine-buff-badge">
              🔥💧 บัฟแท่นบูชา +20% ดาเมจธาตุ ({run.elementBuffFloorsLeft} ชั้น)
            </span>
          )}
        </div>

        <div className="floor-pips" aria-label="ความคืบหน้าชั้นดันเจี้ยน">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((fl) => (
            <span
              key={fl}
              className={`floor-pip ${
                fl < run.currentFloor
                  ? 'is-cleared'
                  : fl === run.currentFloor
                    ? 'is-current'
                    : ''
              } ${fl === 5 || fl === 10 ? 'is-milestone' : ''}`}
              title={fl === 5 ? 'ชั้น 5: มินิบอส & Checkpoint' : fl === 10 ? 'ชั้น 10: บอสใหญ่' : `ชั้น ${fl}`}
            >
              {fl}
            </span>
          ))}
        </div>

        <div className="run-bag-summary">
          <span>กระเป๋ารอบนี้:</span>
          <strong>{run.bag.gold}G</strong>
          <strong>{run.bag.items.length} ของ</strong>
          <strong>ยาฮีล {run.potionsLeft}</strong>
          <strong>ต้านธาตุ {run.resistPotionsLeft ?? 0}</strong>
          {deadCount > 0 && <span className="dead-alert-pill">ตาย {deadCount}/4</span>}
        </div>
      </div>

      {run.phase === 'combat' && run.combat && <CombatArena />}
      {run.phase === 'event' && run.currentEvent && <EventModal />}
      {(run.phase === 'post_room' ||
        run.phase === 'checkpoint_choice' ||
        run.phase === 'party_wipe' ||
        run.phase === 'victory_demo') && <RunModals />}
    </main>
  );
};
