import { useState, useEffect } from 'react';
import LandingPage from './components/LandingPage';
import GameBoard from './components/GameBoard';
import { GameState } from './utils/gameLogic';
import { loadActiveSession, clearCurrentSession, startNewSession } from './utils/gameSession';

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
  const [restoredGameState, setRestoredGameState] = useState<GameState | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [savedSession, setSavedSession] = useState<{ settings: GameSettings; state: GameState } | null>(null);

  useEffect(() => {
    const checkForSavedSession = async () => {
      const session = await loadActiveSession();
      if (session && !session.state.gameOver) {
        setSavedSession(session);
        setShowResumePrompt(true);
      }
      setIsLoading(false);
    };
    checkForSavedSession();
  }, []);

  const handleResumeGame = () => {
    if (savedSession) {
      setGameSettings(savedSession.settings);
      setRestoredGameState(savedSession.state);
      setGameStarted(true);
      setShowResumePrompt(false);
      setSavedSession(null);
    }
  };

  const handleStartFresh = async () => {
    await clearCurrentSession();
    setShowResumePrompt(false);
    setSavedSession(null);
  };

  const startGame = (settings: GameSettings) => {
    startNewSession();
    setGameSettings(settings);
    setRestoredGameState(undefined);
    setGameStarted(true);
  };

  const backToMenu = async () => {
    await clearCurrentSession();
    setRestoredGameState(undefined);
    setGameStarted(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-cyan-400 text-xl pixel-text">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {showResumePrompt && savedSession && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="arcade-screen rounded-3xl p-8 max-w-md w-full border-4 border-cyan-500/40">
            <h2 className="text-2xl font-bold mb-4 pixel-text glow-text-cyan text-center">
              RESUME GAME?
            </h2>
            <p className="text-gray-300 mb-6 text-center text-sm">
              You have an unfinished game in progress.
            </p>
            <div className="bg-gray-900/70 rounded-xl p-4 mb-6 border-2 border-cyan-400/20">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-orange-400 pixel-text">{savedSession.settings.player1Name}</span>
                <span className="text-orange-500 font-bold">{savedSession.state.player1Score}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-cyan-400 pixel-text">{savedSession.settings.player2Name}</span>
                <span className="text-cyan-500 font-bold">{savedSession.state.player2Score}</span>
              </div>
            </div>
            <div className="flex gap-4">
              <button
                onClick={handleResumeGame}
                className="flex-1 bg-gradient-to-br from-green-500 to-green-600 hover:from-green-400 hover:to-green-500 text-white font-bold py-3 px-6 rounded-xl transition-all transform hover:scale-105 shadow-lg hover:shadow-green-500/50 pixel-text text-sm"
              >
                RESUME
              </button>
              <button
                onClick={handleStartFresh}
                className="flex-1 bg-gradient-to-br from-pink-500 to-pink-600 hover:from-pink-400 hover:to-pink-500 text-white font-bold py-3 px-6 rounded-xl transition-all transform hover:scale-105 shadow-lg hover:shadow-pink-500/50 pixel-text text-sm"
              >
                NEW GAME
              </button>
            </div>
          </div>
        </div>
      )}
      {!gameStarted ? (
        <LandingPage onStartGame={startGame} />
      ) : (
        <GameBoard
          settings={gameSettings}
          onBackToMenu={backToMenu}
          initialGameState={restoredGameState}
        />
      )}
    </div>
  );
}

export default App;
