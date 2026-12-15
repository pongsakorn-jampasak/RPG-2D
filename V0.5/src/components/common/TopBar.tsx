import React, { useRef } from 'react';
import { exportSaveJson } from '../../engine/storage';
import { useGame } from '../../state/gameStore';

export const TopBar: React.FC = () => {
  const { state, dispatch } = useGame();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    const json = exportSaveJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'radiant-spire-v05-save.json';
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
    <header className="top-bar">
      <div className="top-bar-brand">
        <span className="brand-crest">✦</span>
        <div>
          <h1 className="brand-title">Radiant Spire</h1>
          <span className="brand-sub">
            V0.5 PC Prototype | Checkpoint สูงสุด: ชั้น {state.unlockedCheckpoint}
            {state.demoCleared ? ' (พิชิตชั้น 10 แล้ว!)' : ''}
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
        <div className="res-pill" title="โพชันฟื้นฟูในคลังเมือง">
          <span className="res-label">โพชัน</span>
          <strong data-testid="res-potions">{state.potionsOwned}</strong>
        </div>
      </div>

      <div className="top-bar-actions">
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
  );
};
