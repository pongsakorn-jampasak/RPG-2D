import React from 'react';
import { CLASSES } from '../../data/classes';
import { getResurrectionCost } from '../../engine/town';
import { useGame } from '../../state/gameStore';
import { UnitSprite } from '../visuals/UnitSprite';

export const TemplePanel: React.FC = () => {
  const { state, dispatch } = useGame();
  const deadHeroes = state.roster.filter((h) => h.status === 'dead_in_temple');

  return (
    <div className="temple-container">
      <div className="panel-block">
        <div className="panel-head">
          <h2>วิหารแห่งแสง — พิธีชุบชีวิต (Resurrection Temple)</h2>
          <span className="muted-tag">
            หยดน้ำตาฟีนิกซ์ที่มี: {state.phoenixTears} | ทองที่มี: {state.gold}
          </span>
        </div>

        <div className="temple-rules-banner">
          <p>
            • ชุบชีวิตได้เฉพาะฮีโร่ที่เสียชีวิต 1–3 คนและมีเพื่อนพาร่างกลับเมืองได้สำเร็จเท่านั้น
            (เมื่อชุบแล้ว <strong>เลเวล, EXP, สกิล และอุปกรณ์จะคงเดิม 100%</strong>)
          </p>
          <p>
            • <strong>คำเตือน:</strong> หากตายยกตี้ทั้ง 4 คน (Party Wipe) ตัวละครและของทั้งหมดจะสูญหายถาวรและไม่สามารถชุบชีวิตที่นี่ได้
          </p>
        </div>

        {deadHeroes.length === 0 ? (
          <div className="empty-state" data-testid="temple-empty">
            <p>ยังไม่มีฮีโร่รอการชุบชีวิตในวิหาร — ปาร์ตี้ของคุณยังคงปลอดภัยดี</p>
          </div>
        ) : (
          <div className="temple-list">
            {deadHeroes.map((hero) => {
              const cost = getResurrectionCost(hero);
              const canAfford =
                state.phoenixTears >= cost.phoenixTears && state.gold >= cost.gold;
              const cls = CLASSES[hero.primaryClassId];
              return (
                <div key={hero.id} className="temple-hero-card">
                  <div className="temple-hero-info">
                    <UnitSprite kind="hero" classId={hero.primaryClassId} isDead size={64} />
                    <div>
                      <h3>
                        {hero.name} <span style={{ color: cls.accentColor }}>({cls.name})</span>
                      </h3>
                      <p className="muted-text">
                        LV.{hero.level} · EXP {hero.exp} · เคยตายมาแล้ว {hero.deathCount} ครั้ง
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-gold"
                    disabled={!canAfford}
                    onClick={() => dispatch({ type: 'RESURRECT_HERO', heroId: hero.id })}
                    data-testid={`btn-resurrect-${hero.id}`}
                  >
                    ชุบชีวิต ({cost.phoenixTears} น้ำตาฟีนิกซ์ + {cost.gold} ทอง)
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
