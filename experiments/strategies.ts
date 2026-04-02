import { GameState, Line, makeMove } from '../src/utils/gameLogic';
import { getAIMove, getAllAvailableLines } from '../src/utils/ai';
import { AIStrategy, AIStrategyType, MoveMetrics } from './types';

const lineToString = (line: Line): string => {
  const from = line.from.row <= line.to.row && line.from.col <= line.to.col ? line.from : line.to;
  const to = line.from.row <= line.to.row && line.from.col <= line.to.col ? line.to : line.from;
  return `${from.row},${from.col}-${to.row},${to.col}`;
};

const countBoxSides = (state: GameState, boxRow: number, boxCol: number): number => {
  let count = 0;
  const topLine = lineToString({ from: { row: boxRow, col: boxCol }, to: { row: boxRow, col: boxCol + 1 } });
  const bottomLine = lineToString({ from: { row: boxRow + 1, col: boxCol }, to: { row: boxRow + 1, col: boxCol + 1 } });
  const leftLine = lineToString({ from: { row: boxRow, col: boxCol }, to: { row: boxRow + 1, col: boxCol } });
  const rightLine = lineToString({ from: { row: boxRow, col: boxCol + 1 }, to: { row: boxRow + 1, col: boxCol + 1 } });

  if (state.lines.has(topLine)) count++;
  if (state.lines.has(bottomLine)) count++;
  if (state.lines.has(leftLine)) count++;
  if (state.lines.has(rightLine)) count++;

  return count;
};

const getAdjacentBoxes = (state: GameState, line: Line): { row: number; col: number }[] => {
  const boxes: { row: number; col: number }[] = [];
  const isHorizontal = line.from.row === line.to.row;

  if (isHorizontal) {
    const row = line.from.row;
    const col = Math.min(line.from.col, line.to.col);
    if (row > 0) boxes.push({ row: row - 1, col });
    if (row < state.gridSize) boxes.push({ row, col });
  } else {
    const col = line.from.col;
    const row = Math.min(line.from.row, line.to.row);
    if (col > 0) boxes.push({ row, col: col - 1 });
    if (col < state.gridSize) boxes.push({ row, col });
  }

  return boxes;
};

const getBoxesCompletedByMove = (state: GameState, move: Line): number => {
  const adjacentBoxes = getAdjacentBoxes(state, move);
  let count = 0;
  for (const box of adjacentBoxes) {
    if (countBoxSides(state, box.row, box.col) === 3) {
      count++;
    }
  }
  return count;
};

const createsThirdSide = (state: GameState, move: Line): boolean => {
  const adjacentBoxes = getAdjacentBoxes(state, move);
  for (const box of adjacentBoxes) {
    if (countBoxSides(state, box.row, box.col) === 2) {
      return true;
    }
  }
  return false;
};

export const PREDEFINED_STRATEGIES: AIStrategy[] = [
  {
    name: 'Random',
    type: 'random',
    description: 'Selects moves uniformly at random from all legal moves',
  },
  {
    name: 'Greedy',
    type: 'greedy',
    description: 'Always takes scoring moves when available, otherwise random',
  },
  {
    name: 'Easy (Baseline)',
    type: 'easy',
    description: 'Simple heuristic: takes boxes, avoids giving away boxes, with 20% random noise',
  },
  {
    name: 'Medium (Heuristic)',
    type: 'medium',
    description: 'Enhanced heuristic with lookahead for chain evaluation',
  },
  {
    name: 'Hard (Rollout Minimax)',
    type: 'hard',
    description: 'Advanced strategy using rollout-based minimax with chain detection',
  },
  {
    name: 'Minimax (Depth 3)',
    type: 'minimax',
    description: 'Classic minimax algorithm with configurable depth',
    parameters: { depth: 3 },
  },
  {
    name: 'Minimax (Depth 5)',
    type: 'minimax',
    description: 'Classic minimax algorithm with deeper search',
    parameters: { depth: 5 },
  },
  {
    name: 'Alpha-Beta (Depth 4)',
    type: 'alphabeta',
    description: 'Minimax with alpha-beta pruning for efficiency',
    parameters: { depth: 4 },
  },
  {
    name: 'Alpha-Beta (Depth 6)',
    type: 'alphabeta',
    description: 'Deeper alpha-beta search',
    parameters: { depth: 6 },
  },
];

const randomAI = (state: GameState): Line | null => {
  const legal = getAllAvailableLines(state);
  if (legal.length === 0) return null;
  return legal[Math.floor(Math.random() * legal.length)];
};

const greedyAI = (state: GameState): Line | null => {
  const legal = getAllAvailableLines(state);
  if (legal.length === 0) return null;

  for (const move of legal) {
    if (getBoxesCompletedByMove(state, move) > 0) {
      return move;
    }
  }

  return legal[Math.floor(Math.random() * legal.length)];
};

const evaluateState = (state: GameState, maximizingPlayer: number): number => {
  const myScore = maximizingPlayer === 1 ? state.player1Score : state.player2Score;
  const oppScore = maximizingPlayer === 1 ? state.player2Score : state.player1Score;

  if (state.gameOver) {
    if (myScore > oppScore) return 1000 + (myScore - oppScore);
    if (oppScore > myScore) return -1000 - (oppScore - myScore);
    return 0;
  }

  let score = (myScore - oppScore) * 10;

  const legal = getAllAvailableLines(state);
  for (const move of legal) {
    const boxesCompleted = getBoxesCompletedByMove(state, move);
    if (boxesCompleted > 0) {
      if (state.currentPlayer === maximizingPlayer) {
        score += boxesCompleted * 5;
      } else {
        score -= boxesCompleted * 5;
      }
    }
  }

  return score;
};

interface MinimaxResult {
  move: Line | null;
  score: number;
  nodesEvaluated: number;
}

const minimax = (
  state: GameState,
  depth: number,
  maximizingPlayer: number,
  isMaximizing: boolean,
  nodesEvaluated: number = 0
): MinimaxResult => {
  nodesEvaluated++;

  if (depth === 0 || state.gameOver) {
    return {
      move: null,
      score: evaluateState(state, maximizingPlayer),
      nodesEvaluated,
    };
  }

  const legal = getAllAvailableLines(state);
  if (legal.length === 0) {
    return {
      move: null,
      score: evaluateState(state, maximizingPlayer),
      nodesEvaluated,
    };
  }

  let bestMove: Line | null = null;
  let bestScore = isMaximizing ? -Infinity : Infinity;

  for (const move of legal) {
    const newState = makeMove(state, move);
    const staysCurrentPlayer = newState.currentPlayer === state.currentPlayer;
    const nextIsMaximizing = staysCurrentPlayer ? isMaximizing : !isMaximizing;

    const result = minimax(newState, depth - 1, maximizingPlayer, nextIsMaximizing, nodesEvaluated);
    nodesEvaluated = result.nodesEvaluated;

    if (isMaximizing) {
      if (result.score > bestScore) {
        bestScore = result.score;
        bestMove = move;
      }
    } else {
      if (result.score < bestScore) {
        bestScore = result.score;
        bestMove = move;
      }
    }
  }

  return { move: bestMove, score: bestScore, nodesEvaluated };
};

const alphabeta = (
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizingPlayer: number,
  isMaximizing: boolean,
  nodesEvaluated: number = 0
): MinimaxResult => {
  nodesEvaluated++;

  if (depth === 0 || state.gameOver) {
    return {
      move: null,
      score: evaluateState(state, maximizingPlayer),
      nodesEvaluated,
    };
  }

  const legal = getAllAvailableLines(state);
  if (legal.length === 0) {
    return {
      move: null,
      score: evaluateState(state, maximizingPlayer),
      nodesEvaluated,
    };
  }

  const scoringMoves: Line[] = [];
  const safeMoves: Line[] = [];
  const riskyMoves: Line[] = [];

  for (const move of legal) {
    const boxesCompleted = getBoxesCompletedByMove(state, move);
    if (boxesCompleted > 0) {
      scoringMoves.push(move);
    } else if (!createsThirdSide(state, move)) {
      safeMoves.push(move);
    } else {
      riskyMoves.push(move);
    }
  }

  const orderedMoves = [...scoringMoves, ...safeMoves, ...riskyMoves];

  let bestMove: Line | null = null;
  let bestScore = isMaximizing ? -Infinity : Infinity;

  for (const move of orderedMoves) {
    const newState = makeMove(state, move);
    const staysCurrentPlayer = newState.currentPlayer === state.currentPlayer;
    const nextIsMaximizing = staysCurrentPlayer ? isMaximizing : !isMaximizing;

    const result = alphabeta(newState, depth - 1, alpha, beta, maximizingPlayer, nextIsMaximizing, nodesEvaluated);
    nodesEvaluated = result.nodesEvaluated;

    if (isMaximizing) {
      if (result.score > bestScore) {
        bestScore = result.score;
        bestMove = move;
      }
      alpha = Math.max(alpha, result.score);
    } else {
      if (result.score < bestScore) {
        bestScore = result.score;
        bestMove = move;
      }
      beta = Math.min(beta, result.score);
    }

    if (beta <= alpha) {
      break;
    }
  }

  return { move: bestMove, score: bestScore, nodesEvaluated };
};

export interface StrategyMoveResult {
  move: Line | null;
  metrics: Partial<MoveMetrics>;
}

export const getStrategyMove = (
  state: GameState,
  strategy: AIStrategy,
  moveNumber: number
): StrategyMoveResult => {
  const startTime = performance.now();
  const legal = getAllAvailableLines(state);

  let move: Line | null = null;
  let nodesEvaluated: number | undefined;
  let searchDepth: number | undefined;

  const scoringMoves = legal.filter(m => getBoxesCompletedByMove(state, m) > 0);
  const safeMoves = legal.filter(m => !createsThirdSide(state, m) && getBoxesCompletedByMove(state, m) === 0);

  switch (strategy.type) {
    case 'random':
      move = randomAI(state);
      break;

    case 'greedy':
      move = greedyAI(state);
      break;

    case 'easy':
    case 'medium':
    case 'hard':
      move = getAIMove(state, strategy.type);
      break;

    case 'minimax': {
      const depth = (strategy.parameters?.depth as number) || 3;
      searchDepth = depth;
      const result = minimax(state, depth, state.currentPlayer, true);
      move = result.move;
      nodesEvaluated = result.nodesEvaluated;
      break;
    }

    case 'alphabeta': {
      const depth = (strategy.parameters?.depth as number) || 4;
      searchDepth = depth;
      const result = alphabeta(state, depth, -Infinity, Infinity, state.currentPlayer, true);
      move = result.move;
      nodesEvaluated = result.nodesEvaluated;
      break;
    }

    default:
      move = randomAI(state);
  }

  const endTime = performance.now();

  return {
    move,
    metrics: {
      decisionTimeMs: endTime - startTime,
      nodesEvaluated,
      searchDepth,
      branchingFactor: legal.length > 0 ? legal.length : undefined,
      moveNumber,
      availableMoves: legal.length,
      scoringMovesAvailable: scoringMoves.length,
      safeMovesAvailable: safeMoves.length,
    },
  };
};

export const getStrategyByType = (type: AIStrategyType, parameters?: Record<string, number | string | boolean>): AIStrategy => {
  const predefined = PREDEFINED_STRATEGIES.find(s => s.type === type && (!parameters || JSON.stringify(s.parameters) === JSON.stringify(parameters)));
  if (predefined) return predefined;

  return {
    name: type.charAt(0).toUpperCase() + type.slice(1),
    type,
    description: `Custom ${type} strategy`,
    parameters,
  };
};

export const createCustomStrategy = (
  name: string,
  type: AIStrategyType,
  description: string,
  parameters?: Record<string, number | string | boolean>
): AIStrategy => {
  return { name, type, description, parameters };
};
