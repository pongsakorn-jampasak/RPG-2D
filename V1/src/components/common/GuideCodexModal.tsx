import React, { useEffect, useMemo, useState } from 'react';
import {
  ELEMENTAL_COMBO_GUIDE,
  GUIDE_CATEGORIES,
  type GuideCategoryId,
} from '../../data/guideCodex';
import { useGame } from '../../state/gameStore';
import type { ElementAura } from '../../types/game';
import { ElementIcon } from '../visuals/Icons';

const AURA_TH_LABEL: Record<ElementAura, string> = {
  fire: 'ไฟ',
  water: 'น้ำ',
  ice: 'น้ำแข็ง',
  lightning: 'สายฟ้า',
};

export const GuideCodexModal: React.FC = () => {
  const { state, guideCategory, openGuide, closeGuide } = useGame();
  const [searchQuery, setSearchQuery] = useState('');

  // Reset search filter whenever modal opens or switches category so in-combat Combo Guide always shows combos immediately
  useEffect(() => {
    setSearchQuery('');
  }, [guideCategory]);

  useEffect(() => {
    if (!guideCategory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeGuide();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideCategory, closeGuide]);

  const activeEnemyAuras = useMemo(() => {
    const set = new Set<ElementAura>();
    const combat = state.activeRun?.combat;
    if (!combat) return set;
    for (const enemy of combat.enemies) {
      if (!enemy.isDead && enemy.aura?.element) {
        set.add(enemy.aura.element);
      }
    }
    return set;
  }, [state.activeRun?.combat]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return null;
    const matchingCombos = ELEMENTAL_COMBO_GUIDE.filter(
      (c) =>
        c.nameTh.toLowerCase().includes(trimmedQuery) ||
        c.nameEn.toLowerCase().includes(trimmedQuery) ||
        c.headline.toLowerCase().includes(trimmedQuery) ||
        c.playerEffect.toLowerCase().includes(trimmedQuery) ||
        c.bossOrExtraNote.toLowerCase().includes(trimmedQuery) ||
        c.keywords.some((k) => k.toLowerCase().includes(trimmedQuery))
    );

    const matchingEntries: { categoryId: GuideCategoryId; categoryLabel: string; entry: (typeof GUIDE_CATEGORIES)[number]['entries'][number] }[] = [];
    for (const cat of GUIDE_CATEGORIES) {
      for (const entry of cat.entries) {
        const hay = `${cat.label} ${entry.title} ${entry.body} ${(entry.bullets ?? []).join(' ')} ${entry.keywords.join(' ')}`.toLowerCase();
        if (hay.includes(trimmedQuery)) {
          matchingEntries.push({ categoryId: cat.id, categoryLabel: cat.label, entry });
        }
      }
    }
    return { matchingCombos, matchingEntries };
  }, [trimmedQuery]);

  if (!guideCategory) return null;

  const activeCat =
    GUIDE_CATEGORIES.find((c) => c.id === guideCategory) ?? GUIDE_CATEGORIES[0];
  const inCombat = Boolean(state.activeRun?.combat);

  return (
    <div
      className="codex-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="คู่มือและสารานุกรม Radiant Spire"
      onClick={closeGuide}
      data-testid="guide-codex-modal"
    >
      <div className="codex-shell" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <header className="codex-header">
          <div className="codex-title-group">
            <span className="codex-emblem" aria-hidden="true">
              📖
            </span>
            <div>
              <h2>คัมภีร์คู่มือนักผจญภัย (Radiant Codex)</h2>
              <span className="codex-subtitle">
                {inCombat
                  ? 'เปิดดูได้ทันทีระหว่างต่อสู้โดยไม่เสียเทิร์น · กด Esc เพื่อกลับสนามรบ'
                  : 'รวมข้อมูลสถานที่ในเมือง, ระบบอัปเวล, ตีบวก, ธาตุ, คอมโบธาตุ 6 คู่ และคลาสย่อย'}
              </span>
            </div>
          </div>

          <div className="codex-header-right">
            <div className="codex-search-wrap">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหา เช่น ละลาย, ตีบวก, วิหาร, คลาสย่อย..."
                className="codex-search-input"
                data-testid="codex-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="codex-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="ล้างคำค้นหา"
                >
                  ×
                </button>
              )}
            </div>
            <button
              type="button"
              className="sanctum-close-btn"
              onClick={closeGuide}
              aria-label="ปิดคู่มือ"
              data-testid="btn-close-codex"
            >
              ×
            </button>
          </div>
        </header>

        {/* Body: Left Category Nav + Right Reading Canvas */}
        <div className="codex-body">
          <nav className="codex-sidebar" aria-label="หมวดหมู่คู่มือ">
            {GUIDE_CATEGORIES.map((cat) => {
              const isActive = !trimmedQuery && cat.id === activeCat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`codex-nav-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    setSearchQuery('');
                    openGuide(cat.id);
                  }}
                  data-testid={`codex-cat-${cat.id}`}
                >
                  <span className="codex-nav-icon" aria-hidden="true">
                    {cat.icon}
                  </span>
                  <div className="codex-nav-text">
                    <strong>{cat.label}</strong>
                    <span>{cat.shortDesc}</span>
                  </div>
                </button>
              );
            })}
          </nav>

          <main className="codex-content" data-testid="codex-content">
            {searchResults ? (
              <div className="codex-search-results" data-testid="codex-search-results">
                <div className="codex-section-head">
                  <h3>
                    ผลการค้นหา "{searchQuery.trim()}" (
                    {searchResults.matchingCombos.length + searchResults.matchingEntries.length} รายการ)
                  </h3>
                </div>

                {searchResults.matchingCombos.length > 0 && (
                  <div className="codex-combo-grid">
                    {searchResults.matchingCombos.map((combo) => (
                      <article
                        key={combo.id}
                        className={`codex-combo-card combo-${combo.id}`}
                        data-testid={`codex-combo-${combo.id}`}
                      >
                        <div className="codex-combo-top">
                          <div className="codex-combo-pair">
                            <ElementIcon element={combo.elements[0]} size={18} />
                            <span>+</span>
                            <ElementIcon element={combo.elements[1]} size={18} />
                            <strong>
                              {combo.nameTh} ({combo.nameEn})
                            </strong>
                          </div>
                          <span className="codex-combo-tag">{combo.tag}</span>
                        </div>
                        <p className="codex-combo-headline">{combo.headline}</p>
                        <p className="codex-combo-desc">{combo.playerEffect}</p>
                        <p className="codex-combo-note">{combo.bossOrExtraNote}</p>
                      </article>
                    ))}
                  </div>
                )}

                {searchResults.matchingEntries.map((item, idx) => (
                  <article key={`${item.categoryId}_${idx}`} className="codex-card">
                    <div className="codex-card-head">
                      <h4>{item.entry.title}</h4>
                      <span className="codex-card-badge">{item.categoryLabel}</span>
                    </div>
                    <p>{item.entry.body}</p>
                    {item.entry.bullets && (
                      <ul className="codex-bullets">
                        {item.entry.bullets.map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}

                {searchResults.matchingCombos.length === 0 &&
                  searchResults.matchingEntries.length === 0 && (
                    <div className="codex-empty">
                      ไม่พบหัวข้อที่ตรงกับ "{searchQuery.trim()}" — ลองค้นด้วยคำสั้นๆ เช่น "ระเหย", "ตีบวก", "คลาสย่อย", หรือ "วิหาร"
                    </div>
                  )}
              </div>
            ) : (
              <>
                <div className="codex-section-head">
                  <h3>
                    {activeCat.icon} {activeCat.label}
                  </h3>
                  <p>{activeCat.shortDesc}</p>
                </div>

                {/* Live Battlefield Aura Indicator when inspecting Combos during combat */}
                {activeCat.id === 'combos' && inCombat && (
                  <div className="codex-live-banner" data-testid="codex-live-aura-banner">
                    <strong>สถานะออร่าบนศัตรูในสนามตอนนี้:</strong>
                    {activeEnemyAuras.size === 0 ? (
                      <span className="muted-tag">
                        ยังไม่มีออร่าธาตุบนศัตรู — ใช้สกิลไฟ / น้ำ / น้ำแข็ง / สายฟ้าเพื่อแปะออร่าเปิดคอมโบ!
                      </span>
                    ) : (
                      <div className="codex-live-aura-pills">
                        {Array.from(activeEnemyAuras).map((el) => (
                          <span key={el} className={`aura-pill aura-${el}`}>
                            <ElementIcon element={el} size={13} /> {AURA_TH_LABEL[el]}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Dedicated 6 Elemental Combo Cards */}
                {activeCat.id === 'combos' && (
                  <div className="codex-combo-grid" data-testid="codex-combo-grid">
                    {ELEMENTAL_COMBO_GUIDE.map((combo) => {
                      const canTriggerNow =
                        inCombat &&
                        (activeEnemyAuras.has(combo.elements[0]) ||
                          activeEnemyAuras.has(combo.elements[1]));
                      return (
                        <article
                          key={combo.id}
                          className={`codex-combo-card combo-${combo.id} ${
                            canTriggerNow ? 'is-live-ready' : ''
                          }`}
                          data-testid={`codex-combo-${combo.id}`}
                        >
                          <div className="codex-combo-top">
                            <div className="codex-combo-pair">
                              <ElementIcon element={combo.elements[0]} size={18} />
                              <span className="combo-plus">+</span>
                              <ElementIcon element={combo.elements[1]} size={18} />
                              <strong>
                                {combo.nameTh} ({combo.nameEn})
                              </strong>
                            </div>
                            <span className="codex-combo-tag">
                              {canTriggerNow ? '⚡ ปิดได้ตอนนี้!' : combo.tag}
                            </span>
                          </div>
                          <p className="codex-combo-headline">{combo.headline}</p>
                          <p className="codex-combo-desc">{combo.playerEffect}</p>
                          <p className="codex-combo-note">{combo.bossOrExtraNote}</p>
                        </article>
                      );
                    })}
                  </div>
                )}

                {/* Structured Guide Cards */}
                <div className="codex-card-list">
                  {activeCat.entries.map((entry, idx) => (
                    <article key={idx} className="codex-card">
                      <div className="codex-card-head">
                        <h4>{entry.title}</h4>
                        {entry.badge && <span className="codex-card-badge">{entry.badge}</span>}
                      </div>
                      <p>{entry.body}</p>
                      {entry.bullets && (
                        <ul className="codex-bullets">
                          {entry.bullets.map((b, bi) => (
                            <li key={bi}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </article>
                  ))}
                </div>
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
