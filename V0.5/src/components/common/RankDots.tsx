import React from 'react';
import type { SkillDef } from '../../types/game';

interface RankDotsProps {
  skill: SkillDef;
  compact?: boolean;
}

/**
 * Darkest Dungeon-style Rank Dots:
 * Hero Launch Ranks are shown left-to-right as 4, 3, 2, 1 (frontline on the right, matching battle stage).
 * Enemy Target Ranks are shown left-to-right as 1, 2, 3, 4 (frontline on the left, matching battle stage).
 */
export const RankDots: React.FC<RankDotsProps> = ({ skill, compact }) => {
  const heroOrder = [4, 3, 2, 1];
  const enemyOrder = [1, 2, 3, 4];
  const isAllyTarget =
    skill.targetScope === 'self' ||
    skill.targetScope === 'ally_single' ||
    skill.targetScope === 'ally_all';
  const targetRanks = skill.targetRanks ?? [1, 2, 3, 4];

  return (
    <div className={`rank-dots-bar ${compact ? 'is-compact' : ''}`}>
      <div className="rank-dot-group" title={`ตำแหน่งยืนที่ใช้ได้: Rank ${skill.launchRanks.join(', ')}`}>
        <span className="rank-dot-label">ยืน</span>
        <div className="dots-row">
          {heroOrder.map((r) => (
            <span
              key={`l_${r}`}
              className={`rank-dot ${skill.launchRanks.includes(r) ? 'is-launch' : ''}`}
            />
          ))}
        </div>
      </div>

      <span className="rank-dot-sep">→</span>

      <div
        className="rank-dot-group"
        title={
          isAllyTarget
            ? skill.targetScope === 'self'
              ? 'เป้าหมาย: ตนเอง'
              : skill.targetScope === 'ally_all'
                ? 'เป้าหมาย: เพื่อนทั้งทีม'
                : 'เป้าหมาย: เพื่อน 1 คน'
            : `เป้าหมายศัตรู: Rank ${targetRanks.join(', ')}`
        }
      >
        <span className="rank-dot-label">{isAllyTarget ? 'ทีม' : 'เป้า'}</span>
        {isAllyTarget ? (
          <span className="ally-target-badge">
            {skill.targetScope === 'self'
              ? 'ตนเอง'
              : skill.targetScope === 'ally_all'
                ? 'ทั้งทีม'
                : 'เพื่อน 1'}
          </span>
        ) : (
          <div className="dots-row">
            {enemyOrder.map((r) => (
              <span
                key={`t_${r}`}
                className={`rank-dot ${targetRanks.includes(r) ? 'is-target' : ''} ${
                  skill.targetScope === 'enemy_all' ||
                  skill.targetScope === 'enemy_pair' ||
                  skill.targetScope === 'enemy_back3'
                    ? 'is-aoe'
                    : ''
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
