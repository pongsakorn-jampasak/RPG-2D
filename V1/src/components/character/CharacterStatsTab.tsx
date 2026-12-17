import React, { useState } from 'react';
import { ASCENDANCIES } from '../../data/ascendancies';
import { CLASSES } from '../../data/classes';
import { HERO_BACKGROUNDS, HERO_TRAITS } from '../../data/traits';
import { computeHeroStats, getExpToNextLevel, MAX_HERO_LEVEL } from '../../engine/stats';
import type { ComputedStats, Hero } from '../../types/game';
import { CharacterModelStage } from './CharacterModelStage';

interface CharacterStatsTabProps {
  hero: Hero;
  canEditInTown: boolean;
  readOnly: boolean;
  onRename: (newName: string) => void;
  onDismiss: () => void;
}

type StatGuideKey =
  | 'maxHp'
  | 'atk'
  | 'prot'
  | 'speed'
  | 'dodge'
  | 'acc'
  | 'critRate'
  | 'critDmg'
  | 'fireDmgPct'
  | 'waterDmgPct'
  | 'healBonusPct'
  | 'fireRes'
  | 'waterRes'
  | 'iceRes'
  | 'lightningRes'
  | 'skillPoints';

interface StatEntry {
  key: StatGuideKey;
  label: string;
  valueText: string;
  tone?: 'default' | 'fire' | 'water' | 'heal' | 'gold' | 'loss';
  title: string;
  effect: string;
  formula: string;
}

function buildStatEntries(hero: Hero, stats: ComputedStats): StatEntry[] {
  return [
    {
      key: 'maxHp',
      label: 'พลังชีวิตสูงสุด (MAX HP)',
      valueText: `${stats.maxHp}`,
      title: 'พลังชีวิตสูงสุด (MAX HP)',
      effect:
        'กำหนดปริมาณความเสียหายที่รับได้ก่อนเข้าสู่สถานะ Death’s Door (เมื่อเหลือ 0 จะมีโอกาสต้านตาย 65% หากโดนโจมตีซ้ำ)',
      formula: `คำนวณจาก (HP พื้นฐาน × (1 + HP% ${stats.hpPctBonus >= 0 ? `+${stats.hpPctBonus}` : stats.hpPctBonus}%)) + Flat HP (${stats.hpFlatBonus >= 0 ? `+${stats.hpFlatBonus}` : stats.hpFlatBonus})`,
    },
    {
      key: 'atk',
      label: 'พลังโจมตี (ATK)',
      valueText: `${stats.atk}`,
      title: 'พลังโจมตีหลัก (ATK)',
      effect:
        'เป็นค่าตั้งต้นในการคำนวณความเสียหายของทุกสกิลโจมตี (กายภาพ/4 ธาตุ/แสง) รวมถึงปริมาณฮีลและดาเมจคอมโบธาตุ',
      formula: `คำนวณจาก (ATK พื้นฐาน + อาวุธหลัก) × (1 + ATK% ${stats.atkPctBonus >= 0 ? `+${stats.atkPctBonus}` : stats.atkPctBonus}%) + Substat ATK (+${stats.atkFlatBonus})`,
    },
    {
      key: 'prot',
      label: 'ลดความเสียหาย (PROT)',
      valueText: `${stats.prot}%`,
      title: 'เกราะลดความเสียหาย (PROT%)',
      effect:
        'หักลดความเสียหายที่ได้รับจากการโจมตีของศัตรูเป็นเปอร์เซ็นต์โดยตรง (เพดานปกติ 75%, ขยายเป็น 82% ด้วยโหนด Dreadnought)',
      formula: `ดาเมจที่รับจะถูกคูณด้วย (1 - ${stats.prot}%) หลังคำนวณค่าต้านธาตุ`,
    },
    {
      key: 'speed',
      label: 'ความเร็ว (SPD)',
      valueText: `${stats.speed}`,
      title: 'ความเร็ว (SPD)',
      effect:
        'กำหนดลำดับการออกเทิร์นในแต่ละรอบ (ยิ่งสูงยิ่งได้ออกแอ็กชันก่อนศัตรู) และถูกแปลงเป็นค่าหลบหลีก (DODGE%) อัตโนมัติ',
      formula: `SPD ปัจจุบัน ${stats.speed} → สร้างค่า DODGE ${stats.dodge}%`,
    },
    {
      key: 'dodge',
      label: 'หลบหลีก (DODGE)',
      valueText: `${stats.dodge}%`,
      title: 'โอกาสหลบหลีก (DODGE%)',
      effect:
        'หักลบความแม่นยำ (ACC) ของศัตรูเมื่อถูกเล็งโจมตี หากศัตรูตีพลาดจะไม่รับความเสียหายและไม่ติดออร่าธาตุ',
      formula: `คำนวณอัตโนมัติจากความเร็ว: SPD / (SPD + 90) × 100 (เพดานสูงสุด 55%)`,
    },
    {
      key: 'acc',
      label: 'ความแม่นยำ (ACC)',
      valueText: stats.acc >= 0 ? `+${stats.acc}%` : `${stats.acc}%`,
      title: 'ความแม่นยำ (ACC%)',
      effect:
        'บวกเพิ่มเข้ากับความแม่นยำพื้นฐานของสกิลเพื่อเอาชนะค่า DODGE ของศัตรู ลดโอกาสโจมตีพลาดในชั้นลึก',
      formula: `โอกาสโจมตีโดน = ความแม่นยำสกิล + (${stats.acc >= 0 ? `+${stats.acc}` : stats.acc}%) - DODGE เป้าหมาย`,
    },
    {
      key: 'critRate',
      label: 'โอกาสคริ (CRIT RATE)',
      valueText: `${stats.critRate}%`,
      tone: 'gold',
      title: 'โอกาสติดคริติคอล (CRIT RATE%)',
      effect:
        'โอกาสที่การโจมตีจะติดคริติคอล (บวกเพิ่มกับโบนัสคริประจำสกิลได้ สูงสุด 100%) เมื่อติดคริจะคูณดาเมจด้วย CRIT DMG%',
      formula: `พื้นฐาน 5% + โบนัสจากอุปกรณ์/นิสัย/คลาสย่อย → รวม ${stats.critRate}%`,
    },
    {
      key: 'critDmg',
      label: 'ความแรงคริ (CRIT DMG)',
      valueText: `${stats.critDmg}%`,
      tone: 'gold',
      title: 'ความแรงคริติคอล (CRIT DMG%)',
      effect:
        'ตัวคูณความเสียหายเมื่อโจมตีติดคริติคอล ไม่มีเพดานจำกัด ยิ่งสะสมสูงดาเมจคริติคอลและคอมโบระเหย/ละลายจะยิ่งรุนแรง',
      formula: `เมื่อติดคริ ดาเมจจะคูณ ×${(stats.critDmg / 100).toFixed(2)} (เริ่มต้น 150%)`,
    },
    {
      key: 'fireDmgPct',
      label: 'โบนัสธาตุไฟ',
      valueText: `+${stats.fireDmgPct}%`,
      tone: 'fire',
      title: 'โบนัสดาเมจธาตุไฟ (Fire DMG Bonus)',
      effect:
        'เพิ่มความเสียหายให้ทุกสกิลธาตุไฟเป็นเปอร์เซ็นต์ และคูณต่อยอดเมื่อปิดคอมโบระเหย (1.75×) หรือละลาย (2.00×)',
      formula: `สกิลธาตุไฟได้รับตัวคูณ ×${(1 + stats.fireDmgPct / 100).toFixed(2)}`,
    },
    {
      key: 'waterDmgPct',
      label: 'โบนัสธาตุน้ำ',
      valueText: `+${stats.waterDmgPct}%`,
      tone: 'water',
      title: 'โบนัสดาเมจธาตุน้ำ (Water DMG Bonus)',
      effect:
        'เพิ่มความเสียหายให้ทุกสกิลธาตุน้ำเป็นเปอร์เซ็นต์ และคูณต่อยอดเมื่อปิดคอมโบระเหย (1.75×)',
      formula: `สกิลธาตุน้ำได้รับตัวคูณ ×${(1 + stats.waterDmgPct / 100).toFixed(2)}`,
    },
    {
      key: 'healBonusPct',
      label: 'โบนัสการฮีล',
      valueText: `+${stats.healBonusPct}%`,
      tone: 'heal',
      title: 'โบนัสฟื้นฟู (Healing Bonus%)',
      effect:
        'เพิ่มปริมาณ HP ที่ฟื้นฟูจากสกิลฮีลทั้งหมด (และแปลงเป็นดาเมจแสง/สายฟ้าได้ด้วยโหนด Inquisitor!)',
      formula: `ปริมาณฮีลได้รับตัวคูณ ×${(1 + stats.healBonusPct / 100).toFixed(2)}`,
    },
    {
      key: 'fireRes',
      label: 'ต้านธาตุไฟ',
      valueText: `${stats.fireRes}%`,
      tone: stats.fireRes < 0 ? 'loss' : 'fire',
      title: 'ความต้านทานธาตุไฟ (Fire Res%)',
      effect: 'ลดความเสียหายจากสกิลธาตุไฟและสถานะเผาไหม้ของศัตรู',
      formula: 'คำนวณแบบขั้นบันได (Genshin Piecewise RES)',
    },
    {
      key: 'waterRes',
      label: 'ต้านธาตุน้ำ',
      valueText: `${stats.waterRes}%`,
      tone: stats.waterRes < 0 ? 'loss' : 'water',
      title: 'ความต้านทานธาตุน้ำ (Water Res%)',
      effect: 'ลดความเสียหายจากสกิลธาตุน้ำของศัตรู เสริมเพิ่มด้วยยาต้านธาตุได้',
      formula: 'คำนวณแบบขั้นบันได (Genshin Piecewise RES)',
    },
    {
      key: 'iceRes',
      label: 'ต้านน้ำแข็ง / สายฟ้า',
      valueText: `${stats.iceRes}% / ${stats.lightningRes}%`,
      tone: 'default',
      title: 'ความต้านทานน้ำแข็งและสายฟ้า (Ice / Lightning Res%)',
      effect: 'ลดความเสียหายจากสกิลและคอมโบธาตุน้ำแข็ง/สายฟ้า (ยาต้านธาตุในสนามรบช่วยเพิ่มทั้ง 4 ธาตุ +30%)',
      formula: `ต้านน้ำแข็ง ${stats.iceRes}% · ต้านสายฟ้า ${stats.lightningRes}%`,
    },
    {
      key: 'skillPoints',
      label: 'แต้มสกิล / คลาสย่อย',
      valueText: `${hero.skillPoints} SP · ${hero.ascendancyPoints ?? 0} ASC`,
      tone: hero.skillPoints > 0 || (hero.ascendancyPoints ?? 0) > 0 ? 'gold' : 'default',
      title: 'แต้มสกิล (SP) และแต้มคลาสย่อย (Ascendancy)',
      effect:
        'SP ใช้ปลดล็อก/อัปสกิลในหน้า [แผงสกิล] · แต้มคลาสย่อยได้รับทีละ +2 ที่ LV.5/9/13/17 ใช้ปลดล็อกโหนดเปลี่ยนเกมสไตล์ PoE ในหน้า [คลาสย่อย]',
      formula: `คงเหลือ ${hero.skillPoints} Base SP และ ${hero.ascendancyPoints ?? 0} Ascendancy SP`,
    },
  ];
}

export const CharacterStatsTab: React.FC<CharacterStatsTabProps> = ({
  hero,
  canEditInTown,
  readOnly,
  onRename,
  onDismiss,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(hero.name);
  const [confirmDismiss, setConfirmDismiss] = useState(false);
  const [selectedStatKey, setSelectedStatKey] = useState<StatGuideKey | null>(null);

  const stats = computeHeroStats(hero);
  const cls = CLASSES[hero.primaryClassId];
  const asc = hero.ascendancyId ? ASCENDANCIES[hero.ascendancyId] : null;
  const bgDef = HERO_BACKGROUNDS[hero.backgroundId] ?? HERO_BACKGROUNDS.wall_guard;
  const expNeeded = getExpToNextLevel(hero.level);
  const expPct =
    hero.level >= MAX_HERO_LEVEL
      ? 100
      : Math.min(100, Math.round((hero.exp / Math.max(1, expNeeded)) * 100));

  const positiveTraits = hero.traits
    .map((id) => HERO_TRAITS[id])
    .filter((t) => t && t.polarity === 'positive');
  const otherTraits = hero.traits
    .map((id) => HERO_TRAITS[id])
    .filter((t) => t && t.polarity !== 'positive');

  const statEntries = buildStatEntries(hero, stats);
  const activeGuide = statEntries.find((s) => s.key === selectedStatKey) ?? null;

  const handleSaveName = () => {
    if (nameDraft.trim()) {
      onRename(nameDraft.trim());
    }
    setEditingName(false);
  };

  return (
    <div className="sanctum-stats-layout" data-testid="char-page-stats">
      <div className="sanctum-stage-col">
        <CharacterModelStage hero={hero} layout="center" />
      </div>

      <div className="sanctum-dossier-col">
        <section className="dossier-identity">
          {editingName ? (
            <div className="rename-inline">
              <input
                type="text"
                value={nameDraft}
                maxLength={20}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName();
                  if (e.key === 'Escape') setEditingName(false);
                }}
                className="rename-input"
                data-testid="input-rename-hero"
                autoFocus
              />
              <button
                type="button"
                className="btn btn-xs btn-gold"
                onClick={handleSaveName}
                data-testid="btn-save-rename"
              >
                บันทึก
              </button>
              <button
                type="button"
                className="btn btn-xs btn-ghost"
                onClick={() => setEditingName(false)}
              >
                ยกเลิก
              </button>
            </div>
          ) : (
            <div className="dossier-name-row">
              <h2 className="dossier-hero-name" data-testid="sheet-hero-name">
                {hero.name}
              </h2>
              {!readOnly && (
                <button
                  type="button"
                  className="btn btn-xs btn-ghost"
                  onClick={() => {
                    setNameDraft(hero.name);
                    setEditingName(true);
                  }}
                  title="เปลี่ยนชื่อตัวละคร"
                  data-testid="btn-start-rename"
                >
                  เปลี่ยนชื่อ
                </button>
              )}
            </div>
          )}

          <div className="dossier-meta-badges">
            <span className="hero-bg-pill" title={bgDef.summary}>
              {bgDef.name}
            </span>
            <span className="dossier-class-name" style={{ color: cls.accentColor }}>
              {cls.name}
            </span>
            {asc && (
              <span
                className="dossier-asc-badge"
                style={{ borderColor: asc.accentColor, color: asc.accentColor }}
                data-testid="dossier-ascendancy-name"
              >
                ✦ {asc.name}
              </span>
            )}
            {hero.deathCount > 0 && (
              <span className="muted-tag">ฟื้นคืนชีพ {hero.deathCount} ครั้ง</span>
            )}
          </div>

          <div className="dossier-level-block" data-testid="dossier-level-block">
            <div className="dossier-level-row">
              <span className="dossier-lv-text">
                LV.<strong>{hero.level}</strong>
                <span className="dossier-lv-max"> / {MAX_HERO_LEVEL}</span>
              </span>
              <span className="dossier-exp-text">
                {hero.level >= MAX_HERO_LEVEL
                  ? 'EXP เต็มระดับสูงสุด'
                  : `EXP ${hero.exp} / ${expNeeded}`}
              </span>
            </div>
            <div className="dossier-exp-track" aria-hidden="true">
              <div className="dossier-exp-fill" style={{ width: `${expPct}%` }} />
            </div>
          </div>
        </section>

        <section className="dossier-section" data-testid="dossier-quirks-section">
          <div className="dossier-section-head">
            <h3>นิสัยและพฤติกรรม</h3>
          </div>
          {hero.traits.length === 0 ? (
            <p className="muted-tag">ไม่มีนิสัยเฉพาะตัว</p>
          ) : (
            <div className="dossier-quirk-list">
              {positiveTraits.map((t) => (
                <div key={t.id} className="dossier-quirk-item is-good">
                  <div className="dossier-quirk-top">
                    <strong>{t.name}</strong>
                    <span className="quirk-polarity-tag">ด้านดี</span>
                  </div>
                  <span className="dossier-quirk-desc">{t.summary}</span>
                </div>
              ))}
              {otherTraits.map((t) => (
                <div
                  key={t.id}
                  className={`dossier-quirk-item ${
                    t.polarity === 'negative' ? 'is-bad' : 'is-trade'
                  }`}
                >
                  <div className="dossier-quirk-top">
                    <strong>{t.name}</strong>
                    <span className="quirk-polarity-tag">
                      {t.polarity === 'negative' ? 'ด้านลบ' : 'แลกเปลี่ยน'}
                    </span>
                  </div>
                  <span className="dossier-quirk-desc">{t.summary}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dossier-section dossier-stats-section" data-testid="sheet-base-stats">
          <div className="dossier-section-head">
            <h3>ค่าสถานะและต้านทาน</h3>
            <span className="dossier-hint-tag">คลิกแต่ละค่าเพื่อดูคำอธิบาย</span>
          </div>

          {activeGuide && (
            <div
              className="stat-explanation-card"
              role="region"
              aria-live="polite"
              data-testid="stat-explanation-card"
            >
              <div className="stat-exp-head">
                <div>
                  <strong>{activeGuide.title}</strong>
                  <span className="stat-exp-val">{activeGuide.valueText}</span>
                </div>
                <button
                  type="button"
                  className="stat-exp-close"
                  onClick={() => setSelectedStatKey(null)}
                  aria-label="ปิดคำอธิบายค่าสถานะ"
                  data-testid="btn-close-stat-explanation"
                >
                  ×
                </button>
              </div>
              <p className="stat-exp-body">{activeGuide.effect}</p>
              <p className="stat-exp-formula">{activeGuide.formula}</p>
            </div>
          )}

          <div className="sanctum-stat-ledger">
            {statEntries.map((entry) => {
              const isSelected = selectedStatKey === entry.key;
              return (
                <button
                  key={entry.key}
                  type="button"
                  className={`ledger-stat-row ${isSelected ? 'is-selected' : ''} tone-${
                    entry.tone ?? 'default'
                  }`}
                  onClick={() =>
                    setSelectedStatKey((prev) => (prev === entry.key ? null : entry.key))
                  }
                  aria-expanded={isSelected}
                  data-testid={`stat-row-${entry.key}`}
                >
                  <span className="ledger-stat-label">
                    {entry.label}
                    <span className="ledger-info-dot" aria-hidden="true">
                      ?
                    </span>
                  </span>
                  <strong
                    className="ledger-stat-val"
                    data-testid={
                      entry.key === 'skillPoints' ? 'selected-hero-sp' : undefined
                    }
                  >
                    {entry.valueText}
                  </strong>
                </button>
              );
            })}
          </div>
        </section>

        {canEditInTown && (
          <footer className="dossier-footer-actions">
            {confirmDismiss ? (
              <div className="dismiss-confirm-row">
                <span className="muted-tag">ยืนยันไล่ออก? (อุปกรณ์จะคืนคลัง)</span>
                <button
                  type="button"
                  className="btn btn-xs btn-danger"
                  onClick={onDismiss}
                  data-testid="btn-confirm-dismiss"
                >
                  ยืนยัน
                </button>
                <button
                  type="button"
                  className="btn btn-xs btn-ghost"
                  onClick={() => setConfirmDismiss(false)}
                >
                  ยกเลิก
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-xs btn-danger-ghost"
                onClick={() => setConfirmDismiss(true)}
                data-testid="btn-dismiss-hero"
              >
                ไล่ออกจากกิลด์
              </button>
            )}
          </footer>
        )}
      </div>
    </div>
  );
};
