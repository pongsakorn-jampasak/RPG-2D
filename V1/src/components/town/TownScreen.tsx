import React, { useEffect, useState } from 'react';
import { useGame } from '../../state/gameStore';
import { HeroDetailModal } from '../common/HeroDetailModal';
import { DungeonGatePanel } from './DungeonGatePanel';
import { ForgeShopPanel } from './ForgeShopPanel';
import { GuildPanel } from './GuildPanel';
import {
  LocationSceneShell,
  type LocationNavMeta,
  type TownLocation,
} from './LocationSceneShell';
import { PersistentRosterRail } from './PersistentRosterRail';
import { TemplePanel } from './TemplePanel';
import { TownHubView } from './TownHubView';

const LOCATION_META: Record<
  Exclude<TownLocation, 'hub'>,
  {
    title: string;
    bgImage: string;
    sceneTheme: 'guild' | 'forge' | 'temple' | 'dungeon';
  }
> = {
  guild: {
    title: 'สมาคมนักผจญภัย',
    bgImage: './assets/pixel/guild-interior.png',
    sceneTheme: 'guild',
  },
  forge: {
    title: 'ร้านค้าอุปกรณ์และเวชภัณฑ์',
    bgImage: './assets/pixel/forge-interior.png',
    sceneTheme: 'forge',
  },
  temple: {
    title: 'วิหารแห่งแสง',
    bgImage: './assets/pixel/temple-interior.png',
    sceneTheme: 'temple',
  },
  dungeon_gate: {
    title: 'ทางเข้าดันเจี้ยน',
    bgImage: './assets/pixel/dungeon-gate.png',
    sceneTheme: 'dungeon',
  },
};

export const TownScreen: React.FC = () => {
  const { state, dispatch } = useGame();
  const [activeLocation, setActiveLocation] = useState<TownLocation>('hub');
  const [draggingHeroId, setDraggingHeroId] = useState<string | null>(null);
  const [modalHeroId, setModalHeroId] = useState<string | null>(null);

  useEffect(() => {
    if (activeLocation === 'hub') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[data-testid="hero-detail-modal"]')) return;
      setActiveLocation('hub');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLocation]);

  const livingHeroes = state.roster.filter((h) => h.status === 'alive');
  const deadInTempleCount = state.roster.filter((h) => h.status === 'dead_in_temple').length;
  const partyLivingCount = state.partyIds.filter((id) =>
    livingHeroes.some((h) => h.id === id)
  ).length;

  const navItems: LocationNavMeta[] = [
    {
      id: 'guild',
      label: 'กิลด์',
      badge: state.recruitBoard.length > 0 ? state.recruitBoard.length : null,
      badgeTone: 'gold',
    },
    {
      id: 'forge',
      label: 'ร้านค้า',
      badge: state.forgeShop.length > 0 ? state.forgeShop.length : null,
      badgeTone: 'info',
    },
    {
      id: 'temple',
      label: 'วิหาร',
      badge: deadInTempleCount > 0 ? deadInTempleCount : null,
      badgeTone: 'danger',
    },
    {
      id: 'dungeon_gate',
      label: 'ดันเจี้ยน',
      badge: `${partyLivingCount}/4`,
      badgeTone: 'info',
    },
  ];

  const handleRailHeroClick = (heroId: string, isDead: boolean) => {
    if (isDead) {
      setActiveLocation('temple');
      return;
    }
    setModalHeroId(heroId);
  };

  return (
    <main className="town-shell-grid">
      <div className="town-main-stage">
        {activeLocation === 'hub' ? (
          <TownHubView onSelectLocation={(loc) => setActiveLocation(loc)} />
        ) : (
          <LocationSceneShell
            location={activeLocation}
            title={LOCATION_META[activeLocation].title}
            bgImage={LOCATION_META[activeLocation].bgImage}
            sceneTheme={LOCATION_META[activeLocation].sceneTheme}
            townNotice={state.townNotice}
            onClearNotice={() => dispatch({ type: 'CLEAR_NOTICE' })}
            onBackToHub={() => setActiveLocation('hub')}
            onSwitchLocation={(loc) => setActiveLocation(loc)}
            navItems={navItems}
          >
            {activeLocation === 'guild' && <GuildPanel />}
            {activeLocation === 'forge' && <ForgeShopPanel />}
            {activeLocation === 'temple' && (
              <TemplePanel draggingHeroId={draggingHeroId} />
            )}
            {activeLocation === 'dungeon_gate' && (
              <DungeonGatePanel
                draggingHeroId={draggingHeroId}
                onSwitchLocation={(loc) => setActiveLocation(loc)}
                onInspectHero={(heroId) => setModalHeroId(heroId)}
              />
            )}
          </LocationSceneShell>
        )}
      </div>

      <PersistentRosterRail
        activeLocation={activeLocation}
        draggingHeroId={draggingHeroId}
        onDragStartHero={(id) => setDraggingHeroId(id)}
        onDragEndHero={() => setDraggingHeroId(null)}
        onClickHero={handleRailHeroClick}
        onOpenGuildRecruit={() => setActiveLocation('guild')}
      />

      {modalHeroId && (
        <HeroDetailModal heroId={modalHeroId} onClose={() => setModalHeroId(null)} />
      )}
    </main>
  );
};
