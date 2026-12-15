import React from 'react';
import { CLASSES } from '../../data/classes';
import { canEquipItem } from '../../engine/items';
import { computeHeroStats } from '../../engine/stats';
import { useGame } from '../../state/gameStore';
import type { Hero } from '../../types/game';
import { ItemCard } from '../common/ItemTooltip';

const InstantLootEquipPanel: React.FC = () => {
  const { state, dispatch } = useGame();
  const run = state.activeRun;
  if (!run || run.bag.items.length === 0) return null;

  const livingParty = run.partyHeroIds
    .map((id) => state.roster.find((h) => h.id === id))
    .filter((h): h is Hero => h !== undefined && !run.heroSnapshots[h.id]?.isDead);

  if (livingParty.length === 0) return null;

  const recentIds = new Set(run.recentDrops.map((i) => i.id));
  // Show newly dropped items first, then other items in run bag
  const sortedBag = [...run.bag.items].sort((a, b) => {
    const aRecent = recentIds.has(a.id) ? 0 : 1;
    const bRecent = recentIds.has(b.id) ? 0 : 1;
    return aRecent - bRecent;
  });

  return (
    <div className="instant-equip-section" data-testid="instant-equip-panel">
      <div className="instant-equip-head">
        <h3>🎒 อุปกรณ์ในกระเป๋ารอบนี้ — เลือกสวมใส่ให้ปาร์ตี้ได้ทันที!</h3>
        <span className="muted-tag">ของชิ้นเดิมจะสลับเก็บลงกระเป๋าอัตโนมัติ</span>
      </div>

      <div className="instant-equip-grid">
        {sortedBag.map((item) => {
          const isNew = recentIds.has(item.id);
          const eligibleHeroes = livingParty.filter((h) =>
            canEquipItem(h.primaryClassId, item)
          );
          return (
            <div key={item.id} className={`instant-equip-wrap ${isNew ? 'is-new-drop' : ''}`}>
              {isNew && <span className="new-drop-tag">เพิ่งดรอป!</span>}
              <ItemCard
                item={item}
                compact
                actions={
                  <div className="instant-equip-buttons">
                    {eligibleHeroes.length === 0 ? (
                      <span className="muted-tag">ไม่มีฮีโร่ที่อาชีพตรงในปาร์ตี้</span>
                    ) : (
                      eligibleHeroes.map((hero) => {
                        const currentInSlot = hero.equipment[item.slot];
                        const stats = computeHeroStats(hero);
                        return (
                          <button
                            key={hero.id}
                            type="button"
                            className="btn btn-xs btn-primary"
                            onClick={() =>
                              dispatch({
                                type: 'RUN_EQUIP_ITEM',
                                heroId: hero.id,
                                itemId: item.id,
                              })
                            }
                            data-testid={`btn-run-equip-${item.id}-${hero.id}`}
                            title={
                              currentInSlot
                                ? `แทนที่ ${currentInSlot.name} (ATK ปัจจุบัน ${stats.atk})`
                                : `สวมลงช่องว่างของ ${hero.name}`
                            }
                          >
                            ใส่ให้ {hero.name} ({CLASSES[hero.primaryClassId].name})
                            {currentInSlot ? ' ⇄' : ' +'}
                          </button>
                        );
                      })
                    )}
                  </div>
                }
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const RunModals: React.FC = () => {
  const { state, dispatch } = useGame();
  const run = state.activeRun;
  if (!run) return null;

  const deadCount = Object.values(run.heroSnapshots).filter((s) => s.isDead).length;

  if (run.phase === 'party_wipe') {
    return (
      <section className="modal-stage" data-testid="modal-party-wipe">
        <div className="result-card result-danger">
          <h2>💀 ปาร์ตี้ถูกกำจัดทั้งหมด (Party Wipe)</h2>
          <p className="result-summary">{run.lastRoomSummary}</p>
          <p className="muted-text">
            ไม่มีผู้รอดชีวิตนำร่างและอุปกรณ์กลับเมืองได้ ตัวละครชุดนี้และของทั้งหมดในรอบนี้จะสูญหายถาวร
            (คลังเก็บของในเมืองและ Checkpoint ที่ปลดล็อกไว้ยังคงอยู่)
          </p>
          <div className="result-actions">
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => dispatch({ type: 'FINALIZE_PARTY_WIPE' })}
              data-testid="btn-confirm-wipe"
            >
              กลับสู่เมืองฐานทัพเพื่อตั้งปาร์ตี้ใหม่
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (run.phase === 'victory_demo') {
    return (
      <section className="modal-stage" data-testid="modal-victory-demo">
        <div className="result-card result-gold">
          <h2>🏆 พิชิตชั้นที่ 10 สำเร็จ! (V0.5 Demo Clear)</h2>
          <pre className="result-summary">{run.lastRoomSummary}</pre>
          <div className="result-actions">
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => dispatch({ type: 'RETREAT_TO_TOWN', isSafeReturn: true })}
              data-testid="btn-victory-return-town"
            >
              นำของรางวัลทั้งหมดกลับสู่เมือง
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (run.phase === 'checkpoint_choice') {
    return (
      <section className="modal-stage" data-testid="modal-checkpoint">
        <div className="result-card result-card-wide result-gold">
          <h2>✦ ปลดล็อกแท่นศิลา Checkpoint ชั้นที่ 5!</h2>
          <pre className="result-summary">{run.lastRoomSummary}</pre>
          <InstantLootEquipPanel />
          <p className="muted-text">
            คุณสามารถกลับเมืองอย่างปลอดภัยเพื่ออัปเกรดอุปกรณ์/ชุบชีวิต หรือฝืนลุยต่อไปยังชั้น 6 ทันที
          </p>
          <div className="result-actions">
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => dispatch({ type: 'RETREAT_TO_TOWN', isSafeReturn: true })}
              data-testid="btn-checkpoint-return"
            >
              กลับเมืองอย่างปลอดภัย (เก็บของ + เซฟชั้น 5)
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => dispatch({ type: 'PROCEED_NEXT_FLOOR' })}
              data-testid="btn-checkpoint-continue"
            >
              ลุยต่อชั้นที่ 6 ทันที
            </button>
          </div>
        </div>
      </section>
    );
  }

  // post_room
  return (
    <section className="modal-stage" data-testid="modal-post-room">
      <div className={`result-card result-card-wide ${deadCount > 0 ? 'result-warning' : ''}`}>
        <h2>
          {deadCount > 0
            ? `⚠️ จบชั้นที่ ${run.currentFloor} (เพื่อนเสียชีวิต ${deadCount} คน!)`
            : `ผ่านชั้นที่ ${run.currentFloor} สำเร็จ`}
        </h2>
        <pre className="result-summary">{run.lastRoomSummary}</pre>
        <InstantLootEquipPanel />
        {deadCount > 0 && (
          <p className="warning-note">
            หากเลือกถอยกลับตอนนี้ คุณจะได้อุปกรณ์ทั้งหมด + EXP กลับเมืองและนำร่างเพื่อนไปชุบชีวิตได้
            (แต่ความคืบหน้าชั้นจะรีเซ็ตกลับ Checkpoint {state.unlockedCheckpoint}) — หากฝืนไปต่อแล้วตายยกตี้ ของทั้งหมดจะหายและชุบไม่ได้!
          </p>
        )}
        <div className="result-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => dispatch({ type: 'PROCEED_NEXT_FLOOR' })}
            data-testid="btn-next-floor"
          >
            {deadCount > 0
              ? `ฝืนลุยต่อชั้นที่ ${run.currentFloor + 1}`
              : `ลงสู่ชั้นที่ ${run.currentFloor + 1}`}
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost"
            onClick={() => dispatch({ type: 'RETREAT_TO_TOWN', isSafeReturn: false })}
            data-testid="btn-retreat-post-room"
          >
            ถอยกลับเมือง (เก็บของ+EXP ครบ, รีเซ็ตชั้น)
          </button>
        </div>
      </div>
    </section>
  );
};
