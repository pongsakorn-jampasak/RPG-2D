import React from 'react';

export type TownLocation = 'hub' | 'guild' | 'forge' | 'temple' | 'dungeon_gate';

export interface LocationNavMeta {
  id: Exclude<TownLocation, 'hub'>;
  label: string;
  badge?: string | number | null;
  badgeTone?: 'gold' | 'danger' | 'info';
}

interface LocationSceneShellProps {
  location: Exclude<TownLocation, 'hub'>;
  title: string;
  bgImage: string;
  sceneTheme: 'guild' | 'forge' | 'temple' | 'dungeon';
  townNotice: string | null;
  onClearNotice: () => void;
  onBackToHub: () => void;
  onSwitchLocation: (loc: Exclude<TownLocation, 'hub'>) => void;
  navItems: LocationNavMeta[];
  children: React.ReactNode;
}

export const LocationSceneShell: React.FC<LocationSceneShellProps> = ({
  location,
  title,
  bgImage,
  sceneTheme,
  townNotice,
  onClearNotice,
  onBackToHub,
  onSwitchLocation,
  navItems,
  children,
}) => {
  return (
    <section
      className={`location-scene location-theme-${sceneTheme}`}
      data-testid={`location-scene-${location}`}
    >
      <div className="location-backdrop" aria-hidden="true">
        <img
          src={bgImage}
          alt={title}
          className="location-scene-bg pixel-art-img"
          data-testid={`scene-bg-${location}`}
        />
        <div className="location-backdrop-scrim" />
      </div>

      <div className="location-foreground">
        <header className="location-top-ribbon pixel-panel">
          <div className="location-ribbon-left">
            <button
              type="button"
              className="btn-pixel btn-pixel-back"
              onClick={onBackToHub}
              data-testid="btn-back-to-hub"
            >
              ◀ ลานเมือง
            </button>
            <h2 className="location-title">{title}</h2>
          </div>

          <nav className="location-quick-nav" aria-label="สลับสถานที่ในเมือง">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`btn-pixel-tab ${item.id === location ? 'is-active' : ''}`}
                onClick={() => onSwitchLocation(item.id)}
                data-testid={`tab-${item.id}`}
              >
                <span>{item.label}</span>
                {item.badge !== null && item.badge !== undefined && item.badge !== '' && (
                  <span className={`pixel-mini-badge tone-${item.badgeTone ?? 'gold'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </header>

        {townNotice && (
          <div className="town-notice pixel-notice" role="status" data-testid="town-notice">
            <span>{townNotice}</span>
            <button
              type="button"
              className="notice-close"
              onClick={onClearNotice}
              aria-label="ปิดข้อความแจ้งเตือน"
            >
              ×
            </button>
          </div>
        )}

        <div className="location-content-scroll">{children}</div>
      </div>
    </section>
  );
};
