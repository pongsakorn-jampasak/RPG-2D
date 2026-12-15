import React from 'react';
import { TopBar } from './components/common/TopBar';
import { DungeonScreen } from './components/dungeon/DungeonScreen';
import { TownScreen } from './components/town/TownScreen';
import { GameProvider, useGame } from './state/gameStore';

const GameShell: React.FC = () => {
  const { state } = useGame();

  return (
    <div className="app-shell">
      <TopBar />
      {state.activeRun ? <DungeonScreen /> : <TownScreen />}
    </div>
  );
};

export const App: React.FC = () => (
  <GameProvider>
    <GameShell />
  </GameProvider>
);

export default App;
