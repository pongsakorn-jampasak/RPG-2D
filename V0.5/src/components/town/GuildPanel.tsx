import React, { useState } from 'react';
import { CLASS_ORDER, CLASSES } from '../../data/classes';
import { EQUIPMENT_SLOTS, SLOT_LABELS } from '../../data/items';
import { HERO_RARITIES, HERO_TRAITS } from '../../data/traits';
import { canEquipItem } from '../../engine/items';
import { computeHeroStats, getExpToNextLevel, MAX_HERO_LEVEL } from '../../engine/stats';
import { needsEmergencyFreeRecruit, RECRUIT_REFRESH_COST } from '../../engine/town';
import { useGame } from '../../state/gameStore';
import { HeroDetailModal } from '../common/HeroDetailModal';
import { ItemCard } from '../common/ItemTooltip';
import { UnitSprite } from '../visuals/UnitSprite';
import { SkillTreeView } from './SkillTreeView';

type InspectorSubTab = 'skills' | 'gear';

export const GuildPanel: React.FC = () => {
  const { state, dispatch } = useGame();
  const livingRoster = state.roster.filter((h) => h.status === 'alive');
  const [selectedHeroId, setSelectedHeroId] = useState<string>(
    () => state.partyIds[0] ?? livingRoster[0]?.id ?? ''
  );
  const [inspectorTab, setInspectorTab] = useState<InspectorSubTab>('skills');
  const [modalHeroId, setModalHeroId] = useState<string | null>(null);

  const selectedHero =
    livingRoster.find((h) => h.id === selectedHeroId) ?? livingRoster[0] ?? null;
  const isEmergency = needsEmergencyFreeRecruit(state);

  const partyHeroes = state.partyIds
    .map((id) => livingRoster.find((h) => h.id === id))
    .filter((h): h is NonNullable<typeof h> => Boolean(h));

  return (
    <div className="guild-grid">
      {/* Left column: Party Formation + Recruit Board + Roster */}
      <div className="panel-column">
        <div className="panel-block ornate-panel">
          <div className="panel-head">
            <h2>แถวปาร์ตี้ 4 ตำแหน่ง (Rank 1 หน้าสุด — Rank 4 หลังสุด)</h2>
            <span className="gold-counter">{partyHeroes.length} / 4 คน</span>
          </div>

          <div className="party-rank-strip" data-testid="party-rank-strip">
            {[0, 1, 2, 3].map((idx) => {
              const hero = partyHeroes[idx];
              const rank = idx + 1;
              if (!hero) {
                return (
                  <div key={rank} className="rank-slot rank-slot-empty">
                    <span className="rank-pill">R{rank}</span>
                    <span className="empty-diamond">◇</span>
                    <span className="muted-text">ว่าง · จ้างเพิ่ม</span>
                  </div>
                );
              }
              const cls = CLASSES[hero.primaryClassId];
              const rarityCfg = HERO_RARITIES[hero.rarity ?? 'common'];
              const isSelected = selectedHero?.id === hero.id;
              return (
                <div
                  key={hero.id}
                  className={`rank-slot hero-rarity-border-${hero.rarity ?? 'common'} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  onClick={() => setSelectedHeroId(hero.id)}
                  data-testid={`party-rank-${rank}`}
                >
                  <div className="rank-slot-top">
                    <span className="rank-pill">R{rank}</span>
                    <span className={`hero-rarity-badge hero-rarity-${hero.rarity ?? 'common'}`}>
                      {rarityCfg.label}
                    </span>
                  </div>
                  <UnitSprite kind="hero" classId={hero.primaryClassId} size={58} />
                  <div className="rank-hero-name">{hero.name}</div>
                  <div className="rank-hero-class" style={{ color: cls.accentColor }}>
                    {cls.name} · LV.{hero.level}
                  </div>
                  <div className="rank-controls">
                    <button
                      type="button"
                      className="btn btn-xs btn-ghost rank-move-btn"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        dispatch({ type: 'MOVE_PARTY_RANK', heroId: hero.id, direction: 'front' });
                      }}
                      title="เลื่อนไปข้างหน้า"
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      className="btn btn-xs btn-ghost rank-move-btn"
                      disabled={idx === partyHeroes.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        dispatch({ type: 'MOVE_PARTY_RANK', heroId: hero.id, direction: 'back' });
                      }}
                      title="เลื่อนไปข้างหลัง"
                    >
                      ▶
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Guild Recruit Board */}
        <div className="panel-block ornate-panel" data-testid="recruit-board">
          <div className="panel-head">
            <h2>บอร์ดรับสมัครฮีโร่ (เลือกซื้อจัดปาร์ตี้)</h2>
            <button
              type="button"
              className="btn btn-xs btn-secondary"
              disabled={state.gold < RECRUIT_REFRESH_COST}
              onClick={() => dispatch({ type: 'REFRESH_RECRUIT_BOARD' })}
              data-testid="btn-refresh-board"
            >
              รีเฟรชรายชื่อ ({RECRUIT_REFRESH_COST}G)
            </button>
          </div>

          {isEmergency && (
            <div className="emergency-recruit-bar" data-testid="emergency-recruit-bar">
              <span>กองทุนกิลด์ฉุกเฉิน — จ้างมือใหม่ Common LV.1 ฟรี (กันเกมตัน):</span>
              <div className="recruit-row-inline">
                {CLASS_ORDER.map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    className="btn btn-xs btn-primary"
                    onClick={() => dispatch({ type: 'RECRUIT_HERO', classId: cid })}
                    data-testid={`btn-recruit-${cid}`}
                  >
                    + {CLASSES[cid].name} (ฟรี)
                  </button>
                ))}
              </div>
            </div>
          )}

          {state.recruitBoard.length === 0 ? (
            <div className="empty-state-compact">
              <p>จ้างผู้สมัครครบแล้ว — กดรีเฟรชรายชื่อ หรือกลับจากดันเจี้ยนเพื่อรับผู้สมัครชุดใหม่</p>
            </div>
          ) : (
            <div className="recruit-board-grid">
              {state.recruitBoard.map((cand) => {
                const cls = CLASSES[cand.classId];
                const rarityCfg = HERO_RARITIES[cand.rarity];
                const effectiveCost =
                  isEmergency && cand.rarity === 'common' ? 0 : cand.cost;
                return (
                  <div
                    key={cand.id}
                    className={`recruit-card hero-rarity-border-${cand.rarity}`}
                    data-testid={`recruit-card-${cand.id}`}
                  >
                    <div className="recruit-card-top">
                      <div>
                        <strong>{cand.name}</strong>{' '}
                        <span style={{ color: cls.accentColor }}>({cls.name})</span>
                      </div>
                      <span className={`hero-rarity-badge hero-rarity-${cand.rarity}`}>
                        {rarityCfg.label}
                      </span>
                    </div>
                    <div className="recruit-card-bonus">
                      {cand.rarity === 'common'
                        ? 'Base Stats ปกติ · อาวุธเริ่มต้น 1 ชิ้น'
                        : `Base Stats +${Math.round((rarityCfg.statScale - 1) * 100)}%, +${rarityCfg.bonusSpeed} SPD`}
                    </div>
                    <div className="trait-pills-row">
                      {cand.traits.map((tId) => {
                        const trait = HERO_TRAITS[tId];
                        return (
                          <span
                            key={tId}
                            className={`trait-pill trait-${trait.polarity}`}
                            title={trait.summary}
                          >
                            {trait.name}: {trait.summary}
                          </span>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      className={`btn btn-xs ${cand.rarity === 'epic' ? 'btn-gold' : 'btn-primary'}`}
                      disabled={state.gold < effectiveCost}
                      onClick={() =>
                        dispatch({ type: 'HIRE_CANDIDATE', candidateId: cand.id })
                      }
                      data-testid={`btn-hire-${cand.id}`}
                    >
                      จ้างเข้ากิลด์ ({effectiveCost === 0 ? 'ฟรี' : `${effectiveCost} ทอง`})
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="panel-block ornate-panel">
          <div className="panel-head">
            <h2>คลังฮีโร่ในกิลด์ (Roster)</h2>
            <span className="muted-tag">{livingRoster.length} คนพร้อมสู้</span>
          </div>

          <div className="roster-list">
            {livingRoster.map((hero) => {
              const inParty = state.partyIds.includes(hero.id);
              const cls = CLASSES[hero.primaryClassId];
              const rarityCfg = HERO_RARITIES[hero.rarity ?? 'common'];
              return (
                <div
                  key={hero.id}
                  className={`roster-row ${selectedHero?.id === hero.id ? 'is-selected' : ''}`}
                  onClick={() => setSelectedHeroId(hero.id)}
                >
                  <div className="roster-info">
                    <span className={`hero-rarity-badge hero-rarity-${hero.rarity ?? 'common'}`}>
                      {rarityCfg.label}
                    </span>
                    <strong>{hero.name}</strong>
                    <span style={{ color: cls.accentColor }}>{cls.name}</span>
                    <span className="muted-tag">LV.{hero.level}</span>
                    {hero.traits.map((tId) => (
                      <span
                        key={tId}
                        className={`trait-pill trait-pill-sm trait-${HERO_TRAITS[tId].polarity}`}
                      >
                        {HERO_TRAITS[tId].name}
                      </span>
                    ))}
                    {hero.skillPoints > 0 && (
                      <span className="sp-badge">+{hero.skillPoints} SP</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className={`btn btn-xs ${inParty ? 'btn-danger-ghost' : 'btn-primary'}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch({ type: 'TOGGLE_PARTY_MEMBER', heroId: hero.id });
                    }}
                    data-testid={`btn-toggle-party-${hero.id}`}
                  >
                    {inParty ? 'นำออกจากตี้' : 'ใส่เข้าตี้'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right column: Selected Hero Grimoire Sheet (Stats + Diamond Skill Tree / 3-Slot Gear) */}
      <div className="panel-column">
        {selectedHero ? (
          <div className="panel-block ornate-panel hero-inspector" data-testid="hero-inspector">
            {(() => {
              const stats = computeHeroStats(selectedHero);
              const cls = CLASSES[selectedHero.primaryClassId];
              const rarityCfg = HERO_RARITIES[selectedHero.rarity ?? 'common'];
              const equippableStash = state.stash.filter((item) =>
                canEquipItem(selectedHero.primaryClassId, item)
              );

              return (
                <>
                  <div className="inspector-head">
                    <div className="inspector-identity">
                      <div className="portrait-medallion">
                        <UnitSprite kind="hero" classId={selectedHero.primaryClassId} size={68} />
                      </div>
                      <div>
                        <div className="inspector-name-row">
                          <h2>
                            {selectedHero.name}{' '}
                            <span style={{ color: cls.accentColor }}>({cls.name})</span>
                          </h2>
                          <span
                            className={`hero-rarity-badge hero-rarity-${
                              selectedHero.rarity ?? 'common'
                            }`}
                          >
                            {rarityCfg.label}
                          </span>
                          <button
                            type="button"
                            className="btn btn-xs btn-secondary"
                            onClick={() => setModalHeroId(selectedHero.id)}
                            data-testid="btn-open-hero-sheet"
                          >
                            🔍 ดูข้อมูลตัวละคร
                          </button>
                        </div>
                        <p className="muted-text">{cls.role}</p>
                        <div className="exp-line">
                          <span>
                            LV.{selectedHero.level}
                            {selectedHero.level < MAX_HERO_LEVEL
                              ? ` · EXP ${selectedHero.exp}/${getExpToNextLevel(selectedHero.level)}`
                              : ' · MAX'}
                          </span>
                        </div>
                        <div className="trait-pills-row" data-testid="selected-hero-traits">
                          {selectedHero.traits.length === 0 ? (
                            <span className="muted-tag">ไม่มีนิสัยพิเศษ</span>
                          ) : (
                            selectedHero.traits.map((tId) => {
                              const trait = HERO_TRAITS[tId];
                              return (
                                <span key={tId} className={`trait-pill trait-${trait.polarity}`}>
                                  {trait.name}: {trait.summary}
                                </span>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="stats-summary-grid">
                      <div><span>MAX HP</span><strong>{stats.maxHp}</strong></div>
                      <div><span>DMG</span><strong>{stats.dmgMin}–{stats.dmgMax}</strong></div>
                      <div><span>PROT</span><strong>{stats.prot}%</strong></div>
                      <div><span>DODGE</span><strong>{stats.dodge}</strong></div>
                      <div><span>SPD</span><strong>{stats.speed}</strong></div>
                      <div><span>ACC / CRIT</span><strong>+{stats.accMod} / {stats.crit}%</strong></div>
                    </div>
                  </div>

                  {/* Inspector Sub-Tabs: Skill Constellation vs 3-Slot Equipment */}
                  <div className="inspector-subtabs">
                    <button
                      type="button"
                      className={`subtab-btn ${inspectorTab === 'skills' ? 'is-active' : ''}`}
                      onClick={() => setInspectorTab('skills')}
                      data-testid="subtab-skills"
                    >
                      ✦ ผังสกิลธาตุ (Skill Tree) {selectedHero.skillPoints > 0 ? `· +${selectedHero.skillPoints} SP` : ''}
                    </button>
                    <button
                      type="button"
                      className={`subtab-btn ${inspectorTab === 'gear' ? 'is-active' : ''}`}
                      onClick={() => setInspectorTab('gear')}
                      data-testid="subtab-gear"
                    >
                      ⚔ อุปกรณ์สวมใส่ 3 ช่อง {equippableStash.length > 0 ? `(${equippableStash.length} ในคลัง)` : ''}
                    </button>
                  </div>

                  {inspectorTab === 'skills' ? (
                    <SkillTreeView
                      hero={selectedHero}
                      onUpgradeSkill={(skillId) =>
                        dispatch({
                          type: 'UPGRADE_SKILL',
                          heroId: selectedHero.id,
                          skillId,
                        })
                      }
                    />
                  ) : (
                    <div className="sub-section" data-testid="hero-gear-section">
                      <h3>อุปกรณ์สวมใส่ 3 ช่อง (เริ่มต้นมีแค่อาวุธ — เกราะและประดับหาจากดันเจี้ยน)</h3>
                      <div className="equip-slots-grid">
                        {EQUIPMENT_SLOTS.map((slot) => {
                          const item = selectedHero.equipment[slot];
                          return (
                            <div key={slot} className="equip-slot-box">
                              <div className="equip-slot-label">{SLOT_LABELS[slot]}</div>
                              {item ? (
                                <ItemCard
                                  item={item}
                                  compact
                                  actions={
                                    <button
                                      type="button"
                                      className="btn btn-xs btn-ghost"
                                      onClick={() =>
                                        dispatch({
                                          type: 'UNEQUIP_ITEM',
                                          heroId: selectedHero.id,
                                          slot,
                                        })
                                      }
                                    >
                                      ถอดเก็บคลัง
                                    </button>
                                  }
                                />
                              ) : (
                                <div className="empty-slot-placeholder">ยังไม่ได้สวมใส่</div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {equippableStash.length > 0 && (
                        <div className="quick-equip-block">
                          <h4>สวมใส่จากคลังเมือง ({equippableStash.length} ชิ้นที่ใช้ได้)</h4>
                          <div className="stash-mini-grid">
                            {equippableStash.map((item) => (
                              <ItemCard
                                key={item.id}
                                item={item}
                                compact
                                actions={
                                  <button
                                    type="button"
                                    className="btn btn-xs btn-primary"
                                    onClick={() =>
                                      dispatch({
                                        type: 'EQUIP_ITEM',
                                        heroId: selectedHero.id,
                                        itemId: item.id,
                                      })
                                    }
                                    data-testid={`btn-equip-${item.id}`}
                                  >
                                    สวมใส่ให้ {selectedHero.name}
                                  </button>
                                }
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        ) : (
          <div className="panel-block ornate-panel empty-state">
            <p>ไม่มีฮีโร่ที่ยังมีชีวิต กรุณาจ้างฮีโร่มือใหม่ฟรีทางซ้ายมือ</p>
          </div>
        )}
      </div>

      {modalHeroId && (
        <HeroDetailModal heroId={modalHeroId} onClose={() => setModalHeroId(null)} />
      )}
    </div>
  );
};
