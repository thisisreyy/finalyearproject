import { supabase, getSessionId } from './supabase';
import { GameState } from './gameLogic';
import { GameSettings } from '../App';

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
  id: string;
  session_id: string;
  game_settings: GameSettings;
  game_state: SerializedGameState;
  is_active: boolean;
  created_at: string;
  updated_at: string;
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

let currentGameId: string | null = null;

export const saveGameSession = async (
  settings: GameSettings,
  state: GameState
): Promise<void> => {
  const sessionId = getSessionId();
  const serializedState = serializeGameState(state);

  if (currentGameId) {
    await supabase
      .from('game_sessions')
      .update({
        game_state: serializedState,
        is_active: !state.gameOver,
        updated_at: new Date().toISOString(),
      })
      .eq('id', currentGameId);
  } else {
    const { data } = await supabase
      .from('game_sessions')
      .insert({
        session_id: sessionId,
        game_settings: settings,
        game_state: serializedState,
        is_active: !state.gameOver,
      })
      .select('id')
      .maybeSingle();

    if (data) {
      currentGameId = data.id;
    }
  }
};

export const loadActiveSession = async (): Promise<{
  settings: GameSettings;
  state: GameState;
} | null> => {
  const sessionId = getSessionId();

  const { data } = await supabase
    .from('game_sessions')
    .select('*')
    .eq('session_id', sessionId)
    .eq('is_active', true)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    return null;
  }

  const session = data as SavedSession;
  currentGameId = session.id;

  return {
    settings: session.game_settings,
    state: deserializeGameState(session.game_state),
  };
};

export const clearCurrentSession = async (): Promise<void> => {
  if (currentGameId) {
    await supabase
      .from('game_sessions')
      .update({ is_active: false })
      .eq('id', currentGameId);
    currentGameId = null;
  }
};

export const startNewSession = (): void => {
  currentGameId = null;
};
