import React from 'react';
import { GuideCodexModal } from './components/common/GuideCodexModal';
import { TopBar } from './components/common/TopBar';
import { DungeonScreen } from './components/dungeon/DungeonScreen';
import { TownScreen } from './components/town/TownScreen';
import { GameProvider, useGame } from './state/gameStore';

const GameShell: React.FC = () => {
  const { state, townResetEpoch } = useGame();

  return (
    <div className="app-shell">
      <TopBar />
      {state.activeRun ? <DungeonScreen /> : <TownScreen key={townResetEpoch} />}
      <GuideCodexModal />
    </div>
  );
};

export const App: React.FC = () => (
  <GameProvider>
    <GameShell />
  </GameProvider>
);

export default App;
