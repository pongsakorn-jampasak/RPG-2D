import React, { useEffect, useState } from 'react';
import { ASCENDANCIES, ASCENDANCY_UNLOCK_LEVEL } from '../../data/ascendancies';
import { CLASSES } from '../../data/classes';
import { EQUIPMENT_SLOTS } from '../../data/items';
import { canEquipItem } from '../../engine/items';
import { useGame } from '../../state/gameStore';
import type { Hero } from '../../types/game';
import { CharacterAscendancyTab } from '../character/CharacterAscendancyTab';
import { CharacterEquipmentTab } from '../character/CharacterEquipmentTab';
import { CharacterSkillTreeTab } from '../character/CharacterSkillTreeTab';
import { CharacterStatsTab } from '../character/CharacterStatsTab';
import { UnitSprite } from '../visuals/UnitSprite';

export type CharacterTabId = 'stats' | 'equipment' | 'skills' | 'ascendancy';

interface HeroDetailModalProps {
  heroId: string;
  onClose: () => void;
  readOnly?: boolean;
  initialTab?: CharacterTabId;
}

const NAV_TABS: { id: CharacterTabId; label: string }[] = [
  { id: 'stats', label: 'ค่าสถานะ' },
  { id: 'equipment', label: 'อุปกรณ์' },
  { id: 'skills', label: 'แผงสกิล' },
  { id: 'ascendancy', label: 'คลาสย่อย' },
];

export const HeroDetailModal: React.FC<HeroDetailModalProps> = ({
  heroId,
  onClose,
  readOnly = false,
  initialTab = 'stats',
}) => {
  const { state, dispatch } = useGame();
  const [activeHeroId, setActiveHeroId] = useState<string>(heroId);
  const [activeTab, setActiveTab] = useState<CharacterTabId>(initialTab);

  useEffect(() => {
    setActiveHeroId(heroId);
  }, [heroId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const livingHeroes = state.roster.filter((h) => h.status === 'alive');
  const hero: Hero | undefined =
    state.roster.find((h) => h.id === activeHeroId) ??
    state.roster.find((h) => h.id === heroId);

  if (!hero) return null;

  const cls = CLASSES[hero.primaryClassId];
  const asc = hero.ascendancyId ? ASCENDANCIES[hero.ascendancyId] : null;
  const canEditInTown = !readOnly && !state.activeRun && hero.status === 'alive';

  const equippableEmptySlots = canEditInTown
    ? EQUIPMENT_SLOTS.filter(
        (slot) =>
          !hero.equipment[slot] &&
          state.stash.some((item) => item.slot === slot && canEquipItem(hero.primaryClassId, item))
      ).length
    : 0;

  const ascBadge = canEditInTown
    ? !hero.ascendancyId && hero.level >= ASCENDANCY_UNLOCK_LEVEL
      ? 'เลือก!'
      : hero.ascendancyId && (hero.ascendancyPoints ?? 0) > 0
        ? `+${hero.ascendancyPoints}`
        : null
    : null;

  const handleDismiss = () => {
    dispatch({ type: 'DISMISS_HERO', heroId: hero.id });
    onClose();
  };

  return (
    <div
      className="sanctum-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`หน้าจัดการตัวละคร ${hero.name}`}
      onClick={onClose}
      data-testid="hero-detail-modal"
    >
      <div className="sanctum-shell" onClick={(e) => e.stopPropagation()}>
        <header className="sanctum-topbar">
          <div className="sanctum-topbar-left">
            <span
              className="sanctum-class-gem"
              style={{ borderColor: asc?.accentColor ?? cls.accentColor, color: asc?.accentColor ?? cls.accentColor }}
              aria-hidden="true"
            >
              ✦
            </span>
            <div className="sanctum-topbar-title">
              <strong>{hero.name}</strong>
              <span>
                {cls.name}
                {asc ? ` · ${asc.name}` : ''} · LV.{hero.level}
              </span>
            </div>
          </div>

          {livingHeroes.length > 1 && (
            <nav className="sanctum-hero-switcher" aria-label="สลับตัวละคร">
              {livingHeroes.map((h) => {
                const isCurrent = h.id === hero.id;
                const hasSp =
                  !readOnly &&
                  (h.skillPoints > 0 ||
                    (h.level >= ASCENDANCY_UNLOCK_LEVEL &&
                      (!h.ascendancyId || (h.ascendancyPoints ?? 0) > 0)));
                return (
                  <button
                    key={h.id}
                    type="button"
                    className={`switcher-avatar-btn ${isCurrent ? 'is-active' : ''}`}
                    onClick={() => setActiveHeroId(h.id)}
                    title={`${h.name} (LV.${h.level})`}
                    data-testid={`char-switcher-${h.id}`}
                  >
                    <UnitSprite kind="hero" classId={h.primaryClassId} size={30} />
                    {hasSp && <span className="switcher-sp-dot" aria-hidden="true" />}
                  </button>
                );
              })}
            </nav>
          )}

          <div className="sanctum-topbar-right">
            {activeTab === 'equipment' && (
              <div className="sanctum-res-readout" data-testid="sanctum-equip-resources">
                <span>
                  ทอง <strong>{state.gold}</strong>
                </span>
                <span>
                  หินตีบวก <strong>{state.shards}</strong>
                </span>
              </div>
            )}
            <button
              type="button"
              className="sanctum-close-btn"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              data-testid="btn-close-hero-sheet"
            >
              ×
            </button>
          </div>
        </header>

        {state.townNotice && !readOnly && (
          <div className="sanctum-inline-notice" role="status" data-testid="sanctum-notice">
            <span>{state.townNotice}</span>
            <button
              type="button"
              className="notice-close"
              onClick={() => dispatch({ type: 'CLEAR_NOTICE' })}
              aria-label="ปิดการแจ้งเตือน"
            >
              ×
            </button>
          </div>
        )}

        <div className="sanctum-body">
          <nav className="sanctum-left-nav" aria-label="เมนูตัวละคร">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const badge =
                tab.id === 'skills' && canEditInTown && hero.skillPoints > 0
                  ? `+${hero.skillPoints}`
                  : tab.id === 'equipment' && equippableEmptySlots > 0
                    ? `${equippableEmptySlots}`
                    : tab.id === 'ascendancy'
                      ? ascBadge
                      : null;

              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`sanctum-nav-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  data-testid={`tab-char-${tab.id}`}
                >
                  <span className="sanctum-nav-diamond" aria-hidden="true">
                    {isActive ? '◆' : '◇'}
                  </span>
                  <span className="sanctum-nav-label">{tab.label}</span>
                  {badge && (
                    <span
                      className={`sanctum-nav-badge ${
                        tab.id === 'equipment' ? 'tone-azure' : 'tone-gold'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="sanctum-page-viewport">
            {activeTab === 'stats' && (
              <CharacterStatsTab
                hero={hero}
                canEditInTown={canEditInTown}
                readOnly={readOnly}
                onRename={(newName) =>
                  dispatch({ type: 'RENAME_HERO', heroId: hero.id, newName })
                }
                onDismiss={handleDismiss}
              />
            )}

            {activeTab === 'equipment' && (
              <CharacterEquipmentTab hero={hero} canEditInTown={canEditInTown} />
            )}

            {activeTab === 'skills' && (
              <CharacterSkillTreeTab
                hero={hero}
                canEditInTown={canEditInTown}
                onUpgradeSkill={(skillId) =>
                  dispatch({ type: 'UPGRADE_SKILL', heroId: hero.id, skillId })
                }
                onToggleEquipSkill={(skillId) =>
                  dispatch({ type: 'TOGGLE_EQUIP_SKILL', heroId: hero.id, skillId })
                }
              />
            )}

            {activeTab === 'ascendancy' && (
              <CharacterAscendancyTab
                hero={hero}
                canEditInTown={canEditInTown}
                onChooseAscendancy={(ascendancyId) =>
                  dispatch({ type: 'CHOOSE_ASCENDANCY', heroId: hero.id, ascendancyId })
                }
                onUnlockNode={(nodeId) =>
                  dispatch({ type: 'UNLOCK_ASCENDANCY_NODE', heroId: hero.id, nodeId })
                }
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
