import React from 'react';
import { useGame } from '../../state/gameStore';

export const EventModal: React.FC = () => {
  const { state, dispatch } = useGame();
  const run = state.activeRun;
  const eventDef = run?.currentEvent;
  if (!run || !eventDef) return null;

  const livingClasses = new Set(
    run.partyHeroIds
      .filter((id) => !run.heroSnapshots[id]?.isDead)
      .map((id) => state.roster.find((h) => h.id === id)?.primaryClassId)
  );

  return (
    <section className="event-stage" data-testid="event-stage">
      <div className="event-card">
        <span className="event-eyebrow">อีเวนต์ภายในห้อง — ชั้นที่ {run.currentFloor}</span>
        <h2>{eventDef.title}</h2>
        <p className="event-description">{eventDef.description}</p>

        <div className="event-choices">
          {eventDef.choices.map((choice) => {
            const locked = Boolean(choice.requiresClass && !livingClasses.has(choice.requiresClass));
            return (
              <button
                key={choice.id}
                type="button"
                className="event-choice-btn"
                disabled={locked}
                onClick={() => dispatch({ type: 'EVENT_CHOOSE', choiceId: choice.id })}
                data-testid={`event-choice-${choice.id}`}
              >
                <strong>{choice.label}</strong>
                <span>
                  {locked ? 'ต้องมีอาชีพที่กำหนดในปาร์ตี้ที่ยังมีชีวิต' : choice.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
