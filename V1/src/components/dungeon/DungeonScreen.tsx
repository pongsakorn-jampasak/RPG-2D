import React from 'react';
import { BIOMES, getBiomeForFloor, MAX_DUNGEON_FLOOR } from '../../data/monsters';
import { useGame } from '../../state/gameStore';
import { CombatArena } from './CombatArena';
import { EventModal } from './EventModal';
import { RunModals } from './RunModals';

export const DungeonScreen: React.FC = () => {
  const { state } = useGame();
  const run = state.activeRun;
  if (!run) return null;

  const deadCount = Object.values(run.heroSnapshots).filter((s) => s.isDead).length;
  const biomeId = getBiomeForFloor(run.currentFloor);
  const biome = BIOMES[biomeId];
  const [rangeStart, rangeEnd] = biome.floorRange;
  const biomeFloors = Array.from({ length: rangeEnd - rangeStart + 1 }, (_, i) => rangeStart + i);

  return (
    <main className="dungeon-screen" data-testid="dungeon-screen">
      <div className="dungeon-progress-bar">
        <div className="floor-indicator">
          <span
            className="biome-badge"
            style={{ borderColor: biome.accentColor, color: biome.accentColor }}
          >
            เขต {biomeId}: {biome.name}
          </span>
          <strong data-testid="current-floor-label">
            ชั้นที่ {run.currentFloor} / {MAX_DUNGEON_FLOOR}
          </strong>
          {run.elementBuffFloorsLeft > 0 && (
            <span className="shrine-buff-badge">
              ✨ บัฟแท่นบูชา +25% ดาเมจธาตุ ({run.elementBuffFloorsLeft} ชั้น)
            </span>
          )}
        </div>

        <div className="floor-pips" aria-label="ความคืบหน้าชั้นดันเจี้ยนในเขตนี้">
          {biomeFloors.map((fl) => {
            const isSinBoss = fl === 30 || fl === 40 || fl === 50;
            const isMilestone = fl % 5 === 0;
            return (
              <span
                key={fl}
                className={`floor-pip ${
                  fl < run.currentFloor
                    ? 'is-cleared'
                    : fl === run.currentFloor
                      ? 'is-current'
                      : ''
                } ${isMilestone ? 'is-milestone' : ''} ${isSinBoss ? 'is-sin-pip' : ''}`}
                title={
                  isSinBoss
                    ? `ชั้น ${fl}: จอมปีศาจบาป!`
                    : isMilestone
                      ? `ชั้น ${fl}: บอสผนึก & Checkpoint`
                      : `ชั้น ${fl}`
                }
              >
                {fl}
              </span>
            );
          })}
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
        run.phase === 'victory_v1') && <RunModals />}
    </main>
  );
};
