import { useState } from 'react';
import LandingPage from './components/LandingPage';
import GameBoard from './components/GameBoard';

export type GameMode = 'pvp' | 'pva' | 'ava';
export type AIDifficulty = 'easy' | 'medium' | 'hard';

export interface GameSettings {
  gameMode: GameMode;
  aiDifficulty?: AIDifficulty;
  ai1Difficulty?: AIDifficulty;
  ai2Difficulty?: AIDifficulty;
  gridSize: number;
  player1Name: string;
  player2Name: string;
  playerGoesFirst?: boolean;
}

export const getAIName = (difficulty: AIDifficulty): string => {
  const names = {
    easy: 'Earl',
    medium: 'Maurice',
    hard: 'Harry',
  };
  return names[difficulty];
};

export const getAINameWithDifficulty = (difficulty: AIDifficulty): string => {
  const labels = {
    easy: 'Earl (Easy)',
    medium: 'Maurice (Medium)',
    hard: 'Harry (Hard)',
  };
  return labels[difficulty];
};

function App() {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameSettings, setGameSettings] = useState<GameSettings>({
    gameMode: 'pvp',
    gridSize: 5,
    player1Name: 'Player 1',
    player2Name: 'Player 2',
  });

  const startGame = (settings: GameSettings) => {
    setGameSettings(settings);
    setGameStarted(true);
  };

  const backToMenu = () => {
    setGameStarted(false);
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {!gameStarted ? (
        <LandingPage onStartGame={startGame} />
      ) : (
        <GameBoard settings={gameSettings} onBackToMenu={backToMenu} />
      )}
    </div>
  );
}

export default App;
