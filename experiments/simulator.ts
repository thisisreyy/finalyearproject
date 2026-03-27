import { GameState, Line, initializeGame, makeMove } from '../src/utils/gameLogic';
import { getAIMove, getAllAvailableLines } from '../src/utils/ai';
import { AIDifficulty, GameResult, BatchResult } from './types';

export const simulateGame = (
  player1AI: AIDifficulty,
  player2AI: AIDifficulty,
  gridSize: number = 4,
  gameId: number = 0
): GameResult => {
  let state = initializeGame(gridSize);
  let totalMoves = 0;
  const maxMoves = 1000;

  while (!state.gameOver && totalMoves < maxMoves) {
    const currentAI = state.currentPlayer === 1 ? player1AI : player2AI;
    const move = getAIMove(state, currentAI);

    if (!move) break;

    state = makeMove(state, move);
    totalMoves++;
  }

  return {
    gameId,
    player1AI,
    player2AI,
    player1Score: state.player1Score,
    player2Score: state.player2Score,
    winner: state.winner,
    totalMoves,
  };
};

export const runBatch = (
  batchName: string,
  player1AI: AIDifficulty,
  player2AI: AIDifficulty,
  numGames: number,
  gridSize: number = 4
): BatchResult => {
  const games: GameResult[] = [];
  let player1Wins = 0;
  let player2Wins = 0;
  let draws = 0;
  let totalP1Score = 0;
  let totalP2Score = 0;

  console.log(`\nRunning batch: ${batchName}`);
  console.log(`${player1AI.toUpperCase()} (P1) vs ${player2AI.toUpperCase()} (P2) - ${numGames} games\n`);

  for (let i = 0; i < numGames; i++) {
    const result = simulateGame(player1AI, player2AI, gridSize, i + 1);
    games.push(result);

    if (result.winner === 1) player1Wins++;
    else if (result.winner === 2) player2Wins++;
    else draws++;

    totalP1Score += result.player1Score;
    totalP2Score += result.player2Score;

    process.stdout.write(`  Game ${i + 1}: P1=${result.player1Score} P2=${result.player2Score} Winner=${result.winner === 0 ? 'Draw' : `P${result.winner}`}\n`);
  }

  const batchResult: BatchResult = {
    batchName,
    player1AI,
    player2AI,
    totalGames: numGames,
    player1Wins,
    player2Wins,
    draws,
    avgPlayer1Score: totalP1Score / numGames,
    avgPlayer2Score: totalP2Score / numGames,
    games,
  };

  console.log(`\n  Results: P1 Wins=${player1Wins}, P2 Wins=${player2Wins}, Draws=${draws}`);
  console.log(`  Avg Scores: P1=${batchResult.avgPlayer1Score.toFixed(2)}, P2=${batchResult.avgPlayer2Score.toFixed(2)}`);

  return batchResult;
};

export const simulateFromState = (
  state: GameState,
  player1AI: AIDifficulty,
  player2AI: AIDifficulty
): { finalState: GameState; moves: Line[] } => {
  let currentState = state;
  const moves: Line[] = [];
  const maxMoves = 500;

  while (!currentState.gameOver && moves.length < maxMoves) {
    const currentAI = currentState.currentPlayer === 1 ? player1AI : player2AI;
    const move = getAIMove(currentState, currentAI);

    if (!move) break;

    moves.push(move);
    currentState = makeMove(currentState, move);
  }

  return { finalState: currentState, moves };
};

export const getNextAIMove = (
  state: GameState,
  difficulty: AIDifficulty
): Line | null => {
  return getAIMove(state, difficulty);
};

export { getAllAvailableLines };
