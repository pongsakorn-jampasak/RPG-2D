import React, { useState } from 'react';
import { CLASSES } from '../../data/classes';
import { EQUIPMENT_SLOTS, SLOT_LABELS } from '../../data/items';
import { canEquipItem } from '../../engine/items';
import { computeHeroStats } from '../../engine/stats';
import { useGame } from '../../state/gameStore';
import type { Hero } from '../../types/game';
import { HeroDetailModal } from '../common/HeroDetailModal';
import { ItemComparePanel } from '../common/ItemCompareCard';
import { ItemCard } from '../common/ItemTooltip';
import { SkillTreeView } from '../town/SkillTreeView';
import { UnitSprite } from '../visuals/UnitSprite';

type PrepTab = 'bag' | 'skills' | 'formation';

const PostCombatBagDrawer: React.FC = () => {
  const { state, dispatch } = useGame();
  const run = state.activeRun;
  const [prepTab, setPrepTab] = useState<PrepTab>('bag');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  const [skillHeroId, setSkillHeroId] = useState<string | null>(null);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dragOverHeroId, setDragOverHeroId] = useState<string | null>(null);
  const [inspectHeroId, setInspectHeroId] = useState<string | null>(null);

  if (!run) return null;

  const livingParty = run.partyHeroIds
    .map((id) => state.roster.find((h) => h.id === id))
    .filter((h): h is Hero => h !== undefined && !run.heroSnapshots[h.id]?.isDead);

  const totalPendingSp = livingParty.reduce((acc, h) => acc + h.skillPoints, 0);
  const activeSkillHero =
    livingParty.find((h) => h.id === skillHeroId) ??
    livingParty.find((h) => h.skillPoints > 0) ??
    livingParty[0] ??
    null;

  const recentIds = new Set(run.recentDrops.map((i) => i.id));
  const sortedBag = [...run.bag.items].sort((a, b) => {
    const aNew = recentIds.has(a.id) ? 0 : 1;
    const bNew = recentIds.has(b.id) ? 0 : 1;
    return aNew - bNew;
  });

  const activeItem =
    sortedBag.find((i) => i.id === (draggingItemId ?? selectedItemId)) ?? sortedBag[0] ?? null;

  const compareHero =
    livingParty.find(
      (h) =>
        h.id === (dragOverHeroId ?? selectedHeroId) &&
        (!activeItem || canEquipItem(h.primaryClassId, activeItem))
    ) ??
    livingParty.find((h) => !activeItem || canEquipItem(h.primaryClassId, activeItem)) ??
    null;

  const handleEquip = (heroId: string, itemId: string) => {
    dispatch({ type: 'RUN_EQUIP_ITEM', heroId, itemId });
    setDraggingItemId(null);
    setDragOverHeroId(null);
    setSelectedItemId(null);
  };

  return (
    <div className="bag-drawer-shell">
      <div className="bag-drawer-toggle-bar">
        <div className="post-room-tabs">
          <button
            type="button"
            className={`btn btn-sm ${drawerOpen && prepTab === 'bag' ? 'btn-gold' : 'btn-secondary'}`}
            onClick={() => {
              setPrepTab('bag');
              setDrawerOpen(true);
            }}
            data-testid="btn-toggle-run-bag"
          >
            🎒 กระเป๋า & อุปกรณ์ ({sortedBag.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${drawerOpen && prepTab === 'skills' ? 'btn-gold' : 'btn-secondary'}`}
            onClick={() => {
              setPrepTab('skills');
              setDrawerOpen(true);
            }}
            data-testid="btn-run-tab-skills"
          >
            ✦ อัปสกิลกลางดัน {totalPendingSp > 0 ? `(+${totalPendingSp} SP!)` : ''}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${drawerOpen && prepTab === 'formation' ? 'btn-gold' : 'btn-secondary'}`}
            onClick={() => {
              setPrepTab('formation');
              setDrawerOpen(true);
            }}
            data-testid="btn-run-tab-formation"
          >
            ⇄ จัดแถว Rank 1–4
          </button>
          <button
            type="button"
            className="btn btn-xs btn-ghost"
            onClick={() => setDrawerOpen((v) => !v)}
          >
            {drawerOpen ? 'พับเก็บ ▲' : 'กางออก ▼'}
          </button>
        </div>
      </div>

      {drawerOpen && prepTab === 'bag' && sortedBag.length > 0 && (
        <div className="bag-workbench" data-testid="instant-equip-panel">
          {/* Left: Party Heroes as Drag-and-Drop Targets */}
          <div className="bag-party-dropzones">
            <h4>ปาร์ตี้ (วางไอเทมที่นี่เพื่อสวมใส่)</h4>
            <div className="bag-hero-list">
              {livingParty.map((hero) => {
                const stats = computeHeroStats(hero);
                const snap = run.heroSnapshots[hero.id];
                const eligible = activeItem
                  ? canEquipItem(hero.primaryClassId, activeItem)
                  : true;
                const isDropTarget = dragOverHeroId === hero.id && eligible;
                const isCompareTarget = compareHero?.id === hero.id;

                return (
                  <div
                    key={hero.id}
                    className={`bag-hero-dropcard ${isCompareTarget ? 'is-selected' : ''} ${
                      isDropTarget ? 'is-drag-over' : ''
                    } ${!eligible ? 'is-incompatible' : ''}`}
                    onClick={() => setSelectedHeroId(hero.id)}
                    onDragOver={(e) => {
                      if (!eligible) return;
                      e.preventDefault();
                      setDragOverHeroId(hero.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverHeroId === hero.id) setDragOverHeroId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const itemId = e.dataTransfer.getData('text/plain') || draggingItemId;
                      if (itemId && eligible) {
                        handleEquip(hero.id, itemId);
                      }
                    }}
                    data-testid={`bag-drop-hero-${hero.id}`}
                  >
                    <div className="bag-hero-top">
                      <div className="bag-hero-id">
                        <UnitSprite kind="hero" classId={hero.primaryClassId} size={42} />
                        <div>
                          <strong>{hero.name}</strong>{' '}
                          <span style={{ color: CLASSES[hero.primaryClassId].accentColor }}>
                            ({CLASSES[hero.primaryClassId].name})
                          </span>
                          <div className="muted-tag">
                            HP {snap?.hp ?? stats.maxHp}/{stats.maxHp} · ATK {stats.atk} · PROT {stats.prot}%
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-xs btn-ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectHeroId(hero.id);
                        }}
                        title="ดูข้อมูลตัวละครละเอียด"
                        data-testid={`btn-inspect-hero-${hero.id}`}
                      >
                        🔍 ข้อมูล
                      </button>
                    </div>

                    <div className="bag-hero-slots-mini">
                      {EQUIPMENT_SLOTS.map((slot) => {
                        const eq = hero.equipment[slot];
                        return (
                          <span key={slot} className={`mini-slot-pill ${eq ? 'is-filled' : ''}`}>
                            {SLOT_LABELS[slot].split(' ')[0]}: {eq ? eq.name : 'ว่าง'}
                          </span>
                        );
                      })}
                    </div>

                    {!eligible && activeItem && (
                      <div className="incompat-note">อาชีพนี้ใส่อุปกรณ์ที่เลือกไม่ได้</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Draggable Bag Items */}
          <div className="bag-items-pane">
            <h4>กระเป๋าสัมภาระ ({sortedBag.length} ชิ้น — ลากไปวางที่ตัวละคร)</h4>
            <div className="instant-equip-grid">
              {sortedBag.map((item) => {
                const isNew = recentIds.has(item.id);
                const isSelected = activeItem?.id === item.id;
                return (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', item.id);
                      setDraggingItemId(item.id);
                      setSelectedItemId(item.id);
                    }}
                    onDragEnd={() => {
                      setDraggingItemId(null);
                      setDragOverHeroId(null);
                    }}
                    onClick={() => setSelectedItemId(item.id)}
                    className={`instant-equip-wrap is-draggable ${isNew ? 'is-new-drop' : ''} ${
                      isSelected ? 'is-selected-item' : ''
                    }`}
                    data-testid={`bag-item-${item.id}`}
                  >
                    {isNew && <span className="new-drop-tag">เพิ่งดรอป!</span>}
                    <ItemCard item={item} compact />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Full-Width: Side-by-Side Old vs New Comparison */}
          {activeItem && compareHero && (
            <div className="bag-compare-footer">
              <ItemComparePanel
                hero={compareHero}
                candidateItem={activeItem}
                onConfirmEquip={() => handleEquip(compareHero.id, activeItem.id)}
              />
            </div>
          )}
        </div>
      )}

      {drawerOpen && prepTab === 'bag' && sortedBag.length === 0 && (
        <div className="empty-state-compact">ไม่มีอุปกรณ์ค้างอยู่ในกระเป๋ารอบนี้แล้ว</div>
      )}

      {drawerOpen && prepTab === 'skills' && activeSkillHero && (
        <div className="run-prep-panel" data-testid="run-skills-panel">
          <div className="run-hero-picker">
            {livingParty.map((hero) => (
              <button
                key={hero.id}
                type="button"
                className={`btn btn-xs ${
                  activeSkillHero.id === hero.id ? 'btn-gold' : 'btn-secondary'
                }`}
                onClick={() => setSkillHeroId(hero.id)}
              >
                {hero.name} ({CLASSES[hero.primaryClassId].name}) · LV.{hero.level}
                {hero.skillPoints > 0 ? ` · +${hero.skillPoints} SP` : ''}
              </button>
            ))}
          </div>
          <SkillTreeView
            hero={activeSkillHero}
            onUpgradeSkill={(skillId) =>
              dispatch({ type: 'UPGRADE_SKILL', heroId: activeSkillHero.id, skillId })
            }
          />
        </div>
      )}

      {drawerOpen && prepTab === 'formation' && (
        <div className="run-prep-panel" data-testid="run-formation-panel">
          <p className="muted-text">
            จัดลำดับแถว Rank 1 (หน้าสุด) — Rank 4 (หลังสุด) ใหม่ก่อนเข้าสู่ชั้นถัดไป
          </p>
          <div className="party-rank-strip">
            {livingParty.map((hero, idx) => {
              const stats = computeHeroStats(hero);
              const snap = run.heroSnapshots[hero.id];
              return (
                <div key={hero.id} className="rank-slot">
                  <div className="rank-slot-top">
                    <span className="rank-pill">R{idx + 1}</span>
                    <span className="muted-tag">LV.{hero.level}</span>
                  </div>
                  <UnitSprite kind="hero" classId={hero.primaryClassId} size={52} />
                  <div className="rank-hero-name">{hero.name}</div>
                  <div className="muted-tag">
                    HP {snap?.hp ?? stats.maxHp}/{stats.maxHp}
                  </div>
                  <div className="rank-controls">
                    <button
                      type="button"
                      className="btn btn-xs btn-ghost rank-move-btn"
                      disabled={idx === 0}
                      onClick={() =>
                        dispatch({ type: 'RUN_REORDER_RANK', heroId: hero.id, direction: 'front' })
                      }
                      title="เลื่อนไปข้างหน้า"
                      data-testid={`btn-run-rank-front-${hero.id}`}
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      className="btn btn-xs btn-ghost rank-move-btn"
                      disabled={idx === livingParty.length - 1}
                      onClick={() =>
                        dispatch({ type: 'RUN_REORDER_RANK', heroId: hero.id, direction: 'back' })
                      }
                      title="เลื่อนไปข้างหลัง"
                      data-testid={`btn-run-rank-back-${hero.id}`}
                    >
                      ▶
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {inspectHeroId && (
        <HeroDetailModal
          heroId={inspectHeroId}
          onClose={() => setInspectHeroId(null)}
          readOnly
        />
      )}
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

  if (run.phase === 'victory_v2') {
    return (
      <section className="modal-stage" data-testid="modal-victory-v2">
        <div className="result-card result-gold">
          <h2>👑 พิชิตลูซิเฟอร์ ชั้นที่ 100 สำเร็จ! (Radiant Spire Grand Finale Clear)</h2>
          <p className="muted-text">
            คุณได้โค่นจอมปีศาจแห่งบาปทั้ง 7 ตนครบถ้วนและพิชิตยอดหอคอย Radiant Spire ชั้นที่ 100 แล้ว!
          </p>
          <pre className="result-summary">{run.lastRoomSummary}</pre>
          <div className="result-actions">
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => dispatch({ type: 'RETREAT_TO_TOWN', isSafeReturn: true })}
              data-testid="btn-victory-v2-return-town"
            >
              นำมงกุฎลูซิเฟอร์และของรางวัลกลับสู่เมือง
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (run.phase === 'victory_v1') {
    return (
      <section className="modal-stage" data-testid="modal-victory-v1">
        <div className="result-card result-gold">
          <h2>👑 พิชิตแมมมอน ชั้นที่ 50 สำเร็จ! (ปลดล็อกประตูสู่ชั้น 51–100!)</h2>
          <p className="muted-text">
            คุณได้โค่นจอมปีศาจแห่งบาปทั้ง 3 ตนแรก (แอสโมเดียส · เบลเซบับ · แมมมอน) และปลดล็อก Checkpoint ชั้น 50 แล้ว —
            พร้อมท้าทายบาปอีก 4 ตน (ซาตาน · เลวีอาธาน · เบลเฟกอร์ · ลูซิเฟอร์) ในชั้น 51–100!
          </p>
          <pre className="result-summary">{run.lastRoomSummary}</pre>
          <div className="result-actions">
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => dispatch({ type: 'RETREAT_TO_TOWN', isSafeReturn: true })}
              data-testid="btn-victory-return-town"
            >
              นำของรางวัลและ Boss Artifact กลับสู่เมือง (เซฟชั้น 50)
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => dispatch({ type: 'PROCEED_NEXT_FLOOR' })}
              data-testid="btn-victory-continue-51"
            >
              🔥 ลุยต่อชั้นที่ 51 ทันที!
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (run.phase === 'checkpoint_choice') {
    return (
      <section className="modal-stage" data-testid="modal-checkpoint">
        <div className="result-card result-card-xl result-gold">
          <h2>✦ ปลดล็อกแท่นศิลา Checkpoint ชั้นที่ {run.currentFloor}!</h2>
          <pre className="result-summary">{run.lastRoomSummary}</pre>
          <PostCombatBagDrawer />
          <p className="muted-text">
            คุณสามารถกลับเมืองอย่างปลอดภัยเพื่ออัปเกรดอุปกรณ์/ขึ้นทะเบียน Boss Artifact หรือลุยต่อไปยังชั้น {run.currentFloor + 1} ทันที
          </p>
          <div className="result-actions">
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => dispatch({ type: 'RETREAT_TO_TOWN', isSafeReturn: true })}
              data-testid="btn-checkpoint-return"
            >
              กลับเมืองอย่างปลอดภัย (เก็บของ + เซฟชั้น {run.currentFloor})
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => dispatch({ type: 'PROCEED_NEXT_FLOOR' })}
              data-testid="btn-checkpoint-continue"
            >
              ลุยต่อชั้นที่ {run.currentFloor + 1} ทันที
            </button>
          </div>
        </div>
      </section>
    );
  }

  // post_room
  return (
    <section className="modal-stage" data-testid="modal-post-room">
      <div className={`result-card result-card-xl ${deadCount > 0 ? 'result-warning' : ''}`}>
        <h2>
          {deadCount > 0
            ? `⚠️ จบชั้นที่ ${run.currentFloor} (เพื่อนเสียชีวิต ${deadCount} คน!)`
            : `ผ่านชั้นที่ ${run.currentFloor} สำเร็จ`}
        </h2>
        <pre className="result-summary">{run.lastRoomSummary}</pre>
        <PostCombatBagDrawer />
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
