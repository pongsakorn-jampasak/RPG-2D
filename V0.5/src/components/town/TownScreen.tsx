import React, { useState } from 'react';
import { useGame } from '../../state/gameStore';
import { ForgeShopPanel } from './ForgeShopPanel';
import { GuildPanel } from './GuildPanel';
import { TemplePanel } from './TemplePanel';

type TownTab = 'guild' | 'forge' | 'temple';

export const TownScreen: React.FC = () => {
  const { state, dispatch } = useGame();
  const [activeTab, setActiveTab] = useState<TownTab>('guild');

  const deadInTempleCount = state.roster.filter((h) => h.status === 'dead_in_temple').length;
  const partyLivingCount = state.partyIds.filter((id) =>
    state.roster.some((h) => h.id === id && h.status === 'alive')
  ).length;

  return (
    <main className="town-screen">
      <div className="town-header-bar">
        <nav className="town-tabs" aria-label="เมนูเมืองฐานทัพ">
          <button
            type="button"
            className={`town-tab ${activeTab === 'guild' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('guild')}
            data-testid="tab-guild"
          >
            กิลด์ & จัดปาร์ตี้
          </button>
          <button
            type="button"
            className={`town-tab ${activeTab === 'forge' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('forge')}
            data-testid="tab-forge"
          >
            โรงตีเหล็ก & ร้านค้า ({state.stash.length})
          </button>
          <button
            type="button"
            className={`town-tab ${activeTab === 'temple' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('temple')}
            data-testid="tab-temple"
          >
            วิหารชุบชีวิต {deadInTempleCount > 0 ? `(${deadInTempleCount})` : ''}
          </button>
        </nav>

        <div className="dungeon-launch-dock">
          <button
            type="button"
            className="btn btn-primary"
            disabled={partyLivingCount === 0}
            onClick={() => dispatch({ type: 'START_RUN', checkpoint: 1 })}
            data-testid="btn-start-floor-1"
          >
            ลงดันเจี้ยนชั้น 1 (ป่าแสงอรุณ)
          </button>
          <button
            type="button"
            className="btn btn-gold"
            disabled={partyLivingCount === 0 || state.unlockedCheckpoint < 5}
            onClick={() => dispatch({ type: 'START_RUN', checkpoint: 5 })}
            data-testid="btn-start-floor-5"
            title={
              state.unlockedCheckpoint < 5
                ? 'เคลียร์ชั้น 5 เพื่อปลดล็อกจุดเซฟนี้'
                : 'เริ่มลงจาก Checkpoint ชั้น 5'
            }
          >
            วาร์ป Checkpoint ชั้น 5
          </button>
        </div>
      </div>

      {state.townNotice && (
        <div className="town-notice" role="status" data-testid="town-notice">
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

      <section className="town-body">
        {activeTab === 'guild' && <GuildPanel />}
        {activeTab === 'forge' && <ForgeShopPanel />}
        {activeTab === 'temple' && <TemplePanel />}
      </section>
    </main>
  );
};
