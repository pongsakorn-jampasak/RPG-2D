import React, { useRef } from 'react';
import { exportSaveJson } from '../../engine/storage';
import { useGame } from '../../state/gameStore';

export const TopBar: React.FC = () => {
  const {
    state,
    dispatch,
    openGuide,
    isMuted,
    toggleMute,
    isBgmEnabled,
    toggleBgm,
    saveWarning,
    dismissSaveWarning,
  } = useGame();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    const json = exportSaveJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'radiant-spire-v1-save.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      dispatch({ type: 'IMPORT_SAVE', rawJson: content });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const inDungeon = Boolean(state.activeRun);

  return (
    <>
    <header className="top-bar">
      <div className="top-bar-brand">
        <span className="brand-crest">✦</span>
        <div>
          <h1 className="brand-title">Radiant Spire</h1>
          <span className="brand-sub">
            V2.0 (6 อาชีพ · ชั้น 1–100 · 7 บาป) | สูงสุด: ชั้น {state.highestFloorCleared}/100 · Checkpoint: ชั้น {state.unlockedCheckpoint}
            {state.v2Cleared
              ? ' 👑 พิชิตลูซิเฟอร์ชั้น 100 แล้ว!'
              : state.v1Cleared
                ? ' 🏆 พิชิตแมมมอนชั้น 50 แล้ว!'
                : ''}
          </span>
        </div>
      </div>

      <div className="resource-strip" data-testid="resource-strip">
        <div className="res-pill" title="ทอง (Gold)">
          <span className="res-label">ทอง</span>
          <strong data-testid="res-gold">{state.gold}</strong>
        </div>
        <div className="res-pill" title="หินตีบวก (Upgrade Shards)">
          <span className="res-label">หินตีบวก</span>
          <strong data-testid="res-shards">{state.shards}</strong>
        </div>
        <div className="res-pill res-pill-rare" title="หยดน้ำตาฟีนิกซ์ (ใช้ชุบชีวิต)">
          <span className="res-label">หยดน้ำตาฟีนิกซ์</span>
          <strong data-testid="res-tears">{state.phoenixTears}</strong>
        </div>
        <div className="res-pill" title="ยาฮีลในคลังเมือง (ฟื้นฟู 45% HP)">
          <span className="res-label">ยาฮีล</span>
          <strong data-testid="res-potions">{state.potionsOwned}</strong>
        </div>
        <div className="res-pill" title="ยาต้านธาตุในคลังเมือง (+30% ต้าน 4 ธาตุทั้งทีม)">
          <span className="res-label">ยาต้านธาตุ</span>
          <strong data-testid="res-resist-potions">{state.resistPotionsOwned ?? 0}</strong>
        </div>
      </div>

      <div className="top-bar-actions">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={toggleMute}
          data-testid="btn-toggle-mute"
          title={isMuted ? 'เปิดเสียงเอฟเฟกต์ (SFX)' : 'ปิดเสียงเอฟเฟกต์ (SFX)'}
        >
          {isMuted ? '🔇 SFX' : '🔊 SFX'}
        </button>
        <button
          type="button"
          className={`btn btn-sm ${isBgmEnabled && !isMuted ? 'btn-secondary' : 'btn-ghost'}`}
          onClick={toggleBgm}
          data-testid="btn-toggle-bgm"
          title={isBgmEnabled ? 'ปิดเพลงประกอบ (BGM)' : 'เปิดเพลงประกอบ (BGM)'}
        >
          {isBgmEnabled && !isMuted ? '🎵 BGM' : '🎵 ปิด BGM'}
        </button>
        <button
          type="button"
          className="btn btn-gold btn-sm codex-open-btn"
          onClick={() => openGuide(inDungeon ? 'combos' : 'town')}
          data-testid="btn-open-codex"
          title="เปิดคัมภีร์คู่มือเกม (สถานที่ในเมือง, อัปเวล, ตีบวก, ธาตุ, คอมโบธาตุ, คลาสย่อย)"
        >
          📖 คู่มือเกม
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleExport}>
          Export เซฟ
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => fileInputRef.current?.click()}
          data-testid="btn-import-save"
        >
          Import เซฟ
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          data-testid="input-import-save"
          onChange={handleImportFile}
        />
        {!inDungeon && (
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm"
            onClick={() => dispatch({ type: 'RESET_NEW_GAME' })}
            data-testid="btn-reset-game"
          >
            เริ่มเกมใหม่
          </button>
        )}
      </div>
    </header>
    {saveWarning && (
      <div className="save-warning-bar" role="alert" data-testid="save-warning-banner">
        <span>⚠️ {saveWarning}</span>
        <div className="save-warning-actions">
          <button type="button" className="btn btn-gold btn-xs" onClick={handleExport}>
            Export เซฟสำรอง
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={dismissSaveWarning}
            aria-label="ปิดคำเตือนเซฟ"
          >
            ✕
          </button>
        </div>
      </div>
    )}
    </>
  );
};
