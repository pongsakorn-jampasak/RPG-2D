import React, { useState } from 'react';
import { CLASS_ORDER, CLASSES } from '../../data/classes';
import { HERO_BACKGROUNDS, HERO_TRAITS } from '../../data/traits';
import { needsEmergencyFreeRecruit, RECRUIT_REFRESH_COST } from '../../engine/town';
import { useGame } from '../../state/gameStore';
import { UnitSprite } from '../visuals/UnitSprite';

export const GuildPanel: React.FC = () => {
  const { state, dispatch } = useGame();
  const [expandedCandidateId, setExpandedCandidateId] = useState<string | null>(null);
  const isEmergency = needsEmergencyFreeRecruit(state);

  return (
    <div className="minimal-building-wrap" data-testid="guild-panel">
      <div className="minimal-window pixel-panel guild-window">
        <div className="minimal-window-bar">
          <div className="minimal-tab-group">
            <span className="guild-recruit-heading">
              ⚑ รับสมัครนักผจญภัย ({state.recruitBoard.length})
            </span>
            {isEmergency && <span className="pixel-mini-badge tone-gold">จ้างฟรีฉุกเฉิน</span>}
          </div>

          <button
            type="button"
            className="btn-pixel btn-pixel-ghost btn-compact"
            disabled={state.gold < RECRUIT_REFRESH_COST}
            onClick={() => dispatch({ type: 'REFRESH_RECRUIT_BOARD' })}
            data-testid="btn-refresh-board"
          >
            รีเฟรช ({RECRUIT_REFRESH_COST}G)
          </button>
        </div>

        {/* Pure Stage Coach Style Clean Vertical Recruit List */}
        <div className="stagecoach-body" data-testid="recruit-board">
          {isEmergency && (
            <div className="emergency-recruit-bar" data-testid="emergency-recruit-bar">
              <span>จ้างมือใหม่ฟรี (กันเกมตัน):</span>
              <div className="recruit-row-inline">
                {CLASS_ORDER.map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    className="btn-pixel btn-pixel-primary btn-compact"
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
            <div className="minimal-empty-line">
              จ้างครบแล้ว — กดรีเฟรชเพื่อเรียกผู้สมัครชุดใหม่
            </div>
          ) : (
            <div className="stagecoach-list">
              {state.recruitBoard.map((cand) => {
                const cls = CLASSES[cand.classId];
                const bgDef = HERO_BACKGROUNDS[cand.backgroundId] ?? HERO_BACKGROUNDS.wall_guard;
                const effectiveCost = isEmergency ? 0 : cand.cost;
                const isExpanded = expandedCandidateId === cand.id;
                return (
                  <div
                    key={cand.id}
                    className="stagecoach-row"
                    data-testid={`recruit-card-${cand.id}`}
                  >
                    <button
                      type="button"
                      className="stagecoach-row-main"
                      onClick={() =>
                        setExpandedCandidateId(isExpanded ? null : cand.id)
                      }
                    >
                      <div className="rail-avatar-frame">
                        <UnitSprite kind="hero" classId={cand.classId} size={42} />
                      </div>
                      <div className="stagecoach-identity">
                        <div className="stagecoach-name-line">
                          <strong>{cand.name}</strong>
                          <span style={{ color: cls.accentColor }}>{cls.name}</span>
                          <span className="hero-bg-pill" title={bgDef.summary}>
                            {bgDef.name}
                          </span>
                        </div>
                        {isExpanded ? (
                          <div className="stagecoach-traits-expanded">
                            <span className="trait-pill trait-positive">
                              ปูมหลัง: {bgDef.summary}
                            </span>
                            {cand.traits.map((tId) => (
                              <span
                                key={tId}
                                className={`trait-pill trait-${HERO_TRAITS[tId].polarity}`}
                              >
                                {HERO_TRAITS[tId].name}: {HERO_TRAITS[tId].summary}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="stagecoach-sub-hint">
                            {bgDef.summary} · {cand.traits.map((tId) => HERO_TRAITS[tId].name).join(' · ')}
                          </span>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      className="btn-pixel btn-compact btn-pixel-primary"
                      disabled={state.gold < effectiveCost}
                      onClick={() =>
                        dispatch({ type: 'HIRE_CANDIDATE', candidateId: cand.id })
                      }
                      data-testid={`btn-hire-${cand.id}`}
                    >
                      จ้าง ({effectiveCost === 0 ? 'ฟรี' : `${effectiveCost}G`})
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
