import { GameState } from './gameLogic';
import { GameSettings } from '../App';

const STORAGE_KEY = 'dots_boxes_saved_game';

interface SerializedGameState {
  gridSize: number;
  currentPlayer: number;
  boxes: number[][];
  lines: [string, number][];
  player1Score: number;
  player2Score: number;
  gameOver: boolean;
  winner: number;
}

interface SavedSession {
  settings: GameSettings;
  state: SerializedGameState;
  savedAt: number;
}

const serializeGameState = (state: GameState): SerializedGameState => ({
  gridSize: state.gridSize,
  currentPlayer: state.currentPlayer,
  boxes: state.boxes,
  lines: Array.from(state.lines.entries()),
  player1Score: state.player1Score,
  player2Score: state.player2Score,
  gameOver: state.gameOver,
  winner: state.winner,
});

const deserializeGameState = (serialized: SerializedGameState): GameState => ({
  gridSize: serialized.gridSize,
  currentPlayer: serialized.currentPlayer,
  boxes: serialized.boxes,
  lines: new Map(serialized.lines),
  player1Score: serialized.player1Score,
  player2Score: serialized.player2Score,
  gameOver: serialized.gameOver,
  winner: serialized.winner,
});

export const saveGameSession = (settings: GameSettings, state: GameState): void => {
  const session: SavedSession = {
    settings,
    state: serializeGameState(state),
    savedAt: Date.now(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
};

export const loadActiveSession = (): { settings: GameSettings; state: GameState } | null => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return null;

  try {
    const session: SavedSession = JSON.parse(saved);
    if (session.state.gameOver) return null;
    return {
      settings: session.settings,
      state: deserializeGameState(session.state),
    };
  } catch {
    return null;
  }
};

export const clearCurrentSession = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

export const startNewSession = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};
